"""Find an observed change with exactly the same camera/body/attachment pose during sustained occlusion."""
from collections import defaultdict
import cv2
from publish import BASE, META, load, save, landmarks
import numpy as np
records=[]
for family in META:
 for l in [1,2]:
  d=BASE/f'{family}-{l}';t=load(d,'trajectory.json');marks,ok=landmarks(t);anchors={};best=0;pair=None
  for i in range(marks[1],marks[2]+1):
   s=t['trace'][i];assert s['limitedPixels']==0 and s['fullPixels']>0
   b=s['body'];key=tuple(b['p']+b['angles']+b['cart']+[b['cup']])
   a=cv2.imread(str(d/'frames'/f'{i:04}.jpg'))[:,:512].astype(np.int16)
   if key in anchors:
    j,orig=anchors[key];delta=(np.max(np.abs(orig-a),axis=2)>10).sum()
    if delta>best:best=int(delta);pair=[j,i]
   else:anchors[key]=(i,a)
  records.append({'level':d.name,'visibleChangePixels':best,'atFrames':pair,'hz':t['hz']})
save(BASE,'hidden-motion.json',records)
print(len(records),'replays;',sum(r['visibleChangePixels']>=16 for r in records),'with >=16 changed full-view pixels at identical body pose during sustained occlusion')
for r in records:print(r)
