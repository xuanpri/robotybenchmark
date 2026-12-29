from vision import predict as initial,clock,decide,plans,run,catalog,load
from special import carousel
import json,numpy as np
from adapt import recover,coaster
from motion import refine
from uncertainty import rescue
equipment=json.load(open('public-equipment.json'))
def predict(prompt,frames):
 s=catalog[prompt][0]
 r=initial(prompt,frames)
 a,p,n=r['fit'],r['mode'],r['n']
 if s==50:
  import special,sphere
  from fusion import infer
  previous=special.track_balls
  special.track_balls=sphere.track
  try:soft,mode=special.balls(n,frames,r["observed"])
  finally:special.track_balls=previous
  estimate=infer(a,soft,p) if mode==p else None
  if estimate:r["exit"]=estimate
 h=equipment.get(f'{s:02}')
 if h:
  for i,q in enumerate(a):q[2]=h[i]
 a,p,obs=refine(s,frames,a,p,np.array(r['observed']),clock,load)
 if s==32:a,p=recover(s,n,frames,obs,a,p,clock,carousel)
 if s==32:
  from motion import horse
  a=horse(frames,a,p,clock(s,p))
 if s==48:a,p,v=coaster(obs,clock,n,run,plans)
 else:v=decide(s,a,p)
 if s==12:
  from motion import safe_crossing
  from physics import sample
  v=safe_crossing(a,p,clock,run,plans,sample) or v
 if s==50 and estimate:
  v=next(((t,estimate['side']+1) for t in range(6,17) if t+.6<=estimate['time']<=t+2),None)
 if not v and s in (40,44,52):v=rescue(s,a,p,decide)
 return dict(exit=r.get("exit"),n=n,mode=p,fit=a,observed=obs.tolist(),start=v[0] if v else None,pick=v[1] if v else None)
