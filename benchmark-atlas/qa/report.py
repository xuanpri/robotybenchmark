from metrics import *
from collections import Counter,defaultdict
import csv,base64
tasks=definitions()
art=style(tasks)
pause=load(P/'pause.json')
assert pause['version']==version and sha256((P/'前提条件.md').read_bytes()).hexdigest()==pause['protocolHash']
assert sha256((R/'collection/app.bundle').read_bytes()).hexdigest()==pause['bundleHash']
protocol=pause['protocol']
old={x['id']:x for x in load(R/'style-review/logic/summary.json')['levels']}
smoke=load(R/'style-review/logic/oracles.json')
def analyze(id,spec):
 raw=load(P/'raw'/f'{id}.json')
 legacy=load(R/'style-review/logic/final'/f'{id}.json')
 m=load(P/'motion'/f'{id}.json')
 ws=load(P/'worlds'/f'{id}.json')['worlds']
 assert raw['version']==version==m['version']
 rows=raw['timeline'];hz=cfg['hz']
 assert len(rows)==len(legacy['rows'])==ws[0]['log'][-1][2]*hz+1
 samples=raw['samples'];assert [s['seed'] for s in samples]==cfg['seeds']
 counts=Counter(n['status'] for w in ws for n in w['nodes'])
 assert sum(counts.values())-len(ws)==m['edges']
 oracle=sum(w['status']=='success' for w in ws)
 regression=all(w['matches'] and w['rejected'] and w['plan'] in w['wins'] for w in ws)
 wins=[set(map(tuple,w['wins'])) for w in ws];common=sorted(set.intersection(*wins),key=lambda x:(len(x),x))
 def first(path):return next((a for a in path if a not in ['wait','prepare','observe','walk']),None)
 choices=[sorted(set(first(p) for p in world)) for world in wins]
 shared=sorted(set.intersection(*map(set,choices)))
 def timing(w):
  ends={tuple(n['path']):n['t'] for n in w['nodes']}
  return sorted(set((first(p),ends[tuple(p[:p.index(first(p))])],ends[tuple(p)]) for p in w['wins']))
 pairs=[(i,j) for i in range(8) for j in range(i+1,8) if not wins[i]&wins[j]]
 pair=pairs[0] if pairs else None
 separation=raw['distances'][pair[0]][pair[1]] if pair else None
 # A time-stamped exact image lookup is only a development-set counterexample.
 def lookup(key):
  classes=defaultdict(list)
  for j,s in enumerate(samples):classes[key(s)].append(j)
  return all(set.intersection(*(wins[i] for i in g)) for g in classes.values())
 last=lookup(lambda s:(s['t'],s['current']))
 single=lookup(lambda s:s['history'][1]['hash'])
 hist=lookup(lambda s:tuple(x['hash'] for x in s['history']))
 unordered=lookup(lambda s:tuple(sorted(x['hash'] for x in s['history'])))
 firstChoice=samples[0]['t']
 early=[s['seed'] for s,w in zip(samples,ws) if any(s['mask']) and any(p[len(s['prefix'])]!='wait' for p in w['wins'])]
 def active(r,i):
  return id[:2]!='41' or i==0 or smoke[id][0]['smoke'][r['k']][i-1]>0
 bad=[];small=[];thin=[];edge=[];occ=[];series=[];drift=[]
 for row,baseline in zip(rows,legacy['rows']):
  k=row['k'];g=[g for i,g in enumerate(row['full']) if active(row,i)]
  if [x['n'] for x in row['full']]!=baseline['full']:drift.append(k)
  n=min(x['n'] for x in g)
  if n<H['fullGroup'] or row['total']<H['fullTotal']:bad.append(k)
  if n<Q['area']:small.append(k)
  if any(min(x.get('w',0),x.get('h',0))<Q['shortSide'] for x in g):thin.append(k)
  if any(x.get('border') for x in g):edge.append(k)
  if any(x.get('isolated') and x['n']/x['isolated']<Q['visibleFraction'] for x in g):occ.append(k)
  series.append([n,row['total'],sum(baseline['limited'])])
 decision=legacy['decision'];work=old[id]['now']['work']
 blind=next((k for k in range(hz+1,decision+1) if not series[k][2]),None)
 leak=[k for k in range(blind if blind!=None else decision,work+1) if series[k][2]>H['hiddenPixels']]
 if legacy['boundary'] or blind is None:leak.append(decision)
 seen=[t for t in spec['observation']['oracleTicks'] if t<=firstChoice and series[t*hz][2]>=H['fullGroup']]
 span=max(seen)-min(seen) if len(seen)>1 else 0
 dynamic=[changes(a,b) for a,b in zip(rows[0]['limited'],rows[hz]['limited'])]
 cut={'move':Q['displacement'],'angle':Q['angle'],'color':Q['deltaE00'],'height':Q['height'],'shape':Q['areaChange'],'pixels':Q['changedPixels']}
 features=[k for k in spec['featureFamilies'] if k in cut]
 def weak(g):return not g or g['pixels']<cut['pixels'] or (features and all(g[k]<cut[k] for k in features))
 weakGroups=[i+1 for i,g in enumerate(dynamic) if active(rows[hz],i) and weak(g)]
 short=span<protocol['observeMinSec'] or len(seen)<protocol['minVisibleSamples']
 contact=[];near=[];terminal=[]
 for ix,b in enumerate(raw['branches']):
  for k,p in enumerate(b['phys']):
   if any(x is None or abs(x)>H['contactM'] for x in p['gaps']):contact.append([ix,k])
   if p['near']:near.append([ix,k])
  if ix and (b['row']['total']<H['fullTotal'] or any(x['n']<H['fullGroup'] for x in b['row']['full'])):terminal.append(ix)
 flags=[]
 if oracle!=8 or not regression or m['invalid']:flags.append('runner')
 if not pause['results'][id]['pass']:flags.append('clock')
 if bad or leak:flags.append('visibility')
 if common:flags.append('fixed')
 if early:flags.append('early')
 if separation!=None and separation<Q['historyPixels']:flags.append('pair')
 if contact or near:flags.append('contact')
 if any(k in m['counts'] for k in ['jump','tipJump','loadJump']):flags.append('jump')
 if 'speed' in m['counts'] or 'reach' in m['counts']:flags.append('motion')
 if terminal:flags.append('terminal')
 if small or thin or edge or occ:flags.append('readability')
 if weakGroups:flags.append('dynamic')
 if spec['requiresClarification']:flags.append('reference')
 if art[id]['alerts']:flags.append('style')
 if short:flags.append('short')
 if single:flags.append('single')
 if drift:flags.append('drift')
 return dict(id=id,spec=spec,flags=flags,oracle=oracle,counts=counts,firstChoice=firstChoice,seen=seen,span=span,
  common=common[:1],shared=shared,choices=choices,windows=[timing(w) for w in ws],pair=pair,separation=separation,last=last,single=single,hist=hist,unordered=unordered,early=early,
  firstVisible=[s['seed'] for s in samples if any(s['mask'])],pause=pause['results'][id]['pass'],wall=round(pause['results'][id]['elapsed']),
  motion=m,near=near,contact=contact,terminal=terminal,paths=[{k:b[k] for k in ['path','status','end']} for b in raw['branches']],
  frames=len(rows),series=series,minGroup=min(x[0] for x in series),minTotal=min(x[1] for x in series),blind=blind,decision=decision,work=work,bad=bad,leak=sorted(set(leak)),small=small,thin=thin,edge=edge,occ=occ,drift=drift,dynamic=dynamic,weakGroups=weakGroups,
  art=art[id],meshes=raw['meshes'],triangles=round(raw['triangles']),scale=raw['scale'],former=old[id]['note'])
