from math import sin
sites6=[f'{i:02}' for i in range(1,53)]
def envelope(s,b):
 normal=b['N3D1P0'];x=normal['frames'][0]
 if s==2 and min(x)<-.075:return 'cup_rim'
 if s==32:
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
