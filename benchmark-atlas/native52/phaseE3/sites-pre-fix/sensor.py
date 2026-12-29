from common import *
import numpy as np,cv2
def measure(sid,eye):
 # Leave each matched seed (both N and both P) out of optical calibration.
 # Only calibrate the event, never fit decision labels.
 out={}
 for n in (2,3):
  def capture(pool,u):
   return np.stack([cv2.imread(str(frames(pool,u,eye)/f'{j}.png')) for j in [2,3]]).astype('f').ravel()
  sets=np.array([[capture('base',f'{sid}-N{n}D1P{p}-{i}') for p in (0,1)] for i in range(9)])
  for pool in ['base','cross']:
   for g,ws in src(pool,sid).items():
    if int(g[1])!=n:continue
    for i,w in enumerate(ws):
     u=f'{sid}-{g}-{i}'
     train=np.delete(sets,(i if pool=='base' else w['source']),axis=0)
     x=train.mean(0);delta=abs(x[1]-x[0]);sigma=train.std(0).sum(0)
     roi=(delta>24)&(delta>2*sigma)
     im=capture(pool,u)
     err=np.abs(x[:,roi]-im[roi]).mean(1)
     out[pool,u]=int(err.argmin())
     assert roi.any() and out[pool,u]==w["p"],(sid,eye,pool,u)
 return out
if __name__=='__main__':
 for sid in ['03','44','46','49']:
  for eye in ['full','limited']:
   d=measure(sid,eye);(V/f'{sid}-{eye}.json').write_text(json.dumps({p+u:v for (p,u),v in d.items()}))
