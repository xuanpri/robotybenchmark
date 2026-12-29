from pathlib import Path
import subprocess,json,hashlib,zipfile,os
os.chdir(Path(__file__).parent)
subprocess.run(['node','build.mjs'],check=True)
src=Path('../../phaseE3/e4b/current')
dest=Path('../../../atlas52-e4.zip')
jobs=json.loads(Path('../../phaseD/full-schedule.json').read_bytes())['jobs']
order=json.loads(Path('../../phaseD/order.json').read_bytes())
hashes={}
with zipfile.ZipFile(dest.with_suffix('.tmp'),'w',zipfile.ZIP_DEFLATED) as z:
 for f in ['__main__.py','local_render.py','render.cjs','scene.js',*Path('.').glob('*.md')]:z.write(f)
 for s in range(1,53):
  sid=f'{s:02}'
  p=src/'base'/sid/'worlds.json'
  z.write(p,'worlds/'+sid+'.json')
  worlds=json.loads(p.read_bytes())
  for j in jobs:
   if j['scene']!=sid:continue
   i=j['world'];g=j['group'];w=worlds[g][i]
   assert i==w['index'] and w['plans']==j['plans'] and w['valid'] and all(j['low']<=t<=j['high'] and 1<=k<=len(w['plans']) for t,k in w['valid'])
   k=order[sid].index(i);assert j['round']==k//3+1 and j['chain']==k%3+1
   j['valid']=sorted(w['valid'])
   j['prompt']=[t.replace('的全景','的画面') for t in j['prompt']]
   j['images']=[f'frames/{sid}/full/{g}/{i}/{a}.png' for a in range(5)]
  for eye in ('full','limited'):
   for uid,r in json.loads((src/(sid+'-'+eye+'.json')).read_bytes()).items():
    site,g,i=uid.split('-')
    for a,h in enumerate(r['hashes']):hashes[f'frames/{site}/{eye}/{g}/{i}/{a}.png']=h
 assert len(hashes)==18720 and len(jobs)==1872
 z.writestr('jobs.json',json.dumps(dict(jobs=jobs,hashes=hashes),ensure_ascii=False))
 import csv,io
 out=io.StringIO()
 tab=csv.DictWriter(out,fieldnames=['id','source','master'],extrasaction='ignore')
 tab.writeheader()
 tab.writerows(csv.DictReader((src/'sources.csv').read_text(encoding='utf-8-sig').splitlines()))
 z.writestr('sources.csv',out.getvalue())
 root=Path('../../../../temporal-gate/node_modules')
 for f in sorted((root/'playwright-core').rglob('*')):
  rel=f.relative_to(root).as_posix()
  if f.is_file() and '/lib/vite/' not in rel and '/types/' not in rel and f.suffix not in ['.ts','.md','.png']:z.write(f,rel)
 z.write(root/'three/LICENSE','three-LICENSE.txt')
with zipfile.ZipFile(dest.with_suffix('.tmp')) as z:assert not z.testzip()
dest.with_suffix('.tmp').replace(dest)
dest.with_suffix('.zip.sha256').write_text(hashlib.sha256(dest.read_bytes()).hexdigest()+'  '+dest.name+'\n')
print(dest.stat().st_size)
