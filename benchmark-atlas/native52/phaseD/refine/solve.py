"""Stage D image refinement. A fresh worker gets public text and BGR frames only."""
import sys,os,json,hashlib,shutil,tempfile,subprocess,random
from pathlib import Path
import cv2,numpy as np
DIR=Path(__file__).resolve().parent
R=DIR.parents[1];C=R/'phaseC'
os.chdir(R)
sites='03 09 12 14 18 29 32 35 40 44 45 48 50 52'.split()
def solve(sid,shuffle=False):
 assert sid in sites
 source=json.loads((R/'jobs.json').read_text())
 jobs=[j for j in source['jobs'] if j['scene']==sid]
 batch=[]
 for j in jobs:batch.append(('base',j['id'],j['prompt'],j['images'],[source['hashes'][p] for p in j['images']]))
 for rec in json.loads((R/f'phaseA/d26/{sid}.json').read_text()):
  ident=rec['id'];g=ident.split('-')[1]
  prompt=next(j['prompt'] for j in jobs if j['group']==g)
  batch.append(('cross',ident,prompt,[f"phaseA/d26/frames/{ident.replace('-','/')}/{k}.png" for k in range(5)],rec['sha']))
 assert len(batch)==56
 if shuffle:
  order=(2,0,3,1,4)
  batch=[('shuffled',ident,prompt,[paths[i] for i in order],[hashes[i] for i in order]) for pool,ident,prompt,paths,hashes in batch if pool=='base']
 random.Random(247).shuffle(batch)
 with tempfile.TemporaryDirectory() as d:
  path=Path(d)
  for file in ['physics.py','public.json','worker.py','special.py','vision.py']:shutil.copy(C/file,path)
  for file in ['adapt.py','uncertainty.py','controlled/public-equipment.json']:shutil.copy(DIR.parent/file,path)
  # The current apparatus uses fixed factory settings, including all feeder heads.
  u=path/'uncertainty.py'
  u.write_text(u.read_text().replace('   if s==40:h[:,2]=rng.uniform(.1,.9,len(a))',''))
  for file in ['precision.py','motion.py','sphere.py','fusion.py']:shutil.copy(DIR/file,path)
  for sub,location in [('banks',C),('aux',C),('strips',DIR)]:
   (path/sub).mkdir()
   for f in (location/sub).glob(sid+'*.npz'):shutil.copy(f,path/sub)
  f=path/'worker.py';f.write_text(f.read_text().replace('from vision import predict','from precision import predict'))
  key=hashlib.sha256()
  for f in sorted(path.rglob('*')):
   if f.is_file():key.update(f.read_bytes())
  result={'shuffled':{}} if shuffle else {'base':{},'cross':{}}
  with subprocess.Popen([sys.executable,'-I','-c','import sys;sys.path.insert(0,".");import worker'],cwd=d,stdin=subprocess.PIPE,stdout=subprocess.PIPE,env={**os.environ,'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}) as proc:
   for pool,ident,prompt,paths,hashes in batch:
    proc.stdin.write((json.dumps('\n'.join(prompt))+'\n').encode())
    for p,digest in zip(paths,hashes):
     raw=Path(p).read_bytes()
     assert hashlib.sha256(raw).hexdigest()==digest
     proc.stdin.write(cv2.imdecode(np.frombuffer(raw,np.uint8),1).tobytes())
    proc.stdin.flush()
    response=proc.stdout.readline()
    if not response:raise RuntimeError('policy worker stopped')
    result[pool][ident]=json.loads(response)
   proc.stdin.close();assert proc.wait()==0
  for pool,values in result.items():
   dest=DIR/pool;dest.mkdir(exist_ok=True)
   (dest/f'{sid}.json').write_text(json.dumps(dict(key=key.hexdigest(),results=values)))
 print(sid,'scored',flush=True)
if __name__=='__main__':
 shuffle='--shuffle' in sys.argv
 for s in [x for x in sys.argv[1:] if x!='--shuffle'] or sites:solve(s,shuffle)
