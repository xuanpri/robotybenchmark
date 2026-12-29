"""Measure optical bias using unrelated synthetic calibration spheres."""
import json,numpy as np,sys
from pathlib import Path
e=Path(__file__).resolve().parent
sys.path.insert(0,str(e.parent/'phaseC'))
from collision_fit import estimate
cfg=json.load(open(e/'zoom/503bench.json'))
raw=np.fromfile(e/'zoom/503bench.bin','uint8').reshape(len(cfg['q']),-1,3)
im=np.zeros((512*320,3),'uint8')
errors=[]
for (u,h,_,_),r in zip(cfg['q'],raw):
 im[cfg['idx']]=r
 errors.append([estimate(im,i)-[u[i],h[i]] for i in range(3)])
bias=np.median(errors,axis=0)
print(bias,np.quantile(np.abs(errors),.90,axis=0))
(e/'bias.json').write_text(json.dumps(bias.tolist()))
