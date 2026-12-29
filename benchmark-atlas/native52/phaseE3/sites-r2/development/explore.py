from common import *
import kinetic as kin
from audit import pair,common
from itertools import product
def data(sid):
 base=src('base',sid);cross=src('cross',sid)
 return [(pool,g,i,w,(base[g[:-1]+'0'][i] if pool=='base' else base[g][w['source']])) for pool,d in [('base',base),('cross',cross)] for g,ws in d.items() if g.endswith('1') for i,w in enumerate(ws)]
def test(sid):
 s=int(sid);cases=data(sid)
 if s in (27,36,37,50):return
 results=[];cache={}
 def ev(a,param):
  b=kin.change(s,a,param)
  k=tuple(tuple(q) for q in b)
  if k not in cache:cache[k]=kin.evaluate(s,a,1,param)
  return cache[k]
 for lag,adv in product(range(2,7),range(2,7)):
  for threshold in ([30] if adv==2 else [])+list(range(9,16)):
   param=[threshold,lag,adv]
   vals={};ng=0;cf=0
   for pool,g,i,w,r in cases:
    v=ev(w['a'],param)
    if pool=='base':vals[g,i]=v
    if not v or not set(map(tuple,v)).isdisjoint(map(tuple,r['valid'] if pool=='base' else vals[g,w['source']])):
     if pool=='base':ng+=1
     else:cf+=1
   results.append((ng+cf,ng,param))
 print(sid,min(results),flush=True)
if __name__=='__main__':
 for sid in select(sys.argv[1:]):test(sid)
