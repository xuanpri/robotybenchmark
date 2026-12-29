from math import sin
sites6=[f'{i:02}' for i in range(1,53)]
def envelope(s,b):
 normal=b['N3D1P0'];x=normal['frames'][0]
 if s==7 and max(x)>.012:return 'forklift_approach'
 if s==17 and min(x)<-.15:return 'bridge_entrance'
 if s==41 and min(x)<-.44:return 'plume_range'
 if s==35 and (max(normal['frames'][-1])>.58 or max(x)>.31):return 'bottle_track'
 if s==46 and min(x)<.01:return 'domino_front'
 if s==52 and (min(x)<-.045 or max(x)>.26):return 'dye_elbow'
 if s==2 and min(x)<-.075:return 'cup_rim'
 if s==32:
  for w in b.values():
   t=w['valid'][0][0]
   for k,(_,_,h) in enumerate(w['a']):
    if abs(sin((t+1)*.62+h*6))<.095:return 'pickup_reversal'
  # Avoid the low point of the horse motion at the front guard rail.
  for w in b.values():
   for j,t in enumerate([0,1,2,3,5]):
    for k,(_,_,height) in enumerate(w['a']):
     phase=w['frames'][j][0]+[0,-1/3,1/3][k]
     if abs(phase-round(phase))<.09 and sin(t*.62+height*6)<-.52:return 'carousel_guard'
 if s==49 and min(.37+1.38*z for z in x)<.14:return 'gauge_floor'
 if s==50:
  for w in b.values():
   if min(max(v)-min(v) for v in zip(*w['frames']))<.44:return 'ball_excursion'
 if s==20 and (min(x)<-.16 or max(x)>.38):return 'hook_range'
