"""Check exact frame equivalence across unequal feasible action sets on decoded images."""
from holdout import *
import numpy as np,cv2,hashlib
from collections import defaultdict
from audit import proj
from itertools import combinations
out=[];tot=[]
for sid in ('25','31','44'):
 path=H/'base'/sid
 data=read(path/'worlds.json')
 for eye in ['full','limited']:
  for n in (2,3):
   for j,t in enumerate([0,1,2,3,5]):
    bank=defaultdict(list)
    for g,worlds in data.items():
     if int(g[1])!=n:continue
     for i,w in enumerate(worlds):
      im=cv2.imread(str(path/eye/g/str(i)/f'{j}.png'))
      assert im.shape==(320,512,3)
      bank[hashlib.sha256(im.tobytes()).hexdigest()].append((g,i,w))
    matched=0
    for digest,group in bank.items():
     for (g,i,w),(h,k,v) in combinations(group,2):
      if proj(w)&proj(v):continue
      matched+=1
      out.append(dict(site=sid,eye=eye,n=n,second=t,rgb=digest,left=g+'-'+str(i),right=h+'-'+str(k),actions=w['valid'],other=v['valid'],left_view=f'summary.html#{sid}-{n}-{i}',right_view=f'summary.html#{sid}-{n}-{k}'))
    tot.append(dict(site=sid,eye=eye,n=n,second=t,contrasts=matched))
save(H/'identical-frames.csv',out);save(H/'anchor-counts.csv',tot)
print('Matched',sum(r['contrasts']>0 for r in tot),'of',len(tot),'conditions')
print('Missing',[r for r in tot if not r['contrasts']])
