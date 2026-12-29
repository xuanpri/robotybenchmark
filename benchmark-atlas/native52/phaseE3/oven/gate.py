from common import *
import tempfile,gzip,shutil,collections,cv2
from audit import common,old_valid,evaluate,diff,img
from phaseA.check import check as baseA
from testA import check as crossA
from scoreutil import load
from phaseB.audit import check as checkB
cv2.setNumThreads(1)
def gz(p):return json.loads(gzip.decompress(p.read_bytes()))
def gates(sid):
 s=int(sid);signals={};hist={};worlds={};fail=collections.defaultdict(list);marks=[];measurements=[]
 def check(gate,ok,*details):
  if not ok:fail[gate].append(details)
 labels={r['id']:r for r in read('jobs.json')['jobs'] if r['scene']==sid}
 results={eye:read(V/eye/(sid+'.json')) for eye in ['full','limited']}
 for pool in ['base','cross']:
  base=pool=='base';out=V/pool/sid
  source=read(('worlds/' if base else 'phaseD/worlds/')+sid+'.json')
  version=read(out/'worlds.json')
  if version!=source:
   def observer(s,a,p):return [sample(a,p,t) for t in [0,1,2,3,5]]
   for group,items in version.items():
    for i,w in enumerate(items):
     assert w['frames']==observer(s,w['a'],w['p'])
     assert w['valid']==enum(w['a'],w['p'])[0]
     if base:assert w['a']==source[group][i]['a']
   source=version
  raw=gz(R/('phaseB' if base else 'phaseD')/'raw'/(sid+'.json.gz'))
  modified=(out/'0.gz').exists()
  if modified:
   rec=[gz(out/f'{j}.gz') for j in range(5)]
   raw['frames']=[a for r in rec for a in r['geometry']]
   shots={(x['g'],x['i'],x['j']):x for r in rec for x in r['frames']}
   stage=out/'audit' if not (out/'audit'/'frames').is_symlink() else out/'revised-audit';stage.mkdir(exist_ok=True)
   if not (stage/'frames').exists():(stage/'frames').mkdir()
   if not (stage/'frames'/sid).exists():(stage/'frames'/sid).symlink_to(out/'full')
   (stage/f'{sid}.gz').write_bytes(gzip.compress(json.dumps([x for r in rec for x in r['probes']]).encode()))
  else:
   stage=V/pool/sid/'audit';stage.mkdir(exist_ok=True)
   sub=read('phaseA/release.json')[sid] if base else 'd26'
   shutil.copy(R/'phaseA'/sub/(sid+'.gz'),stage)
   if not (stage/'frames').exists():(stage/'frames').symlink_to(R/('frames' if base else 'phaseA/d26/frames'))
   shots={(x['g'],x['i'],x['j']):x for x in read(folder(sid,not base)/(sid+'.json'))}
  (baseA if base else crossA)(s,str(stage))
  stats=load(str(stage),s)
  assert len(stats)==(36 if base else 20)
  for m in stats:
   u=m['id'];_,g,k=u.split('-');i=int(k);w=source[g][i]
   check('A',not m['marks'],pool,u,m['marks'])
   frames=sorted([x for x in raw['frames'] if x['id']==u],key=lambda x:x['j'])
   flags,peak=checkB(s,frames,w,m,raw['native'])
   check('B',not flags,pool,u,flags)
   if base:
    check('D',w['valid']==enum(w['a'],w['p'])[0],u,'plans')
    check('D',w['a']==source[g[:-1]+'0'][i]['a'] and w['a'][:2]==source['N2'+g[2:]][i]['a'],u,'matched')
   obs=[shots[g,i,j] for j in range(5)]
   for j,x in enumerate(obs):
    check('D',min(x['seen'])>=12 and sum(x['seen'])>=32 if j<4 else not sum(x['seen']),pool,u,j,x['seen'])
   for eye,gate in [('full','C'),('limited','E1')]:
    p=out/eye/g/k if modified else root(pool,u,eye)
    paths=[p/f'{j}.png' for j in range(5)]
    hashes=[sha(a.read_bytes()) for a in paths]
    assert hashes==(m['sha'] if eye=='full' else [x.get('limited',x.get('sha')) for x in obs])
    if modified:assert hashes==[x[eye] for x in obs]
    q=results[eye][pool][u]
    assert q['inputs']==hashes
    check(gate,(q['start'],q['pick']) in proj(w,early=True),pool,u)
    hist[pool,u,eye]=paths
   marks.append(dict(pool=pool,id=u,peak=peak,minimum=min(min(x['area']) for x in m['objects']),motion=[x['travel'] for x in m['objects']],full=m['sha'],limited=results['limited'][pool][u]['inputs']))
   worlds[pool,u]=w
   signals[pool+u]=[x['seen'] for x in obs]
  if base:
   for g,ws in source.items():
    assert not common(ws)
    for w in ws:w['plans']=labels[sid+'-'+g+'-'+str(w['index'])]['plans']
    if g[1]=='3':
     assert sum(not {(t,j['plans'][idx-1][0]) for t,idx in proj(j,early=True)}&{(t,l['plans'][idx-1][0]) for t,idx in proj(l,early=True)} for j,l in zip(ws,source['N2'+g[2:]]))>=3
    assert len({sha(hist['base',sid+'-'+g+'-'+str(i),'limited'][4].read_bytes()) for i in range(9)})==1
 def compare(pool,u,ref,j=None):
  assert not opts(worlds[pool,u])&opts(worlds['base',ref])
  for eye in ['full','limited']:
   a,b=hist[pool,u,eye],hist['base',ref,eye]
   delta=[diff(img(p),img(q)) for p,q in zip(a,b)]
   check('D',max(delta[:4])>=16 and (j is None or a[j].read_bytes()==b[j].read_bytes()) and (eye=='full' or a[4].read_bytes()==b[4].read_bytes()),pool,u,ref,eye,delta)
   measurements.append([pool,u,ref,j,eye,delta])
 for g in sorted({u.split('-')[1] for p,u in worlds}):
  keys=[f'01-{g}-{i}' for i in range(9)]
  candidates=[dict(worlds['base',u],id=u) for u in keys]
  a,b=pair(candidates)
  compare('base',a['id'],b['id'])
 for (pool,u),w in worlds.items():
  if pool=='cross':compare(pool,u,u[:-1]+str(w['source']),w['index'])
  elif w['p']:
   for eye in ['full','limited']:
    a,b=hist[pool,u,eye],hist[pool,u.replace('P1','P0'),eye]
    check('D',max(diff(img(p),img(q)) for p,q in zip(a[:4],b[:4]))>=16,u,eye,'P')
 assert len(measurements)==48
 assert all(q[-1][4]>=16 for q in measurements if q[0]=='base' and q[4]=='full')
 (V/'gates').mkdir(exist_ok=True)
 (V/'gates'/(sid+'.json')).write_text(json.dumps(dict(fail=fail,records=marks,signals=signals,pairs=measurements),ensure_ascii=False))
 print(sid,{k:len(v) for k,v in fail.items()},flush=True)
if __name__=='__main__':
 for sid in select(sys.argv[1:]):gates(sid)
