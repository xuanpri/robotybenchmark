import numpy as np
from functools import lru_cache
@lru_cache(None)
def calibration():
 with np.load('ramp.npz') as b:return b['idx'],b['x'].astype('f')
def correction(r,f,decide):
 idx,bank=calibration()
 vals=[]
 for j in [2,3]:
  im=f[j,idx].astype('f')
  err=np.minimum(36,abs(bank-im)).sum((1,2))
  if np.ptp(err)<.12*max(1,err.max()) or err.argmin() in [0,len(err)-1]:return r
  k=err.argmin();a=im-bank[k];d=bank[k+1]-bank[k-1];w=1/(1+(a/22)**2)
  vals.append(.1+.001*(k+np.clip(2*(w*a*d).sum()/max(1,(w*d*d).sum()),-.5,.5)))
 x,y=vals
 if not .045<y-x<.16:return r
 z=max(0,r['observed'][0][0])
 v,b=np.polyfit([0,2,3],[z,x,y],1)
 a=r['fit']
 if len(f)==5 and len(a)>0 and __import__("pathlib").Path("banks").exists():
  from vision import load
  for c in load(34,len(a))[0]:
   if c.kind=="h":
    delta=abs(c.pics-f[0,c.idx].ravel().astype("f"))
    a[c.i][2]=float(c.l+c.step*np.minimum(delta,20).sum(1).argmin())
 for q in a:q[0]=(1-b)/v
 pick=decide(34,a,1)
 return dict(r,fit=a,mode=1,ramp=vals,start=pick and pick[0],pick=pick and pick[1])
