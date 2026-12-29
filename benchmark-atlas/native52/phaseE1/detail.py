from pathlib import Path
from functools import lru_cache
import numpy as np,json
@lru_cache(8)
def bank(key):
 cfg=json.load(open(key+'.json'))
 ix=np.array(cfg['idx'])
 return ix,np.memmap(key+'.bin','uint8','r',shape=(len(cfg['q']),len(ix),3)),cfg.get('axes')
def zoom(s,n,c,f,y):
 key=f'zoom/{s:02}{n}'
 if Path(key+'plus.bin').exists():key+='plus'
 if not Path(key+'.bin').exists() or c.kind not in ('u','angle'):return y
 ix,data,axes=bank(key)
 roi,cols,_=np.intersect1d(ix,c.idx,return_indices=True)
 if len(roi)<15:return y
 axis=np.array(axes[c.i]);result=y.copy()
 for j,(im,u) in enumerate(zip(f,y)):
  if s==49 and j==2:continue
  width={20:.009,38:.0035,42:.004}.get(s,.00081)
  k=np.flatnonzero(abs(axis-u)<width)
  if len(k)<3:continue
  field=data[k[:,None],cols].astype('f').reshape(len(k),-1)
  x=im[roi].ravel().astype('f')
  err=np.minimum(abs(field-x),25).sum(1)
  pick=np.flatnonzero(err==err.min())
  if len(pick)>1:result[j]=axis[k[pick]].mean();continue
  b=pick[0]
  if not 0<b<len(k)-1:continue
  diff=field[b+1]-field[b-1];a=x-field[b];w=1/(1+(a/15)**2)
  result[j]=axis[k[b]]+(axis[k[b+1]]-axis[k[b-1]])*.5*np.clip(2*(w*a)@diff/max(1,(w*diff)@diff),-.5,.5)
 return result

@lru_cache(2)
def levels():
 return [bank('fine/323level'+str(i))[:2] for i in range(13)]
def carousel(f,phase,r,p,x,n):
 ix=levels()[0][0];out=[]
 h=np.linspace(.1,.9,801)
 for i in range(n):
  loss=np.zeros(len(h))
  for j,t in enumerate(x):
   if p and not i and j==2:continue
   u=((t-phase)*r)%1
   theta=(u+[0,-1/3,1/3][i])*2*np.pi
   z=2.64-1.65*np.cos(theta)
   depth=.809*3.95+.588*z
   px=256+282*2.03*np.sin(theta)/depth;py=160+282*(.588*3.95-.809*z)/depth
   cols=np.flatnonzero(((ix%512-px)/55)**2+((ix//512-py)/60)**2<1)
   if len(cols)<8:continue
   k=int(u*300);a=u*300-k
   rgb=np.array([(1-a)*b[k,cols]+a*b[k+1,cols] for _,b in levels()])
   residual=np.minimum(abs(rgb-f[j,ix[cols]]),50).mean((1,2))
   from scipy.interpolate import CubicSpline
   loss+=CubicSpline(np.linspace(-1,1,13),residual)(np.sin(h*6+j*.62))
  out.append(float(h[loss.argmin()]))
 return out
