from holdout import *
from domain import affected
from collections import Counter
def loadpair(d):
 return {r['id']:r for r in rows(d/'pair-audit.csv')}
old=V.parent/'r4/test'
data=[loadpair(p) for p in (old,H)]
assert len(data[0])==len(data[1])==936
out=[]
for sid in ['01']+sites:
 q=read(H/'base'/sid/'sampling.json')
 site={'id':sid,'changed':int(sid in affected),'draws':sum(q['counts'].values()),'candidate':q['counts']['candidate']}
 for r5,db in enumerate(data):
  pairs=[r for k,r in db.items() if k.startswith(sid+'-')]
  assert len(pairs)==18
  for k in ['strict','passes_all']:
   site[f'R{4+r5}_{k}']=sum(int(r[k]) for r in pairs)
  for eye in ['full','limited']:
   site[f'R{4+r5}_{eye}']=sum(int(r[eye+str(p)+'_ok']) for p in (0,1) for r in pairs)
 out.append(site)
save(H/'comparison.csv',out)
for flag in [1,0,None]:
 sub=[r for r in out if flag is None or r['changed']==flag]
 print(len(sub),{k:sum(r[k] for r in sub) for k in list(out[0])[2:]})
 print('Failed sites',[(r['id'],18-r['R5_passes_all']) for r in sub if r['R5_passes_all']<18])
