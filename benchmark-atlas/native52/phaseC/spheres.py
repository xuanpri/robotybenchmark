"""Fit perspective from synthetic calibration photos of each sphere along the track."""
from special import *
import json,cv2
out=[];pool=[]
for i in range(3):
 data=[]
 for folder in ('charts/503','extra/503'):
  for k,(idx,_,l,r,n,h) in enumerate(json.load(open(folder+'/index.json'))):
   if idx!=i:continue
   for j,x in enumerate(np.linspace(l,r,n+1)):
    if min(abs(x-c) for a,c in enumerate([-2.3,.1,2.45]) if a!=i)<.60:continue
    im=cv2.imread(folder+f'/{k}-{j}.png')
    a,b,t=sphere_features(im,i)
    if abs(a-(256-81*x))<16 and 12<t<28:data.append([a,t,x,np.sqrt(h)])
 pool.extend(data)
for i in range(3):
 a,r,x,h=np.array(pool).T
 z=(.37-.012)*5.78/.605-2.89
 print(i,len(a),z)
 A=basis(a,r);M=[]
 for use in (x<z,x>=z):
  for j in range(4):
   mat=np.linalg.lstsq(A[use],np.array([x,h]).T[use],rcond=None)[0]
   use &= abs((A@mat)[:,0]-x)<.006
  print(np.percentile(abs(A[use]@mat-np.array([x,h]).T[use]),[50,98],axis=0))
  M.append(mat)
 out.append(np.vstack([np.full(4,np.interp(z,sorted(x),a[x.argsort()])),np.hstack(M)]))
path=Path('aux/503.npz');d=dict(np.load(path));d['map50']=np.array(out)
np.savez_compressed(path,**d)
