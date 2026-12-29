from pathlib import Path
import cv2,numpy as np,sys,collections,hashlib,json
for s in sys.argv[1:]:
 for n in '23':
  d=Path('test/base')/s;g=f'N{n}D1P0'
  paths=[d/'limited'/g/str(i)/'4.png' for i in range(9)]
  ws=json.load(open(d/'worlds.json'))[g]
  imgs=[cv2.imread(str(p)) for p in paths];base=np.median(imgs,axis=0)
  for i,a in enumerate(imgs):
   diff=np.abs(base-a).max(2);y,x=np.where(diff)
   if len(x):print(s,g,i,len(x),diff.max(),x.min(),x.max(),y.min(),y.max(),ws[i]['frames'][4])
