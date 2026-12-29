from search import *
def search(sid):
 data=loadsite(sid);s=int(sid);memo={};best=(1000,)
 p=P[sid]
 if s in [31,35]:pars=([t,d,e] for t in range(7,17) for d in [2,3,4,5,1.5,2.5,3.5] for e in [2,3,4,5,1.5,2.5,3.5])
 if s==39:pars=([t,d,e,sp,h,6] for t in [10,11,12,9] for d in [4,5,3.5] for e in [4,5,3.5] for sp in [0,.5,1,1.5,2,3,4] for h in range(4,13))
 if s==5:pars=([12,5,4,t,d] for t in range(9,16) for d in [-1,1,2,-2,.75,-.75,.5,-.5])
 for p in pars:
  def calc(a,event):
   key=(str(a),event,tuple(stages(s,a,event,p)) if s==39 else (p[1] if min(x[0] for x in a)<p[0] else -p[2]) if event else p[-1] if s==5 and min(x[0] for x in a)<p[3] else 0)
   if key not in memo:
    memo[key]=execute(s,a,event,p) if s==39 else physics(s,a,event,p)
   return memo[key]
  sc,err=validate(sid,data,calc);best=min(best,(sc,p,err))
  if not sc:break
 print(sid,best,flush=True)
search(sys.argv[1])
