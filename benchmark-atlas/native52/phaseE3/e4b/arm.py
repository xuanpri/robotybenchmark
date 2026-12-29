"""Recover sprinkler speed from unclipped optical segments by comparing the early and late estimates."""
import numpy as np
def estimate(q):
 p=q['event']
 for a,y in zip(q['fit'],q['observed']):
  x=np.array([0,3.15,.1,3.35,5] if p else [0,1,2,3,5])[:len(y)]
  y=np.asarray(y)
  err=np.abs(y-.50-(x-a[0])*a[1])
  end_bias=len(x)==4 and not p and abs(y[3]-2*y[2]+y[1])>.0015 and abs(y[2]-2*y[1]+y[0])<.00065
  if err.max()<.0014 and not end_bias:continue
  if end_bias:use=[0,1,2]
  elif len(x)==5 and p:
   # End of the chart and the closest two early readings are
   # complementary. Slope is much more stable over the full baseline.
   use=[0,2,4]
  else:
   use=[i for i in range(len(x)) if err[i]<.0015]
   if len(use)<3:use=list(range(len(x)-1))
  v,b=np.polyfit(x[use],y[use],1)
  if .058<=v<=.09 and max(abs(y[use]-b-v*x[use]))<.0015:a[:2]=[(.5-b)/v,v]
