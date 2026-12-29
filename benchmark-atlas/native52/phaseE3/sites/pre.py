from gate import *
from criteria import audit
from certify import physics,P,proj,predict
import subprocess
for sid in sys.argv[1:]:
 s=int(sid);print('event',s,audit(sid),flush=True)
 for pool,fn in [('base',baseA),('cross',crossA)]:
  out=V/pool/sid;stage=out/'audit'
  if (stage/'frames').is_symlink():stage=out/'revised-audit'
  (stage/'frames').mkdir(exist_ok=True,parents=True)
  if not (stage/'frames'/sid).exists():(stage/'frames'/sid).symlink_to(out/'full')
  rec=[gz(out/f'{j}.gz') for j in range(5)]
  (stage/(sid+'.gz')).write_bytes(gzip.compress(json.dumps([x for r in rec for x in r['probes']]).encode()))
  fn(s,str(stage))
  d=src(pool,sid);native=gz(R/('phaseB' if pool=='base' else 'phaseD')/'raw'/(sid+'.json.gz'))['native']
  for m in load(str(stage),s):
   u=m['id'];_,g,k=u.split('-');w=d[g][int(k)]
   a=[q for r in rec for q in r['geometry'] if q['id']==u]
   flags,_=checkB(s,a,w,m,native)
   if flags or m['marks']:print('AB',u,flags,m['marks'])
   for e in ['full','limited']:
    q=read(V/e/(sid+'.json'))[pool][u]
    if w['p'] and pool=='base':assert q['inputs'][0]==read(V/e/(sid+'.json'))[pool][u.replace('P1','P0')]['inputs'][0]
    if pool=='cross':assert q['inputs'][int(k)]==read(V/e/(sid+'.json'))['base'][u[:-1]+str(w['source'])]['inputs'][int(k)]
    v=physics(s,w['a'],w['p'],P[sid]);pick=predict(s,q['fit'],q['mode'],P[sid],[q['start'],q['pick']])
    if q['mode']!=w['p'] or pick not in v or pick[0]!=v[0][0]:print('CE',e,pool,u,q['mode'],pick,v[:1])
 subprocess.run([sys.executable,str(V/'regions.py'),sid],check=True)
