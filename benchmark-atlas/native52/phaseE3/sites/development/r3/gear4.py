from search import *
from gears import sim
data=loadsite('25');best=(1000,);memo={}
for drift in [-.011,-.013,-.014,-.015,-.017,.011,.013,.014,.015,.017]:
 for rate in [1.2,1.3,1.1,1.25,1.35,1.15,1.4]:
  for z in [1.2,1.1,1.25,1.3,1.4,.8,1.6]:
   for d in [-3,3,2,-2,-4,4,-1,1,0]:
    p=[rate,d,z,drift]
    def calc(a,e):
     k=(str(a),e,drift,tuple(p[1:3]) if e else rate)
     if k not in memo:memo[k]=sim(25,a,e,p)
     return memo[k]
    sc,err=validate('25',data,calc)
    if sc<best[0]:best=(sc,p,err);print(best,flush=True)
    if not sc:quit()
