from holdout import *
from domain import affected
out=[]
for sid in affected:
 for folder in sorted(V.glob('pilot*')):
  path=folder/'base'/sid/'checks.json'
  if path.exists():
   d=read(path)
   out.append(dict(site=sid,batch=folder.name,seed=read(path.parent/'sampling.json')['seed'],**{k:len(d['fail'].get(k,[])) for k in ['A','B','C','D','E1','E2','E3']},ok=int(not d['fail']),evidence=str(path.relative_to(V))))
save(V/'regression.csv',out)
latest={r['site']:r for r in out}
assert len(latest)==16
print('latest calibration checks',len(out),len(latest),[k for k,r in latest.items() if not r['ok']])
q=rows(V/'replay.csv')
assert len(q)==35 and all(r['domain'] or int(r['unstable']) for r in q)
print('Previous failures',len(q),'region exclusions',sum(bool(r['domain']) for r in q),'perturbation only',sum(not r['domain'] for r in q))
