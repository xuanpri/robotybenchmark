from impact import model
import numpy as np
from scipy.optimize import least_squares
from pathlib import Path
import json
for f in sorted(Path('.').glob('fit-*.npy')):
 pool,k=f.stem.split('-')[1:]
 w=json.load(open(pool+'/50/worlds.json'))['N3D1P1'][int(k)]
 points=np.load(f)
 n=3;mass=np.median(points[:,:,1],axis=1);u=points[:,:,0];x=u[:,0];v=u[:,1]-x
 def err(z):
  q=model(z.reshape(3,3).T.tolist(),1)
  if not q or len(q['positions'])!=5:return np.full(15,20.)
  return np.r_[(np.array(q['positions'][:4]).T-u).ravel(),weight*(z[6:]-mass)]
 ts=[]
 for weight in (.023,.06,.1,.2,.4,1):
  z=np.r_[x,v,mass]
  opt=least_squares(err,z,bounds=(np.r_[x-.07,v-.09,[.11]*n],np.r_[x+.07,v+.09,[1.55]*n]),loss='soft_l1',f_scale=.003,max_nfev=70)
  q=model(opt.x.reshape(3,3).T.tolist(),1)
  ts.append(round(q['time'],3) if q else '-')
 print(pool,k,round(w['contacts']['time'],3),ts)
