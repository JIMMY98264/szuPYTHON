"""Task #4 · 两个自选扩展（独立实现）

问题一：决策面附近长什么样？
    把 Task #2 的 P=0.5 平面与 Task #3 的概率探针放进同一张图，
    并用黑圈标出"几乎打平"（|q-0.5| < 0.08）的探针。
    读法：离平面越远颜色越饱和，模型越确定；贴着平面的那圈点颜色发白。

问题二：训练到底在改什么？
    读 data/learning_states.npz 里 301 组 (W,b)，在同一个二维探针网格上重放，
    参数全部来自文件、不重新训练；再配一张 learning_history.csv 的准确率曲线。

运行：python task4_extension.py
输出：outputs/extension_joint_3d.png / extension_replay.png / extension_accuracy.png
"""

from pathlib import Path

import matplotlib
matplotlib.use("Agg")                       # 不弹窗，直接落盘
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import Normalize
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from tasks import (DOT_RGB, PETAL_L, PETAL_W, PROB_CMAP, SPECIES,
                   draw_frame, plane_frame)

HERE = Path(__file__).resolve().parent
OUT = HERE / "outputs"
DATA = HERE / "data"

BAND = 0.08                    # "贴着平面"的概率带宽：|q-0.5| 小于它算打平
GRID_3D = (11, 15, 11)


# ------------------------------------------------------------------ 公共数据
def binary_view():
    """与 main.py 相同的二分类设定：去掉 setosa，用 [x2,x3,x4] 原始厘米。"""
    iris = load_iris()
    keep = iris.target > 0
    X = iris.data[keep][:, [1, 2, 3]]
    y = iris.target[keep]
    model = LogisticRegression(max_iter=1000).fit(X, y)
    return iris, X, y, model


def split_view():
    """与 main.py 相同的三分类切分与网格，保证与任务图逐格可比。"""
    iris = load_iris()
    X, y = iris.data[:, 2:4], iris.target
    train, val = train_test_split(np.arange(len(y)), test_size=0.3,
                                  stratify=y, random_state=42)
    scaler = StandardScaler().fit(X[train])
    xx, yy = np.meshgrid(np.linspace(*PETAL_L, 160),
                         np.linspace(*PETAL_W, 120))
    return iris, X, y, train, val, scaler, xx, yy


# ------------------------------------------------------------------- 扩展一
def draw_joint(ax, model, X, y):
    """平面 + 概率探针 + 贴面圈注，三个层次放在同一坐标系里。"""
    pl = plane_frame(model, X)
    lo, hi = X.min(0), X.max(0)

    # 1) 平面：用 plane_frame 的正交基铺网格，越界处置 NaN 交给 matplotlib 剪
    rel = X - pl.origin
    s, t = rel @ pl.u_axis, rel @ pl.v_axis
    uu = np.linspace(s.min(), s.max(), 30)
    vv = np.linspace(t.min(), t.max(), 30)
    U, V = np.meshgrid(uu, vv)
    surf = pl.origin + U[..., None] * pl.u_axis + V[..., None] * pl.v_axis
    inside = ~((surf < lo) | (surf > hi)).any(axis=-1)
    ax.plot_surface(surf[..., 0], surf[..., 1],
                    np.where(inside, surf[..., 2], np.nan),
                    color="#8C97A8", alpha=0.34, linewidth=0,
                    antialiased=False, shade=False)

    # 2) 探针：与 Task #3 同一套网格、同一把 0–1 色尺
    n = GRID_3D
    axes_values = [np.linspace(lo[i], hi[i], n[i]) for i in range(3)]
    idx = np.indices(n)
    probes = np.stack([axes_values[d][idx[d]] for d in range(3)],
                      axis=-1).reshape(-1, 3)
    q = model.predict_proba(probes)[:, 1]
    cloud = ax.scatter(probes[:, 0], probes[:, 1], probes[:, 2], c=q,
                       cmap=PROB_CMAP, norm=Normalize(0, 1), s=14, alpha=0.48,
                       linewidths=0, depthshade=False)

    # 3) 打平的探针单独圈出来：这一圈就是"模型没把握"的区域
    band = np.abs(q - 0.5) < BAND
    ax.scatter(probes[band, 0], probes[band, 1], probes[band, 2], s=26,
               facecolors="none", edgecolors="#2A2E35", linewidths=0.6,
               depthshade=False, label=f"|q-0.5| < {BAND:g}")

    # 4) 观测花：同样是空心圈，靠颜色与探针圈区分
    for k in (1, 2):
        sel = y == k
        ax.scatter(X[sel, 0], X[sel, 1], X[sel, 2], s=70, facecolors="none",
                   edgecolors=DOT_RGB[k], linewidths=1.3, depthshade=False,
                   label=SPECIES[k])

    bar = ax.figure.colorbar(cloud, ax=ax, shrink=0.62, pad=0.10)
    bar.set_label("$q=P$(virginica)", fontsize=9)
    ax.set_xlabel("$x_2$ sepal width (cm)")
    ax.set_ylabel("$x_3$ petal length (cm)")
    ax.set_zlabel("$x_4$ petal width (cm)")
    ax.view_init(18, -60)
    ax.set_title("Task #4 · probability probes around the 0.5 plane", fontsize=11)
    ax.legend(loc="upper left", fontsize=8)
    return int(band.sum()), len(q)


