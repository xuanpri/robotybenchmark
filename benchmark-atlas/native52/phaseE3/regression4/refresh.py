from common import *
from design import predict,physics
for sid in sys.argv[1:]:
 assert sid in revised
 p=read(V/'params.json')[sid]
 d=V/'results'/sid
 scores=[]
 for pool in ['base','cross']:
  w=src(pool,sid)
  for g,l in w.items():
   for i,x in enumerate(l):
    u=f'{sid}-{g}-{i}';x['valid'],x['logs']=physics(int(sid),x['a'],x['p'],p,True)
    for eye in ('full','limited'):
     q=read(V/eye/(sid+'.json'))[pool][u]
     pick=predict(int(sid),q['fit'],q['mode'],p,[q['start'],q['pick']])
     scores.append(dict(pool=pool,id=u,eye=eye,pick=pick))
  (d/(pool+'.json')).write_text(json.dumps(w))
 save(d/'scores.csv',scores)
