"""Post-hoc replication of high single-frame results. No E4 labels used for prediction."""
from single import *
out=[]
for sid,j in [('25',1),('31',2),('44',2)]:
 for eye in ('full','limited'):
  for n in [2,3]:
   sets={}
   for label,path in [('R4',V.parent/'r4/test'),('R5',V.parent/'r5/test'),('E4',H)]:
    d=path/'base'/sid
    keys,z,h=pixels(d,eye,n)
    ws=read(d/'worlds.json')
    sets[label]=z[:,j],[ws[g][i] for g,i in keys],[x[j] for x in h]
   for ref,query in [('R4','R5'),('R4','E4'),('R5','E4')]:
    x,a,h=sets[ref];y,b,k=sets[query]
    ix=cdist(y,x,'sqeuclidean').argmin(1)
    choices=[tuple(a[i]['valid'][0]) for i in ix]
    out.append(dict(site=sid,eye=eye,n=n,second=j,reference=ref,query=query,identical=sum(v in h for v in k),hit=sum(v in proj(w,early=True) for v,w in zip(choices,b)),mode=sum(a[i]['p']==w['p'] for i,w in zip(ix,b)),questions=len(k)))
save(H/'single-replication.csv',out)
