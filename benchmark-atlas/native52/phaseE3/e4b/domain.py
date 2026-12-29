"""Admissible physical envelope before any images or predictions are produced."""
from math import tanh
affected='10 15 17 20 24 29 34 37 38 39 42 44 47 49 50 51'.split()
def guard(s,b):
 if str(s) not in affected:return
 f=b['N3D1P0']['frames'];x=f[0];y=f[-1];a=b['N3D1P0']['a']
 if s==10 and (min(x[:2])<0 or min(x)<-.12 or max(y)>.56):return 'belt_edge'
 if s==15 and (min(v-u for u,v in zip(x,y))<.338 or x[0]<-.36 or x[1]<-.40):return 'train_travel'
 if s==17 and (max(y)>.58 or min(v-u for u,v in zip(x,y))<.235):return 'bridge'
 if s==20 and min(abs(t-u) for i,(t,_,_) in enumerate(a) for u,_,_ in a[:i])<.78:return 'hook_separation'
 if s==24:
  for row in zip(*b['N3D1P1']['frames'][:4]):
   angles=[2.73-3.5*v for v in row]
   if min(angles)<.12 or max(angles)>3.03:return 'jaw_turn'
 if s==29 and (x[2]<-.27 or y[2]<.215):return 'third_arm'
 if s==44 and min(3+2.88*tanh(1.86*v) for v in f[2][:2])>=3.9:return 'already_falling'
 if s==47 and (x[0]-x[2]>.97 or x[2]-x[1]>1.28 or x[0]-x[1]>1.25):return 'pendulum_order'
 if s==49 and (max(y)>.535 or min(v-u for u,v in zip(x,y))<.223):return 'gauge_range'
 if s==51 and (min(x[:2])<.015 or max(y[:2])>.56):return 'queue_canopy'
 if s==34:
  if max(abs(h-.5) for t,v,h in a)>.29:return 'plate_calibration'
  for p in (0,1):
   angle=.17
   for i,(_,_,h) in enumerate(a):
    angle=2*(h-.5)-angle+(.39 if p and not i else 0)
    if i and abs(angle)<.12:return 'grazing_exit'
 if s==39 and min(x)<-.09:return 'low_clipping'
 if s==42 and (min(x)<-.42 or min(y)<-.055 or x[1]>-.065 or x[1]<-.31 or x[2]>.07):return 'smoke_range'
 if s==37 and min(v for t,v,h in a)<.044:return 'slow_reservoir'
 if s==50:
  if x[1]>.32 or x[1]<-.46 or abs(x[0])<1.16:return "rail_silhouette"
  if any(max(abs(w['frames'][j][i]-b[g[:-1]+'0']['frames'][j][i]) for j in (1,2,3))<.035 for g,w in b.items() if w['p'] for i in range(w['n'])):return 'impact_signal'
  for w in b.values():
   t=w['contacts']['time']
   if any(abs(h[0]-3)<.18 for h in w['contacts']['hits']):return 'unresolved_second_contact'
   if w['p']==0 and t>12:return 'long_free_flight'
   if abs(t-round(t))<.19:return 'impact_boundary'
def cost(s,w,valid):
 if s not in (15,20,28,34,37,38,39,42,44,50,52):return 0
 a=w['a'];n=len(a);p=w['p'];loss=0
 # Perturb observed arrival and slope together, varying each target independently.
 for i in range(n):
  for sign in (-1,1):
   noisy=[list(q) for q in a]
   t,v,h=a[i]
   if s==50:
    noisy[i]=[t-sign*.005,v+sign*.009,h+sign*.03]
   elif s==34:
    for z in noisy:z[0]+=sign*.045
   else:
    dt={28:.08,52:.07,15:.10,44:.7,20:.48,37:.5,38:.13,39:.28,42:.42}[s]*sign
    noisy[i]=[t+dt,v*(t-1.5)/(t+dt-1.5),h]
   if s==50:
    from collision import flight
    if not flight(noisy,p):loss+=1;continue
   try:q=valid(s,noisy,p)
   except (ArithmeticError,ValueError):q=[]
   if not q or q[0][0]!=w['valid'][0][0] or q[0] not in w['valid']:loss+=1
 return loss
