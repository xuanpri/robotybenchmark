"""Counterfactual nuisance-variable tests at fixed RGB-generating inputs."""
from audit import *
def check():
 out=[]
 for s in [4,5,9,11,13,14,18,19,38,40]:
  sid=f'{s:02}'
  for where in ['worlds','phaseD/worlds']:
   for g,ws in read(f'{where}/{sid}.json').items():
    for w in ws:
     # These sites' render tracks depend on u, t, p only. Hold all three fixed.
     feasible=[];corners=[]
     for h in itertools.product([.101,.899],repeat=len(w['a'])):
      b=[[x,v,y] for (x,v,_),y in zip(w['a'],h)]
      opts_=evaluate(s,b,w['p'])
      corners.append([h,opts_])
      if opts_:feasible.append(set((t,k) for t,k in opts_ if t==opts_[0][0]))
     out.append(dict(pool=where,id=f"{sid}-{g}-{w['index']}",ambiguous=bool(feasible and not set.intersection(*feasible)),infeasible=len(corners)-len(feasible),changed=any(z!=w['valid'] for h,z in corners),corners=corners))
 table(D/'sensitivity.csv',out)
 for where in ['worlds','phaseD/worlds']:
  for k in ['ambiguous','infeasible','changed']:print(where,k,Counter(x['id'][:2] for x in out if x['pool']==where and x[k]))
if __name__=='__main__':check()
