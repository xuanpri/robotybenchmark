from pathlib import Path
import numpy as np,json
for n in [2,3]:
 z=np.load(f'phaseC/banks/52{n}.npz')
 ids=np.unique(np.concatenate([z[f'idx{k}'] for k,q in enumerate(z['slots']) if q[1]=='h']))
 q=[[[.21]*n,[x]*n,0,0] for x in np.linspace(.1,.9,1601)]
 Path(f'phaseD/refine/charts/52{n}h.json').write_text(json.dumps(dict(idx=ids.tolist(),q=q,bounds=[.1,.9])))
