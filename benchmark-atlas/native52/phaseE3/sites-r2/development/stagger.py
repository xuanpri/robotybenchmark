from certify import *
import cycle as cy
from audit import common
from itertools import product
def stagger(sid):
 s=int(sid);eyes=[read(V/e/(sid+'.json')) for e in ('full','limited')]
 p=P[sid]
 a=[]
 for pool in ('base','cross'):
  for g,l in sorted(src(pool,sid).items()):
   for i,w in enumerate(l):
    u=sid+'-'+g+'-'+str(i)
    a.append([w['p'],len(w['a']),[w['a']]+[r[pool][u]['fit'] for r in eyes],(len(a)//5-7)*9+w.get('source',0) if pool=='cross' else None])
 for k,row in enumerate(a[36:]):
  row[-1]=k//5*9+row[-1]%9
 options={}
 for delta in [-.12,-.11,-.1,-.09,-.08,-.07,-.06,-.05,-.04,-.03,-.02,-.01,0,.01,.02,.03,.04,.05,.06]:
  table=[]
  for event,n,states,ref in a:
   v=cy.simulate(s,states[0],p[:8]+[delta],cy.phase(s,states[0],event,p))
   table.append(set(map(tuple,v)))
  options[delta]=table
 best=(0,)
 for kind in range(4):
  def feature(st):
   return [sum(x[1] for x in st)/len(st),st[0][1],st[0][0],sum(x[0] for x in st)/len(st)][kind]
  for t in ([.061,.064,.067,.07,.073,.076,.079,.082,.085] if kind<2 else [7,8,9,10,11,12,13]):
   z=[feature(st[0])<t for _,_,st,_ in a]
   if any((feature(x)<t)!=z[i] for i,(_,_,st,_) in enumerate(a) for x in st[1:]):continue
   for d,e in product(options,repeat=2):
    v=[options[d if b else e][i] for i,b in enumerate(z)]
    if not all(v) or any(v[i]&v[i-9] for i in [*range(9,18),*range(27,36)]) or any(v[i]&v[r[-1]] for i,r in enumerate(a) if i>=36):continue
    q=lambda v:{k for t,k in v}
    count=sum(not set.intersection(*map(q,v[i:i+9])) for i in range(0,36,9))
    if (count,abs(d-e))>best[:2]:best=(count,abs(d-e),kind,t,d,e)
 print(sid,best)
for sid in ['22','29','33']:stagger(sid)
