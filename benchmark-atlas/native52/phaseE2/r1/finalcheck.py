from common import *
from collections import Counter
import ast
for f in ['gallery-52','gallery-52-review']:
 html=(R.parent/(f+'.html')).read_text()
 assert 'E2 R1' in html and 'native52/phaseE2/r1/review.html' in html
 for s in locked:assert f'phaseE2/r1/base/{s}/' not in html
 import re
 links=set(re.findall(r'"([^"]*?\.png)"',html))
 for r in read(V/'gallery.json'):
  assert all(s in links for s in r['images'])
q=rows(V/'scenes.csv')
assert Counter(r['prior'] for r in q)=={'符合':12,'待核':22,'缺口':18}
assert len(rows(V/'regions.csv'))==720
assert len(read(V/'braking.json'))==28
assert len(rows(V/'shortcuts.csv'))==320
for sid in sites:
 results=read(V/'gates'/(sid+'.json'))
 assert not results['fail'] and len(results['records'])==56
 for eye in ['limited','full']:
  r=read(V/eye/(sid+'.json'))
  for k in results['records']:
   x=r[k['pool']][k['id']]
   assert x['hit'] and x['inputs']==k[eye]
 print(sid,'OK',flush=True)
html=(V/'review.html').read_text()
db=json.JSONDecoder().raw_decode(html.split('const data=')[1])[0]
paths=[V/q/f'{j}.png' for row in db.values() for e in row['entries'] for q in e['paths'] for j in range(4)]
assert len(paths)==14976 and all(x.is_file() for x in paths)
print('All 14976 comparison paths exist')
