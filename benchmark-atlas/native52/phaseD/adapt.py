"""Independent kinetic fit for variable-speed drives and nonzero initial progress."""
import numpy as np
def recover(s,n,frames,obs,a,p,clock,carousel):
 t=np.array([0,1,2,3,5.])
 if s in (11,34):
  v=np.array(obs)
  if s==11:v=1-np.maximum(0,1-v)**(1/1.45)
  def estimate(mode):
   x=clock(s,mode)
   z=v-(np.array([0,.16,0,0,0])*mode if s==34 else 0)
   if s==11 and np.max(z[:,0])<.002:
    fit=np.asarray([np.polyfit(x[row>.001],row[row>.001],1) for row in z]);r,b=fit.T
    return ((z-np.maximum(0,r[:,None]*x+b[:,None]))**2).sum(),mode,(1-b)/np.maximum(.001,r)
   r,b=np.polyfit(x,z.T,1)
   return ((z-r[:,None]*x-b[:,None])**2).sum(),mode,(1-b)/np.maximum(.001,r)
  _,p,tau=min(map(estimate,(0,1)))
  for i,q in enumerate(a):q[0]=tau[i if s==11 else 0]
 if s in (25,31,32):
  rate=.115 if s==25 else 1/12
  y=np.asarray(obs[0])
  # Mechanically available gear ratios. Match wrapped angular samples.
  def loss(mode,r):
   x=clock(s,mode)
   off=np.angle(np.exp(2j*np.pi*(y-r*x)).mean())/(2*np.pi)
   return (((y-x*r-off+.5)%1-.5)**2).sum(),mode,r,off
  _,p,r,b=min(loss(k,u*rate) for k in (0,1) for u in [.78,.84,.89,1,1.11,1.16,1.22])
  phase=(1-b)/r
  for i,q in enumerate(a):q[:2]=[phase+(0 if s==25 else [0,1/3,-1/3][i]/r),r]
  if s==32:
   for q,h in zip(a,carousel(n,frames,phase*r*12,p,clock(s,p)*r*12)):q[2]=float(h)
 return a,p

def coaster(obs,clock,n,run,plans):
 # The carriage fixes the time origin. Each platform has its own unknown vertical offset.
 from scipy.optimize import least_squares
 z=np.asarray(obs)
 def fit(mode):
  x=clock(48,mode)
  def fun(a):
   lead=a[0];u=.05+.85*((x+lead)/(a[1:,None]+lead))**1.65
   err=u-z
   err[1:]-=err[1:].mean(1,keepdims=True)
   return err.ravel()
  y=least_squares(fun,[.15]+[12]*n,bounds=([0]+[5]*n,[2]+[22]*n))
  return y.cost,mode,y.x
 _,p,params=min(map(fit,(0,1)))
 lead=params[0];a=[[t,.05,.5] for t in params[1:]]
 def get(u):return [.05+.85*((u+lead)/(t+lead))**1.65 for t in params[1:]]
 pick=next(((t,k) for t in range(6,17) for k,plan in enumerate(plans(48,n),1) if run(48,a,p,t,plan,get)),None)
 return a,p,pick

def pendulum(values,clock,fit):
 from scipy.optimize import least_squares
 for y,q in zip(values,fit):
  v=np.asarray(y)
  def residual(u):return np.sin((clock-u[0])*u[1])-v
  opt=least_squares(residual,q[:2],loss='soft_l1',f_scale=.005)
  q[:2]=list(opt.x)
