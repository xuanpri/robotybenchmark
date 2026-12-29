"""Validate historic claims without re-rendering or changing an archived input."""
import csv,json,hashlib
from pathlib import Path
def rows(p):
 with open(p,encoding='utf-8-sig') as f:return list(csv.DictReader(f))
for name in ('test','confirm','current'):
 q=rows(name+'/pair-audit.csv');s=rows(name+'/stages.csv')
 assert len(q)==18*len(s)
 print(name,sum(int(r['passed']) for r in s),len(s),sum(int(r['passes_all']) for r in q),len(q))
for sid in ('25','31','42','44'):
 folder='smoke' if sid=='42' else 'test'
 q=rows(f'{folder}/base/{sid}/single.csv')
 singles=[r for r in q if r['method'].startswith('t')]
 assert len(singles)==20
 print(sid,'contrasts',sum(int(r['no_common_solution'])>0 for r in singles),'max hit', max(int(r['hit']) for r in singles))
for row in rows('current/sources.csv'):
 sid=row['id'];d=Path('current/base')/sid
 assert d.resolve()==(Path(row['source'])/'base'/sid).resolve()
 assert json.loads((d/'sampling.json').read_bytes())['seed']==int(row['master'])
 for eye in ('full','limited'):
  pred=json.loads(Path('current/'+sid+'-'+eye+'.json').read_bytes())
  for uid,r in pred.items():
   s,g,i=uid.split('-')
   assert r['hashes']==[hashlib.sha256((d/eye/g/i/f'{j}.png').read_bytes()).hexdigest() for j in range(5)]
print('All 18720 current input hashes match the score records')
