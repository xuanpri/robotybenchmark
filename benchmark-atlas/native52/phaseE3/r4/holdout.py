"""Pre-registered independent seeds. No calls to an image solver during sampling."""
from common import *
from localize import frames as sequence
from engine import draw,draw_balls,evaluate,plans,run,OBS,exit_side
from design import physics
from impact import model
sys.path.insert(0,str(V.parent/'oven'))
import oven
H=V/os.getenv('RUN','test')
params=read(V/'params.json')
def valid(s,a,p):
 if s==1:return [[t,k] for t in range(6,17) for k,plan in enumerate(plans(1,len(a)),1) if run(1,a,p,t,plan,lambda u:oven.sample(a,p,u))]
 return physics(s,a,p,params[f'{s:02}']+([0] if s==48 else []) if s==48 else params[f'{s:02}'])
def sample(s,r,dev):
 for trial in range(1,20001):
  if s==27:a=[[r.uniform(.035,.19),r.uniform(.05,.08),r.uniform(.006,.015)] for _ in range(3)]
  elif s==36:a=[[r.uniform(0,2),r.uniform(.06,.19),0] for _ in range(3)]
  elif s==50:a=draw_balls(r)
  else:a=draw(s,r)
  if not a:continue
  if s not in (27,36,50):
   for i,z in enumerate(a):
    constants={w['a'][i][2] for w in dev['N3D1P0']}
    if len(constants)==1:z[2]=next(iter(constants))
  if s not in (27,36) and not all(evaluate(s,a[:n]) for n in [2,3]):continue
  if s==50 and not all(model(a[:n],p) for n in (2,3) for p in (0,1)):continue
  if any(w['a']==a[:len(w['a'])] for l in dev.values() for w in l):raise RuntimeError('development collision')
  return a,trial
 raise RuntimeError(s)
def frame(s,a,p):
 if s==1:return [oven.sample(a,p,t) for t in OBS]
 f=sequence(s,a,p)
 if s==27 and p:f[:3]=[[1-(1-x)*math.exp(-t*(v-e)) for x,v,e in a] for t in (0,-.1,-.2)]
 if s==36 and p:f[0]=[-1.82+4.82*(1-abs(x%2-1)) for x,v,h in a]
 if s==47 and not p:f[0][0]*=.4
 return f
def build(sid):
 s=int(sid);dev=src('base',sid) if s!=1 else read(V.parent/'oven/base/01/worlds.json')
 out={g:[] for g in dev}
 for i in range(9):
  seed=(925710000 if sid in {"09","17","29"} else 825710000)+s*100+i
  a,trial=sample(s,random.Random(seed),dev)
  for g,l in out.items():
   n,p=int(g[1]),int(g[-1]);b=a[:n]
   w=dict(a=b,seed=seed,draw=trial,id=s,n=n,p=p,index=i,frames=frame(s,b,p),valid=valid(s,b,p),plans=dev[g][0].get('plans',[(0,),(1,)] if s==36 else plans(s,n)))
   if s in (27,36):w.update(bots=[r[:2] if s==36 else r for r in b])
   if s==50:w.update(contacts=model(b,p))
   if s in (34,50):w.update(exit=exit_side(s,b,p))
   l.append(w)
 for g,l in out.items():
  assert len(l)==9 and all(w['frames'][0]==out[g[:-1]+'0'][i]['frames'][0] for i,w in enumerate(l)),(sid,g)
 dest=H/'base'/sid;dest.mkdir(exist_ok=True,parents=True)
 (dest/'worlds.json').write_text(json.dumps(out))
if __name__=='__main__':
 for sid in sys.argv[1:] or ['01']+sites:build(sid);print(sid,flush=True)
