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
 best=(100,)
 for constant in [-.06,0,.06,.12]:
  # estimate time to a physical marker upstream of the crossing
  z0=[]
  for pool in ('base','cross'):
   for g,ws in src(pool,s).items():
    for i,w in enumerate(ws):
     u0=f'{s}-{g}-{i}'
     z0.append([[x[0]+constant/x[1] for x in vv]+[100]*(3-len(vv)) for vv in [w['a']]+[r[pool][u0]['fit'] for r in eyes]])
  x=np.array(z0)
  for b in np.arange(7.5,11.51,.1):
   for t in np.arange(9,13,.05):
    u=np.arange(6,10.8,.05)
    z=(x[None,:,:,2]<t)|((a[None,:,:,0]<u[:,None,None])&(a[None,:,:,1]>b))
    score=(z[:,p[:18],0]!=z[:,q[:18],0]).sum(1)+(z[:,p[18:],0]==z[:,q[18:],0]).sum(1)+(z[:,:,1:]!=z[:,:,:1]).sum((1,2))+np.maximum(0,6-(z[:,m,0]!=z[:,l,0]).sum(1))
    if score.min()>best[0]:continue
    dist=np.minimum(np.abs(x[:,:,2]-t).min(),np.minimum(np.abs(a[:,:,1]-b).min(),np.abs(a[:,:,0]-u[:,None,None]).min((1,2))))
    k=np.argmin(score-dist*.1)
    best=min(best,(int(score[k]),-round(float(dist[k]),4),round(float(t),2),round(float(u[k]),2),round(float(b),2),constant))
 print(s,best,flush=True)
