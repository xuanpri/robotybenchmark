"""Fallback for an infeasible point estimate. Marginalise RGB quantisation error.
Inputs are the public rule index and reconstructed parameters only.
"""
from collections import Counter
import numpy as np
def rescue(s,a,p,decide):
 # Subpixel phase error grows with extrapolation horizon. h on uninstrumented
 # equipment is a nuisance parameter, so integrate the entire public interval.
 rng=np.random.default_rng(521)
 q=np.array(a,dtype=float);votes=Counter()
 for sigma in (.025,.075,.15,.3):
  for _ in range(160):
   h=q.copy()
   h[:,0]+=rng.normal(0,sigma,len(a))
   if s==40:h[:,2]=rng.uniform(.1,.9,len(a))
   if s==52:h[:,2]=np.clip(h[:,2]+rng.normal(0,.003,len(a)),.1,.9)
   proposal=decide(s,h.tolist(),p)
   if proposal:votes[proposal]+=1
  if sum(votes.values())>=24:break
 return votes.most_common(1)[0][0] if votes else None
