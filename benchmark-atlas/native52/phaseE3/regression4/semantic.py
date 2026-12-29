from common import *
from geometry import trace,test
import numpy as np,gzip,math
def stream(sid):
 for pool in ['base','cross']:
  out=V/pool/sid
  if (out/'0.gz').exists():
   raw=[json.load(gzip.open(out/f'{j}.gz')) for j in range(4)]
   geo=[x for r in raw for x in r['geometry']]
   shots={(x['g'],x['i'],x['j']):x for r in raw for x in r['frames']}
  else:
   geo=json.load(gzip.open(R/('phaseB' if pool=='base' else 'phaseD')/'raw'/(sid+'.json.gz')))['frames'];shots={}
  geo={(x['id'],x['j']):x['objects'] for x in geo}
  for g,ws in read(out/'worlds.json').items():
   for k,w in enumerate(ws):
    uid=f'{sid}-{g}-{k}'
    obs=[geo[uid,j] for j in range(4)]
    detail=[shots.get((g,k,j),{}) for j in range(4)]
    yield pool,uid,w,obs,np.array([x.get('measure',[]) for x in detail],float),[x.get('signal',[]) for x in detail]
def tracks(s,w,obs):
 return np.array([trace(s,o,i,w)[1] for i,o in enumerate(zip(*obs))])
if __name__=='__main__':
 for sid in select(sys.argv[1:]):
  try:
   sample=[(tracks(int(sid),w,o),a,m) for _,u,w,o,a,m in stream(sid) if w['p']]
   v,a,m=zip(*sample);x=np.concatenate(v)
   print(sid,np.round(x[0],3),np.round([x.min(),x.max()],3),np.min(np.max(m,axis=1),axis=0) if len(m[0][0]) else '-')
  except Exception as ex:print(sid,ex)
