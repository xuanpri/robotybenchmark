"""Estimate ball states from the photographed silhouette and a calibrated pinhole camera."""
import numpy as np,cv2
from scipy.optimize import least_squares
from physics import flight
def mask(f,i):
 h,s,v=cv2.split(cv2.cvtColor(f.reshape(320,512,3),cv2.COLOR_BGR2HSV))
 lo,hi,sat,lum=[(5,22,122,95),(74,100,62,73),(121,169,43,88)][i]
 m=((h>=lo)&(h<=hi)&(s>=sat)&(v>=lum)).astype('uint8')
 m[:72]=0;m[252:]=0
 return m
def count(f):return 3 if np.median([mask(row,2).sum() for row in f])>160 else 2
def estimate(f,i):
 m=mask(f,i)
 contours,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
 if not contours:return 0.,.55
 pts=max(contours,key=cv2.contourArea)[:,0,:].astype(float)
 if i==0:
  # The front support divides one ball into two visible arcs. Ignore the
  # support boundary and rail instead of treating either as a sphere edge.
  pts=np.concatenate([c[:,0,:] for c in contours if cv2.contourArea(c)>5],axis=0).astype(float)
  clean=pts[(abs(pts[:,0]-(177.6+.045*(pts[:,1]-125)))>8.7)&(pts[:,1]<185)&(pts[:,0]>74)]
  if len(clean)>=10:pts=clean
 origin=np.array([-1.32,1.96,-2.99])
 forward=np.array([0.,-.41,2.79]);forward/=np.linalg.norm(forward)
 right=np.array([-1.,0.,0.]);up=np.cross(right,forward)
 focal=160/np.tan(np.deg2rad(30.5))
 def rays(points):
  v=forward*focal+(points[:,0:1]+.5-256)*right-(points[:,1:]+.5-160)*up
  return v/np.linalg.norm(v,axis=1,keepdims=True)
 def centre(z):
  u,mass=z;q=.012+.605*(u+2.89)/5.78
  r=(.175+.105*np.sqrt(mass))*7.21*.605/5.78
  return np.array([-3.59+7.21*q,1.585-.40*min(1,q/.37)+r,-.20])-origin,r
 def error(params,dirs):
  c,r=centre(params)
  return (np.linalg.norm(np.cross(dirs,c),axis=1)-r)*focal/(c@forward)
 init=[np.clip((256-np.median(pts[:,0]))/80,-2.8,2.8),.62]
 ray=rays(pts)
 if i==0:
  # A half arc admits spurious local minima in the perspective fit.
  # Initialize with the best projected circle on a coarse one-dimensional scan.
  xx=np.linspace(max(-2.88,init[0]-.65),min(2.88,init[0]+.65),66)
  init=[min(xx,key=lambda v:np.median(abs(error([v,.6],ray)+.47))),.6]
 opt=least_squares(lambda z:error(z,ray)+.47,init,bounds=([-3,.12],[3,1.5]),loss='soft_l1',f_scale=.6)
 c,r=centre(opt.x)
 pc=np.array([256+focal*(c@right)/(c@forward),160-focal*(c@up)/(c@forward)])
 left,top=np.floor(pc-41).astype(int);left=max(0,left);top=max(0,top)
 yy,xx=np.mgrid[top:min(320,top+83),left:min(512,left+83)]
 xy=np.c_[xx.ravel(),yy.ravel()]
 use=np.abs(error(opt.x,rays(xy)))<1.85
 if i==0:use&=(abs(xy[:,0]-(177.6+.045*(xy[:,1]-125)))>10)&(xy[:,1]<185)
 xy=xy[use]
 if len(xy)<25:return opt.x
 direction=xy+.5-pc;direction/=np.linalg.norm(direction,axis=1,keepdims=True)
 def sample(d):
  a,b=np.rint(xy+d*direction).astype(int).T
  return f.reshape(320,512,3)[np.clip(b,0,319),np.clip(a,0,511)].astype(float)
 fg,bg=sample(-3),sample(3)
 diff=fg-bg;contrast=(diff**2).sum(1)
 alpha=np.clip(((sample(0)-bg)*diff).sum(1)/np.maximum(1,contrast),0,1)
 rays0=rays(xy)
 # Fit the projected silhouette of the actual low-poly ball rather than an
 # ideal sphere. The tessellation is fixed by assets/kit.js.
 az,polar=np.meshgrid(np.arange(20)*np.pi/10,np.arange(13)*np.pi/12)
 vertices=np.stack([-np.cos(az)*np.sin(polar),np.cos(polar),np.sin(az)*np.sin(polar)],-1).reshape(-1,3)
 def residual(z):
  center,radius=centre(z)
  world=center+radius*vertices
  points=np.c_[256+focal*(world@right)/(world@forward),160-focal*(world@up)/(world@forward)]
  hull=points[cv2.convexHull(points.astype('f'),returnPoints=False).ravel()]
  edge=np.roll(hull,-1,axis=0)-hull
  normals=np.c_[edge[:,1],-edge[:,0]]/np.linalg.norm(edge,axis=1,keepdims=True)
  signed=((xy+.5)@normals.T-(hull*normals).sum(1)).max(1)
  return (np.clip(.5-signed,0,1)-alpha)*np.minimum(1,contrast/1400)
 return least_squares(residual,opt.x,bounds=([-3,.12],[3,1.5]),loss='soft_l1',f_scale=.17).x
