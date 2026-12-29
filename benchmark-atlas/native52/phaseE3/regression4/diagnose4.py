from holdout import *
from audit import proj
from collections import Counter
for sid in ['01']+sites:
 d=read(H/'base'/sid/'worlds.json')
 c=Counter()
 for e in ['full','limited']:
  q=read(H/f'{sid}-{e}.json')
  for g,l in d.items():
   for i,w in enumerate(l):
    a=q[f'{sid}-{g}-{i}']
    if not w['valid']:c['empty']+=1;continue
    if a['event']==w['p'] and tuple(a['answer']) in proj(w,early=True):continue
    c[e[0]+('mode' if a['event']!=w['p'] else 'fit')]+=1
    if i<4 and sid in ['04','25','29','31','35'] and not w['p'] and e=='full':
     print(sid,g,i,[[round(t,3) for t in x] for x in w['a']],[[round(t,3) for t in x] for x in a['fit']],a['answer'],w['valid'][:2])
 if c:print(sid,dict(c))
