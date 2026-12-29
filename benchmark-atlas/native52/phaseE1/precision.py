# Optical axes only. Independent of trial scores.
from pathlib import Path
import json,numpy as np
root=Path(__file__).parent/'zoom'
rng=np.random.default_rng(911)
q=[]
for k in range(100):
 q.append([rng.uniform([.5,-.95,-2.65],[1.9,.04,-1.7]).tolist(),rng.uniform(.15,1.1,3).tolist(),0,0])
(root/'503bench.json').write_text(json.dumps(dict(idx=list(range(72*512,252*512)),q=q)))
for sid in ['49','38','42','20']:
 for n in (2,3):
  key=sid+str(n);cfg=json.load(open(root/(key+'.json')))
  axes=[]
  for axis in cfg['axes']:
   a=np.round(np.array(axis)*10000).astype(int)
   if sid=='49':z=np.unique((a[:,None]*5+np.arange(-2,3)).flatten())/50000
   else:
    r={'20':90,'38':35,'42':40}[sid]
    z=np.unique((a[:,None]+np.arange(-r,r+1,4)).flatten())[::2]/10000
   axes.append(z.tolist())
  cfg['axes']=axes
  cfg['q']=[[[v[j%len(v)] for v in axes],[.5]*n,0,0] for j in range(max(map(len,axes)))]
  print(key,len(cfg['q']))
  (root/(key+'plus.json')).write_text(json.dumps(cfg))
