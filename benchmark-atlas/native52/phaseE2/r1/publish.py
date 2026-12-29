"""Fail closed on missing evidence, mismatched images or an unresolved counterexample."""
from criteria import *
from audit import best,common,pair,diff,img
from collections import defaultdict
import ast
V.joinpath('checks').mkdir(exist_ok=True)
notes=dict(x.split('\t') for x in (V/'notes.tsv').read_text().splitlines())
assert set(notes)==set(sites)
source=rows('phaseE2/scenes.csv')
old={r['id']:r for r in rows('phaseE2/pairs.csv')}
jobs={j['id']:j for j in read('jobs.json')['jobs']}
order=read(D/"order.json")
regions=[]
db={};report=[];pairs=[];experiments=[];groups=[]
def locate(pool,u,eye):
 s,g,i=u.split('-');q=V/pool/s/eye/g/i
 return q if q.is_dir() else root(pool,u,eye)
def history(pool,u,eye):
 return [locate(pool,u,eye)/f'{i}.png' for i in range(5)]
def review(s):
 gate=read(V/'gates'/f'{s}.json')
 events=rows(V/'checks'/(s+'-regions.csv'))
 assert len(events)==18 and all(x['weak']=='[]' for x in events),s
 regions.extend(events)
 assert all(row[-1][-1]>=16 for row in gate['pairs'] if row[0]=='base' and row[4]=='full')
 assert not gate['fail'],(s,gate['fail'].keys())
 failures=audit(s)
 assert not failures,(s,failures)
 stage=V/'base'/s;stage=stage/('revised-audit' if (stage/'revised-audit').exists() else 'audit')
 pixels={r['id']:[min(x['area'][j] for x in r['objects']) for j in range(5)] for r in read(stage/(s+'.json'))}
 scores={(q['pool'],q['id']):q for q in gate['records']}
 assert len(scores)==56
 for eye in ['full','limited']:
  aliases=defaultdict(list)
  for (pool,u),q in scores.items():
   paths=history(pool,u,eye)
   assert [sha(p.read_bytes()) for p in paths]==q[eye],(s,u,eye)
   g,i=u.split('-')[1:];w=read(V/pool/s/'worlds.json')[g][int(i)]
   prompt=jobs[u if pool=='base' else u[:-1]+str(w['source'])]['prompt']
   aliases[tuple(prompt)+tuple(q[eye])].append(proj(w,early=True))
  assert all(set.intersection(*a) for a in aliases.values())
  for g in read(V/'base'/s/'worlds.json'):
   js=[dict(jobs[u],h=tuple(q[eye])) for (pool,u),q in scores.items() if pool=='base' and g in u]
   js.sort(key=lambda x:x['world'])
   assert len(js)==len({json.dumps(j['a']) for j in read(V/'base'/s/'worlds.json')[g]})==9
   assert len({tuple(x['prompt']) for x in js})==1
   assert all([i,i%3+1,i//3+1]==[j['world'],j['chain'],j['round']] for i,j in enumerate(js))
   assert not common(js) and pair(js)
   assert eye=='full' or len({v[eye][-1] for (p,u),v in scores.items() if g in u})==1
   keys=[lambda j:0]+[lambda j,i=i:j['h'][i] for i in range(5)]+[lambda j:tuple(sorted(j['h'])),lambda j:j['h'],lambda j:j['round'],lambda j:j['chain']]
   assert best(js,lambda j:order[s].index(j['world'])//3)<9
   groups.append(dict(scene=s,eye=eye,group=g,choices=[x['id'] for x in pair(js)],score=[best(js,f) for f in keys],earliest=[best(js,f,True) for f in keys],same_time=common(js,'time'),same_plan=common(js,'plan')))
 for q in scores.values():
  if q['pool']=='base':
   u=q['id'];g,i=u.split('-')[1:];w=read(V/'base'/s/'worlds.json')[g][int(i)]
   assert jobs[u]['valid']==w['valid']
   experiments.append(dict(id=u,images=[os.path.relpath(x,R.parent) for x in history('base',u,'full')],pixels=pixels[u],valid=w['valid'],prompt=jobs[u]['prompt']))
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(max_workers=6) as executor:
 futures={s:executor.submit(review,s) for s in sites}
for r in source:
 s=r['id'];frozen=s in locked
 if not frozen:futures[s].result()
 entries=[];changed=0
 for u in sorted(u for u in old if u[:2]==s):
  p0=u.replace('P1','P0')
  assert jobs[u]['prompt']==jobs[p0]['prompt'] and jobs[u]['plans']==jobs[p0]['plans']
  paths=[];delta=[]
  for eye in ['full','limited']:
   paths.extend(os.path.relpath(locate('base',z,eye),V) for z in [p0,u])
   d=ast.literal_eval(old[u][eye]) if frozen else [diff(img(a),img(b)) for a,b in zip(history('base',u,eye)[:4],history('base',p0,eye)[:4])]
   assert max(d)>=16
   delta.append(d)
  x,y=opts(jobs[u]),opts(jobs[p0]);changed+=int(x!=y)
  change='无共同可行解' if not x&y else '可行集改变但有交集' if x!=y else '可行集相同'
  entries.append(dict(id=u,paths=paths,delta=delta,change=change))
  pairs.append(dict(id=u,full=delta[0],limited=delta[1],changed=int(x!=y),disjoint=int(not x&y)))
 assert len(entries)==18
 data=dict(id=s,name=r['name'],design=r['design'],result='原版通过 · 保留' if frozen else '复验通过',finding=r['finding'] if frozen else notes[s],pattern=18,changed=changed)
 db[s]=dict(**data,entries=entries)
 report.append(dict(**data,prior=r['result'],A_B_C_D_E1='沿用' if frozen else '56/56',E2_P1='18+10',E2_P0='0/28',evidence='../scenes.csv' if frozen else 'checks/'+s+'.csv'))
 print(s,flush=True)
assert len(db)==52 and len(pairs)==936 and len(experiments)==1440 and len(groups)==320
groups.sort(key=lambda v:(v['scene'],v['eye'],v['group']))
regions.sort(key=lambda v:v['id'])
experiments.sort(key=lambda v:v['id'])
for name,data in [('scenes',report),('pairs',pairs),('shortcuts',groups),('regions',regions)]:save(V/(name+'.csv'),data)
(V/'gallery.json').write_text(json.dumps(experiments,ensure_ascii=False))
page=(V.parent/'review.in').read_text().replace('__DATA__',json.dumps(db,ensure_ascii=False)).replace('../phaseE1/review.html','../../phaseE1/review.html').replace('语义核查','语义复验 R1').replace('全场形态命中','主测事件命中').replace('每个场地只展示','本页含 40 个复验场地和 12 个原版场地。每个场地只展示')
(V/'review.html').write_text(page)
