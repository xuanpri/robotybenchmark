from common import *
from cycle import *
for t in (6,7,8,9,10,11):
 for r in (.32,.38,.42,.48,.54,.6,.7,.8,.9):
  for d in (0,.03,.06,-.03,-.06,.1,-.1):
   par=[t,t,r,0,0,0,0,0,d];score=0
   for g,ws in src('base','52').items():
    if g.endswith('1'):continue
    for w in ws:
     v=simulate(52,w['a'],par,0)
     if not v:break
     score+=1
    if score<9:break
   if score==18:print(t,r,d,flush=True)
