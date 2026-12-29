import json,zipfile,tempfile,runpy,io,contextlib,csv
from pathlib import Path
root=Path(__file__).resolve().parent
api=runpy.run_path(str(root/'__main__.py'))
with zipfile.ZipFile(root.parent/'atlas-full.zip') as z,tempfile.TemporaryDirectory() as tmp:
    assert z.testzip() is None
    jobs=json.loads(z.read('jobs.json'))['jobs']
    assert len(jobs)==81
    assert api['endpoint']('https://example.invalid')=='https://example.invalid/v1/chat/completions'
    for responses in [True,False]:
        calls=[]
        def fake(url,key,data):
            j=jobs[len(calls)]
            request=json.loads(data)
            parts=request['input' if responses else 'messages'][0]['content']
            assert sum('image_url' in c for c in parts)==len(j['images'])*j['round']
            assert sum('当时你的预测为' in c.get('text','') for c in parts)==j['round']-1
            assert not any(x in str([c.get('text') for c in parts]) for x in ('N2','P1','seed','正确答案','png'))
            t,k=j['valid'][0]
            calls.append(j['id'])
            a=f'{k} {t}'
            if responses:return {'output':[{'type':'message','content':[{'type':'output_text','text':a}]}]}
            return {'choices':[{'message':{'content':a}}]}
        cfg={'url':api['endpoint']('https://example.invalid/v1/'+('responses' if responses else 'chat/completions')),'model':'mock'}
        with contextlib.redirect_stdout(io.StringIO()):
            assert api['run'](z,jobs[:7],cfg,'test-key-only',Path(tmp),fake)
            assert api['run'](z,jobs,cfg,'test-key-only',Path(tmp),fake)
        assert len(calls)==81
        folder=Path(tmp)/('results-full-'+api['sha'](api['encode'](cfg))[:16])
        with zipfile.ZipFile(folder.with_suffix('.zip')) as results:
            assert all(b'test-key-only' not in results.read(n) for n in results.namelist())
            assert json.loads(results.read('status.json'))['complete']
            rows=list(csv.DictReader(io.StringIO(results.read('predictions.csv').decode('utf-8-sig'))))
            assert len(rows)==81 and all(r['exact']=='1' for r in rows)
        print(cfg['url'],len(calls),'mock requests, resumed after 7, scores and result zip verified')
