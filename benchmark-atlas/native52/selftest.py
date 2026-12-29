import json,sys,zipfile,runpy,tempfile,io,csv,contextlib,hashlib,subprocess
from pathlib import Path
root=Path(__file__).resolve().parent
api=runpy.run_path(str(root/'__main__.py'))
class Source:
    def read(self,path):return hashlib.sha256(path.encode()).digest()
def exercise(jobs,z,mode,config,base):
    calls=[]
    def fake(url,key,body):
        j=jobs[len(calls)]
        content=json.loads(body)['input' if mode else 'messages'][0]['content']
        assert sum('image_url' in x for x in content)==j['round']*5
        assert sum('当时你的预测' in x.get('text','') for x in content)==j['round']-1
        assert content[0]['text']==j['prompt'][0] and content[-1]['text']==j['prompt'][1]
        t,k=j['valid'][0]
        if len(j['valid'])>1 and j['valid'][1][0]==t:k=j['valid'][1][1]
        calls.append(j['id'])
        if mode:return dict(output=[dict(type='message',content=[dict(type='output_text',text=f'{k} {t}')])])
        return dict(choices=[dict(message=dict(content=f'{k} {t}'))])
    with contextlib.redirect_stdout(io.StringIO()):
        assert api['run'](z,jobs[:7],config,'never-persist-secret',base,fake)
        assert api['run'](z,jobs,config,'never-persist-secret',base,fake)
    assert len(calls)==len(jobs)
    out=base/('results-full-'+api['sha'](api['encode'](config))[:16]+'.zip')
    with zipfile.ZipFile(out) as result:
        assert all(b'never-persist-secret' not in result.read(n) for n in result.namelist())
        rows=list(csv.DictReader(io.StringIO(result.read('predictions.csv').decode('utf-8-sig'))))
        assert len(rows)==len(jobs) and all(r['exact']==r['success']=='1' for r in rows)
    print('responses' if mode else 'chat',len(calls),'offline mock, resume, tie handling, scoring, history, export OK')
    return out
with tempfile.TemporaryDirectory() as temp:
    temp=Path(temp)
    raw=(root/'jobs.json').read_bytes()
    jobs=json.loads(raw)['jobs']
    for mode in (True,False):
        config=dict(url=api['endpoint']('https://offline.invalid/v1/'+('responses' if mode else 'chat/completions')),model='mock',scope=sorted({j['scene'] for j in jobs}),version=api['sha'](raw))
        exercise(jobs,Source(),mode,config,temp)
    if '--archive' in sys.argv:
        package=root.parent/'atlas52-full.zip'
        with zipfile.ZipFile(package) as z:
            assert z.testzip() is None and z.read('jobs.json')==raw
            assert z.read('__main__.py')==(root/'__main__.py').read_bytes()
            assert len([n for n in z.namelist() if n.startswith('frames/') and n.endswith('.png')])==9360
            for f in ['gallery-52.html','gallery-52-review.html']:
                page=z.read(f)
                assert b'native52/frames/' not in page and b'native52/baseline/' not in page
                db=json.loads(page.split(b'const worlds=',1)[1].split(b',rows=',1)[0])
                assert all(db[j['id']]['images']==j['images'] and db[j['id']]['prompt']==j['prompt'] for j in jobs)
                assert len([n for n in z.namelist() if n.startswith('baseline/') and n.endswith('.png')])==520
                print(f,'all image paths and prompts match jobs')
            config.update(scope=['01'])
            out=exercise(jobs[:36],z,False,config,temp)
        # Symlink-free invocation from the temp directory keeps the offline re-score isolated.
        import os
        link=temp/'archive.zip'
        try:os.link(package,link)
        except OSError:
            import shutil
            shutil.copyfile(package,link)
        subprocess.run([sys.executable,str(link),'--rescore',str(out)],check=True)
