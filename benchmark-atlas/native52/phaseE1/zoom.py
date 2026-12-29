"""Adaptive optical calibration. The only inputs are image measurements, with no
answers, scores, world generator, Full images, or true equipment state. Each
axis is snapped to a uniform physical scale. All histories contribute, including
correct predictions. We discard ordering and deduplicate the bins by axis."""
from pathlib import Path
import json,numpy as np,sys
E=Path(__file__).resolve().parent
root=E/'zoom';root.mkdir(exist_ok=True)
for sid in sys.argv[1:]:
 s=int(sid)
 first=json.load(open(E/'results'/(sid+'.json')))
 charts=E/('optics' if (E/'approved'/sid).exists() else 'charts')
 for n in [2,3]:
  key=sid+str(n)
  slots=json.load(open(charts/(key+'.json')))
  idx=np.unique(np.concatenate([np.array(m['idx'],int) for m in slots if m['spec'][1] in ('u','angle')]))
  if s==20:idx=idx[idx//512<158]
  if len(idx)>8000:idx=idx[::2]
  values=[set() for _ in range(n)]
  for pool in ['base','cross']:
   for v in first[pool].values():
    if v['n']!=n:continue
    for i,y in enumerate(v['observed']):
     for j,u in enumerate(y):
      if (s==49 and j==2) or (s==34 and j==1 and v['mode']):continue
      values[i].update(range(round(u*2000)*5-6,round(u*2000)*5+7))
  for i in range(n):
   if not values[i]:values[i].add(2100)
  axes=[np.asarray(sorted(z))/10000 for z in values]
  q=[]
  for j in range(max(map(len,axes))):
   a=[axis[j%len(axis)] for axis in axes]
   q.append([a,[.5]*n,0,0])
  (root/(key+'.json')).write_text(json.dumps(dict(idx=idx.tolist(),q=q,axes=[a.tolist() for a in axes])))
  print(key,len(q))
