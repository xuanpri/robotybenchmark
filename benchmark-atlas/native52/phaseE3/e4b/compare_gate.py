from pathlib import Path
import cv2,numpy as np
for orig,ver in [('test','gate-test'),('confirm','gate-confirm'),('ungated','gate-new'),('gate-reference','gate-final')]:
 root=Path(ver+'/base/07')
 if not (root/'4.gz').exists():continue
 for eye in ('full','limited'):
  for t in range(5):
   diffs=[]
   for path in (root/eye).glob(f'*/*/{t}.png'):
    p=Path(orig+'/base/07')/path.relative_to(root)
    if p.read_bytes()!=path.read_bytes():
     diff=cv2.absdiff(cv2.imread(str(p)),cv2.imread(str(path)))
     diffs.append((int((diff.max(2)>0).sum()),int(diff.max())))
   print(orig,eye,t,len(diffs),max(diffs,default=(0,0)))
