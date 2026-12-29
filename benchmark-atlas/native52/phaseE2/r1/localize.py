"""Localize the existing abnormal drive. Rebuild only counterfactuals whose anchor changed."""
from common import *
from make import observe,clock,evaluate,alt,T
import random,math
def response(s,j):return [0,.35,1.35,3,5][j]
def frames(s,a,p,lead=0):
 if s==50:
  from impact import model
  return model(a,p)["positions"]
 out=[]
 for j in range(5):
  v=observe(s,a,p,j,lead)
  if p and s in (7,15,16,30,32,47):
   normal=observe(s,a,0,j,lead)
   if j in (1,2):
    for i,(tau,rate,h) in enumerate(a):
     normal[i]=math.sin((response(s,j)-tau)*rate) if s==47 else normal[i]+(response(s,j)-T[j])*rate
   if s in (15,32):v=normal
   elif s==47:
    v[0]=(.40*v[0]+[0,.55,-.55,.55][j] if j<4 else v[0]);v[1:]=normal[1:]
   else:v[1:]=normal[1:]
  if p and s==36 and j<4:v=[.59+.57*(x-.59) for x in v]
  out.append(v)
 return out
def create(sid):
 s=int(sid);ws=read('worlds/'+sid+'.json');cross=read('phaseD/worlds/'+sid+'.json')
 for g,l in ws.items():
  if not g.endswith('1'):continue
  for w in l:w['frames']=frames(s,w['a'],1)
  for j,old in enumerate(cross[g]):
   a=old['a'];src=l[old['source']]
   if not (s==7 and min(v for _,v,_ in a[1:])<.04) and max(abs(x-y) for x,y in zip(frames(s,a,1)[j],src['frames'][j]))<1e-8:
    old['frames']=frames(s,a,1);continue
   rng=random.Random(250000+s*1000+int(g[1])*100+10+j)
   for trial in range(6000):
    i=(trial+j)%len(l);w=l[i];got=alt(s,w,j,rng,trial)
    if not got:continue
    b,lead=got
    if s==7 and any(y<.058 for _,y,_ in b):continue
    for k,(tau,v,h) in enumerate(w['a']):
     if k or s in (15,32):b[k][0]=response(s,j)+(tau-response(s,j))*v/b[k][1]
    if any(not 1<=z[0]<=30 for z in b):continue
    val=evaluate(s,b,1)
    if not val or not opts(w).isdisjoint(map(tuple,val)):continue
    f=frames(s,b,1)
    if any(abs(x-y)>1e-7 for x,y in zip(f[j],w['frames'][j])):continue
    if any(not min(-.82,min(y[k] for y in w['frames']))<=x<=max(.79,max(y[k] for y in w['frames'])) for z in f for k,x in enumerate(z)):continue
    if not (s==7 and min(v for _,v,_ in a[1:])<.04) and max(abs(x-y) for xv,yv in zip(f[:4],w['frames'][:4]) for x,y in zip(xv,yv))<.019:continue
    old.update(a=b,source=i,valid=val,frames=f,attempt=trial);break
   else:raise ValueError((sid,g,j))
 for pool,obj in [('base',ws),('cross',cross)]:
  (V/pool/sid/'worlds.json').write_text(json.dumps(obj))
 print(sid,'aligned')
if __name__=='__main__':
 for sid in sys.argv[1:] or ['07','16','30','32','47','36']:create(sid)
