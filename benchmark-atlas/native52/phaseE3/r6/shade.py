from holdout import *
import cv2,numpy as np
from functools import lru_cache
@lru_cache(None)
def panels(n):
 d=E/'charts';name='28'+str(n);result=[]
 for k,row in enumerate(read(d/(name+'.json'))):
  i,kind,lo,hi,m,*_=row['spec']
  if kind!='h':continue
  ix=np.array(row['idx'])
  bank=np.fromfile(d/f'{name}-{k}.bin','uint8').reshape(m+1,len(ix),3)
  result.append((ix,bank.astype(np.int16),np.linspace(lo,hi,m+1)))
 return result
def estimate(n,rgb):
 out=[]
 for ix,bank,axis in panels(n):
  pix=np.median(rgb[:,ix],axis=0).astype(np.int16)
  err=np.abs(bank-pix).sum((1,2))
  out.append(float(axis[err==err.min()].mean()))
 return out
