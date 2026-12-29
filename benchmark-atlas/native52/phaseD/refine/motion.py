from pathlib import Path
from functools import lru_cache
import numpy as np
@lru_cache(4)
def strip(name):
 with np.load(Path('strips')/(name+'.npz')) as z:return z['idx'],z['images'],z['bounds']
def measure(name,c,frames,obs,other):
 ids,bank,bounds=strip(name)
 idx,cols,_=np.intersect1d(ids,c.idx,return_indices=True)
 keep=~np.isin(idx,other)
 if keep.sum()>80:idx=idx[keep];cols=cols[keep]
 lo,hi=bounds;step=(hi-lo)/(len(bank)-1)
 out=[]
 for f,u in zip(frames,obs):
  centre=round((u-lo)/step)
  inds=np.arange(max(0,centre-25),min(len(bank),centre+26))
  if len(inds)<2:out.append(u);continue
  v=bank[inds[:,None],cols].astype('f').reshape(len(inds),-1)
  y=f[idx].ravel().astype('f')
  err=np.minimum(np.abs(v-y),30).sum(1)
  # Closely spaced probe samples can produce exactly the same pixels.
  j=np.flatnonzero(err==err.min()).mean()
  k=int(j)
  if j==k and 0<k<len(v)-1:
   d=v[k+1]-v[k-1];a=y-v[k];w=1/(1+(a/20)**2)
   j+=np.clip(2*(w*a)@d/max(1,(w*d)@d),-.5,.5)
  out.append(lo+step*(inds[0]+j))
 return np.array(out)
def refine(s,frames,a,p,obs,clock,load):
 n=len(a);key=f'{s:02}{n}'
 if s==12:p=int(np.median(abs(obs[:,2]-obs[:,1])/np.maximum(.001,abs(obs[:,4]-obs[:,0])))<.1)
 if s in (3,9,12,14,29,35,40,44,45,48,52) and Path('strips/'+key+'.npz').exists():
  from special import extra
  charts=[c for c in (extra(s,n) if s==48 else load(s,n)[0]) if c.kind!='h']
  for i in range(n):
   if s==48 and not i:continue
   c=next(z for z in charts if z.i==i and (s!=35 or z.h==a[i][2]))
   name=key+('far' if s==35 and c.h>.5 else '')
   if not Path('strips/'+name+'.npz').exists():continue
   obs[i]=measure(name,c,frames,obs[i],np.concatenate([x.idx for x in charts if x.i!=i]))
 if s==52 and Path("strips/"+key+"h.npz").exists():
  for c in load(s,n)[0]:
   if c.kind=="h":
    hue=measure(key+"h",c,frames,[a[c.i][2]]*len(frames),[])
    a[c.i][2]=float(np.median(hue))
 if s in (3,9,12,14,29,35,40,44,45,52):
  x=clock(s,p);pivot=.5 if s in (12,29) else .78
  for i,y in enumerate(obs):
   use=np.ones(5,dtype=bool)
   if s==40 and p:use[[1,3]]=False
   if s==44:
    # Bypass can topple the middle block before the wave arrives.
    # Locate unperturbed samples by consensus with the first two observations.
    r=y[1]-y[0];use=np.abs(y-y[0]-x*r)<.018
   if s==52:use=(y>-.188)&(y<.808)
   if s==35:use=(y>-.439)&(y<.759)
   if s==35:
    from scipy.stats import theilslopes
    grad,intercept,*_=theilslopes(y,x,method="joint")
    use &= abs(y-grad*x-intercept)<.0015
   if use.sum()<3:continue
   v,b=np.polyfit(x[use],y[use],1)
   if v>0 and np.max(abs(y[use]-v*x[use]-b))<.01:a[i][:2]=[(pivot-b)/v,v]
 return a,p,obs

def horse(frames,a,p,x):
 # Interpolate joint phase and height using synthetic views of the carousel.
 n=len(a)
 ids,bank,_=strip('32'+str(n))
 rgb=bank.reshape(13,201,len(ids),3)
 theta=np.arctan2((ids//512-143)/.82,ids%512-256)
 heights=np.linspace(-1,1,13)
 h=np.linspace(.1,.9,1601)
 for i,u in enumerate(a):
  loss=np.zeros_like(h)
  for j,t in enumerate([0,1,2,3,5]):
   if p and i==0 and t==2:continue
   phase=((x[j]-a[0][0])*a[0][1])%1
   angle=(phase+[0,-1/3,1/3][i])*2*np.pi
   use=np.cos(theta-(np.pi/2-angle))>.79
   z=200*phase;k=int(z);frac=z-k
   f=frames[j,ids[use]].astype('f')
   chart=rgb[:,k][:,use]*(1-frac)+rgb[:,k+1][:,use]*frac
   cost=np.minimum(abs(chart-f),55).sum((1,2))
   from scipy.interpolate import CubicSpline
   loss+=CubicSpline(heights,cost)(np.sin(6*h+.62*t))
  u[2]=h[loss.argmin()]
 return a

def safe_crossing(a,p,clock,run,plans,sample):
 # Worst linear extrapolation within one calibration cell, across all five readings.
 # At a fixed time the two extreme trajectories are enough for a swept interval.
 t=clock(12,p);M=np.c_[t,np.ones_like(t)]
 from itertools import product
 _,images,bounds=strip('12'+str(len(a)))
 half=(bounds[1]-bounds[0])/(2*(len(images)-1))
 coeff=np.linalg.pinv(M)@np.array(list(product([-half,half],repeat=len(t)))).T
 def safe(start,plan):
  for i,(tau,rate,_) in enumerate(a):
   u=start+i
   lo=.5+rate*(u-tau)+np.min(np.array([u,1])@coeff)
   hi=.5+rate*(u+1-tau)+np.max(np.array([u+1,1])@coeff)
   centre=.32+.36*plan[0]
   if lo<=centre+.107 and hi>=centre-.107:return False
  return run(12,a,p,start,plan,lambda u:sample(12,a,p,u))
 return next(((t,k) for t in range(6,13) for k,plan in enumerate(plans(12,len(a)),1) if safe(t,plan)),None)
