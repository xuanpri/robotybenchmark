from gate import *
for pool,fn in [('base',baseA),('cross',crossA)]:
 out=V/pool/'01';stage=out/'audit';stage.mkdir(exist_ok=True)
 (stage/'frames').mkdir(exist_ok=True)
 if not (stage/'frames/01').exists():(stage/'frames/01').symlink_to(out/'full')
 rec=[gz(out/f'{j}.gz') for j in range(5)]
 (stage/'01.gz').write_bytes(gzip.compress(json.dumps([x for r in rec for x in r['probes']]).encode()))
 fn(1,str(stage))
 for q in load(str(stage),1):
  if q['marks']:print(q['id'],q['marks'],[x['area'] for x in q['objects']])
