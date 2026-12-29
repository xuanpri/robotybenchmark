import numpy as np,json
from pathlib import Path
# Uniform calibration of the tilt and vertical travel of all buoys, not test states.
idx=np.unique(np.concatenate([m['idx'] for m in json.load(open('phaseE1/optics/163.json'))]))
q=[[[u]*3,[h]*3,0,0] for h in np.linspace(.1,.9,17) for u in np.linspace(-.285,.735,341)]
Path('phaseE1/fine/163.json').write_text(json.dumps(dict(idx=idx.tolist(),q=q,bounds=[-.285,.735])))
cfg=json.load(open('phaseE1/fine/163.json'))
for i,part in enumerate(np.array_split(np.arange(len(q)),4)):
 Path(f'phaseE1/fine/163part{i}.json').write_text(json.dumps(dict(cfg,q=[q[j] for j in part])))
