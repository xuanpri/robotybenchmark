from search import *
from regulator import *
from collections import Counter
def runsearch(sid):
 s=int(sid);data=loadsite(sid);p=P[sid];rng=random.Random(471)
 if s==27:
  for _,_,_,w,fs in data:
   for fit in fs:
    for z in fit:z[2]=0
 read_cache={(pool,g,i):w["valid"] for pool in ["base","cross"] for g,l in read(V/"results"/sid/(pool+".json")).items() for i,w in enumerate(l)}
 def process(e):
  sub=[r for r in data if r[3]['p']==e];cache={};config=[];seen=set()
  def calc(i,j,d):
   if s==49 and not d:return read_cache[sub[i][0],sub[i][1],sub[i][2]]
   if s==49 and len(sub[i][3]["a"])==3:return read_cache[sub[i][0],sub[i][1],sub[i][2]]
   key=i,j,d
   if key not in cache:
    pool,g,k,w,fs=sub[i];a=w['a'] if j==0 else fs[j-1]
    cache[key]=apply(s,a,d,lead=w.get('lead',0) if not j else 0)
   return cache[key]
  def matches(i,d):
   v=calc(i,0,d)
   return v and all((q:=calc(i,j,d)) and q[0][0]==v[0][0] and q[0] in v for j in [1,2])
  vals=list(range(-5,7))+[-.5,.5,1.5,-1.5,2.5,-2.5,3.5,-3.5,2.95]
  if s==49:vals=[0] if not e else [1,2,-1.8,21,22,23,24,25,26,20,-2,-3]
  if s==49 and not e:vals=[0,20,21,22,23]
  ok={d:{i for i in range(28) if matches(i,d)} for d in vals}
  for kind in range(7):
   ms=[[measure(s,a,kind) for a in [w['a'],*fs]] for _,_,_,w,fs in sub]
   for t in [x/4 for x in range(-32,85)]:
    left=frozenset(i for i,m in enumerate(ms) if max(m)<t)
    if not left or len(left)==28 or left in seen or any(min(m)<t<=max(m) for m in ms):continue
    seen.add(left);right=set(range(28))-left
    for d in vals:
     if not left<=ok[d]:continue
     for b in vals:
      if not right<=ok[b] or d==b and config:continue
      v=[calc(i,0,d if i in left else b) for i in range(28)]
      if any(set(map(tuple,v[i]))&set(map(tuple,v[(i-18)//5*9+sub[i][3]['source']])) for i in range(18,28)):continue
      if any(max(Counter(x for z in v[k:k+9] for x in {r[j] for r in z}).values())>7 for k in (0,9) for j in (0,1)):continue
      if s==49 and any(len(w["a"])==2 and min(z[0] for z in prepare(s,w["a"],d if i in left else b))<5 for i,(_,_,_,w,fs) in enumerate(sub)):continue
      config.append(([kind,t,d,b],v))
  print(sid,e,len(config),flush=True)
  return config
 a,b=map(process,(0,1))
 for x,v in sorted(a,key=lambda z:sum(map(abs,z[0][2:]))):
  for y,u in sorted(b,key=lambda z:sum(map(abs,z[0][2:]))):
   if any(set(map(tuple,i))&set(map(tuple,j)) for i,j in zip(v[:18],u[:18])):continue
   memo={};par=x+y
   def calc(a,e):
    key=str(a),e
    if key not in memo:memo[key]=apply(s,a,delay(s,a,e,par))
    return memo[key]
   if s in (48,49) or not validate(sid,data,calc)[0]:
    print(sid,(0,par),flush=True);return
runsearch(sys.argv[1])
