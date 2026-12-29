from common import *
from cycle import *
import numpy as np
def candidate(s,t,b,r,delta):
 par=[t,b,r,0,0,0,0,0,delta]
 matrix=[]
 for n in (2,3):
  v=[simulate(s,[[9,.07,.5]]*n,par,k) for k in range(b)]
  if sum(bool(q) for q in v)<.8*b:return
  matrix.append([set(map(tuple,w)) for w in v])
 shifts=[j for j in range(1,b) if all(not l[k]&l[(k+j)%b] for l in matrix for k in range(b))]
 if not shifts:return
 return len(set(tuple(sorted(x)) for l in matrix for x in l)),sum(len(v) for l in matrix for v in l)/b/2,par,shifts
for s in [15]:
 arr=[]
 for t in ({36:[10,11,12,13,14,15],47:[8,9,10,11,12]}.get(s,range(10,25))):
  for b in [t,t*2]:
   for r in ({36:[1.8,2.3],47:[.9,1]}.get(s,[.15,.18,.2,.23,.27,.31,.35,.4,.45,.49])):
    for d in ({36:[.02,.05,.08],47:[1/3],7:[.02,.04,.06,.1]}.get(s,[0,.01,.03,-.04,-.07,-.1])):
     v=candidate(s,t,b,r,d)
     if v:arr.append(v)
 print(s,sorted([q for q in arr if q[0]>=12],key=lambda v:(v[1],-v[0]))[:6],flush=True)
