from common import *
for sid in sites:
 for eye in ['full','limited']:
  f=V/eye/(sid+'.json')
  if not f.exists():continue
  d=read(f);a=[(u,q) for pool in ['base','cross'] for u,q in d[pool].items()]
  bad=sum(q.get('mode')!=int(u[-3]) for u,q in a)
  if bad or any(not q['hit'] for u,q in a) or any(not q.get('fit') for u,q in a):print(sid,eye,'mode',bad,'hit',sum(q['hit'] for u,q in a),str(a[0][1].get('fit'))[:45])
