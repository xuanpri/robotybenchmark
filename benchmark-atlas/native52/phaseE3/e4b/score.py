from holdout import *
from audit import proj
for sid in sys.argv[1:]:
 d=read(H/'base'/sid/'worlds.json')
 for eye in ['full','limited']:
  if not (H/(sid+'-'+eye+'.json')).exists():continue
  for uid,q in read(H/(sid+'-'+eye+'.json')).items():
   _,g,i=uid.split('-');w=d[g][int(i)]
   if tuple(q.get('answer') or []) not in proj(w,early=True) or q.get('event')!=w['p']:print(uid,eye,q.get('answer'),w['valid'][0],q.get('event'))
