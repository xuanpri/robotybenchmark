"""Post-run only. Group by exact RGB observations to bound any fixed-frame policy."""
import json,itertools,hashlib
from collections import Counter,defaultdict
from pathlib import Path
from PIL import Image
read=lambda f:json.loads(Path(f).read_text())
allruns=read('results.json')
for level in [1,2]:
 d=read(f'audit/tree{level}.json');ws=d['worlds'];seeds=range(8);routes=range(level)
 paths={(s,k):read(f'audit/{level}-{s}-{k}.json') for s in seeds for k in routes}
 wins=[set(w['wins']) for w in ws]
 a,b=next((i,j) for i,j in itertools.combinations(seeds,2) if not wins[i]&wins[j])
 assert [a,b]==d['blindCandidate']['members']
 reasons=[]
 def check(x,msg):
  if not x and msg not in reasons:reasons.append(msg)
 def best(key):
  groups=defaultdict(list)
  for s in seeds:groups[key(s)].append(s)
  return dict(maxWins=sum(max(Counter(x for s in group for x in wins[s]).values()) for group in groups.values()),groups=list(groups.values()))
 def history(ts,eye='l',unordered=False):
  def key(s):
   seq=[paths[s,0][t][eye] for t in ts]
   return tuple(sorted(seq) if unordered else seq)
  return best(key)
 bounds={eye:{''.join(map(str,ts)):history(ts,eye) for n in range(1,5) for ts in itertools.combinations(range(4),n)} for eye in ['l','f']}
 for eye in bounds:
  check(all(bounds[eye][str(t)]['maxWins']<=4 for t in range(4)),'SINGLE_FRAME')
  check(bounds[eye]['03']['maxWins']<=4,'ENDPOINT_SHORTCUT')
 check(bounds['l']['0123']['maxWins']==8,'INSUFFICIENT_HISTORY')
 check(not wins[a]&wins[b],'SHARED_FIXED_TIMING')
 check(all(w['oracle']['status']=='success' for w in ws),'ORACLE')
 choices=[sorted({op[0] for op in w}) for w in wins]
 if level==2:check(not set(choices[a])&set(choices[b]),'SHARED_TRAY')
 for (s,k),rows in paths.items():
  expect={n['t'] for n in ws[s]['nodes'] if n['status']=='running' and ('route'+str(k) in n['path'] or n['t']<=5)}
  assert [r['t'] for r in rows]==sorted(expect)
  check(max(r.get('change',0) for r in rows)>=16,'WEAK_IMAGE_HISTORY')
  check(max(r.get('evolution',0) for r in rows)>=16,'NO_FULL_EVOLUTION_WHILE_STATIONARY')
  for i,r in enumerate(rows):
   check(r['full']>=32 and min(r['target'])>=12,'FULL_MASK')
   if r['t']<=3:check(r['limited']>=12,'NO_EVIDENCE')
   else:
    check(r['limited']==0,'LIMITED_TARGET_VISIBLE')
    check(r['l']==paths[0,k][i]['l'],'REOBSERVATION_LEAK')
   if i<=3:assert r['l']==paths[s,0][i]['l']
 for k in routes:
  check(any(x['f']!=y['f'] for x,y in zip(paths[a,k],paths[b,k]) if x['t']>=5),'NO_FULL_SEPARATION')
 diff=[r['difference'] for r in paths[b,0][:4]]
 check(max(diff)>=16 and diff[0]==diff[3]==0,'PAIR_HISTORY')
 tests=[r for r in allruns if r['l']==level]
 for run in tests:
  s=run['s'];k=int(next(x['action'][-1] for x in run['steps'] if x['action'].startswith('route')))
  eye=run['v'][0]
  for x in run['steps']:
   pix=Image.open(f"runs/{run['id']}/{x['t']}.png").convert('RGBA').tobytes()
   assert hashlib.sha256(pix).hexdigest()==next(r[eye] for r in paths[s,k] if r['t']==x['t'])
  if s in (a,b):check(run['outcome']=='success','NO_IMAGE_HISTORY_WITNESS')
 allrows=sum(paths.values(),[])
 cert=dict(version='01-history-v1',level=level,members=[a,b],eligibility='VISUAL_VALIDATED' if not reasons else 'INTERACTIVE',reasons=reasons,
  oracle=sum(w['oracle']['status']=='success' for w in ws),prefixes=sum(len(w['nodes']) for w in ws),terminals=sum(n['status']!='running' for w in ws for n in w['nodes']),
  pairedWins=[sorted(wins[a]),sorted(wins[b])],trays=choices,sharedChoices=sorted(set(choices[a])&set(choices[b])),historyDifference=diff,
  rows=len(allrows),minFull=min(r['full'] for r in allrows),minGroup=min(min(r['target']) for r in allrows),maxHidden=max(r['limited'] for r in allrows if r['t']>=5),
  stationaryMin=min(r['evolution'] for r in allrows if 'evolution' in r),fixed=best(lambda s:0),bounds=bounds,unordered=history(range(4),unordered=True),
  witness=[r['id'] for r in tests if r['outcome']=='success'],coverage='All public nonterminal observations, all eight seeds and every tray, wait through tick 31. All terminal commands enumerated separately.')
 Path(f'audit/L{level}-certification.json').write_text(json.dumps(cert,indent=2))
 print(level,cert['eligibility'],reasons,{k:v['maxWins'] for k,v in bounds['l'].items()},cert['fixed'],[(k,cert[k]) for k in ['prefixes','terminals','minFull','minGroup','maxHidden','stationaryMin']])
