"""Robust two-ball fit on calibrated RGB centroid estimates only."""
import numpy as np
from scipy.optimize import least_squares
from impact import model
def correct(q):
 if q['event']!=1 or q['n']!=2:return
 u=np.asarray(q['observed']).T
 a=np.asarray(q['fit'])
 def score(z):
  w=model(z.reshape(2,3).tolist(),1)
  if not w or len(w['positions'])!=5:return np.full(10,2.)
  # At recontact the leading arc can cover the rear ball. Use robust
  # residuals for the two centres, constrained by the contact model.
  res=np.asarray(w['positions'][:4])-u
  res[3]*=.12
  return np.r_[res.ravel(),.002*(z.reshape(2,3)[:,2]-a[:,2])]
 initial=a.ravel()
 if np.max(abs(score(initial)))<.002:return
 fits=[]
 for scale in (.90,1.,1.10):
  x=a.copy();x[:,0]=u[0];x[:,1]=u[1]-u[0];x[:,2]*=scale
  res=least_squares(score,x.ravel(),loss='cauchy',f_scale=.0005,bounds=(np.tile([-3,-1,.1],2),np.tile([3,1,1.9],2)))
  if res.cost<np.sum(np.log1p((score(initial)/.0005)**2))*.0005**2/2:fits.append(res)
 if fits:
  q['fit']=min(fits,key=lambda r:r.cost).x.reshape(2,3).tolist()
