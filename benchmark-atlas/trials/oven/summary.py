import json,glob,collections
from pathlib import Path
load=lambda f:json.loads(Path(f).read_text())
result={}
for l in [1,2]:
 folder=f'oven-{l}/'
 h=load(folder+'headless.json');cert=load(folder+'certification.json')
 w=[set(r['wins']) for r in h['worlds']]
 a,b=cert['members']
 routes=[set(op[0] for op in r) for r in w]
 fixed=set.intersection(*w)
 def usable(index):
  groups=collections.defaultdict(list)
  for d in cert['histories']:groups[d['key'].split('.')[index]].append(d['seed'])
  return [dict(seeds=g,ops=sorted(set.intersection(*(w[n] for n in g)))) for g in groups.values()]
 detail=dict(pair=[a,b],common=sorted(fixed),pairCommon=sorted(w[a]&w[b]),sharedRoutes=sorted(routes[a]&routes[b]),oppositeRoutes=[p['members'] for p in h['pairs'] if not routes[p['members'][0]]&routes[p['members'][1]]],singleFrame0=usable(0),singleFrame1=usable(1),eligibility=cert['eligibility'],reasons=cert['reasons'],historyDifference=cert['historyDifference'])
 count=collections.Counter();bad=[];lo=999999;total=999999
 for seed in range(8):
  for k in range(l):
   f=folder+f'{seed}-{k}.json'
   if not Path(f).exists():continue
   d=load(f);count['runs']+=1
   assert d['ends']==[[t,end,r] for route,t,r,end in h['worlds'][seed]['rows'] if route==k]
   outcomes={f'execute@{t}':r for t,end,r in d['ends']}
   count.update(r for t,end,r in d['ends']);count['idleTimeout']+=1
   for row in d['rows']:
    tag=row['tag'];t=row['t'];m=min(row.get('targets',[row['full']]))
    lo=min(lo,m);total=min(total,row['full']);count['frames']+=1
    count[outcomes.get(tag,tag)+'Frames']+=1
    if tag=='prefix' and t==int(t) and t!=2:count['observationsWithRepeatedPrefixes']+=1
    if m<12 or row['full']<32 or (tag=='prefix' and ((t>=3 and row['limited']) or (t in [0,1] and row['limited']<12))):bad.append([seed,k,row])
 detail.update(counts=count,minTarget=lo,minTotal=total,violations=bad)
 print(l,count,len(bad),lo,total,detail['singleFrame1'])
 result[l]=detail
Path('checks.json').write_text(json.dumps(result,indent=1))
