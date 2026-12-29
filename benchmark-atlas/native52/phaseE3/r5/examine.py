from holdout import *
import numpy as np
for f in sorted(H.glob('base/*/checks.json')):
 d=read(f)['fail'];s=f.parent.name
 for k,l in d.items():
  for u,*e in l:
   if k not in ('C','E1'):print(u,k,str(e)[:55]);continue
   g,i=u.split('-')[1:]
   w=read(f.parent/'worlds.json')[g][int(i)]
   r=read(H/(s+('-limited.json' if k=='E1' else '-full.json')))[u]
   print(u,k,r['answer'],w['valid'][0],np.round(w['frames'][0],2),'t and delta',np.round(np.array(w['a'])[:,0],2),np.round(np.array(r['fit'])[:,0]-np.array(w['a'])[:,0],3))
