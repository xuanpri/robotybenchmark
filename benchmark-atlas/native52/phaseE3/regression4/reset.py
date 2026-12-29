from common import *
from design import physics
import copy
def build(sid):
 assert sid in revised
 s=int(sid);base=prior('base',sid);cross=prior('cross',sid)
 param=read(V/'params.json')[sid]
 def update(w):
  a=w['a'];f=w['frames']
  if s==27 and w['p']:
   f[:3]=[[1-(1-x)*math.exp(-t*(v-e)) for x,v,e in a] for t in (0,-.1,-.2)]
  if s==36 and w['p']:f[0]=[-1.82+4.82*(1-abs(x%2-1)) for x,v,_ in a]
  if s==47 and not w['p']:f[0][0]*=.4
  return w
 for g,l in base.items():
  for w in l:update(w)
  for j,w in enumerate(cross[g]):
   update(w)
   if not w['p'] or not ((s==27 and j<3) or (s==36 and j==0)):continue
   rng=random.Random(s*1000+100*len(w['a'])+j)
   for trial in range(10000):
    i=(trial+j)%9;r=l[i];a=[]
    for x,v,e in r['a']:
     if s==27:
      speed=rng.uniform(.025,.09);u=1-(1-x)*math.exp(-j*.1*(speed-v+e))
      a.append([u,speed+e,e])
     else:a.append([x,rng.randint(70,250)/1000,0])
    v=physics(s,a,1,param)
    if not v or set(map(tuple,v))&set(map(tuple,physics(s,r['a'],1,param))):continue
    if s==27:
     if min(x-.5*(v-e) for x,v,e in a)<.01:continue
     if min(v-e for x,v,e in a)<.038:continue
     if max(1-(1-x)*math.exp(-5*(v-e)) for x,v,e in a)>.405:continue
     if any(abs(max(1-(1-x)*math.exp(-(v-e)*(t+3)) for x,v,e in a)-bound)<.004 for t in range(2,21) for bound in (.49,.57)):continue
     f=[[1-(1-x)*math.exp(-t*(v-e)) for x,v,e in a] for t in [0,-.1,-.2,3,5]]
    else:
     f=[[.59+(.57 if j<4 else 1)*4.82*(.5-abs((x+v*t)%2-1)) for x,v,_ in a] for j,t in enumerate([6,7,8,7,5])]
    z=update(dict(w,a=a,bots=[r if s==27 else r[:2] for r in a],frames=f,valid=v,source=i))
    if max(abs(x-y) for x,y in zip(z['frames'][j],r['frames'][j]))>1e-7:raise ValueError('anchor')
    if max(abs(x-y) for a1,a2 in zip(f[:4],r['frames'][:4]) for x,y in zip(a1,a2))<.019:continue
    cross[g][j]=z;break
   else:raise ValueError(g)
 for pool,d in [('base',base),('cross',cross)]:
  path=V/pool/sid
  for p in path.iterdir():
   if p.is_symlink():p.unlink()
  (path/'worlds.json').write_text(json.dumps(d))
if __name__=='__main__':
 for sid in sys.argv[1:]:build(sid)
