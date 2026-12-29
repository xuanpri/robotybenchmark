from search import *
from cycle import phase,simulate
s=int(sys.argv[1]);sid=str(s);data=loadsite(sid);memo={};best=(1e6,)
p=P[sid]
def candidates():
 if s==41:
  for axis in range(1):
   for l in range(30,180,2):
    for r in range(50,190,2):yield p+[l/10,r/10,axis]
 if s==22:
  for th in range(55,91):
   for which in [0,1]:
    for gap in [-.1,-.09,-.11,-.08,.04,.05,.06,.07]:
     for other in [.04,.05,.06,.07,-.09,-.1,-.11]:yield p[:8]+[which,th/1000,other,gap]
for par in candidates():
 def calc(a,e):
  if s==41:key=str(a),tuple(trajectory(s,a,e,par)(8))
  else:key=len(a),phase(s,a,e,par),par[10] if (a[0][1] if par[8] else sum(x[1] for x in a)/len(a))<par[9] else par[11]
  if key not in memo:memo[key]=physics(s,a,e,par)
  return memo[key]
 sc,err=validate(sid,data,calc)
 if sc<best[0]:best=(sc,par,err);print(sid,best,flush=True)
 if not sc:break
