"""Draw paired trajectories without consulting model outputs. Select complete balanced nine-seed blocks."""
from scope import envelope
from domain import guard,cost
from holdout import *
from collections import Counter
from audit import proj,pair,best
from scipy.optimize import milp,LinearConstraint,Bounds
import numpy as np
from collections import defaultdict
order=read(D/'order.json')
def actions(ws):
 return {(t,ws['plans'][k-1][0]) for t,k in proj(ws,early=True)}
def build6(sid,seed):
 s=int(sid);dev=src('base',sid) if s!=1 else read(V.parent/'oven/base/01/worlds.json')
 forbidden={str(w['a']) for d in (dev,read(V.parent/'r5/test/base'/sid/'worlds.json'),read(V.parent/'r4/test/base'/sid/'worlds.json'),read(V.parent/'sites/holdout/base'/sid/'worlds.json')) for l in d.values() for w in l}
 groups=sorted(dev);bank=[];stats=Counter();seen=set()
 def candidate(j,override=None):
  key=seed*1000000+s*10000+j;r=random.Random(key)
  a,draws=sample(s,r,dev) if override is None else (override,1)
  if str(a[:2]) in forbidden or str(a[:2]) in seen:return 'duplicate'
  seen.add(str(a[:2]))
  block={};flags=Counter()
  for g in groups:
   n,p=int(g[1]),int(g[-1]);b=a[:n];v=valid(s,b,p)
   if not v:return 'empty'
   w=dict(a=b,seed=key,draw=draws,id=s,n=n,p=p,frames=frame(s,b,p),valid=v,plans=dev[g][0].get('plans',[(0,),(1,)] if s==36 else plans(s,n)))
   if s in (27,36):w.update(bots=[q[:2] if s==36 else q for q in b])
   if s==50:w.update(contacts=model(b,p))
   if s in (34,50):w.update(exit=exit_side(s,b,p))
   block[g]=w
   if p:
    z=block[g[:-1]+'0']
    if proj(z)&proj(w):return 'overlap'
    if z['frames'][0]!=w['frames'][0]:return 'first'
    t,k=z['valid'][0]
    for u,h in v:
     if k==h:flags['shift',u-t]+=1
    if s==47 and max(abs(q[0]) for q in w['frames'][1:3])>=.96:return 'swing'
    if s==36 and any(min(z+1.82,3-z)<=abs(z-y) for z,y in zip(w['frames'][2],w['frames'][1])):return 'turn'
   if n==3:flags['change',p]=int(not actions(w)&actions(block['N2'+g[2:]]))
   for k in ['plan','time']:
    for h in proj(w,k):flags[g,k,h]=1
  if s in (25,31):flags['timing',0]=int(a[0][2]<.5)
  if s==15:
   # Keep the train drive away from discontinuous clutch boundaries.
   for n in (2,3):
    _,_,_,base,gain,coupling,relative,*_=params[sid][str(n)]
    z=[gain*t+coupling*v for t,v,h in a[:n]]
    phase=base+sum(z)/n+relative*(z[0]-z[1])
    if abs(phase-round(phase))<(.24 if n==2 else .37):return 'clutch_boundary'
  why=envelope(s,block) or guard(s,block)
  if why:return why
  if s==46 and min(abs(x[0]-y[0]) for i,x in enumerate(a) for y in a[:i])<.25:return "arrival_gap"
  if s in (6,21,46,52) and min(block['N3D1P0']['frames'][0])<-.08:return 'travel_range'
  if s==19 and min(q for q in block['N3D1P0']['frames'][0])<.015:return 'edge'
  # A small perturbation of measured timing, not selection on observed solver answers.
  stability=10*sum(cost(s,w,valid) for w in block.values())
  for sign in [-1,1,-2,2]:
   for g,w in block.items():
    b=w['a']
    if s in (50,36,27):
     noisy=[[x+sign*.00035,v+sign*.00018,h] for x,v,h in b]
     try:vs=valid(s,noisy,w['p'])
     except (ArithmeticError,ValueError):vs=[]
     stability+=not vs or vs[0] not in w['valid'] or vs[0][0]!=w['valid'][0][0]
     continue
    noisy=[]
    for i,(x,v,h) in enumerate(b):
     dx=sign*(.06 if s not in (15,22,29,47) else .025)*(1 if abs(sign)==1 or i%2==0 else -1)
     dv=0 if s in (25,31,32) else -.0003*sign
     noisy.append([x+dx,v+dv,h])
    vs=valid(s,noisy,w['p'])
    stability+=not vs or vs[0] not in w['valid'] or vs[0][0]!=w['valid'][0][0]
  bank.append((block,flags,stability,r.random()))
  return 'candidate'
 def choose():
  cols=sorted(set().union(*(set(f) for w,f,c,z in bank)))
  mat=np.array([[1]+[f[k] for k in cols] for w,f,c,z in bank]).T
  low=[9]+[3 if k[0]=='change' else 4 if k[0]=='timing' else 0 for k in cols]
  high=[9]+[9 if k[0]=='change' else 5 if k[0]=='timing' else (11 if s==18 else 13) if k[0]=='shift' else 7 for k in cols]
  if s==44:
   for t in (2,3,5):
    mask=np.array([int(i in twins and twins[i][1]==t) for i in range(len(bank))])
    mat=np.vstack([mat,mask]);low.append(2);high.append(2)
   for i,(k,t) in twins.items():
    if i>k:continue
    row=np.zeros(len(bank));row[i]=1;row[k]=-1
    mat=np.vstack([mat,row]);low.append(0);high.append(0)
  res=milp([c+z for w,f,c,z in bank],integrality=np.ones(len(bank)),bounds=Bounds(0,1),constraints=LinearConstraint(mat,low,high),options={'time_limit':4})
  if res.x is None:return
  ids=list(np.flatnonzero(res.x>.5));assert len(ids)==9
  rng=random.Random(seed+s)
  for _ in range(100):
   rng.shuffle(ids)
   data={g:[dict(bank[i][0][g],index=k) for k,i in enumerate(ids)] for g in groups}
   if all(pair(l) and best(l,lambda w:order[sid].index(w['index'])//3)<9 for l in data.values()):return data
 dest=H/'base'/sid;dest.mkdir(exist_ok=True,parents=True)
 assert not (dest/'worlds.json').exists()
 twins={}
 if s==44:
  from twin import drawpair
  for k in range(4700):
   t=(2,3,5)[k%3]
   pairdata=drawpair(seed*1000000+s*10000,k,t)
   if not pairdata:continue
   index=len(bank)
   for i,a in enumerate(pairdata):stats[candidate(2*k+i,a)]+=1
   if len(bank)==index+2 and all(not proj(bank[index][0][g])&proj(bank[index+1][0][g]) for g in groups):
    twins[index]=(index+1,t);twins[index+1]=(index,t)
   else:del bank[index:]
   if all(sum(z[1]==u for z in twins.values())>=6 for u in (2,3,5)):break
  stats['twin_sets']=len(twins)//2
  print('anchors',Counter((t,bank[i][1]['change',0]) for i,(k,t) in twins.items()),flush=True)
 for j in range(9400 if s==44 else 0,10000):
  stats[candidate(j)]+=1
  if len(bank) in (96,192,384,800) and (j==0 or bank[-1][0][groups[0]]['seed']==seed*1000000+s*10000+j):
   data=choose()
   if data:
    (dest/'worlds.json').write_text(json.dumps(data))
    (dest/'sampling.json').write_text(json.dumps(dict(seed=seed,counts=stats,selected=[w['seed'] for w in data[groups[0]]])))
    print(sid,'OK',dict(stats),flush=True);return
  if len(bank)>=800:break
 print(sid,'UNFILLED',dict(stats),flush=True)
if __name__=='__main__':
 for sid in sys.argv[2:]:build6(sid,int(sys.argv[1]))
