"""Offline equivalence and result round trip with a separately rendered cache."""
import base64,hashlib,json,subprocess,sys,zipfile,runpy,io,contextlib,tempfile
from pathlib import Path
from local_render import LocalFrames
src=Path(__file__).resolve().parents[2]
target=Path(sys.argv[1]).resolve()
cache=next(target.parent.glob('.atlas52-*'))
api=runpy.run_path(str(target))
with zipfile.ZipFile(target) as z,zipfile.ZipFile(src/'atlas52-full.zip') as full:
    assert z.read('jobs.json')==full.read('jobs.json')
    assert not any(n.lower().endswith(('.png','.jpg','.gif','.webp','.zip')) for n in z.namelist())
    assert len([p for p in z.namelist() if p.startswith('worlds/')])==52
    raw=z.read('jobs.json')
    jobs=[x for x in json.loads(raw)['jobs'] if x['scene']=='01']
    source=LocalFrames(cache)
    for mode in ['responses','chat/completions']:
        with tempfile.TemporaryDirectory() as folder:
            cfg=dict(url='https://offline.invalid/v1/'+mode,model='mock',version=api['sha'](raw),view='Full',history='H1',scope=['01'])
            count=[]
            def fake(url,key,body):
                j=jobs[len(count)]
                data=json.loads(body)
                content=data.get('input',data.get('messages'))[0]['content']
                images=[a['image_url'] for a in content if 'image_url' in a]
                assert len(images)==j['round']*5
                for ref,p in zip(images[-5:],j['images']):
                    if isinstance(ref,dict): ref=ref['url']
                    assert base64.b64decode(ref.split(',')[1])==full.read(p)
                t,k=j['valid'][0]
                count.append(j['id'])
                return {'choices':[{'message':{'content':f'{k} {t}'}}]}
            out=Path(folder)
            with contextlib.redirect_stdout(io.StringIO()):
                assert api['run'](source,jobs[:7],cfg,'',out,fake)
                assert api['run'](source,jobs,cfg,'',out,fake)
            assert len(count)==36
            result=next(out.glob('results-full-*.zip'))
            with contextlib.redirect_stdout(io.StringIO()):
                assert api['run'](full,jobs,cfg,'',out,None)
            print(mode,'36 mock predictions, history, resume, frozen package replay OK')
            subprocess.run([sys.executable,str(target),'--rescore',str(result)],check=True)
