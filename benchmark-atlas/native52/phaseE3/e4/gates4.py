"""Same thresholds as sites/gate, certify, criteria, regions and oven/verify. No outcome filtering."""
from holdout import *
from criteria import assess
from geometry import trace,test
from phaseA.check import check as checkA,pixels
from scoreutil import load
from phaseB.audit import check as checkB
from phaseB import audit as physical
_original_order=physical.order
def order_or_fail(s,n,centres):
 # Missing target cannot establish ordering. Keep every other physical check.
 return any(c is None for c in centres) or _original_order(s,n,centres)
physical.order=order_or_fail
from audit import best,pair,proj,common,opts,diff,img
from r3 import maxhit
from compare3 import offset
from design import trajectory
import gzip,numpy as np,cv2
from collections import defaultdict
cv2.setNumThreads(1)
jobs={j['id']:j for j in read('jobs.json')['jobs']}
order=read('phaseD/order.json')
def checksite(sid):
 s=int(sid);path=H/'base'/sid;data=read(path/'worlds.json')
 rec=[json.load(gzip.open(path/f'{j}.gz')) for j in range(5)]
 stage=path/'audit';(stage/'frames').mkdir(exist_ok=True,parents=True)
 if not (stage/'frames'/sid).exists():(stage/'frames'/sid).symlink_to('../..'+'/full')
 assert (stage/'frames'/sid).resolve()==(path/'full').resolve()
 raw=[q for r in rec for q in r['probes']]
 (stage/f'{sid}.gz').write_bytes(gzip.compress(json.dumps(raw).encode()))
 checkA(s,str(stage))
 stats={q['id']:q for q in load(str(stage),s)}
 masks={(q['g'],q['i'],q['j']):q['spans'] for q in raw}
 geo={(q['id'],q['j']):q for r in rec for q in r['geometry']}
 shots={(q['g'],q['i'],q['j']):q for r in rec for q in r['frames']}
 assert len(masks)==len(geo)==len(shots)==180 and len(stats)==36
 native=json.load(gzip.open(R/f'phaseB/raw/{sid}.json.gz'))['native']
 results={e:read(H/f'{sid}-{e}.json') for e in ('full','limited')}
 failures=defaultdict(list);events=[];metrics=[];records=[];history=[];actions=[]
 def gate(k,ok,*evidence):
  if not ok:failures[k].append(evidence)
 for g,ws in data.items():
  n,p=int(g[1]),int(g[-1]);other=data[g[:-1]+'0']
  assert len(ws)==9
  for i,w in enumerate(ws):
   u=f'{sid}-{g}-{i}';a=w['a'];obs=[shots[g,i,j] for j in range(5)]
   ge=[geo[u,j] for j in range(5)];o=[f['objects'] for f in ge[:4]]
   gate('A',not stats[u]['marks'],u,stats[u]['marks'])
   flags,peak=checkB(s,ge,w,stats[u],native)
   gate('B',not flags,u,flags)
   gate('D',a==other[i]['a'] and a[:2]==data['N2'+g[2:]][i]['a'],u,'parameters')
   for j,r in enumerate(obs):
    gate('D',min(r['seen'])>=12 and sum(r['seen'])>=32 if j<4 else not sum(r['seen']),u,j,r['seen'])
   for eye,k in [('full','C'),('limited','E1')]:
    q=results[eye][u];assert [r[eye] for r in obs]==q['hashes']
    if eye=='full':assert stats[u]['sha']==q['hashes']
    gate(k,q.get('event')==p and tuple(q.get('answer') or []) in proj(w,early=True),u,q.get('answer'),q.get('event'),w['valid'])
   if s==1:
    for z,part in enumerate(zip(*o)):
     v=np.asarray(trace(1,part,z,w)[1])
     gate('E2',bool(test(1,v,part,w,z))==bool(p) and (p or np.all(np.diff(v)>0)) and max(abs(v[j]-.22*oven.height(w['frames'][j][z],j,p)) for j in range(4))<1e-5,u,z,v.tolist())
   else:
    m=np.array([r.get('measure',[]) for r in obs[:4]],float)
    signal=[r.get('signal',[]) for r in obs[:4]]
    ok,detail=assess(s,w,o,m)
    gate('E2',bool(ok)==bool(p),u,'motion',detail)
    if p and any(signal):gate('E2',np.all(np.max(signal,axis=0)>=16),u,'signal',signal)
   assert frame(s,a,p)==w['frames'] and valid(s,a,p)==w['valid']
   gate('E3',bool(w['valid']),u,'empty')
   if p:
    g0=g[:-1]+'0';v0=other[i];normal=u.replace('P1','P0')
    assert all(jobs[u][k]==jobs[normal][k] for k in ('prompt','plans','low','high'))
    z=valid(s,a,0)
    gate('E3',z==v0['valid'] and not opts(v0)&opts(w),u,'ablation')
    if s==1:
     gate('E3',not proj(w,'time')&proj(v0,'time') and all(all(x>y for x,y in zip(oven.sample(a,0,t),oven.sample(a,1,t))) for t in range(6,20)),u,'thermal')
    else:
     par=params[sid] if s!=48 else params[sid]+[0]
     fx=[trajectory(s,a,e,par) for e in (0,1)]
     gate('E3',any(fx[0](t)!=fx[1](t) for t in range(6,21)),u,'future')
    for t in range(jobs[u]['low'],jobs[u]['high']+1):
     for k in range(1,len(jobs[u]['plans'])+1):actions.append([u,t,k,int([t,k] in z),int([t,k] in w['valid'])])
    for eye in results:
     def image(group,j):return img(path/eye/group/str(i)/f'{j}.png')
     delta=[];obj=[]
     for j in range(5):
      ab=cv2.absdiff(image(g0,j),image(g,j)).max(2).ravel()>10
      delta.append(int(ab.sum()))
      if eye=='full' and j<4:obj.append([int(ab[np.union1d(pixels(x),pixels(y))].sum()) for x,y in zip(masks[g,i,j],masks[g0,i,j])])
     gate('D',obs[0][eye]==shots[g0,i,0][eye] and (min if s==1 else max)(delta[1:4])>=16 and (eye=='full' or not delta[4]),u,eye,delta)
     if obj:gate('E2',all(max(c)>=16 for c in zip(*obj)),u,'object',obj)
     events.append([u,eye,delta,obj])
   records.append([u,stats[u]['marks'],flags,peak])
  assert len(set(str(w['a']) for w in ws))==9
  gate('D',not common(ws) and max(maxhit(ws,j) for j in (0,1))<=7,g,'fixed')
  if n==3:
   def early(w):return {(t,w['plans'][k-1][0]) for t,k in proj(w,early=True)}
   different=sum(not early(w)&early(z) for w,z in zip(ws,data['N2'+g[2:]]))
   gate('D',different>=3,g,'count',different)
  for eye in results:
   js=[dict(w,h=tuple(results[eye][f'{sid}-{g}-{i}']['hashes'])) for i,w in enumerate(ws)]
   if eye=='limited':gate('D',len(set(w['h'][4] for w in js))==1,g,'last')
   rnd=best(js,lambda w:order[sid].index(w['index'])//3)
   chain=best(js,lambda w:order[sid].index(w['index'])%3)
   gate('D',rnd<9 and (s!=1 or chain<9 and not common(ws,'first')),g,'round',rnd,chain)
   aliases=defaultdict(list)
   for w in js:aliases[w['h']].append(proj(w,early=True))
   gate('D',all(set.intersection(*x) for x in aliases.values()),g,eye,'alias')
   ab=pair(ws);gate('D',bool(ab),g,'pair')
   if ab:
    delta=[int(diff(*[img(path/eye/g/str(w['index'])/f'{j}.png') for w in ab])) for j in range(5)]
    gate('D',max(delta[:4])>=16 and (delta[-1]>=16 if eye=='full' else delta[-1]==0),g,eye,delta)
    history.append([g,eye,[w['index'] for w in ab],delta,rnd,chain,[best(js,lambda w:w['h'][j]) for j in range(5)]])
 shift=max(offset(data)[0].values(),default=0)
 gate('D',shift<=(11 if sid=='18' else 14),sid,'offset',shift)
 (path/'checks.json').write_text(json.dumps(dict(fail=failures,pairs=history,events=events,records=records,actions=actions),ensure_ascii=False,default=lambda x:x.tolist()))
 print(sid,{k:len(v) for k,v in failures.items()},flush=True)
if __name__=='__main__':
 for sid in sys.argv[1:]:checksite(sid)
