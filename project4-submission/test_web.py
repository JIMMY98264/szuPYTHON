"""Run with python -B test_web.py. Keep test additions out of the live gallery."""
import tempfile
from pathlib import Path
from fastapi.testclient import TestClient
import app

def check():
    with tempfile.TemporaryDirectory() as tmp:
        app.STORE = Path(tmp)
        with TestClient(app.app) as c:
            assert c.get('/photos/0').status_code == 404
            photo = c.get('/photos/8').content
            files = {'photo':('test.jpg',photo,'image/jpeg')}
            assert c.post('/search',data={'text':'  '}).status_code == 400
            assert c.post('/search',data={'text':'x','k':0}).status_code == 422
            assert c.post('/search',files={'photo':('bad.jpg',b'bad')}).status_code == 400
            assert c.post('/search',files=files,data={'text':'x'}).status_code == 400
            assert c.post('/search',data={'reference':-1}).status_code == 404
            for params in [dict(data={'text':'a panda'}),dict(files=files),dict(data={'reference':8})]:
                r = c.post('/search',**params).json()
                assert r['items'][0]['id']==8 and r['count']==10 and len(r['items'])==3
                assert r['gap']>0 and r['chart'].startswith('iVBOR')
                print(r['items'][0]['score'],r['gap'])
            assert not list(app.STORE.glob('*.png'))
            args = dict(files=files,data={'caption':'A panda relaxing.'})
            assert c.post('/add',**args).json()=={'id':11}
            assert c.post('/add',**args).status_code==409
        with TestClient(app.app) as c:
            assert c.get('/photos/11').status_code == 200
            assert c.post('/search',data={'text':'panda'}).json()['count']==11
        with TestClient(app.app) as c:
            assert c.post('/search',data={'reference':11}).json()['count']==11
    print('PASS: Web retrieval, validation, persistence and cached restart')

if __name__=='__main__':
    check()
