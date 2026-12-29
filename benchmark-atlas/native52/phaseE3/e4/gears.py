from engine import plans,run,sample
from functools import lru_cache
def motion(s,a,event,par,t):
 if s==6:
  threshold,lag,advance,distance=par
  d=(lag if a[0][0]<threshold else -advance) if event else 0.
  z=sample(s,a,0,5+(max(0,t-5-d) if d>=0 else (t-5)-d*min(1,(t-5)/2)))
  # With two parcels the adjacent conveyor crosses the return junction too.
  if len(a)==2:z.append(z[1]-distance)
  return z
 if len(a)==3:
  d=(2 if min(x[0] for x in a)<9 else -3) if event else 0
  return sample(s,a,0,5+(max(0,t-5-d) if d>=0 else (t-5)-d*min(1,(t-5)/2)))
 rate,delay,boost,drift=par
 dt=(t-5)*(boost if event else rate)
 phase=dt-(delay*min(1,(t-5)/2) if event else 0)
 vals=sample(s,a,0,5+phase)
 vals[1]+=drift*phase
 return vals
def sim(s,a,event,par,trace=False):
 @lru_cache(None)
 def get(t):return motion(s,a,event,par,t)
 b=a+[a[1]] if s==6 and len(a)==2 else a
 v=[];log=[]
 for t in range(6,17):
  for k,plan in enumerate(plans(s,len(a)),1):
   q=run(s,b,event,t,plan,get,trace)
   if q:v.append([t,k]);log.append(q)
 return (v,log) if trace else v
