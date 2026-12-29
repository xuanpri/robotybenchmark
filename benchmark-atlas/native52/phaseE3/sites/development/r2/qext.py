from search import *
for sid in ['18','39']:
 data=loadsite(sid);s=int(sid)
 for cutoff in [6,6.25,6.5,7,7.5]:
  memo={};best=(1000,)
  for h in [5,7,9,12]:
   for sp in [4,3,2,1.5,1,.5,0]:
    param=P[sid][:3]+[sp,h,cutoff]
    def calc(a,p):
     k=str((a,p,stages(s,a,p,param)))
     if k not in memo:memo[k]=execute(s,a,p,param)
     return memo[k]
    sc,err=validate(sid,data,calc);best=min(best,(sc,param,err))
  print(sid,best)
  if not best[0]:break
