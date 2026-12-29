from common import *
from cycle import cycle
from response import queues
from regulator import controlled
from r3 import maxhit
from design import physics,predict,trajectory,plans,LIMIT
from audit import best,pair,common
from collections import Counter
import itertools
P=read(V/'params.json');order=read(D/'order.json');jobs={q['id']:q for q in read('jobs.json')['jobs']}
def check(sid):
 s=int(sid);param=P[sid];scores=[];pairs=[];groups=[];acts=[];worlds={};bad=[]
 pred={e:read(V/e/(sid+'.json')) for e in ['full','limited']}
 sensor={e:read(V/(sid+'-'+e+'.json')) for e in pred} if sid in ['03','44','46','49'] else {}
 gate=read(V/'gates'/(sid+'.json'))
 assert not gate['fail'] and len(gate['records'])==56
 cue={(r['pool'],r['id']):int(r['detected']) for r in rows(V/'checks'/(sid+'.csv'))}
 masks=rows(V/'checks'/(sid+'-regions.csv'))
 assert len(masks)==18 and all(x['weak']=='[]' for x in masks)
 idx={(r['pool'],r['id']):r for r in gate['records']}
 for pool in ['base','cross']:
  d=src(pool,sid);worlds[pool]=d
  for g in sorted(d):
   ws=d[g];n=int(g[1])
   for i,w in enumerate(ws):
    u=f'{sid}-{g}-{i}';event=cue[pool,u];a=w['a'];assert event==w['p']
    arg=param+[w.get('lead',0)] if s==48 else param
    v,logs=physics(s,a,event,arg,True)
    assert v and len(v)==len(logs) and v==physics(s,a,event,arg),(u,'invalid')
    if not event and s not in controlled and s not in queues and s not in cycle and s not in [5,6,25,41,42,43,44]:assert v==w['valid'],(u,'P0',v,w['valid'])
    w.update(valid=v,logs=logs)
    for eye,r in pred.items():
     q=r[pool][u];assert idx[pool,u][eye]==q['inputs']
     mode=sensor[eye][pool+u] if sensor else q['mode']
     pick=predict(s,q['fit'],mode,param,[q['start'],q['pick']])
     ok=mode==event and tuple(pick) in proj(w,early=True)
     if not ok:bad.append((pool,u,eye,pick,v[:2]))
     scores.append(dict(pool=pool,id=u,eye=eye,event=mode,pick=pick,correct=int(ok),hashes=q['inputs']))
    if pool=='cross':
     r=worlds['base'][g][w['source']]
     assert not opts(w)&opts(r),(u,'diagnostic',v,r['valid'])
    elif event:
     normal=d[g[:-1]+'0'][i];assert normal['a']==a
     assert physics(s,a,0,param)==normal['valid']
     assert not opts(w)&opts(normal),(u,'overlap')
     ref=jobs[u.replace('P1','P0')]
     assert all(jobs[u][k]==ref[k] for k in ('prompt','plans','low','high'))
     fx=[trajectory(s,a,x,param) for x in [0,1]]
     future=[[t,*[f(t) for f in fx]] for t in range(6,21)]
     assert any(y!=z for _,y,z in future)
     pairs.append(dict(id=u,P0=normal['valid'],P1=v,intersection=[],time=int(not proj(w,'time')&proj(normal,'time')),plan=int(not proj(w,'plan')&proj(normal,'plan')),future=future))
     for t,k in itertools.product(range(jobs[u]['low'],jobs[u]['high']+1),range(1,len(ref['plans'])+1)):
      acts.append(dict(id=u,t=t,k=k,P0=int([t,k] in normal['valid']),P1=int([t,k] in v)))
   if pool=='base':
    assert max(maxhit(ws,j) for j in (0,1))<=7,(g,'8/9')
    assert not common(ws,'plan') and not common(ws,'time'),(g,'shortcut',common(ws,'plan'),common(ws,'time'))
    assert len({str(w['a']) for w in ws})==9 and not common(ws) and pair(ws),(g,'fixed')
    a,b=pair(ws)
    for eye in pred:
     js=[dict(w,h=tuple(idx[pool,f'{sid}-{g}-{i}'][eye])) for i,w in enumerate(ws)]
     lookup=[lambda w:0]+[lambda w,k=k:w['h'][k] for k in range(5)]+[lambda w:tuple(sorted(w['h'])),lambda w:w['h'],lambda w:order[sid].index(w['index'])//3,lambda w:order[sid].index(w['index'])%3]
     counts=[best(js,k) for k in lookup];assert counts[-2]<9,(g,'round')
     groups.append(dict(group=g,eye=eye,pair=[a['index'],b['index']],upper=counts,exact=[best(js,k,True) for k in lookup]))
    if n==3:
     def early(w):return {(t,jobs[f"{sid}-N{len(w['a'])}D1P0-0"]['plans'][k-1][0]) for t,k in proj(w,early=True)}
     diff=sum(not early(w)&early(z) for w,z in zip(ws,d['N2'+g[2:]]))
     assert diff>=3,(g,'N',diff)
 assert len(pairs)==18 and len(scores)==112 and len(groups)==8
 assert not bad,bad[:4]
 path=V/'results'/sid;path.mkdir(parents=True,exist_ok=True)
 for f,r in [('pairs',pairs),('actions',acts),('scores',scores),('groups',groups)]:save(path/(f+'.csv'),r)
 for p,d in worlds.items():(path/(p+'.json')).write_text(json.dumps(d,ensure_ascii=False))
 print(sid,'OK',sum(x['time'] for x in pairs),sum(x['plan'] for x in pairs),flush=True)
if __name__=='__main__':
 for sid in select(sys.argv[1:]):
  if sid in P:
   try:check(sid)
   except Exception as e:print(sid,type(e).__name__,str(e)[:300],flush=True)
