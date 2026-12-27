from experiment import *
from design import lanes
from math import floor
for key,subset in jobs.items():
 assert len(subset)==9 and sum(j['winner']==1 for j in subset) in (4,5)
 for j in subset:
  def xy(b,t):
   u,s=b
   phase=(u+s*(10-t if j['p'] else t))%2
   return 3-4.82*abs(phase-1)
  valid=[]
  for start in range(7,16):
   for i,x in enumerate(lanes):
    if all(abs(x-xy(b,start+f/1000))>.8 for b in j['bots'] for f in range(4001)):valid.append([start,i+1])
  assert valid==j['valid'] and len([a for a in valid if a[0]==j['gold']])==1
print('72 worlds, 1296 actions, 1 ms cross-check OK')
