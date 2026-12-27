import json,random,itertools
from pathlib import Path
lanes=[-.133,1.313]
def pos(a):
 return -1.82+4.82*(1-abs(a%2-1))
def plan(bots,p):
 valid=[]
 for t,k in itertools.product(range(7,16),range(2)):
  for u,v in bots:
   a,b=sorted(u+v*(10-s if p else s) for s in (t,t+4))
   xs=[pos(a),pos(b)]+[pos(m) for m in range(int(a//1)+1,int(b//1)+1)]
   if min(xs)<=lanes[k]+.8 and max(xs)>=lanes[k]-.8:break
  else:valid.append([t,k+1])
 return valid
def build(d):
 rng=random.Random(36103+d)
 jobs=[]
 for i in range(9):
  for attempt in range(200000):
   bots=[[rng.random()*2,rng.uniform(.047,.105) if d else [.0817,.06923,.057][j]] for j in range(3)]
   routes=[plan(bots[:n],p) for n in (2,3) for p in (0,1)]
   if not all(a and (len(a)==1 or a[0][0]!=a[1][0]) for a in routes):continue
   if i%2==0 and not any(routes[p][0]!=routes[p+2][0] for p in range(2)):continue
   if not any(a[0][0]>7 for a in routes):continue
   if any(sum(z[k][0][1]==r[0][1] for _,z in jobs)>=5 for k,r in enumerate(routes)):continue
   jobs.append((bots,routes));break
  else:return
 return jobs
if __name__=='__main__':
 out={}
 for d in (0,1):
  for i,(bots,routes) in enumerate(build(d)):
   for (n,p),r in zip(itertools.product((2,3),(0,1)),routes):
    k=f'N{n}D{d}P{p}'
    out.setdefault(k,[]).append(dict(n=n,p=p,d=d,index=i,bots=bots[:n],valid=r,gold=r[0][0],winner=r[0][1]))
 for k,a in out.items():print(k,[(j['gold'],j['winner']) for j in a])
 Path('design.json').write_text(json.dumps(out))
