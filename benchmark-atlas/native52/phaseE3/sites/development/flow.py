from common import *
import numpy as np
for s in ['41','42','43','44']:
 a=[];ix={};pairs=[];n=[]
 eyes=[read(V/e/(s+'.json')) for e in ['full','limited']]
 for pool in ['base','cross']:
  for g,ws in src(pool,s).items():
   for i,w in enumerate(ws):
    u=f'{s}-{g}-{i}';k=len(a);ix[pool,g,i]=k
    a.append([[x[0] for x in v]+[100]*(3-len(v)) for v in [w['a']]+[r[pool][u]['fit'] for r in eyes]])
    if pool=='cross':pairs.append((k,ix['base',g,w['source']]))
    elif g.endswith('1'):pairs.append((k,ix['base',g[:-1]+'0',i]))
    if pool=='base' and g.startswith('N3'):n.append((k,ix['base','N2'+g[2:],i]))
 a=np.asarray(a);p,q=np.array(pairs).T;m,l=np.array(n).T
 # First channel to reach the junction seizes the feed.
 # Third inlet diverts the feed to the near branch when it surges.
 best=(1000,)
 for t in np.arange(9,13,.1):
  for u in np.arange(7,11,.1):
   for v in np.arange(8,12,.1):
    z=(a[:,:,2]<t)|(a[:,:,0]<u)&(a[:,:,1]>v)
    score=np.sum(z[p[:18],0]!=z[q[:18],0])+np.sum(z[p[18:],0]==z[q[18:],0])+np.sum(z[:,1:]!=z[:,:1])+max(0,6-(z[m,0]!=z[l,0]).sum())
    best=min(best,(score,round(t,2),round(u,2),round(v,2)))
 print(s,best,flush=True)
