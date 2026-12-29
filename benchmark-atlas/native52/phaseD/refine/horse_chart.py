from pathlib import Path
import numpy as np,json
for n in [2,3]:
 z=np.load('phaseC/aux/32'+str(n)+'.npz')
 ids=np.unique(np.concatenate([z[f'idx{k}'] for k in range(3)]))
 ids=ids[::max(1,len(ids)//9000)]
 q=[]
 for level in np.linspace(-1,1,13):
  for angle in np.linspace(-1,0,201):
   q.append([[angle]*n,[np.arcsin(level)/6]*n,0,0])
 Path(f'phaseD/refine/charts/32{n}.json').write_text(json.dumps(dict(idx=ids.tolist(),q=q,bounds=[-1,0])))