data=[analyze(k,v) for k,v in tasks.items()]
for a,b in zip(data[::2],data[1::2]):
 structural=set(b['spec']['actions'])-set(a['spec']['actions'])
 diff=sum(x!=y for x,y in zip(a['windows'],b['windows']))
 b['levelDelta']={'added':sorted(structural),'differentWindows':diff}
 if not structural and not diff:b['flags'].append('level')
stats=dict(levels=len(data),seeds=sum(d['oracle'] for d in data),frames=sum(d['frames'] for d in data),steps=sum(d['motion']['samples'] for d in data),counts=sum((d['counts'] for d in data),Counter()),flags=Counter(k for d in data for k in d['flags']),pause=sum(d['pause'] for d in data))
print(stats)
write(P/'results.json',dict(stats=stats,protocol=protocol,pipeline=version,data=data))
with (P/'验收表.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow('编号 场景 Oracle 暂停通过 观察秒数 可见时刻 全景最低单组 低于硬门槛帧 遮挡重现帧 可提前成功种子 共用成功策略 首动作交集 首对 首秒差异像素 首秒查表可全解 动态弱组 接地疑点帧数 近障疑点帧数 标记 证据'.split())
 for d in data:w.writerow([d['id'],d['spec']['title'],d['oracle'],d['pause'],d['span'],d['seen'],d['minGroup'],d['bad'],d['leak'],d['early'],d['common'],d['shared'],d['pair'],d['separation'],d['single'],d['weakGroups'],len(d['contact']),len(d['near']),','.join(d['flags']),'raw/'+d['id']+'.json'])
