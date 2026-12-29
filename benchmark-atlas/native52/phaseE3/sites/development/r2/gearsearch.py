from search import *
from gears import sim
for sid in sys.argv[1:]:
 s=int(sid);data=loadsite(sid);best=(10000,)
 if s==6:pars=([9,2,2,k/100] for k in range(32,60))
 else:pars=([r/100,d/10,z/100] for r in range(42,100,2) for z in range(44,166,4) for d in range(-45,46,5))
 memo={}
 for p in pars:
  def calc(a,event):
   key=str((a,event,p if s==6 else p[1:] if event else p[0]))
   if key not in memo:memo[key]=sim(s,a,event,p)
   return memo[key]
  score,err=validate(sid,data,calc);best=min(best,(score,p,err))
  if not score:break
 print(sid,best,flush=True)