def solve(f):
 n=count(f)
 points=np.array([[estimate(row,i) for row in f] for i in range(n)])
 from pathlib import Path
 import json
 if Path("bias.json").exists():points-=np.asarray(json.load(open("bias.json")))[:n,None,:]
 points=refine(f,points)
 u=points[:,:,0];mass=np.median(points[:,:,1],axis=1);x=u[:,0];v=u[:,1]-x
 def err(z,p):
  a=z.reshape(3,n).T.tolist()
  w=flight(a,p)
  if not w or len(w['positions'])!=5:return np.full(5*n,20.)
  return np.r_[(np.array(w['positions'][:4]).T-u).ravel(),.023*(z[2*n:]-mass)]
 best=None
 for p in [0,1]:
  for h in (mass,[.35,.85,.55],[.9,.35,.7],[.55,.55,.55],[.85,1,.3]):
   z=np.r_[x,v,h[:n]]
   if np.max(abs(err(z,p)))>5:continue
   opt=least_squares(err,z,args=(p,),bounds=(np.r_[x-.07,v-.09,[.11]*n],np.r_[x+.07,v+.09,[1.55]*n]),loss='soft_l1',f_scale=.003,max_nfev=70)
   if best is None or opt.cost<best[0]:best=(opt.cost,opt.x,p)
 if not best:return np.stack([x,v,mass],1).tolist(),0,u
 return best[1].reshape(3,n).T.tolist(),best[2],u

def refine(f,points):
 from detail import bank
 from pathlib import Path
 name='zoom/50%drgb'%len(points)
 if not Path(name+'.bin').exists():return points
 ix,data,axes=bank(name)
 result=points.copy()
 for i,axis in enumerate(axes):
  axis=np.array(axis)
  for j,row in enumerate(f):
   x,h=points[i,j]
   k=np.argmin((((axis-[x,h])/[.001,.012])**2).sum(1))
   a,b=axis[k]
   if abs(x-a)>.003 or abs(h-b)>.032:continue
   rgb=data[5*k:5*k+5].astype(float)
   # Only the silhouette of this ball supplies derivatives.
   sel=cv2.dilate(mask(row,i),np.ones((5,5),'uint8')).ravel()[ix]>0
   ref,lo,hi,small,big=rgb[:,sel].reshape(5,-1)
   A=np.stack([(hi-lo)*.5,(big-small)*.5],1)
   r=row[ix[sel]].ravel()-ref
   d=np.zeros(2)
   for _ in range(5):
    w=1/(1+((r-A@d)/14)**2)
    d=np.linalg.solve(A.T@(w[:,None]*A)+np.eye(2),A.T@(w*r))
   if abs(d).max()<1.8:result[i,j]=[a,b]+d*np.array([.001,.012])
 return result
