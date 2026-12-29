"""Promote only complete, independently measured Full experiments. Keep v2.1 hardlinks intact."""
from publish import P,read,save,csvout,shutil
from score import *
prev=P/'v21'
old=read(prev/'measurements.json')
views=read(Path('tune.json'))
oldviews=read(prev/'full-camera.json')
versions=read(prev/'release.json')
oldhash=read(prev/'jobs.json')['hashes']
oldsmall=set(read(prev/'evidence/audit.json')['review'])
changes=read(P/'changes.json')
rows=[];trials=[];evidence={};pending=[];publish='--publish' in sys.argv
for sid in sorted(old):
 s=int(sid);key=str(s)
 a=old[sid]['after'];q=summaries(a);stage=versions[sid];b=a
 if q['clear']!=36:
  assert sid in changes
  for stage in [f'tune{i}' for i in range(12,0,-1)]:
   r=load(stage,s)
   if not r or not valid(stage,s):continue
   if summaries(r)['clear']==36:
    b=r;break
  else:
   pending.append(sid);continue
  assert read(P/stage/(sid+'.src.json')).get(key)==views.get(key),sid
  versions[sid]=stage
 else:assert oldviews.get(key)==views.get(key)
 ids={r['id']:r for r in b}
 b=[ids[v['id']] for v in a]
 assert len(a)==len(ids)==36
 evidence[sid]=dict(before=a,after=b)
 rows.append(dict(scene=sid,name=read(Path('../design52/variables52.json'))[s-1]['场景'],feature=names[s-1],stage=stage,full_changed=int(key in views),camera_revised=int(views.get(key)!=oldviews.get(key)),local_variant=stage if sid in changes else 'before',revision=changes.get(sid,'保留上一版'),old_small=sum(x['id'] in oldsmall for x in a),**{'before_'+k:v for k,v in q.items()},**summaries(b)))
 for x,y in zip(a,b):
  ident=x['id'];_,g,i=ident.split('-')
  for j,digest in enumerate(y['sha']):
   rel=Path('frames',sid,g,i,str(j)+'.png')
   assert x['sha'][j]==oldhash[str(rel)]
   src=P/stage/rel if sid in changes else prev/rel
   assert hashlib.sha256(src.read_bytes()).hexdigest()==digest
  trials.append(dict(id=ident,stage=stage,old_small=int(ident in oldsmall),before='、'.join(x['marks']),after='、'.join(y['marks']),minimum=min(min(v['area']) for v in y['objects']),ratio=min(min(v['ratio']) for v in y['objects'])))
 print(sid,stage,q['clear'],'->',summaries(b)['clear'])
assert not pending,pending
assert len(changes)==32
if publish:
 for sid in changes:
  stage=versions[sid]
  for src in (P/stage/'frames'/sid).glob('*/*/*.png'):
   rel=src.relative_to(P/stage)
   shutil.copyfile(src,rel.with_suffix('.new'));rel.with_suffix('.new').replace(rel)
  shutil.copyfile(P/stage/(sid+'.probe'),Path('evidence',sid+'.json'))
 shutil.copyfile('tune.js','variables.js')
 save(Path('full-camera.json'),views);save(P/'release.json',versions)
 csvout(P/'scenes.csv',rows);csvout(P/'trials.csv',trials)
 (P/'measurements.json').write_text(json.dumps(evidence,ensure_ascii=False,separators=(',',':')))
print('Camera revisions',sum(r['camera_revised'] for r in rows),'old small',len(oldsmall),'clear',sum(r['clear'] for r in rows))
