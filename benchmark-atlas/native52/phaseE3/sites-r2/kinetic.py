"""Hidden state evolution. No job ids, images, answer tables or access to the paired member."""
import math
from functools import lru_cache
from engine import run,sample,plans,LIMIT
def change(s,a,param):
 # Response after a measured reversal, interrupted drive, or slip. Smoothly
 # take up the phase displacement over the remaining approach to the station.
 threshold,lag,advance=param[:3]
 if s==27:
  tau=min(math.log((1-x)/.47)/(v-e) for x,v,e in a)
  d=lag if tau<threshold else -advance
  return [[1-(1-x)*math.exp(d*(v-e)),v,e] for x,v,e in a]
 if s==50:
  from collision import flight
  q=flight(a,1)
  if not q:return []
  # From the end of the latch the kinetic clock either waits, or
  # runs faster. Equal scaling preserves collision order and energy ratios.
  start=6.
  remaining=q['time']-start
  dwell=lag if q['time']<threshold else 0.
  speed=1. if dwell else remaining/(remaining-advance)
  return [start+dwell+remaining/speed,q['side'],dwell,speed]
 tau=a[0][0] if s in (6,32) else min(x[0] for x in a)
 def move(x,v,h):
  d=lag if tau<threshold else -advance
  if s==32:h-=d*.62/6
  if s==37:
   if d<0:d*=2.5/(len(a)+.5)
   gain=param[4] if len(param)>4 else 1
   return [5+(x-5+d)/gain,v*gain,h]
  return [x+d,v,h]
 return [move(*q) for q in a]
def evaluate(s,a,p,param,trace=False):
 if s==5 and not p and len(param)>3 and min(x[0] for x in a)<param[3]:
  p=True;param=[100,param[4],0]
 b=change(s,a,param) if p else a
 if s==50 and p:
  out=[];logs=[]
  if b:
   end,side=b[:2]
   for t in range(6,17):
    if t+.6<=end<=t+2:out.append([t,1+side]);logs.append([['捕获',side+1,t,t+2]])
  return (out,logs) if trace else out
 if s==27:
  out=[];logs=[]
  for t in range(6,16):
   vals=[1-(1-x)*math.exp(-(v-e)*(t+3)) for x,v,e in b]
   if abs(max(vals)-.53)<.04:
    k=1+vals.index(max(vals));out.append([t,k]);logs.append([['关闭灌溉阀',k,t,t+3]])
  return (out,logs) if trace else out
 if s==37:
  # One uninterrupted reservoir exchange before the first valve closes.
  # Integrate the initial reflux over [5,7], then redistribute the remaining flow.
  out=[];logs=[]
  for t in range(6,17):
   for k,order in enumerate(plans(s,len(a)),1):
    vol=sample(s,a,0,5);last=5;log=[]
    for j,i in enumerate(order):
     start=t+2*j;mid=start+1
     for l in order[j:]:
      if not j:vol[l]+=(sample(s,b,0,7)[l]-vol[l])+(mid-7)*b[l][1]
      else:vol[l]+=(mid-last)*b[l][1]*len(a)/(len(a)-j)
     if not .68<=vol[i]<=.905:break
     last=mid;log.append(['关阀重分流',i+1,start,start+2])
    else:out.append([t,k]);logs.append(log)
  return (out,logs) if trace else out
 @lru_cache(None)
 def get(t):
  if s==48 and len(param)>3:
   lead=param[3];d=b[0][0]-a[0][0];q=5+max(0,t-5-d) if d>=0 else t-d*min(1,(t-5)/2)
   return [.05+.85*((q+lead)/(x+lead))**1.65 for x,v,h in a]
  if s==50:return None
  if t<=5:return sample(s,a,0,t)
  if not p:return sample(s,a,0,t)
  # A hold keeps the process at its observed boundary. A recovery burst
  # advances its phase continuously over two seconds before nominal motion.
  d=b[0][0]-a[0][0]
  elapsed=max(0,t-5-d) if d>=0 else t-5-d*min(1,(t-5)/2)
  return sample(s,a,0,5+elapsed)
 out=[];logs=[]
 for t in range(6,LIMIT.get(s,16)+1):
  for k,plan in enumerate(plans(s,len(a)),1):
   log=run(s,b,p,t,plan,get,trace)
   if log:out.append([t,k]);logs.append(log)
 return (out,logs) if trace else out
