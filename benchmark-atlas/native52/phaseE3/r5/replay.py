from holdout import *
from domain import *
from collections import defaultdict
prior=V.parent/'r4/test'
out=[]
for r in rows(prior/'counterexamples.csv'):
 sid,n,i=r['id'].split('-');d=read(prior/'base'/sid/'worlds.json')
 block={g:ws[int(i)] for g,ws in d.items()}
 why=guard(int(sid),block)
 c=sum(cost(int(sid),w,valid) for w in block.values())
 out.append(dict(id=r['id'],seed=r['seed'],checks=r['checks'],domain=why or '',unstable=c,link='../r4/test/summary.html#'+r['id']))
 print(r['id'],why,c)
save(V/'replay.csv',out)
