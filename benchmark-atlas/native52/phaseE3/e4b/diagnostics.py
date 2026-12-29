"""Post-score diagnostics only. Retain every original prediction including missing answers."""
from holdout import *
from audit import proj
from scope import sites6
from collections import Counter
details=[];rollup=[]
for sid in sites6:
 worlds=read(H/'base'/sid/'worlds.json')
 for eye in ('full','limited'):
  preds=read(H/f'{sid}-{eye}.json')
  assert len(preds)==36
  local=[]
  for uid,q in sorted(preds.items()):
   _,g,i=uid.split('-');w=worlds[g][int(i)]
   a=q.get('answer') or [None,None];t,k=a;first=w['valid'][0][0]
   early=proj(w,early=True);event=q.get('event')==w['p']
   feasible=tuple(a) in proj(w);match=tuple(a) in early
   reason=('missing' if t is None else 'event' if not event else 'exact' if match else 'later_feasible' if feasible else 'time_only' if k in {b for _,b in early} else 'plan_only' if t==first else 'time_and_plan')
   local.append(dict(site=sid,eye=eye,id=uid,event=int(event),time=int(t==first),plan_at_earliest=int(k in {b for _,b in early}),feasible=int(feasible),exact=int(event and match),predicted=t,plan=k,earliest=first,delta=t-first if t is not None else '',reason=reason,valid=w['valid'],link='summary.html#'+sid+'-'+g[1]+'-'+i))
  details+=local
  rollup.append(dict(site=sid,eye=eye,**{k:sum(r[k] for r in local) for k in ('event','time','plan_at_earliest','feasible','exact')}))
save(H/'decisions.csv',details);save(H/'by-eye.csv',rollup)
for eye in ('full','limited'):
 a=[r for r in details if r['eye']==eye]
 print(eye,Counter(r['reason'] for r in a),{k:sum(r[k] for r in a) for k in ('event','time','plan_at_earliest','feasible','exact')})
 for s in rollup:
  if s['eye']==eye and s['exact']<36:print(s['site'],s['exact'],Counter(r['reason'] for r in a if r['site']==s['site'] and not r['exact']))
 assert sum(r['exact'] for r in a)==sum(int(r[eye]) for r in rows(H/'summary.csv'))
for key in ['first_diff','visibility_fail','late_diff','plan8','time8','both','strict']:
 print(key,sum(int(r[key]) for r in rows(H/'summary.csv')))
print('failed sites',[(r['id'],r['strict']) for r in rows(H/'summary.csv') if int(r['strict'])!=18])
