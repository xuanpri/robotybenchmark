from experiment import *
import csv
rows=json.loads(Path('rows.json').read_text())
a=[r for r in rows if r['view']=='full']
def show(label,b):
 print(label,len(b),sum(r['hit'] for r in b),round(statistics.mean(r['error']for r in b),2),sum(r['safe']for r in b),sum(r['exact']for r in b))
for k in ['','N2','N3','H0','H1','H2','P0','P1','D0','D1']:
 b=[r for r in a if k in r['group']]
 if b:show(k,b)
 if k.startswith('H') and b:show(k+'post',[r for r in b if r['round']>1])
if Path('top3.json').exists():
 top=json.load(open('top3.json'))
 for v in ['full','limited']:
  b=[r for r in rows if r['group'] in top and r['view']==v]
  if b:
   show(v,b)
   for g in top:show(g,[r for r in b if r['group']==g])
