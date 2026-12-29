"""Trajectory intersections at a single instant with independent speeds."""
import random
def drawpair(seed,j,t):
 r=random.Random(seed+j);out=[[],[]]
 for i in range(3):
  lo,hi=(8.1,12.85) if i==2 else (7.15,17.6)
  d=r.uniform(.46,.76) if t<5 else r.uniform(.31,.56)
  l,h=max(.059,d/(hi-t)),min(.089,d/(lo-t))
  if h-l<.008:return
  for row in out:
   v=r.uniform(l,h)
   row.append([t+d/v,v,r.uniform(.1,.9)])
 return out
