"""Camera calibration and kinetic fit. Only the public prompt and pixel arrays enter predict."""
import json,numpy as np
from pathlib import Path
from functools import lru_cache
from oven import sample
from physics import run,plans
limited=Path('charts').exists()
if limited:
 from policy import predict as ordinary,bank,catalog
else:
 from vision import predict as ordinary,load as bank,catalog
@lru_cache(2)
def curves(n):
 charts,_=bank(1,n)
 key='cal/'+('limited' if limited else 'full')+str(n)
 cfg=json.load(open(key+'-0.json'))
 ix=cfg['idx'];raw=np.concatenate([np.fromfile(key+f'-{i}.bin','uint8').reshape(100,len(ix),3) for i in range(8)])
 for i in range(8):assert json.load(open(key+f'-{i}.json'))==cfg
 result=[]
 for i,cols in enumerate(cfg['cols']):
  other=set().union(*(x for j,x in enumerate(cfg['cols']) if i!=j))
  ids,k,_=np.intersect1d(ix,sorted(set(cols)-other),return_indices=True)
  c=next(c for c in charts if c.kind=='u' and c.i==i)
  result.append((ids,raw[:,k],c))
 return result
def match(x,chart):
 def error(k):return np.minimum(35,abs(chart[k].astype('f')-x)).mean((1,2))
 rough=np.arange(0,len(chart),8)
 k=rough[error(rough).argmin()]
 grid=np.arange(max(0,k-12),min(len(chart),k+13))
 err=error(grid);k=grid[err==err.min()].mean()
 if k==int(k) and 0<k<len(chart)-1:
  k=int(k);d=chart[k+1].astype('f')-chart[k-1];a=x-chart[k].astype('f')
  w=1/(1+(a/15)**2)
  k+=np.clip(2*(w*a*d).sum()/max(1,(w*d*d).sum()),-.5,.5)
 return float(k/2000),float(err.min())
def predict(prompt,frames):
 n=catalog[prompt][1][0]
 f=frames[:4 if limited else 5];t=np.array([0,1,2,3,5][:len(f)])
 obs=[];loss=[];fit=[]
 for idx,c,b in curves(n):
  seq,err=zip(*(match(im[idx].astype('f'),c) for im in f[1:]))
  first=(b.read if limited else b.compare)(f[:1])[0][0]
  u=np.array([max(0.,first),*seq]);obs.append(u.tolist());loss.append(np.mean(err))
  y=-np.log1p(-u)
  rate,dose=np.polyfit(t,y,1)
  if first<.0005:
   dose=0;rate=t@y/(t@t)
  rate=np.clip(rate,.04,.066)
  fit.append([12-max(0,dose)/(.35*rate),rate,.5])
 error=float(np.mean(loss))
 if error>4:return dict(ordinary(prompt,frames),mode=0,residual=error)
 if not limited and max(np.ptp(x) for x in zip(*obs))<.001:
  for i,(idx,_,_) in enumerate(curves(n)):
   for j,u in enumerate(obs[i][1:],1):
    bin=round(u*1000);path=f'cal/full-fine-{bin}'
    if not Path(path+'.bin').exists():continue
    ix=json.load(open(path+'.json'))
    roi,k,_=np.intersect1d(ix,idx,return_indices=True)
    field=np.fromfile(path+'.bin','uint8').reshape(301,len(ix),3)[:,k]
    err=np.minimum(abs(field.astype('f')-f[j,roi]),35).sum((1,2))
    obs[i][j]=(bin*200-150+np.flatnonzero(err==err.min()).mean())/200000
   y=-np.log1p(-np.array(obs[i]))
   rate,dose=np.polyfit(t,y,1)
   if obs[i][0]<.0005:dose=0;rate=t@y/(t@t)
   fit[i]=[12-max(0,dose)/(.35*rate),rate,.5]
 pick=next(((t,k) for t in range(6,17) for k,plan in enumerate(plans(1,n),1) if run(1,fit,1,t,plan,lambda time:sample(fit,1,time))),None)
 return dict(n=n,mode=1,observed=obs,fit=fit,start=pick and pick[0],pick=pick and pick[1],residual=error)
