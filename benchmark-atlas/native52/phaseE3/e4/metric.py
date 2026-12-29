from holdout import *
from audit import proj
import numpy as np
for s in ['20','28','52','50']:
 e='full' if s=='50' else 'limited'
 d=read(H/f'base/{s}/worlds.json')
 for tag in ['coarse',e]:
  f=H/(s+'-'+tag+'.json')
  if not f.exists():continue
  errors=[];delta=[];pos=[]
  for u,q in read(f).items():
   _,g,i=u.split('-');w=d[g][int(i)]
   if q.get('event')!=w['p'] or tuple(q.get('answer') or []) not in proj(w,early=True):errors.append(u)
   if 'fit' not in q:continue
   delta.extend(abs(np.array(w['a'])[:,0]-np.array(q['fit'])[:,0]))
   pos.extend(abs(np.array(w['frames'][:4]).T-np.array(q['observed'])[:,:4]).ravel())
  print(s,tag,len(errors),errors[:6],np.round(np.percentile(delta,[50,90,100]),6),round(np.mean(delta),6),np.round(np.percentile(pos,[50,90,100]),6))
