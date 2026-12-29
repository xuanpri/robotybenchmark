from common import *
import ast,collections
from audit import common
from cycle import cycle
from r3 import maxhit
from compare3 import offset
info={r['id']:r for r in rows('phaseE2/scenes.csv')}
note=dict(x.split(' ',1) for x in (V/'mechanisms.txt').read_text().splitlines())
jobs={j['id']:j for j in read('jobs.json')['jobs']}
manifest={e:dict(jobs=[],hashes={}) for e in ('full','limited')}
db={};gallery=[];summary=[];allpairs=[]
for sid in ['01']+sites:
 oven=sid=='01';d=V.parent/'oven' if oven else V/'results'/sid
 raw=read(d/'base/01/worlds.json' if oven else d/'base.json')
 gate=read(d/'gates/01.json' if oven else d/'gates.json')
 assert not gate['fail'] and len(gate['records'])==56 and len(gate['pairs'])==48
 assert all(x[-1][-1]>=16 for x in gate['pairs'] if x[0]=='base' and x[4]=='full')
 marks={(r['pool'],r['id']):r for r in gate['records']}
 if not oven:
  events=rows(V/'checks'/(sid+'.csv'))
  assert len(events)==56 and all(r['detected']==r['p'] for r in events)
  assert all(r['weak']=='[]' for r in rows(V/'checks'/(sid+'-regions.csv')))
  scores=rows(d/'scores.csv');assert len(scores)==112 and all(r['correct']=='1' and ast.literal_eval(r['hashes'])==marks[r['pool'],r['id']][r['eye']] for r in scores)
  for e in ['full','limited']:
   alias=collections.defaultdict(list)
   for pool,world in [('base',raw),('cross',read(d/'cross.json'))]:
    for g,l in world.items():
     for i,w in enumerate(l):
      u=sid+'-'+g+'-'+str(i)
      alias[tuple(jobs[u]['prompt'])+tuple(marks[pool,u][e])].append(proj(w,early=True))
   assert all(set.intersection(*q) for q in alias.values())
  act=rows(d/'actions.csv')
  assert all(int(q['P0'])*int(q['P1'])==0 for q in act)
  for r in rows(d/'groups.csv'):
   assert any(q[0]=='base' and q[4]==r['eye'] and [q[1],q[2]]==[sid+'-'+r['group']+'-'+str(i) for i in ast.literal_eval(r['pair'])] for q in gate['pairs'])
 audit=d/'base/01/audit' if oven else V/'base'/sid/'audit'
 if (audit.parent/"revised-audit").exists():audit=audit.parent/"revised-audit"
 px={r['id']:[min(x['area'][j] for x in r['objects']) for j in range(5)] for r in read(audit/(sid+'.json'))}
 def path(u,e):
  _,g,i=u.split('-')
  return d/'base/01'/e/g/i if oven else frames('base',u,e)
 entries=[];delay=collections.Counter();exact=collections.Counter()
 records=rows(d/('decisions.csv' if oven else 'pairs.csv'))
 for r in records:
  u=r['id'];_,g,i=u.split('-');normal=u.replace('P1','P0')
  a,b=ast.literal_eval(r['P0']),ast.literal_eval(r['P1'])
  assert a and b and not set(map(tuple,a))&set(map(tuple,b))
  assert a==raw[g[:-1]+'0'][int(i)]['valid'] and b==raw[g][int(i)]['valid']
  dt=not {t for t,k in a}&{t for t,k in b};dp=not {k for t,k in a}&{k for t,k in b}
  kind='时间和方案都须改变' if dt and dp else '须改时间' if dt else '须换方案' if dp else '时间与方案的组合须改变'
  for t,k in b:
   if k==a[0][1]:
    delay[t-a[0][0]]+=1
    if t==b[0][0]:exact[t-a[0][0]]+=1
  paths=[os.path.relpath(path(v,e),V) for e in ['full','limited'] for v in [normal,u]]
  first=any(marks['base',normal][e][0]!=marks['base',u][e][0] for e in ['full','limited'])
  assert not first,u
  entries.append(dict(id=u,paths=paths,change=kind,P0=a,P1=b,future=ast.literal_eval(r['future']),first=first))
  allpairs.append(dict(id=u,P0=a,P1=b,intersection=[],time=int(dt),plan=int(dp),type=kind,first=int(first)))
 assert len(entries)==18
 assert len(raw)==4
 for g,ws in raw.items():
  assert max(maxhit(ws,j) for j in (0,1))<=7,(sid,g)
  assert len(ws)==9 and not common(ws,"plan") and not common(ws,"time"),(sid,g)
  for i,w in enumerate(ws):
   u=f'{sid}-{g}-{i}'
   for e,m in manifest.items():
    files=[os.path.relpath(path(u,e)/f'{j}.png',R) for j in range(5)]
    hashes=marks['base',u][e]
    for f,h in zip(files,hashes):
     assert sha(Path(f).read_bytes())==h
     m['hashes'][f]=h
    prompt=jobs[u]['prompt']
    if e=='limited':prompt=[x.replace('全景','第一人称画面') for x in prompt]
    m['jobs'].append(dict(jobs[u],images=files,prompt=prompt,valid=w['valid']))
    if not oven and e=='full':gallery.append(dict(id=u,images=['native52/'+x for x in files],valid=w['valid'],pixels=px[u],prompt=prompt))
 paired=allpairs[-18:];a=sum(r['time'] for r in paired);b=sum(r['plan'] for r in paired)
 changed=not oven and any(w['valid']!=jobs[f'{sid}-{g}-{i}']['valid'] for g,l in raw.items() if g.endswith('0') for i,w in enumerate(l))
 summary.append(dict(id=sid,name=info[sid]['name'],P0_changed=int(changed),main=36,diagnostic=20,full=56,limited=56,disjoint=18,time=a,plan=b,first=sum(r['first'] for r in paired),fixed_shift=max(delay.values(),default=0),earliest_shift=max(exact.values(),default=0),response=note[sid]))
 shift=max(offset(raw)[0].values(),default=0)
 assert shift<=14 and (sid!='18' or shift<=11)
 db[sid]=dict(shift=shift,caps={g:[maxhit(l,1),maxhit(l,0)] for g,l in raw.items()},name=info[sid]['name'],entries=entries,design=note[sid],time=a,plan=b,changed=changed)
assert len(allpairs)==936 and len(gallery)==1836
for e,m in manifest.items():(V/f'jobs-{e}.json').write_text(json.dumps(m,ensure_ascii=False))
save(V/'scenes.csv',summary);save(V/'pairs.csv',allpairs)
(V/'gallery.json').write_text(json.dumps(gallery,ensure_ascii=False))
(V/'review.html').write_text((V/'review.in').read_text().replace('__DATA__',json.dumps(db,ensure_ascii=False,separators=(',',':'))))
for scope in [allpairs[18:],allpairs]:print(len(scope),collections.Counter(x['type'] for x in scope),sum(x['first'] for x in scope))
print('P0 changed',[r['id'] for r in summary if r['P0_changed']])
