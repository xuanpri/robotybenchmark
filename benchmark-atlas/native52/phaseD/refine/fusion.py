"""Equal-weight time-of-exit estimates from contour and fractional pixel models."""
import numpy as np
from physics import flight
def infer(raw,soft,mode):
 left,right=flight(raw,mode),flight(soft,mode)
 if not left or not right:return None
 if left['side']!=right['side'] or [q[1:] for q in left['hits']]!=[q[1:] for q in right['hits']]:return None
 return dict(time=(left['time']+right['time'])/2,side=left['side'])
