from holdout import *
import numpy as np
np.set_printoptions(precision=4,suppress=True)
for s in '07 15 17 25 31 32 35 41 44 46 52'.split():
 d=read(H/'base'/s/'worlds.json')
 print(s,params[s])
 for e in ['full','limited']:
  for u,q in read(H/(s+'-'+e+'.json')).items():
   _,g,i=u.split('-');w=d[g][int(i)]
   if q['answer'] in w['valid'] and q['answer'][0]==w['valid'][0][0]:continue
   if g.endswith('1') and s=='52':continue
   print(e,u,'err',np.array(q['fit'])-w['a'],'obs',np.array(q['observed'])[:,:4]-np.array(w['frames'][:4]).T)
