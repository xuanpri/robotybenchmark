from tune import *
import itertools
for sid in ['37']:
 print(rate(sid,[[t,d,e,0,1] for t in [10.8,11,11.5,12,12.5,13,14,15] for d in [4,4.5,5,5.5,6] for e in [3,3.5,4,4.5,5,5.5,6]]))
 for pool,g,i,w,r in data(sid):
  if min(x[0] for x in w['a'])>=11:
   print(pool,g,i,min(x[0] for x in w['a']),w['valid'],[d for d in [3,3.5,4,4.5,5,5.5,6] if (v:=kin.evaluate(37,w['a'],1,[0,0,d])) and not set(map(tuple,v))&opts(w)])
