"""Independent optical perturbations around the measured image-space fit."""
from pathlib import Path
import json,numpy as np
e=Path(__file__).parent
r=json.load(open(e/'results/50.json'))
for n in (2,3):
 axes=[set() for i in range(n)]
 for pool in ['base','cross']:
  for a in r[pool].values():
   if a['n']!=n:continue
   for axis,u,fit in zip(axes,a['observed'],a['fit']):
    for x in u:axis.add((round(x,3),round(fit[2],2)))
 axes=[sorted(a) for a in axes]
 q=[]
 for j in range(max(map(len,axes))):
  for dx,dh in [(0,0),(-.001,0),(.001,0),(0,-.012),(0,.012)]:
   q.append([[a[j%len(a)][0]+dx for a in axes],[a[j%len(a)][1]+dh for a in axes],0,0])
 idx=[y*512+x for y in range(85,202) for x in range(15,497) if (x+y)%3==0]
 print(n,len(q))
 (e/f'zoom/50{n}rgb.json').write_text(json.dumps(dict(q=q,axes=axes,idx=idx)))
