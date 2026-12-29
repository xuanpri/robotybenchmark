"""Post-observation response of coupled machines. All phase calculations use physical inputs."""
import math
from engine import plans,run,LIMIT,sample
from functools import lru_cache
cycle={7,12,15,22,29,33,36,47,52}
def driving(s,a):
 # Estimate headway and travel time, with reflection-invariant coordinates.
 if s==36:return [(1-abs((x+5*v)%2-1),abs(v)) for x,v,h in a]
 if s==47:return [(math.sin((5-x)*v),v) for x,v,h in a]
 return [(x,v) for x,v,h in a]
def phase(s,a,p,par):
 period,bins,swing,offset,gain,coupling,relative,shift,*_=par
 v=driving(s,a)
 values=[x*gain+y*coupling for x,y in v]
 push=sum(values)/len(a)+relative*(values[0]-values[1])
 # Index a drive tooth. Disturbance slips the clutch a fraction of a revolution.
 return (math.floor(push+offset)+shift*p)%bins
def wave(s,a,par,k,t):
 period,bins,swing=par[:3];n=len(a)
 def position(j):
  # Traveling wave. One lane pitch per second on staged machinery.
  u=(t-5)/period+k/bins
  if s in (7,12):
   return .5+swing*math.cos(math.tau*(u-j/period)+j*(math.pi+math.tau*par[8]))
  if s in (22,29,33):
   speed=a[0][1] if par[8] else sum(x[1] for x in a)/n
   spacing=par[10] if speed<par[9] else par[11]
   return .5+swing*math.cos(math.tau*(u-j/period+j*spacing))
  if s==15:
   # Alternating one-way trains. The gate interlock sets the gap
   # between the clearing rear and the next arriving nose.
   release=6+k*period/bins
   if j==0:return .5+min(.06,(t-release-(par[9]-par[10]*(release-8)))*swing-.116)
   return .5+max(-.08,(t-release+.45+(j-1)*par[8])*swing+.116)
  if s==36:return .59+swing*math.cos(math.tau*(u+j*par[8]))
  if s==47:return swing*math.sin(math.tau*(u+j*par[8]))
  if s==52:
   # Finite dosing stroke followed by purge. The valve scales the delivered volume.
   return swing*max(0,math.cos(math.tau*(u+j*par[8]+(par[10]*(a[j][1]-.053) if len(par)>10 else 0))))**(par[9] if len(par)>9 else 2)
 values=[position(i) for i in range(n)]
 # Continuous clutch engagement until the first admissible sampling instant.
 t0=7 if s in (36,47) else 8 if s==52 else 6
 if t>=t0:return values
 if s==36:initial=[-1.82+4.82*x for x,v in driving(s,a)]
 elif s==52:initial=[max(0,min(1,(5-x)*3*v)) for x,v,h in a]
 else:initial=sample(s,a,0,5)
 f=max(0,(t-5)/(t0-5))
 return [x+(y-x)*f for x,y in zip(initial,values)]
def simulate(s,a,par,k,trace=False):
 @lru_cache(None)
 def get(t):return wave(s,a,par,k,t)
 out=[];logs=[]
 for t in range(7 if s==36 else 6,16 if s==36 else LIMIT.get(s,16)+1):
  for b,plan in enumerate(plans(s,len(a)) if s!=36 else [(0,),(1,)],1):
   if s==36:
    c=[-.133,1.313][b-1]
    # Include every turning point in the closed transit interval.
    per,bins=par[:2]
    def safe(i):
     r=(t-5)/per+k/bins+i*par[8]
     z=[get(t)[i],get(t+4)[i]]+[.59+par[2]*(-1)**j for j in range(math.ceil(2*r),math.floor(2*(r+4/per))+1)]
     return min(z)>c+.8 or max(z)<c-.8
    log=[['推车通过',b,t,t+4]] if all(safe(i) for i in range(len(a))) else None
   elif s==52:
    q=get(t+2).copy();j,h=plan;q[j]*=(.42 if h==0 else 1.65)
    log=[['开阀接样',j+1,t,t+2]] if q[j]>0 and .54<=sum(q)<=1.64 and abs(sum(x*z[2] for x,z in zip(q,a))/sum(q)-.5)<=.135 else None
   else:log=run(s,a,0,t,plan,get,trace)
   if log:out.append([t,b]);logs.append(log)
 return (out,logs) if trace else out
