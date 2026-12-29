import numpy as np,cv2
from pathlib import Path
def contour(im,i):
 from special import sphere_features
 x,y,r=sphere_features(im,i)
 if not 31<x<481 or not 12<r<26:return x,y,r
 im=im.reshape(320,512,3)
 y0,x0=int(y)-30,int(x)-30
 tile=im[y0:y0+61,x0:x0+61].astype(float)
 yy,xx=np.mgrid[:tile.shape[0],:tile.shape[1]]
 dx=xx+x0-x;dy=yy+y0-y;dist=np.hypot(dx,dy)
 use=np.abs(dist-r-.5)<1.65
 ii,jj=np.nonzero(use);D=dist[use]
 a=dx[use]/D;b=dy[use]/D
 def sample(step):
  return tile[np.rint(ii+b*step).astype(int),np.rint(jj+a*step).astype(int)]
 fg=sample(-2.5);bg=sample(2.5)
 direction=fg-bg;contrast=np.sum(direction**2,axis=1)
 alpha=np.clip(np.sum((tile[use]-bg)*direction,axis=1)/np.maximum(contrast,1),0,1)
 # Integrate fractional boundary coverage in angular sectors. The contour can be partly obscured at a collision.
 A=np.stack([a,b,np.ones(len(a))],1)
 ref=r+.5;est=np.array([0.,0.,ref])
 for k in range(7):
  out=D-A@est
  err=alpha-np.clip(.5-out,0,1)
  wt=np.clip(contrast/1800,0,1)/(1+(err/.37)**2)
  est+=np.linalg.lstsq(A*wt[:,None],wt*err*3,rcond=None)[0]
 return x+est[0],y+est[1],est[2]
def mapfit():
 import json
 from special import basis
 pool=[]
 for folder in ['charts/503','extra/503']:
  for k,(i,_,l,r,count,h) in enumerate(json.load(open(folder+'/index.json'))):
   for j,v in enumerate(np.linspace(l,r,count+1)):
    if min(abs(v-c) for a,c in enumerate([-2.3,.1,2.45]) if a!=i)<.60:continue
    im=cv2.imread(folder+f'/{k}-{j}.png')
    x,y,t=contour(im,i)
    if abs(x-(256-81*v))<16 and 12<t<28:pool.append([x,t,v,np.sqrt(h)])
 x,r,v,h=np.array(pool).T
 z=(.37-.012)*5.78/.605-2.89
 A=basis(x,r);mat=[]
 for use in (v<z,v>=z):
  for j in range(4):
   m=np.linalg.lstsq(A[use],np.array([v,h]).T[use],rcond=None)[0]
   use &= abs((A@m)[:,0]-v)<.004
  print(np.percentile(abs(A[use]@m-np.array([v,h]).T[use]),[50,98],axis=0));mat.append(m)
 np.savez('../phaseD/refine/strips/50sphere.npz',M=np.array(mat),split=np.interp(z,sorted(v),x[v.argsort()]))
def track(n,frames):
 from special import basis
 with np.load('strips/50sphere.npz') as z:M,split=z['M'],float(z['split'])
 raw=np.array([[contour(f,i) for f in frames] for i in range(n)])
 A=basis(raw[:,:,0],raw[:,:,2]);q=np.where((raw[:,:,0]>split)[:,:,None],A@M[0],A@M[1])
 return q[:,:,0],np.median(q[:,:,1],axis=1)**2
if __name__=='__main__':
 import os,sys
 os.chdir(Path(__file__).resolve().parents[2]/'phaseC');sys.path.insert(0,'.')
 mapfit()
