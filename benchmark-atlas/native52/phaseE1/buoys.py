import numpy as np,json
from functools import lru_cache
@lru_cache(1)
def chart():
 cfg=json.load(open('fine/163.json'));ix=np.array(cfg['idx'])
 return ix,np.memmap('fine/163.bin','uint8','r',shape=(17,341,len(ix),3))
def read(i,frames,rough):
 ix,bank=chart()
 curves=[]
 for f,u in zip(frames,rough):
  # Crop around the front of the moving buoy. The deck is shared by the other lanes.
  d=1.5**2+(1.69-1.32*u)*1.59
  x=256+[-1.04,1.04,0][i]*288.65*2.186/d
  y=160+288.65*(.1-1.32*u)*1.5/d
  cols=np.flatnonzero((abs(ix%512-x)<36)&(abs(ix//512-y)<48))
  if len(cols)>900:cols=cols[::2]
  k=round((u+.285)/.003);a=max(0,k-14);b=min(341,k+15)
  if a>=b or len(cols)<5:return rough,.5
  rgb=bank[:,a:b][:,:,cols].astype('f')
  loss=np.minimum(abs(rgb-f[ix[cols]]),40).mean((2,3))
  curves.append((a,loss))
 def vertex(cost):
  k=cost.argmin()
  if k==0 or k==len(cost)-1:return k
  return k+.5*(cost[k-1]-cost[k+1])/max(1.e-7,cost[k-1]+cost[k+1]-2*cost[k])
 q=vertex(sum(cost.min(1) for a,cost in curves));k=round(q)
 y=np.array([-.285+.003*(a+vertex(cost[k])) for a,cost in curves])
 return y,.1+.05*q
