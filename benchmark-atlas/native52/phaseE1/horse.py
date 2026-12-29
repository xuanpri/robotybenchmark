"""Synthetic rotation and vertical displacement scales for the carousel."""
import json,numpy as np
from pathlib import Path
base=Path('phaseE1/fine')
idx=np.unique(np.concatenate([c['idx'] for c in json.load(open('phaseE1/optics/323.json'))]))
for i,level in enumerate(np.linspace(-1,1,13)):
 h=(np.pi-np.arcsin(level))/6
 q=[[[x]*3,[h]*3,0,0] for x in np.linspace(-1,0,301)]
 (base/f'323level{i}.json').write_text(json.dumps(dict(idx=idx.tolist(),q=q,bounds=[-1,0])))
