"""Local single-worker gallery. Only explicit additions persist on disk."""
import os
os.environ.setdefault("OPENBLAS_NUM_THREADS", "4")
import base64
import hashlib
import io
import json
from pathlib import Path
from threading import Lock
from contextlib import asynccontextmanager

import numpy as np
from PIL import Image, ImageOps
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from matplotlib.figure import Figure
from clip import CLIP

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "demo_data"
STORE = Path(os.getenv("LENS_STORE", ROOT / "local_gallery"))
lock = Lock()


def decode(upload):
    raw = upload.file.read(8 * 1024**2 + 1)
    if len(raw) > 8 * 1024**2:
        raise HTTPException(413, "图片不能超过 8 MB")
    try:
        with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as im:
            w, h = im.size
            if w*h > 16_000_000 or max(w,h) > 12*min(w,h):
                raise HTTPException(400, "请使用 1600 万像素以内、长宽比不超过 12 的图片")
            out = io.BytesIO()
            ImageOps.exif_transpose(im).convert("RGB").save(out, "PNG")
            return out.getvalue()
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise HTTPException(400, "无法读取图片，请使用 JPG、PNG 或 WebP")


def chart(scores, order):
    """Keep gallery IDs in insertion order so successive searches are comparable."""
    fig = Figure(figsize=(8, max(2.6, len(scores)*.26)), layout="constrained")
    ax = fig.subplots()
    colors = ["#08796e" if i == order[0] else "#aec8cc" for i in range(len(scores))]
    bars = ax.barh([f'{i+1:02}' for i in range(len(scores))], scores, color=colors, height=.63)
    ax.invert_yaxis()
    ax.set_xlim(min(0, float(scores.min())-.15),max(.85,float(scores.max())+.15))
    ax.bar_label(bars,fmt="%.4f",padding=5,fontsize=9)
    ax.spines[:].set_visible(False)
    ax.tick_params(length=0,labelcolor="#34505a")
    ax.grid(axis="x",alpha=.18)
    buf = io.BytesIO()
    fig.savefig(buf,format="png",dpi=140)
    return base64.b64encode(buf.getvalue()).decode()


class Gallery:
    def __init__(self):
        self.model = CLIP()
        STORE.mkdir(parents=True,exist_ok=True)
        self.rows = json.loads((DATA/"cases.json").read_text(encoding="utf8"))["gallery"]
        for row in self.rows:
            row["path"] = DATA/row["image"]
        # A JSON file is the commit marker. Ignore unfinished image writes.
        for meta in sorted(STORE.glob("item-*.json")):
            row = json.loads(meta.read_text(encoding="utf8"))
            row["path"] = meta.with_suffix(".png")
            self.rows.append(row)
        # Content key invalidates the cache if images, model or implementation change.
        key = hashlib.sha256()
        for name in ["openclip.npz","clip.py","image_encoder.py","text_encoder.py",
                     "preprocess_image.py","preprocess_text.py"]:
            with (ROOT/name).open("rb") as f:
                for chunk in iter(lambda: f.read(1024**2), b""):
                    key.update(chunk)
        for row in self.rows:
            key.update(row["text"].encode())
            key.update(row["path"].read_bytes())
        cache = STORE/"features.npz"
        if cache.exists():
            with np.load(cache,allow_pickle=False) as saved:
                if str(saved["key"]) == key.hexdigest():
                    self.images,self.texts = saved["images"],saved["texts"]
                    return
        self.images = np.concatenate([self.model.encode_image(r["path"]) for r in self.rows])
        self.texts = self.model.encode_text([r["text"] for r in self.rows])
        temp = STORE/"building.npz"
        np.savez(temp,key=key.hexdigest(),images=self.images,texts=self.texts)
        temp.replace(cache)

    def add(self, raw, caption):
        if len(self.rows) >= 60:
            raise HTTPException(409,"本地演示库上限为 60 条")
        if any(r["path"].read_bytes()==raw and r["text"]==caption for r in self.rows):
            raise HTTPException(409,"这组图片和描述已入库")
        images = np.vstack((self.images,self.model.encode_image(io.BytesIO(raw))))
        texts = np.vstack((self.texts,self.model.encode_text(caption)))
        row = dict(caption=caption,text=caption,headline="本地收藏")
        path = STORE/f"item-{len(self.rows)+1:04}.png"
        path.write_bytes(raw)
        pending = path.with_suffix(".tmp")
        pending.write_text(json.dumps(row,ensure_ascii=False),encoding="utf8")
        pending.replace(path.with_suffix(".json"))
        self.rows.append(dict(row,path=path))
        self.images,self.texts = images,texts

    def search(self, text, photo, reference, k):
        if sum([bool(text),photo is not None,reference is not None]) != 1:
            raise HTTPException(400,"请选择一种查询方式并输入内容")
        if text:
            scores = self.model.similarity(self.images,self.model.encode_text(text))[:,0]
        else:
            if reference is not None:
                if not 1 <= reference <= len(self.rows):
                    raise HTTPException(404,"无此图片")
                q = self.images[reference-1:reference]
            else:
                q = self.model.encode_image(io.BytesIO(decode(photo)))
            scores = self.model.similarity(q,self.texts)[0]
        order = self.model.rank(scores).tolist()
        items = [dict(id=i+1,score=float(scores[i]),caption=self.rows[i]["caption"],
                      headline=self.rows[i]["headline"]) for i in order]
        return dict(items=items[:k],count=len(items),gap=items[0]["score"]-items[1]["score"],
                    chart=chart(scores,order))


@asynccontextmanager
async def lifespan(app):
    app.state.gallery = Gallery()
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/")
def home():
    return FileResponse(ROOT/"index.html")


@app.get("/photos/{number}")
def photo_by_number(number:int):
    rows = app.state.gallery.rows
    if not 1 <= number <= len(rows):
        raise HTTPException(404,"无此图片")
    return FileResponse(rows[number-1]["path"])


@app.post("/search")
def search(text:str=Form("",max_length=500), photo:UploadFile=File(None),
           reference:int=Form(None), k:int=Form(3,ge=1,le=60)):
    with lock:
        return app.state.gallery.search(text.strip(),photo,reference,k)


@app.post("/add")
def add(photo:UploadFile=File(...), caption:str=Form(...,max_length=500)):
    if not caption.strip():
        raise HTTPException(400,"请填写描述")
    with lock:
        app.state.gallery.add(decode(photo),caption.strip())
        return {"id":len(app.state.gallery.rows)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app,host="127.0.0.1",port=8765)

