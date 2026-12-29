"""Secondary E4 baselines. Select using only a frame or a history plus the public site & count."""
from holdout import *
from audit import proj
import numpy as np,cv2,hashlib,time
from collections import defaultdict,Counter
from scipy.spatial.distance import cdist
from scipy.optimize import linear_sum_assignment
cv2.setNumThreads(1)
times=[0,1,2,3,5]
def pixels(d,eye,n):
 keys=[(f'N{n}D1P{p}',i) for p in (0,1) for i in range(9)]
 x=[];hashes=[]
 for g,i in keys:
  xs=[];hs=[]
  for j in range(5):
   rgb=cv2.imread(str(d/eye/g/str(i)/f'{j}.png'))
   assert rgb.shape==(320,512,3)
   hs.append(hashlib.sha256(rgb.tobytes()).hexdigest())
   xs.append(cv2.resize(rgb,(128,80),interpolation=cv2.INTER_AREA).ravel())
  x.append(xs);hashes.append(tuple(hs))
 return keys,np.array(x),hashes
def run(sid):
 path=H/'base'/sid
 ref=[V.parent/v/'test/base'/sid for v in ['r4','r5']]
 rows=[];summary=[]
 for eye in ['full','limited']:
  for n in [2,3]:
   keys,x,h=pixels(path,eye,n)
   train=np.concatenate([pixels(d,eye,n)[1] for d in ref])
   # The train and test labels are isolated. Exact-distance ties take the first reference.
   a=[tuple(w['valid'][0]) for d in ref for q in [read(d/'worlds.json')] for g,i in keys for w in [q[g][i]]]
   costs=np.stack([cdist(x[:,j],train[:,j],'sqeuclidean') for j in range(5)])
   model={f't{t}':costs[j] for j,t in enumerate(times)}
   model['ordered']=costs.sum(0)
   # Min-cost matching of the four early frames. The decision frame stays at t=5.
   d=cdist(x[:,:4].reshape(72,-1),train[:,:4].reshape(144,-1),'sqeuclidean').reshape(18,4,36,4)
   unordered=costs[-1].copy()
   for i in range(18):
    for j in range(36):
     m=d[i,:,j,:];unordered[i,j]+=m[linear_sum_assignment(m)].sum()
   model['unordered']=unordered
   predictions={name:[a[k] for k in dist.argmin(1)] for name,dist in model.items()}
   truth=read(path/'worlds.json')
   ok=[proj(truth[g][i],early=True) for g,i in keys]
   allok=[proj(truth[g][i]) for g,i in keys]
   for method,answers in predictions.items():
    ids=[tuple(sorted(z[:4]))+z[4:] if method=='unordered' else z if method=='ordered' else z[times.index(int(method[1:]))] for z in h]
    by=defaultdict(list)
    for k,key in enumerate(ids):by[key].append(k)
    def conflicts(valid):
     return sum(not set.intersection(*(valid[k] for k in bins)) for bins in by.values())
    upper=sum(max(Counter(act for k in bins for act in ok[k]).values()) for bins in by.values())
    summary.append(dict(site=sid,eye=eye,n=n,method=method,queries=18,hit=sum(a in v for a,v in zip(answers,ok)),feasible=sum(a in v for a,v in zip(answers,allok)),different_inputs=len(by),no_common_earliest=conflicts(ok),no_common_solution=conflicts(allok),earliest_upper=upper))
    for k,(g,i) in enumerate(keys):
     rows.append(dict(site=sid,eye=eye,group=g,trial=i,method=method,answer=answers[k],exact=int(answers[k] in ok[k]),feasible=int(answers[k] in allok[k])))
 save(H/'base'/sid/'single.csv',summary)
 save(H/'base'/sid/'baseline-predictions.csv',rows)
 print(sid,flush=True)
if __name__=='__main__':
 todo=set(['01']+sites)
 while todo:
  for sid in sorted(todo):
   d=H/'base'/sid
   if len(list(d.glob('*.gz')))==5:
    if not (d/'single.csv').exists():run(sid)
    todo.remove(sid)
  if todo:time.sleep(6)
 allrows=[r for sid in ['01']+sites for r in rows(H/'base'/sid/'single.csv')]
 assert len(allrows)==52*2*2*7
 save(H/'baselines.csv',allrows)
 for eye in ['full','limited']:
  for method in ['t0','t1','t2','t3','t5','ordered','unordered']:
   sub=[r for r in allrows if r['eye']==eye and r['method']==method]
   bygroup=Counter()
   for r in sub:bygroup[r['site'],r['n']]+=int(r['hit'])
   print(eye,method,{k:sum(int(r[k]) for r in sub) for k in ['hit','feasible','no_common_earliest','no_common_solution','earliest_upper']},'max/18',max(bygroup.values()))
