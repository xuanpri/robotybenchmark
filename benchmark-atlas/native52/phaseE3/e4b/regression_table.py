from holdout import *
from audit import proj
assert H.name=='reg'
out=[]
for r in rows(V.parent/'e4/test/counterexamples.csv'):
 sid,n,i=r['id'].split('-');path=H/'base'/sid
 checks=read(path/'checks.json')['fail']
 uids=[sid+'-N'+n+'D1P'+str(p)+'-'+i for p in (0,1)]
 failed=[k for k,x in checks.items() if any(z[0] in uids for z in x)]
 a=next(x for x in rows(H/'pairs.csv') if x['id']==r['id'])
 for e in ('full','limited'):
  for uid in uids:
   assert read(H/(sid+'-'+e+'.json'))[uid]['hashes']==read(V.parent/'e4/test'/(sid+'-'+e+'.json'))[uid]['hashes']
 out.append(dict(id=r['id'],before=r['checks'],strict=a['strict'],remaining=failed,passed=int(int(a['strict']) and not failed),original='../../e4/test/summary.html#'+r['id'],evidence='base/'+sid+'/checks.json'))
save(H/'regression.csv',out);print('fixed',sum(x['passed'] for x in out),'of',len(out))
