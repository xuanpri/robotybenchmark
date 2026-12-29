import os,sys,json,subprocess,time,hashlib,random,shutil,tempfile
from pathlib import Path
import cv2,numpy as np
root=Path(__file__).resolve().parent
os.chdir(root)
cv2.setNumThreads(1)
manifest=json.loads(Path('../jobs.json').read_bytes())
names=['worker.py','vision.py','physics.py','public.json','special.py']
def run(ids,out):
    # No manifest/IDs, filenames, renderer, masks, histories of other questions, frames after 5s, or labels in policy inputs.
    out=Path(out);out.mkdir(exist_ok=True)
    tmp=tempfile.TemporaryDirectory()
    work=Path(tmp.name)
    for name in names:shutil.copyfile(name,work/name)
    for d in ['banks','aux']:
        (work/d).mkdir()
        for q in Path(d).glob('???.npz'):shutil.copyfile(q,work/q)
    proc=subprocess.Popen([sys.executable,'-I','-c','import sys;sys.path.insert(0,".");import worker'],cwd=work,stdin=subprocess.PIPE,stdout=subprocess.PIPE,env={**os.environ,'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'})
    for s in ids:
        sid=f'{s:02}'
        assert all((work/'banks'/(sid+n+'.npz')).exists() for n in '23')
        source=names+['banks/'+sid+n+'.npz' for n in '23']+[str(q) for q in sorted(Path('aux').glob(sid+'?.npz'))]
        key=hashlib.sha256(b''.join(Path(p).read_bytes() for p in source)).hexdigest()
        file=out/(sid+'.json')
        if file.exists() and json.loads(file.read_bytes())['key']==key:continue
        batch=[x for x in manifest['jobs'] if x['scene']==sid]
        random.Random(726).shuffle(batch)
        result={}
        for x in batch:
            arrays=[]
            for f in x['images']:
                raw=Path('..',f).read_bytes()
                assert hashlib.sha256(raw).hexdigest()==manifest['hashes'][f]
                arrays.append(cv2.imdecode(np.frombuffer(raw,np.uint8),cv2.IMREAD_COLOR))
            proc.stdin.write((json.dumps('\n'.join(x['prompt']))+'\n').encode())
            proc.stdin.write(np.stack(arrays).tobytes());proc.stdin.flush()
            response=proc.stdout.readline()
            if not response:raise RuntimeError('policy failed: '+sid)
            result[x['id']]=json.loads(response)
        assert len(result)==36
        file.write_text(json.dumps(dict(key=key,results=result)))
        print(sid,sum(x['pick']!=None for x in result.values()),flush=True)
    proc.stdin.close()
    assert proc.wait()==0
    tmp.cleanup()
if __name__=='__main__':
    run(list(map(int,sys.argv[1:])) or range(1,53),'predictions')
