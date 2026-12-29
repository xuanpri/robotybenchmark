from search import *
from collections import Counter
sid='09';data=loadsite(sid);s=9;memo={};best=(100,)
for thresh in [10.25,10.5,10.75,9.75,11.25,11.5,9.5,11.75]:
 for lo,hi in itertools.product([2,3,4,5,2.5,3.5],[-2,-3,-4,4,5,3,2]):
  for h in [12,10]:
   for sp in [0,.25]:
    for start in [6]:
     par=[thresh,lo,-hi,sp,h,start]
     def calc(a,e):
      key=str(a),tuple(stages(s,a,e,par))
      if key not in memo:memo[key]=physics(s,a,e,par)
      return memo[key]
     sc,err=validate(sid,data,calc)
     if not sc:
      shifts=Counter(t-v[0][0] for g,ws in src('base',sid).items() if g.endswith('0') for w in ws for v in [calc(w['a'],0)] for t,b in calc(w['a'],1) if b==v[0][1])
      sc=max(0,max(shifts.values(),default=0)-11)
     if sc<best[0]:best=(sc,par,err);print(sid,best,flush=True)
     if not sc:quit()
