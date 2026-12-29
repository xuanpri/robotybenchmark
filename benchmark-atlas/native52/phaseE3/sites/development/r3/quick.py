from search import *
from collections import Counter
def work(sid):
 s=int(sid);data=loadsite(sid);memo={};best=(1e5,);p=P[sid]
 def args():
  if s in (41,44):
   for t in [p[0],12,11,10,9,13]:
    for u in range(70,140,2):
     for v in range(70,150,2):yield [t,u/10,v/10,.12]
  elif s==5:
   for t in range(8,16):
    for d in [1,-1,2,-2,0]:
     for a in [4,5,3,2]:
      for b in [4,3,2,5]:yield [12,a,b,t,d]
  else:
   for h in [12,10,8,6,5,4]:
    for sp in [0,.25,.5,.75,1,1.25,1.5,2,2.5,3,3.5,4,5]:
     for t in dict.fromkeys([p[0],10,11,12,9,8,13,14]):
      for lag,adv in dict.fromkeys([tuple(p[1:3]),(3,3),(2,2),(4,4),(3,2),(2,3),(4,3),(3,4)]):yield [t,lag,adv,sp,h]
 for par in args():
  def calc(a,e):
   if s in (41,44):k=tuple(trajectory(s,a,e,par)(8))
   elif s==5:k=(par[1] if min(x[0] for x in a)<par[0] else -par[2]) if e else par[4] if min(x[0] for x in a)<par[3] else 0
   else:k=tuple(stages(s,a,e,par))
   key=str(a),k
   if key not in memo:memo[key]=physics(s,a,e,par)
   return memo[key]
  sc,err=validate(sid,data,calc)
  if s==18 and not sc:
   shifts=Counter(t-v[0][0] for g,ws in src('base',sid).items() if g.endswith('0') for w in ws for v in [calc(w['a'],0)] for t,b in calc(w['a'],1) if b==v[0][1])
   sc=max(0,max(shifts.values(),default=0)-12)
  if sc<best[0]:best=(sc,par,err);print(sid,best,flush=True)
  if not sc:break
work(sys.argv[1])
