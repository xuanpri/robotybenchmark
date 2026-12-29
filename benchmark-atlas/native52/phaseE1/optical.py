"""Inversion of periodic mechanisms and occlusion-resistant RGB estimators."""
import numpy as np
from scipy.optimize import least_squares
from physics import flight
def arc(x,y):
 # asin returns the principal branch. Enumerate the other possible arm angles.
 import itertools
 obs=np.arcsin(np.sin(3.2*y))/3.2
 candidates=np.array(list(itertools.product(*[(u,-np.pi/3.2-u) for u in obs])))
 v,b=np.polyfit(x,candidates.T,1);v=np.clip(v,.058,.09)
 b=np.mean(candidates-v[:,None]*x,1)
 loss=np.mean((candidates-v[:,None]*x-b[:,None])**2,1)
 k=loss.argmin()
 return [(.5-b[k])/v[k],v[k],.5],np.sqrt(loss[k])
def angular_height(charts,f,phase,rate,p,x,n):
 # Detect the pixels displaced vertically by the riding figures, excluding
 # the central hub. Calibrate against the actual viewpoint at each angle.
 best=[];tables=[c for c in charts if c.kind=='height']
 ids=tables[0].idx
 for c in tables[1:]:ids=np.intersect1d(ids,c.idx)
 levels=np.array([np.sin(c.h*6) for c in tables]);order=levels.argsort()
 for i in range(n):
  h=np.linspace(.1,.9,801);loss=np.zeros(len(h))
  for j,t in enumerate(x):
   if j==2 and i==0 and p:continue
   u=(t-phase)*rate
   u=(u+.18)%1-1.18
   if u<tables[0].l:u+=1
   if u>-.18:continue
   ang=2*np.pi*(u+[0,-1/3,1/3][i])
   # Camera on the centre line, pitched downwards.
   px=256+132*np.sin(ang);py=168+85*np.cos(ang)
   use=ids[((ids%512-px)/88)**2+((ids//512-py)/110)**2<1]
   if len(use)<12:continue
   def at(c):
    k=int(np.clip(round((u-c.l)/c.step),0,len(c.arr)-1))
    return c.arr[k,np.searchsorted(c.idx,use)].astype('f')
   a=np.array([at(c) for c in tables])[order]
   error=np.minimum(abs(a-f[j,use]),38).mean((1,2))
   loss+=np.interp(np.sin(h*6+j*.62),levels[order],error)
  best.append(h[loss.argmin()])
 return best
def robust(s,a,p,decide,ans):
 # Extrapolate a one-bin measurement uncertainty to the baking threshold.
 if s==1 and ans:
  t,k=ans
  q=np.array(a)
  v=q[k-1,1];time=t+3+max(0,12-q[k-1,0])*.35
  if abs(1-np.exp(-v*time)-.45)<.0002:
   q[:,1]-=.00025/6
   later=decide(s,q.tolist(),p)
   if later and later[0]==t+1 and later[1]==k:return later
 return ans

def crossing(a,p,clock,decide):
 # Propagate half a calibration cell over the actual four observations, as in D.
 from physics import run,plans,sample
 x=clock(12,p)[:4];pinv=np.linalg.pinv(np.c_[x,np.ones(4)])
 def margin(t):return .00025*np.abs(np.array([t,1])@pinv).sum()
 for t in range(6,13):
  for k,plan in enumerate(plans(12,len(a)),1):
   if not run(12,a,p,t,plan,lambda u:sample(12,a,p,u)):continue
   c=.32+.36*plan[0]
   if all(.5+r*(t+i-tau)-margin(t+i)>c+.107 or .5+r*(t+i+1-tau)+margin(t+i+1)<c-.107 for i,(tau,r,h) in enumerate(a)):return t,k
 return decide(12,a,p)
def wave(y):
 # A bypass can flip an isolated block at seconds two and three.
 # Compare all interval slopes and retain the largest consistent set.
 x=np.arange(4.)
 cand=[]
 for i in range(3):
  for j in range(i+1,4):
   v=(y[j]-y[i])/(j-i)
   if not .045<v<.08:continue
   m=y[i]-v*i
   e=abs(y-m-v*x)
   cand.append((np.minimum(e,.007).sum()+.002*(i>=2),m,v))
 if not cand:return None
 _,m,v=min(cand)
 keep=abs(y-m-v*x)<.006
 v,m=np.polyfit(x[keep],y[keep],1)
 return [(.78-m)/v,v,.5],0

def consensus(x,y,tol=.004):
 # Select a consistent drift interval when perspective overlap has caused a track switch.
 candidates=[]
 for i in range(3):
  for j in range(i+1,4):
   v=(y[j]-y[i])/(x[j]-x[i])
   if not .035<v<.071:continue
   err=abs(y-y[i]-(x-x[i])*v)
   candidates.append((np.minimum(err,tol).sum(),i,j))
 if not candidates:return None
 loss,i,j=min(candidates)
 v=(y[j]-y[i])/(x[j]-x[i])
 keep=abs(y-y[i]-(x-x[i])*v)<tol
 v,m=np.polyfit(x[keep],y[keep],1)
 return [(.78-m)/v,v,.5],loss

def drift(s,c,cost,mode,frames,x):
 # Compare the likelihood of complete monotone tracks, accounting for the
 # isolated bypass block whose pose no longer depends on the incoming wave.
 import json
 if s==46:
  from scale import mapping
  ix,cols,bank,(l,r)=mapping('fine/463pulse',c)
  y=frames[2:,ix].reshape(2,-1).astype('f')
  if len(ix)>1400:
   cols=cols[::3];y=frames[2:,ix[::3]].reshape(2,-1).astype('f')
  alt=bank[::4,cols].reshape(len(bank[::4]),-1).astype('f')
  d=np.maximum(0,(y*y).sum(1)[:,None]+(alt*alt).sum(1)-2*y@alt.T)/y.shape[1]
  if mode:
   cost=cost.copy()
   for j in range(2):cost[j+2]=np.interp(c.l+np.arange(cost.shape[1])*c.step,np.linspace(l,r,d.shape[1]),d[j])
 rates=np.linspace(.05,.073,47) if s==46 else np.linspace(.04,.066,53)
 tau=np.arange(4,23,.025)
 u=.78+rates[:,None,None]*(x-tau[:,None])
 loss=0
 for j in range(4):
  loss=loss+np.interp((u[:,:,j]-c.l)/c.step,np.arange(cost.shape[1]),cost[j])
 a,b=np.unravel_index(loss.argmin(),loss.shape)
 return [tau[b],rates[a],c.h],loss[a,b]

def collection(a,p,nominal):
 # Extrapolate half a coarse optical cell on both sides of the arrival
 # estimate. Prefer a schedule feasible at both limits when one exists.
 from physics import plans,run,sample
 proj=np.linalg.pinv(np.c_[[0,1,3],np.ones(3)])
 variants=[]
 for sign in (-1,1):
  variants.append([[t+sign*.00005*np.abs(np.array([t,1])@proj).sum()/v,v,h] for t,v,h in a])
 for start in range(6,17):
  for k,plan in enumerate(plans(49,len(a)),1):
   if all(run(49,b,p,start,plan,lambda u:sample(49,b,p,u)) for b in [a]+variants):
    return start,k
 return nominal

def safe_window(s,a,p,nominal,times):
 # Propagate RGB measurement uncertainty through the line fit. Test the
 # dangerous end of the interval for smoke arrival and both ends for laundry.
 from physics import plans,run,sample
 proj=np.linalg.pinv(np.c_[times,np.ones(len(times))])
 worlds=[a]
 for sign in ((-1,1) if s==38 else (-1,)):
  world=[]
  for t,v,h in a:
   margin=.0005*np.linalg.norm(np.array([t,1])@proj,ord=1)/v
   if s==38:
    # Limit the uncertainty allowance to one projected measurement at the
    # end of the typical ten-second forecast horizon.
    margin=min(margin,.0005*np.linalg.norm(np.array([10,1])@proj)/v)
   world.append([t+sign*margin,v,h])
  worlds.append(world)
 for start in range(6,17):
  for k,plan in enumerate(plans(s,len(a)),1):
   if all(run(s,b,p,start,plan,lambda u:sample(s,b,p,u)) for b in worlds):
    return start,k
 return nominal
