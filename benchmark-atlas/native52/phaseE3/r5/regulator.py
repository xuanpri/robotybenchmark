"""Post-observation timing of the shared supply, drive or manifold."""
from kinetic import evaluate,sample,change,math
controlled={3,5,17,27,31,37,38,48,49}
def measure(s,a,kind):
 eta=[x for x,v,h in a] if s!=27 else [math.log((1-x)/.47)/(v-e) for x,v,e in a]
 return [min(eta),max(eta),sum(eta)/len(a),max(eta)-min(eta),eta[0],eta[1],eta[0]-eta[1]][kind]
def delay(s,a,p,par):
 kind,threshold,slow,fast=par[4*p:4*p+4]
 return slow if measure(s,a,kind)<threshold else fast
def manifold(a,mode):
 # Pair of valves shares a distributor. Reversing it exchanges the two pulse slots.
 reverse,lag=mode
 return [[a[1-i][0]+lag if reverse else x+lag,v,h] for i,(x,v,h) in enumerate(a)]
def control(s,a,p,par,trace=False):
 d=delay(s,a,p,par)
 if s==49:
  if len(a)==3:return evaluate(s,a,p,par[8:11],trace)
  return evaluate(s,manifold(a,d),0,[],trace)
 return evaluate(s,a,1,[math.inf,d,0]+par[8:],trace)
def track(s,a,p,par):
 d=delay(s,a,p,par)
 if s==49:
  b=manifold(a,d) if len(a)==2 else change(s,a,par[8:11]) if p else a
  # Each outlet ramps continuously to its new phase before discharge.
  return lambda t:[x+(y-x)*min(1,max(0,(t-5)/2)) for x,y in zip(sample(s,a,0,t),sample(s,b,0,t))]
 if s==37:
  b=change(s,a,[math.inf,d,0])
  return lambda t:sample(s,b,0,t) if t>=7 else [x+(y-x)*(t-5)/2 for x,y in zip(sample(s,a,0,5),sample(s,b,0,7))]
 def get(t):
  u=5+max(0,t-5-d*min(1,(t-5)/2))
  if s==27:return [1-(1-x)*math.exp(-(v-e)*u) for x,v,e in a]
  if s==48:
   lead=par[8] if len(par)>8 else 0
   return [.05+.85*((u+lead)/(x+lead))**1.65 for x,v,h in a]
  return sample(s,a,0,u)
 return get
