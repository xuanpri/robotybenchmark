from search import *
from gears import sim
data=loadsite('25');best=(1000,);memo={}
for drift in [.012,-.012,.016,-.016,.02,-.02,.024,-.024,.028,-.028,.032,-.032,.036,-.036,.04,-.04]:
 for rate in [.8,1,1.2,.6,.5,.7,1.1,1.3,1.4,1.5,1.6]:
  for z in [1,1.2,.8,.6,1.3,1.4,1.5,.5,1.6,2]:
   for d in [-3,3,2,-2,-4,4,-1,1,0]:
    p=[rate,d,z,drift]
    def calc(a,e):
     k=(str(a),e,drift,tuple(p[1:3]) if e else rate)
     if k not in memo:memo[k]=sim(25,a,e,p)
     return memo[k]
    sc,err=validate('25',data,calc)
    if sc<best[0]:best=(sc,p,err);print(best,flush=True)
    if not sc:quit()
