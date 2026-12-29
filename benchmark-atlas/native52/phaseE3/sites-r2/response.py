"""Queue release and remaining travel after the last sighting."""
import math
from engine import run,plans,LIMIT,sample
from functools import lru_cache
queues={8,9,11,13,14,16,18,19,20,21,24,39}
def stages(s,a,event,param):
 threshold,lag,advance,spread,hold=param[:5]
 first=min(x[0] for x in a)
 delay=(lag if first<threshold else -advance) if event else 0.
 if len(param)>5 and first<param[5]:return [delay]*len(a)
 return [delay+(hold if x-first>spread else 0) for x,v,h in a]
def queue(s,a,event,param):
 offsets=stages(s,a,event,param)
 b=[[x+d,v,h] for (x,v,h),d in zip(a,offsets)]
 def get(t):
  z=[]
  for i,d in enumerate(offsets):
   elapsed=max(0,t-5-d) if d>=0 else t-5-d*min(1,(t-5)/2)
   z.append(sample(s,a,0,5+elapsed)[i])
  return z
 return b,get
def execute(s,a,event,param,trace=False):
 b,f=queue(s,a,event,param)
 get=lru_cache(None)(f)
 out=[];logs=[]
 for t in range(6,LIMIT.get(s,16)+1):
  for k,plan in enumerate(plans(s,len(a)),1):
   log=run(s,b,event,t,plan,get,trace)
   if log:out.append([t,k]);logs.append(log)
 return (out,logs) if trace else out
