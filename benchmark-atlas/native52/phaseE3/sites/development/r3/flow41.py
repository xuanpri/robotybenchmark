from search import *
sid='41';data=loadsite(sid);memo={};best=(100,)
for left in [8.4,8.6,9,9.5,10,11,12,13,14,15,16,17]:
 for right in [10,11,12,13,14,15,16,17,18,9]:
  for trip in [12,13,14,15,16,17,18,19,20,11]:
   for marker in [0,.05,.1,.15,.2,.25,.3]:
    par=[trip,left,right,marker]
    def calc(a,e):
     key=str(a),tuple(trajectory(41,a,e,par)(8))
     if key not in memo:memo[key]=physics(41,a,e,par)
     return memo[key]
    sc,err=validate(sid,data,calc)
    if sc<best[0]:best=(sc,par,err);print(sid,best,flush=True)
    if not sc:quit()
