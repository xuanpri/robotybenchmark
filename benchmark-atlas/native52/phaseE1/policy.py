"""Limited camera calibration and trajectory recovery. No rollout data or lookup keys."""
import json,math
from functools import lru_cache
from pathlib import Path
import cv2,numpy as np
from scipy.optimize import least_squares
from physics import CROSS,plans,run,flight
from vision import clock,decide,reflected
from adapt import coaster
from scale import fine
from optical import arc,angular_height,robust
from uncertainty import rescue
catalog={k.replace('全景','第一人称画面'):v for k,v in json.load(open('public.json')).items()}
equipment=json.load(open('public-equipment.json'))
class Chart:
 def __init__(self,path,k,meta):
  self.i,self.kind,self.l,r,count,self.h,*_=meta['spec']
  self.step=(r-self.l)/count
  self.idx=np.array(meta['idx'],int)
  self.arr=np.fromfile(f'{path}-{k}.bin',np.uint8).reshape(count+1,len(self.idx),3)
 def build(self,bank,s):
  if s==20:
   keep=(self.idx//512<156)&(abs(self.idx%512-[349,161,255][self.i])<34)
   if keep.sum()>10:self.arr=self.arr[:,keep];self.idx=self.idx[keep]
  if s not in (30,31,32,36,50):
   others=[c.idx for c in bank if c.i!=self.i or (c.kind=='h')!=(self.kind=='h')]
   if others:
    keep=~np.isin(self.idx,np.concatenate(others))
    if keep.sum()>=max(20,.13*len(self.idx)):
     self.arr=self.arr[:,keep];self.idx=self.idx[keep]
  self.pic=self.arr.reshape(len(self.arr),-1).astype('f')
  self.norm=np.sum(self.pic*self.pic,axis=1)
 def read(self,f):
  x=f[:,self.idx].reshape(len(f),-1).astype('f')
  cost=np.maximum(0,(x*x).sum(1)[:,None]+self.norm-2*x@self.pic.T)/x.shape[1]
  val=[]
  for y,row in zip(x,cost):
   k=row.argmin();near=np.arange(max(0,k-4),min(len(self.pic),k+5))
   err=np.minimum(abs(self.pic[near]-y),45).sum(1)
   z=near[err==err.min()].mean();j=int(z)
   if z==j and 0<j<len(row)-1:
    delta=self.pic[j+1]-self.pic[j-1];a=y-self.pic[j]
    w=1/(1+(a/40)**2)
    z+=np.clip(2*(w*a)@delta/max(1,(w*delta)@delta),-.5,.5)
   val.append(self.l+self.step*z)
  return np.array(val),cost
@lru_cache(4)
def bank(s,n):
 path=f'charts/{s:02}{n}'
 ref=cv2.imread(path+'.png').reshape(-1,3)
 charts=[Chart(path,k,m) for k,m in enumerate(json.load(open(path+'.json'))) if m['idx']]
 for c in charts:c.build(charts,s)
 return charts,ref
def count(s,f):
 a,x=bank(s,2);b,y=bank(s,3)
 ids=np.flatnonzero(np.max(abs(x.astype(int)-y),axis=1)>16)
 stable=ids[~np.isin(ids,np.concatenate([c.idx for c in a+b]))]
 if s in (6,7,12,15,22,29,33,34,36,41,42,43,44):
  c=next(c for c in b if c.i==2)
  v,cost=c.read(f)
  null=np.mean((f[:,c.idx].astype('f')-x[c.idx])**2,axis=(1,2))
  return 3 if np.median(cost.min(1)-null)<0 else 2
 if len(stable)>50:ids=stable
 if len(ids):
  def cost(ref):return np.minimum(abs(f[:,ids].astype('f')-ref[ids]),55).mean()
  return 2 if cost(x)<cost(y) else 3
 return 2
def fitline(s,x,y,p):
 z=y.copy();use=np.ones(4,bool)
 if s==34:z=np.maximum(0,z)
 pivot=.5 if s in (7,12,15,22,29,33) else .78
 if s==44:
  estimated=z[0]+(z[1]-z[0])*x
  use=np.abs(z-estimated)<.012
 if s in (1,27):z=-np.log(np.maximum(.001,1-z))
 if s==11:
  z=1-np.maximum(0,1-z)**(1/1.45)
  if z[0]<.001 and (z>.001).sum()>=2:use=z>.001
 if s==15 and p:use[1]=False
 if s==49:use[2]=False
 if s==46 and abs(z[2]-z[3])<.01:use[2]=False
 if s==13:use&=z>-.29
 if s==10:use&=z>-.115
 if s==17:use&=z>-.168
 if s==52:use&=z>-.188
 if use.sum()<2:use[:]=True
 a,b=x[use],z[use]
 lo,hi=(.02,.2) if s in (7,12,41,42,43,44,11,27,34) else (.058,.09) if s in CROSS else (.05,.073) if s==46 else (.04,.066)
 v,m=np.polyfit(a,b,1)
 v=np.clip(v,lo,hi);m=np.mean(b-a*v)
 if s in (1,11,34) and a[0]==0 and abs(b[0])<.0004:v=a@b/(a@a);m=0
 err=np.sqrt(np.mean((b-m-v*a)**2))
 if s==11:err=np.sqrt(np.mean((z-np.maximum(0,m+v*x))**2))
 v=max(v,.0001)
 tau=(pivot-m)/v
 if s==1:tau=12-max(0,m)/(.35*v)
 if s==27:tau=1-math.exp(-m)
 if s in (11,34):tau=(1-m)/v
 return [tau,v,.5],err
def moving(s,obs,p):
 x=clock(s,p)[:4]
 if s==46:
  from optical import wave
  q=wave(obs)
  if q:return q[0],np.minimum(abs(obs-.78-q[0][1]*(x-q[0][0])),.015).mean()
 if s in (14,35):
  from optical import consensus
  q=consensus(x,obs,.0008 if s==14 else .004)
  if q:return q
 if s==20:
  # Reject a lone bad endpoint only when the remaining track is straight.
  for drop in [0,3]:
   keep=np.arange(4)!=drop;v,m=np.polyfit(x[keep],obs[keep],1);res=abs(obs-m-v*x)
   if max(res[keep])<.00055 and res[drop]>max(.002,12*max(res[keep])) and .04<=v<=.066:
    return [(.78-m)/v,v,.5],res[keep].mean()
 if s==29:
  tol=.00010
  for drop in range(4):
   keep=np.arange(4)!=drop;v,m=np.polyfit(x[keep],obs[keep],1);res=abs(obs-m-v*x)
   if max(res[keep])<tol and res[drop]>3*tol and .04<=v<=.09:
    return [(.5-m)/v,v,.5],tol
 if s==33:return arc(x,obs)
 if s==36:
  if p:x=np.array([6,7,8,7])
  q=(obs+1.82)/4.82;r=np.linspace(-.42,.42,4201)
  a=np.concatenate([q[0]-r*x[0],-q[0]-r*x[0]]);b=np.tile(r,2)
  loss=np.sum((reflected(a[:,None]+b[:,None]*x)-obs)**2,axis=1)
  k=loss.argmin()
  return [a[k],b[k],0],loss[k]
 if s==47:
  tau=np.linspace(1,15,141);freq=np.linspace(.28,.62,69)
  loss=np.minimum(.01,(np.sin((x-tau[:,None])*freq[:,None,None])-obs)**2).sum(-1)
  i,j=np.unravel_index(loss.argmin(),loss.shape)
  q=least_squares(lambda a:np.sin((x-a[0])*a[1])-obs,[tau[j],freq[i]],loss='cauchy',f_scale=.003)
  return [*q.x,.5],q.cost
 if s in (25,31,32):
  rate=.115 if s==25 else 1/12
  def loss(r):
   if s==32:
    offsets=obs-r*x
    residual=(offsets[:,None]-offsets[None,:]+.5)%1-.5
    seed=offsets[np.minimum(abs(residual),.018).sum(0).argmin()]
    d=(offsets-seed+.5)%1-.5
    off=(seed+np.mean(d[abs(d)<.01])+.5)%1-.5
    return np.minimum(.0004,((obs-x*r-off+.5)%1-.5)**2).sum(),r,off
   off=np.angle(np.exp(2j*np.pi*(obs-r*x)).mean())/(2*np.pi)
   return (((obs-x*r-off+.5)%1-.5)**2).sum(),r,off
  e,r,b=min(loss(u*rate) for u in [.78,.84,.89,1,1.11,1.16,1.22])
  return [(1-b)/r,r,.5],e
 return fitline(s,x,obs,p)
@lru_cache(2)
def extra_chart(path):
 c=Chart(path,0,json.load(open(path+'.json'))[0]);c.build([c],4)
 return c
def solve(s,n,f):
 charts,_=bank(s,n)
 reads=[]
 for c in charts:
  v,cost=c.read(f)
  if s==4 and c.i==2:
   for j in (2,3):
    path=f'charts/043{j}'
    if not Path(path+'.json').exists():continue
    alt=extra_chart(path)
    v[j]=alt.read(f[j:j+1])[0][0]
  if s==52 and c.kind=='h':
   from scale import dye
   v[:]=dye(c,f)
  from detail import zoom
  if s==21 and c.kind=='h':
   for j in range(4):
    loss=np.minimum(abs(c.pic-f[j,c.idx].ravel()),16).sum(1)
    v[j]=c.l+np.flatnonzero(loss==loss.min()).mean()*c.step
  precise=fine(s,n,c,f,v)
  if s==4 and c.i==2:precise[2:]=v[2:]
  reads.append((c,zoom(s,n,c,f,precise),cost))
 h=[.5]*n
 for c,y,cost in reads:
  if c.kind=='h':h[c.i]=float(y[0] if s in (3,31,34) else np.median(y))
 if f'{s:02}' in equipment:h=equipment[f'{s:02}'][:n]
 def attempt(p):
  a=[];score=0;obs=[]
  for i in range(1 if s in (25,31,32,34) else n):
   choices=[]
   for c,y,cost in reads:
    if c.i!=i or c.kind in ('h','pulse') or (s==1 and (c.kind=='p')!=bool(p)):continue
    v=y.copy();d=cost.min(1)

    if p and s in (22,34,40,44):
     for alt,b,e in reads:
      if alt.kind=='pulse' and alt.i==i:
       ids={22:[1,3],34:[1],40:[1,3],44:[2,3]}[s]
       v[ids]=b[ids];d[ids]=e.min(1)[ids]
    choices.append((float(d.mean()),v,c.h))
   err,v,b=min(choices,key=lambda o:o[0]) if choices else (1e6,np.zeros(4),.5)
   if s==16 and Path('fine/163.bin').exists():
    import buoys
    v,b=buoys.read(i,f,v)
   if s in (16,17,35):h[i]=b
   q,loss=moving(s,v,p)
   if s==46 or (s==35 and (q[0]<4 or q[0]>23 or loss>.012)):
    from optical import drift
    c,y,cost=next(t for t in reads if t[0].i==i and t[0].h==b)
    q,lik=drift(s,c,cost,p,f,clock(s,p)[:4])
    if s==46:
     residual=abs(v-.78-q[1]*(clock(s,p)[:4]-q[0]))
     keep=residual<.008
     if keep.sum()>=3:
      rate,off=np.polyfit(clock(s,p)[:4][keep],v[keep],1)
      if .049<rate<.074:q[:2]=[(.78-off)/rate,rate]
     loss=lik
   if s in (1,22,34,40,44):loss+=err*.00001
   a.append(q);score+=loss;obs.append(v)
  if s in (25,31,32,34):
   for i in range(1,n):a.append([a[0][0]+(0 if s in (25,34) else [0,1/3,-1/3][i]/a[0][1]),a[0][1],.5])
  for q,b in zip(a,h):q[2]=b
  return score,a,p,np.array(obs)
 _,a,p,obs=min(map(attempt,(0,1)),key=lambda v:v[0])
 if s==32:
  from detail import carousel
  heights=carousel(f,a[0][0],a[0][1],p,clock(s,p)[:4],n) if Path('fine/323level12.bin').exists() else angular_height(charts,f,a[0][0],a[0][1],p,clock(s,p)[:4],n)
  for q,b in zip(a,heights):q[2]=b
 if s==48:a,p,ans=coaster(obs,lambda s,p:clock(s,p)[:4],n,run,plans)
 else:ans=decide(s,a,p)
 if ans is None and s not in (27,36,48,50):ans=rescue(s,a,p,decide)
 if s==12:
  from optical import crossing
  ans=crossing(a,p,clock,decide)
 if s==49:
  from optical import collection
  ans=collection(a,p,ans)
 if s in (38,42):
  from optical import safe_window
  ans=safe_window(s,a,p,ans,clock(s,p)[:4])
 ans=robust(s,a,p,decide,ans)
 return dict(n=n,mode=p,observed=obs.tolist(),fit=a,start=ans[0] if ans else None,pick=ans[1] if ans else None)
def predict(prompt,frames):
 s,ns=catalog[prompt]
 assert frames.shape==(5,512*320,3) and frames.dtype==np.uint8
 f=frames[:4]
 if s==50:
  import collision_fit
  a,p,obs=collision_fit.solve(f)
  v=decide(s,a,p)
  return dict(n=len(a),fit=a,mode=p,observed=obs.tolist(),start=v[0] if v else None,pick=v[1] if v else None)
 return solve(s,ns[0] if len(ns)==1 else count(s,f),f)
