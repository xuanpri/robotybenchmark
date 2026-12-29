import run
from pathlib import Path
from collections import defaultdict
import csv
hist=defaultdict(list);matches=0
for r in run.plans:
 k=r['scene_id']
 if k not in run.available:continue
 src=Path('../0'+k+'_visual')
 stem=src/r['view']/r['group']/r['index']
 if not stem.with_suffix('.response.json').exists():continue
 a=run.read(stem.with_suffix('.response.json'))['answer']
 old=run.read(stem.with_suffix('.request.json'))
 j,images,parts,meta=run.prepare(r,hist[r['history_key']])
 assert [x if isinstance(x,str)else x['sha']for x in old]==[x if isinstance(x,str)else x['sha256']for x in meta],stem
 ans=run.parse(r,a)
 ref=next(x for x in csv.DictReader(open(src/'predictions.csv',encoding='utf-8-sig'))if x['group']==r['group'] and x['view']==r['view'] and x['round']==r['round'] and x['chain']==r['chain'])
 assert int(list(ans[::-1])in j['valid'])==int(ref['safe'])
 hist[r['history_key']].append((images,a));matches+=1
print('historical inputs & success scores checked:',matches)
