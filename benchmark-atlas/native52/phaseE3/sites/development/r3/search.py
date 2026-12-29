from certify import *
from audit import proj
from response import *
import numpy as np
def loadsite(sid):
 pred=[read(V/e/(sid+'.json')) for e in ('full','limited')]
 return [(pool,g,i,w,[q[pool][f'{sid}-{g}-{i}']['fit'] for q in pred]) for pool in ('base','cross') for g,ws in sorted(src(pool,sid).items()) for i,w in enumerate(ws)]
def validate(sid,data,calc):
 s=int(sid);d={};bad=[];err=[]
 for pool,g,i,w,fits in data:
  v=calc(w['a'],w['p'])
  u=pool[0]+g+str(i)
  if not v:return 500,[u]
  if pool=='base':
   d[g,i]=v
   if w['p'] and set(map(tuple,v))&set(map(tuple,d[g[:-1]+'0',i])):bad.append('P'+u)
  elif set(map(tuple,v))&set(map(tuple,d[g,w['source']])):bad.append('D'+u)
 for g in sorted(set(k for k,i in d)):
  js=[dict(valid=d[g,i],index=i) for i in range(9)]
  for key in ('plan','time'):
   if any(sum(x in proj(w,key) for w in js)>=8 for x in set.union(*(proj(w,key) for w in js))):bad.append(key+g)
  if not pair(js) or best(js,lambda w:order[sid].index(w['index'])//3)==9:bad.append('group'+g)
  if g[1]=='3':
   def early(n,v):return {(t,jobs[f'{sid}-N{n}D1P0-0']['plans'][k-1][0]) for t,k in v if t==v[0][0]}
   if sum(not early(3,d[g,i])&early(2,d['N2'+g[2:],i]) for i in range(9))<3:bad.append('N'+g)
 if bad:return len(bad)*10,bad
 for pool,g,i,w,fits in data:
  v=calc(w['a'],w['p'])
  for fit in fits:
   q=calc(fit,w['p'])
   if not q or q[0] not in v or q[0][0]!=v[0][0]:err.append(pool[0]+g+str(i))
 return len(err),err
def find(sid):
 data=loadsite(sid);s=int(sid);memo={};best=(10000,)
 for hold in [5,7,9,11,13,15]:
  for spread in [4,3,2.5,2,1.5,1,.75,.5,.25,0,5,6]:
   param=P[sid][:3]+[spread,hold]
   def calc(a,p):
    key=str((a,stages(s,a,p,param)))
    if key not in memo:memo[key]=execute(s,a,p,param)
    return memo[key]
   score,err=validate(sid,data,calc)
   best=min(best,(score,param,err))
   if not score:break
  if not score:break
 print(sid,best,flush=True)
if __name__=='__main__':
 for sid in sys.argv[1:]:find(sid)