def extension_joint():
    _, X, y, model = binary_view()
    fig = plt.figure(figsize=(9, 7))
    ax = fig.add_subplot(projection="3d")
    hit, total = draw_joint(ax, model, X, y)
    fig.tight_layout()
    fig.savefig(OUT / "extension_joint_3d.png", dpi=160)
    plt.close(fig)
    print(f"[joint] near-plane probes: {hit}/{total} ({hit / total:.1%})")


# ------------------------------------------------------------------- 扩展二
def extension_replay():
    iris, X, y, train, val, scaler, xx, yy = split_view()
    with np.load(DATA / "learning_states.npz") as d:
        weights, biases = d["weights"], d["biases"]
    hist = np.genfromtxt(DATA / "learning_history.csv", delimiter=",",
                         names=True)

    probes_std = scaler.transform(np.c_[xx.ravel(), yy.ravel()])
    grid = (xx, yy, probes_std)

    epochs = [0, 5, 15, 50, 150, 300]
    fig, axes = plt.subplots(2, 3, figsize=(13, 8), layout="constrained")
    for ax, e in zip(axes.ravel(), epochs):
        state = {"weights": weights[e], "biases": biases[e], "epoch": e,
                 "train_acc": float(hist["train_accuracy"][e]),
                 "val_acc": float(hist["val_accuracy"][e])}
        draw_frame(ax, state, grid, xx.shape, X, y)
        if e == epochs[0]:
            ax.legend(loc="upper left", fontsize=8, framealpha=0.9)
    fig.suptitle("Task #4 · replaying saved states on one fixed grid",
                 fontsize=13)
    fig.savefig(OUT / "extension_replay.png", dpi=160)
    plt.close(fig)

    # 同一份 CSV 再画曲线，让"重放"与"指标"对得上
    fig, ax = plt.subplots(figsize=(7.5, 4.2), layout="constrained")
    ax.plot(hist["epoch"], 100 * hist["train_accuracy"],
            color=DOT_RGB[0], lw=1.6, label="Training")
    ax.plot(hist["epoch"], 100 * hist["val_accuracy"],
            color=DOT_RGB[1], lw=1.6, label="Validation")
    for e in epochs:
        ax.axvline(e, color="#C9CDD4", lw=0.8, ls=":", zorder=0)
        ax.plot([e], [100 * hist["val_accuracy"][e]], marker="o", ms=5,
                color=DOT_RGB[1], mec="white", mew=0.8, zorder=3)
    ax.set_xlabel("Epoch")
    ax.set_ylabel("Accuracy (%)")
    ax.set_title("Accuracy of the saved states (45 held-out flowers)",
                 fontsize=11)
    ax.set_ylim(20, 102)
    ax.legend(loc="lower right")
    fig.savefig(OUT / "extension_accuracy.png", dpi=160)
    plt.close(fig)

    for e in epochs:
        print(f"[replay] epoch {e:3d}: train {hist['train_accuracy'][e]:.1%}, "
              f"val {hist['val_accuracy'][e]:.1%}")
    print(f"[replay] held-out rows: {len(val)}  |  grid: {xx.shape}")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    extension_joint()
    extension_replay()
    print("saved to", OUT)
