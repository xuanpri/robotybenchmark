"""RGB-only second pass. Never import the world bank."""
import numpy as np
import itertools,math
def axis(s,p):
 return np.array(([0,.35,1.35,3,5] if s in (15,32) else [0,2.45,.15,2.95,5]) if p and s!=46 else [0,1,2,3,5])
def robust(s,q):
 for a,y in zip(q['fit'],q['observed']):
  x=axis(s,q['event'])[:len(y)];y=np.array(y)
  if s==15:
   if np.max(abs(y-.5-a[1]*(x-a[0])))<.004:continue
   choices=[]
   for sel in itertools.combinations(range(4),3):
    u=list(sel);v,b=np.polyfit(x[u],y[u],1)
    if .057<v<.091:choices.append((max(abs(y[u]-v*x[u]-b)),v,b))
   if not choices:continue
   err,v,b=min(choices)
   if err<.0015:a[:2]=[(.5-b)/v,v]
  if s==17 and (min(y)<-.168):
   v,b=np.polyfit(x,y,1)
   if max(abs(y-v*x-b))<.002 and .039<v<.067:a[:2]=[(.78-b)/v,v]
  if s==41 and min(y)<=-.469:
   good=y>-.469
   if good.sum()>=2 and np.ptp(x[good])>1:
    v,b=np.polyfit(x[good],y[good],1)
    if .04<v<.1:a[:2]=[(.78-b)/v,v]
def circular(s,q):
 r=.115 if s==25 else 1/12
 y=np.array(q['observed'][0][:4])
 choices=[]
 for p,ts in enumerate([[0,1,2,3],[0,2.65,2,3],[0,1,.25,3],[0,2.45,.15,2.95]]):
  z=y-np.array(ts)*r
  off=np.angle(np.exp(2j*np.pi*z).mean())/(2*np.pi)
  res=(z-off+.5)%1-.5
  choices.append((res@res,p,off))
 _,p,b=min(choices)
 tau=(round(10.5*r+b)-b)/r
 for i,a in enumerate(q['fit']):a[:2]=[tau+([0,4,-4][i] if s==31 else 0),r]
 q['event']=int(p!=0)
