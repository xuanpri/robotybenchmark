"""Site physics. No access to job identifiers, images or labels."""
from regulator import controlled,control,track,delay
from response import queues,queue,execute
from gears import motion,sim
from cycle import cycle,phase,simulate,wave
from kinetic import evaluate,change,plans,LIMIT,sample,run,math
from functools import lru_cache
def flow(a,event,param,t):
 # Pressure front to a branch point. A secondary inlet can trip the diverter.
 # Reversal latches the opposite duct. The trunk has a separate decay rate.
 trip,left,right,marker=param[:4]
 diverted=(len(a)>2 and a[2][0]+marker/a[2][1]<trip) or (a[0][0]<left and a[1][0]>right)
 if len(a)==2 and len(param)>4:
  x=a[0][0];diverted=param[4]<x<param[5] or x<left
 if event:diverted=not diverted
 z=[]
 for i,(tau,v,h) in enumerate(a):
  start=.78+v*(5-tau)
  rate=min(.035,(.81-start)/9) if i==2 else (.62 if i==int(not diverted) else min(.021,(.78-start)/8))
  if i==0 and not diverted:rate=(.78-start)/(3.15+.072*(tau-5))
  z.append(start+rate*(t-5))
 return z
def trajectory(s,a,event,param):
 if isinstance(param,dict):param=param[str(len(a))]
 if s in controlled:return track(s,a,event,param)
 if s in queues:return queue(s,a,event,param)[1]
 if s in (6,25):return lambda t:motion(s,a,event,param,t)
 if s==5 and not event and min(x[0] for x in a)<param[3]:event=True;param=[100,param[4],0]
 if s in cycle:return lambda t:wave(s,a,param,phase(s,a,event,param),t)
 if s in (41,42,43,44):return lambda t:flow(a,event,param,t)
 b=change(s,a,param) if event else a
 if s==50:
  from collision import flight
  q=flight(a,int(event))
  if not q:return lambda t:[]
  # Residual free-flight phase and exit side, accounting for dwell.
  return lambda t:[q['time']-(6+max(0,t-6-b[2])*b[3] if event else t),q['side']]
 if s==27:
  d=math.log((1-b[0][0])/(1-a[0][0]))/(a[0][1]-a[0][2])
  return lambda t:[1-(1-x)*math.exp(-(v-e)*(5+max(0,t-5-d*min(1,(t-5)/2)))) for x,v,e in a]
 if s==37:
  def reservoirs(t):
   if t>=7:return sample(37,b,0,t)
   return [x+(y-x)*(t-5)/2 for x,y in zip(sample(37,a,0,5),sample(37,b,0,7))]
  return reservoirs
 if s==34:
  start=5/a[0][0]
  return lambda t:[start+(t-5)*(1-start)/(b[0][0]-5)]
 d=b[0][0]-a[0][0]
 def get(t):
  elapsed=max(0,t-5-d) if d>=0 else t-5-d*min(1,(t-5)/2)
  return sample(s,a,0,5+elapsed)
 return get
def physics(s,a,event,param,trace=False):
 if isinstance(param,dict):param=param[str(len(a))]
 if s in controlled:return control(s,a,event,param,trace)
 if s in queues:return execute(s,a,event,param,trace)
 if s in (6,25):return sim(s,a,event,param,trace)
 if s in cycle:return simulate(s,a,param,phase(s,a,event,param),trace)
 if s not in (41,42,43,44):return evaluate(s,a,event,param,trace)
 get=lru_cache(None)(trajectory(s,a,event,param))
 out=[];logs=[]
 for t in range(6,LIMIT.get(s,16)+1):
  for k,plan in enumerate(plans(s,len(a)),1):
   log=run(s,a,event,t,plan,get,trace)
   if log:out.append([t,k]);logs.append(log)
 return (out,logs) if trace else out
def predict(s,fit,event,param,stock):
 if s==49 and not event and (len(fit)==3 or delay(s,fit,event,param)==[False,0]):return stock
 if not event and s not in controlled and s not in queues and s not in cycle and s not in (5,6,25,41,42,43,44):return stock
 if s==27:fit=[[x,v,0] for x,v,h in fit]
 v=physics(s,fit,event,param)
 if v:return v[0]
 # Marginal fits occasionally have no legal continuation. Sample the
 # uncertainty of the measured arrival, without changing success thresholds.
 from collections import Counter
 from itertools import product
 for r in [.02,.04,.08,.16]:
  votes=Counter()
  for offsets in product([-r,0,r],repeat=len(fit)):
   q=physics(s,[[x+d,v,h] for (x,v,h),d in zip(fit,offsets)],event,param)
   if q:votes[tuple(q[0])]+=1
  if votes:return list(votes.most_common(1)[0][0])
 return [None,None]
