from pathlib import Path
from functools import lru_cache
import numpy as np,json
@lru_cache(8)
def mapping(path,c):
 cfg=json.load(open(path+'.json'))
 ids=np.asarray(cfg['idx'])
 ix,cols,_=np.intersect1d(ids,c.idx,return_indices=True)
 data=np.memmap(path+'.bin',np.uint8,'r',shape=(len(cfg['q']),len(ids),3))
 return ix,cols,data,cfg['bounds']
def fine(s,n,c,f,y,mode=''):
 if s in (16,44):return y
 if not mode and c.kind in ('h','pulse','p','height'):return y
 name=f'fine/{s:02}{n}'+mode
 if s==4:name='fine/043new'
 if not Path(name+'.bin').exists():name=f'fine/{s:02}3'+mode
 if not Path(name+'.bin').exists():return y
 ix,cols,data,(l,r)=mapping(name,c)
 if len(ix)<15:return y
 step=(r-l)/(len(data)-1)
 result=[]
 for im,u in zip(f,y):
  k=int(round((u-l)/step))
  a=max(0,k-12);b=min(len(data),k+13)
  if b-a<3:result.append(u);continue
  rgb=data[a:b,cols].reshape(b-a,-1).astype('f')
  target=im[ix].ravel().astype('f')
  err=np.minimum(np.abs(rgb-target),28).sum(1)
  idx=np.flatnonzero(err==err.min()).mean()
  if idx==0 or idx==b-a-1:result.append(u);continue
  j=int(idx)
  if j==idx:
   v=rgb[j+1]-rgb[j-1];z=target-rgb[j]
   weights=1/(1+(z/18)**2)
   idx+=np.clip(2*(weights*z)@v/max(1,(weights*v)@v),-.5,.5)
  result.append(l+step*(a+idx))
 return np.array(result)

def dye(c,f):
 # The stationary lower portion of each sight glass is visible even
 # when the group of moving dye beads has left the calibration position.
 ix,cols,data,(l,r)=mapping('fine/523h',c)
 keep=ix%512>275
 if keep.sum()<8:return float(np.median(c.read(f)[0]))
 ix=ix[keep];cols=cols[keep]
 rgb=data[:,cols].astype('f')
 # Infer pigment using all times together. Ignore unfilled pixels and highlights.
 contrast=np.ptp(rgb,axis=0).max(1)
 take=contrast>7
 diff=abs(f[:,ix[take]].astype('f')[:,None]-rgb[None,:,take])
 loss=np.minimum(diff.max(-1),9).sum((0,2))
 k=np.flatnonzero(loss==loss.min()).mean()
 return l+(r-l)*k/(len(data)-1)
