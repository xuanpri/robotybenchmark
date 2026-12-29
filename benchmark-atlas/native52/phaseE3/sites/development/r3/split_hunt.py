from common import *
from cycle import driving,simulate
import numpy as np
def hunt(sid,profile):
 s=int(sid);period,bins,swing,gap,shift,*tail=profile
 par=[period,bins,swing,0,0,0,0,shift,gap,*tail]
 a=[];ix={};pairs=[];n=[];ns=[];mode=[];wa=[]
 eyes=[read(V/e/(sid+'.json')) for e in ['full','limited']]
 for pool in ['base','cross']:
  for g,ws in sorted(src(pool,sid).items()):
   for i,w in enumerate(ws):
    u=f'{sid}-{g}-{i}';k=len(a);ix[pool,g,i]=k
    z=[w['a']]+[r[pool][u]['fit'] for r in eyes]
    a.append([driving(s,v) for v in z]);ns.append(len(w['a']));mode.append(w['p']);wa.append(z)
    if pool=='cross':pairs.append((k,ix['base',g,w['source']]))
    elif g.endswith('1'):pairs.append((k,ix['base',g[:-1]+'0',i]))
    if pool=='base' and g.startswith('N3'):n.append((k,ix['base','N2'+g[2:],i]))
 p,q=np.array(pairs).T;m,l=np.array(n).T
 ns=np.asarray(ns);mode=np.asarray(mode)
 data=np.array([np.array(x).mean(1) for x in a]);diff=np.array([np.array(x)[:,0]-np.array(x)[:,1] for x in a])
 # Build all true phase windows and their optical decision sets once.
 masks=np.zeros((56,3,bins),dtype=np.uint64);early=masks.copy()
 planset=masks[:,0,:].copy();timeset=planset.copy();cache={}
 for i,row in enumerate(wa):
  for j,obj in enumerate(row):
   cachekey=str(obj) if s in (22,29,52) else len(obj)
   if cachekey not in cache:
    v=[simulate(s,obj,par,k) for k in range(bins)]
    if not j:
     for k,vals in enumerate(v):
      planset[i,k]=sum(1<<b for b in {y[1] for y in vals})
      timeset[i,k]=sum(1<<t for t in {y[0] for y in vals})
    cache[cachekey]=[(sum(1<<((t-6)*6+b-1) for t,b in vals),0 if not vals else vals[0][0]*10+vals[0][1]) for vals in v]
   if not j:
    for k in range(bins):
     vals=simulate(s,obj,par,k)
     planset[i,k]=sum(1<<b for b in {y[1] for y in vals})
     timeset[i,k]=sum(1<<t for t in {y[0] for y in vals})
   for k,(ma,ea) in enumerate(cache[cachekey]):
    masks[i,j,k]=ma%(2**64);early[i,j,k]=ea
 # A candidate is rejected if either eye cannot predict its earliest joint action.
 rng=np.random.default_rng(os.getpid()+random.randrange(100000))
 best=(1000,None);ix0=np.arange(56)
 for it in range(15):
  size=1500
  slope=rng.integers(-16,17,size)/4*(6 if s in (36,47) else 1)
  gain=rng.integers(-16,17,size)*(2 if s==47 else 10)
  rel=rng.integers(-4,5,size)*.25
  off=rng.integers(0,bins*4,size)/4
  x=(data[None]+rel[:,None,None,None]*diff)*np.stack([slope,gain],1)[:,None,None,:]
  phase=np.floor(x.sum(-1)+off[:,None,None]+mode[None,:,None]*shift).astype(int)%bins
  vals=masks[ix0,0,phase[:,:,0]];pick=early[ix0,0,phase[:,:,0]]
  nobj=int(os.environ['N'])
  use=ns==nobj;k0=(nobj-2)*18
  score=(vals[:,use]==0).sum(1)+(((vals[:,p]&vals[:,q])!=0)&use[p]).sum(1)
  for j in (1,2):score+=(pick!=early[ix0,j,phase[:,:,j]])[:,use].sum(1)
  for k in ():score+=np.maximum(0,3-(pick[:,m[k:k+9]]!=pick[:,l[k:k+9]]).sum(1))
  pm=planset[ix0,phase[:,:,0]]
  tm=timeset[ix0,phase[:,:,0]]
  for k in [k0,k0+9]:
   for arr in (pm,tm):
    x=arr[:,k:k+9]
    both=x[:,0];single=~np.zeros_like(both)
    for y in x[:,1:].T:single=(single&y)|both;both=both&y
    score+=single!=0
   group=vals[:,k:k+9][:,order]
   score+=(np.bitwise_and.reduce(group.reshape(-1,3,3),2)>0).all(1)
  pos=np.argmin(score)
  if score[pos]<best[0]:
   best=(int(score[pos]),[period,bins,swing,*[float(v[pos]) for v in (off,slope,gain,rel)],shift,gap,*tail])
   if best[0]==0:break
 print(sid,nobj,best,flush=True)
if __name__=='__main__':
 sid=sys.argv[1];order=read(D/'order.json')[sid]
 profiles={7:[18,36,.35,.1,6],12:[16,32,.35,.06,5],15:[18,36,.2,-.04,9],22:[17,17,.2,-.1,4],29:[17,34,.2,-.1,9],33:[18,36,.2,-.07,8],36:[13,26,1.8,.05,8],47:[16,32,1,1/3,7]}
 hunt(sid,profiles[int(sid)] if len(sys.argv)<3 else json.loads(sys.argv[2]))
