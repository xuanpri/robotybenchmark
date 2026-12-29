from search import *
from cycle import simulate,phase
def searchcycle(sid):
 s=int(sid);data=loadsite(sid);memo={};best=(10000,)
 if s==47:pars=([period,bins,amp,*P[sid][3:7],shift,spacing] for period,bins in [(11,22),(13,26),(16,32),(18,36),(20,40),(22,44),(14,28)] for amp in [1,.97,.91] for spacing in [.333333,.23,.29,.37,.4,.18,.1] for shift in [7,5,9,11,13,15,17])
 if s==15:pars=([6,6,rate,*P[sid][3:7],shift,.5,window,spacing] for rate in [.02,.04,.06,.09] for window in [3.5,3.25,3.75,3.1] for spacing in [.1,.2,.25,.3,.4,.5] for shift in [2,3,4])
 if s==52:pars=([10,10,amp,*P[sid][3:7],shift,spacing,ex,coef] for amp in [.48,.55,.62,.7,.8] for spacing in [.03,.05,.07,.09,.11,.13] for shift in [5,4,6] for ex in [4,6,8,10] for coef in [10,20,30,40,-10,-20,-30,-40])
 for p in pars:
  def calc(a,event):
   k=phase(s,a,event,p)
   key=(tuple(p[:3]+p[8:]),k,len(a) if s!=52 else str(a))
   if key not in memo:memo[key]=simulate(s,a,p,k)
   return memo[key]
  sc,err=validate(sid,data,calc)
  if sc<best[0]:best=(sc,p,err);print(sid,best,flush=True)
  if not sc:break
searchcycle(sys.argv[1])
