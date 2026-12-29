"""Uniform synthetic scales, shared across both population sizes when their projection is unchanged."""
import json,sys,numpy as np
from pathlib import Path
base=Path('phaseE1/fine');base.mkdir(exist_ok=True)
for key in sys.argv[1:]:
 s,n=int(key[:2]),int(key[2]);mode=key[3:]
 folder='optics' if Path('phaseE1/approved/'+key[:2]).exists() else 'charts'
 charts=json.load(open(f'phaseE1/{folder}/{key[:3]}.json'))
 idx=np.unique(np.concatenate([np.array(m['idx'],int) for m in charts if (m['spec'][1]=='h')==(mode=='h')]))
 l,r,step={1:(0,.365,.00025),4:(-.34,.7,.0006),7:(-.83,.53,.00065),11:(0,.68,.0005),12:(-.83,.53,.0005),15:(-.83,.53,.00065),22:(-.79,.54,.0006),29:(-.8,.5,.0006),33:(-.8,.5,.0006),44:(-.85,.75,.0006),47:(-1,1,.0006),48:(-.3,.75,.0004)}.get(s,(-.38,.72,.0007))
 q=[]
 if mode=='h':l,r,step=.1,.9,.0005
 if s==52 and not mode:l,r,step=-.21,.76,.0004
 if s==20:idx=idx[idx//512<162]
 for v in np.linspace(l,r,round((r-l)/step)+1):
  h=.75 if mode=='far' else .25 if s in (17,35) else .5
  u=[v]*n;hs=[h]*n
  if mode=='h':hs=[v]*n;u=[.21]*n
  q.append([u,hs,int(mode=='pulse'),(2 if s==46 else 1) if mode=='pulse' else 0])
 (base/(key+'.json')).write_text(json.dumps(dict(idx=idx.tolist(),q=q,bounds=[l,r])))
