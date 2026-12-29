from holdout import *
import numpy as np
for sid in ['20','28','52']:
 d=read(H/f'base/{sid}/worlds.json')
 records=read(H/(sid+'-coarse.json'))
 for n in [2,3]:
  files=[H/f'optical/{sid}-{n}-{j}.out' for j in range(4)]
  if not all(f.exists() for f in files):continue
  ids=[k for k,v in records.items() if v['n']==n]
  stats=[];raw=[]
  for f in files:
   j=int(f.stem[-1])
   for k,v in zip(ids,read(f)):
    _,g,i=k.split('-');w=d[g][int(i)];z=np.array(w['frames'][j])
    stats.extend(abs(z-v['x']));raw.extend(abs(z-np.array(records[k]['observed'])[:,j]))
  print(sid,n,np.round(np.percentile(raw,[50,90,100]),6),np.round(np.percentile(stats,[50,90,100]),6))
