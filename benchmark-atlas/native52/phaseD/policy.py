"""Use Stage C isolation. Feed a fresh set of RGB images, never scores."""
import sys,os,time,json,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'phaseC'))
import predict as c
def batch(sid,shuffle=False):
 f=root/'phaseA/d26'/(sid+'.json')
 if not shuffle:
  while not f.exists():time.sleep(4)
 rows=json.loads(f.read_bytes()) if not shuffle else []
 jobs=[x for x in c.manifest['jobs'] if x['scene']==sid]
 if shuffle:
  for x in jobs:x['images']=[x['images'][i] for i in (2,0,3,1,4)]
  return jobs
 out=[]
 for r in rows:
  i,g,k=r['id'].split('-')
  a=next(x for x in jobs if x['group']==g)
  files=[f"phaseA/d26/frames/{sid}/{g}/{k}/{t}.png" for t in range(5)]
  c.manifest['hashes'].update(zip(files,r['sha']))
  out.append(dict(a,id=r['id'],images=files))
 return out
if __name__=='__main__':
 shuffle='--shuffle' in sys.argv
 path=root/'phaseD'/('shuffled' if shuffle else 'predictions')
 # Change only batch count, leaving the worker, calibration and isolation unchanged.
 import inspect
 src=inspect.getsource(c.run).replace('assert len(result)==36','assert len(result)==len(batch)>0')
 exec(src,c.__dict__)
 for s in range(1,53):
  sid=f'{s:02}';orig=c.manifest['jobs'];c.manifest['jobs']=batch(sid,shuffle)
  c.run([s],path)
  c.manifest['jobs']=orig
