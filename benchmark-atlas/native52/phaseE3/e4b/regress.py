from holdout import *
from refine import robust,circular
from design import predict
from audit import proj
for s in (15,17,25,31,41):
 for eye in ['full','limited']:
  if s in (15,17) and eye=='full' or s==41 and eye=='limited':continue
  sid=str(s);dest=H/(sid+'-'+eye+'.json')
  db=read(V.parent/'e4/test'/dest.name);d=read(H/'base'/sid/'worlds.json')
  for uid,q in db.items():
   _,g,i=uid.split('-');w=d[g][int(i)]
   if s in (25,31):circular(s,q)
   else:robust(s,q)
   opt=valid(s,q['fit'],q['event'])
   if opt:q['start'],q['pick']=opt[0]
   q['answer']=predict(s,q['fit'],q['event'],params[sid],[q['start'],q['pick']])
   if tuple(q['answer']) not in proj(w,early=True) or q['event']!=w['p']:print(uid,eye,q['answer'],w['valid'][0])
  dest.write_text(json.dumps(db))
