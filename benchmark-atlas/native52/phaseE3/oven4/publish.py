from pathlib import Path
import json,csv
read=lambda p:json.loads(Path(p).read_bytes())
records=read('base/01/audit/01.json')
assert not read('gates/01.json')['fail']
worlds=read('base/01/worlds.json')
data=[]
for r in records:
 u=r['id'];_,g,i=u.split('-')
 data.append(dict(id=u,valid=worlds[g][int(i)]['valid'],images=[f'native52/phaseE3/oven/base/01/full/{g}/{i}/{j}.png' for j in range(5)],pixels=[min(x['area'][j] for x in r['objects']) for j in range(5)]))
assert len(data)==36
pairs=list(csv.DictReader(open('decisions.csv',encoding='utf-8-sig')))
assert len(pairs)==18 and all(r['intersection']=='[]' for r in pairs)
for r in pairs:
 for k in ['P0','P1','future']:r[k]=json.loads(r[k])
Path('gallery.json').write_text(json.dumps(data,ensure_ascii=False))
Path('review.html').write_text(Path('review.in').read_text().replace('PAIRS',json.dumps(pairs)))
# Separate versioned manifests. The historical 52-site input stays intact.
jobs=read('../../jobs.json')['jobs']
from hashlib import sha256
for eye in ('full','limited'):
 items=[];hashes={}
 for job in jobs:
  if job['scene']!='01':continue
  _,g,i=job['id'].split('-')
  paths=[f'phaseE3/oven/base/01/{eye}/{g}/{i}/{j}.png' for j in range(5)]
  for path in paths:hashes[path]=sha256((Path('../..')/path).read_bytes()).hexdigest()
  prompt=job['prompt']
  if eye=='limited':
   prompt=[p.replace('全景','第一人称画面') for p in prompt]
   original=read('limited/01.json')
   assert original['base'][job['id']]['inputs']==[hashes[p] for p in paths]
  items.append(dict(job,images=paths,valid=worlds[g][int(i)]['valid'],prompt=prompt))
 Path(f'jobs-{eye}.json').write_text(json.dumps(dict(jobs=items,hashes=hashes),ensure_ascii=False))
