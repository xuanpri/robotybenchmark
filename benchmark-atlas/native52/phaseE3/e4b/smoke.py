"""Move either the surge or the withdrawal while preserving the true first and fifth states."""
from holdout import *
import generate,gates4,blind
from design import predict
import numpy as np
def trajectory42(s,a,p):
 f=frame(s,a,p)
 if s==42 and p:
  from engine import sample
  ts=[0,2.65,2,3,5] if a[0][2]<.5 else [0,1,.25,3,5]
  f=[sample(42,a,0,t) for t in ts]
 return f
generate.frame=gates4.frame=trajectory42
def solve(q):
 y=np.array(q['observed']).T
 clocks=[[0,1,2,3,5],[0,2.65,2,3,5],[0,1,.25,3,5],[0,2.45,.15,2.95,5]]
 def fit(times):
  x=np.array(times[:len(y)])
  v,m=np.polyfit(x,y,1)
  return np.minimum(abs(y-x[:,None]*v-m),.03).sum(),v,m
 _,mode,v,m=min((loss,i,v,m) for i,t in enumerate(clocks) for loss,v,m in [fit(t)])
 q['event']=int(mode>0)
 q['fit']=[[(.78-b)/r,r,.5] for r,b in zip(v,m)]
 q['answer']=predict(42,q['fit'],q['event'],params['42'],[q['start'],q['pick']])
def estimate():
 for eye in ['full','limited']:
  path=H/('42-'+eye+'.json');base=path.with_suffix('.raw')
  if not base.exists():base.write_bytes(path.read_bytes())
  db=read(base)
  for q in db.values():solve(q)
  path.write_text(json.dumps(db))
if __name__=='__main__':
 if sys.argv[1]=='draw':
  seed=int(sys.argv[2])
  # Same balancing constraint as the gears and cabins. Reuse all other checks.
  code=(V/'generate.py').read_text().replace('if s in (25,31):flags','if s in (25,31,42):flags')
  exec(compile(code,'generate.py','exec'),vars(generate))
  generate.frame=trajectory42
  generate.build6('42',seed)
  d=read(H/'base/42/worlds.json')
  for g,ws in d.items():
   assert all(w['a']!=z['a'] and w['seed']!=z['seed'] for w in ws for z in read(V/'test/base/42/worlds.json')[g])
 else:
  estimate()
  if sys.argv[1]=='verify':
   gates4.checksite('42')
   import single
   single.run('42')
