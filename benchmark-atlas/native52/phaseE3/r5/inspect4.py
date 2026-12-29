from holdout import *
import numpy as np
for sid in '10 15 17 20 24 29 34 37 38 39 42 44 47 49 50 51'.split():
 d=V.parent/'r4/test/base'/sid
 worlds=read(d/'worlds.json');marks=read(d/'checks.json')['fail']
 print(sid)
 for k,errors in marks.items():
  for u,*e in errors:
   _,g,i=u.split('-');w=worlds[g][int(i)]
   if k in ('A','B','E2'):
    if g[1]=='2' and sid not in ('44',) or g[-1]=='1' and k!='E2':continue
    print(i,np.round(w['frames'][0],3),np.round(w['frames'][3],3),np.round([x[1] for x in w['a']],3))
   else:
    pred=read(d.parents[1]/(sid+'-'+('full' if k=='C' else 'limited')+'.json'))[u]
    print(g,i,'a',np.round(w['a'],4).flatten(),'delta',np.round(np.array(pred['fit'])-w['a'],4).flatten())
