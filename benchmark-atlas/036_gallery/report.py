from experiment import *
import csv
from decimal import Decimal
top=freeze()
rows=[r for view,gs in [('full',groups),('limited',top)] for g in gs for r in scores(view,g)]
assert len(rows)==243 and len(list(Path('limited').glob('*/*.response.json')))==27
ids=set()
for r in rows:
 g=r['group'];i=(r['round']-1)*3+r['chain']-1
 stem=Path(r['view'])/g/str(i)
 rec=json.loads(stem.with_suffix('.response.json').read_text())
 ids.add(rec['id'])
 inputs=json.loads(stem.with_suffix('.request.json').read_text())
 files=[item['file'] for item in inputs if isinstance(item,dict)]
 history=[] if g[:2]=='H0' else list(range(i%3,i,3))
 assert files==[f"frames/{r['view']}/{g[2:6]}/{j}/{t}.png" for j in history+[i] for t in times]
 assert sum('正确答案是' in item for item in inputs if isinstance(item,str))==(len(history) if g[:2]=='H2' else 0)
 assert 1<=r['pick']<=2 and 7<=r['time']<=15 and r['time'].is_integer()
assert len(ids)==243
def save(name,data):
 with open(name+'.csv','w',encoding='utf-8-sig') as f:
  w=csv.DictWriter(f,fieldnames=data[0].keys());w.writeheader();w.writerows(data)
save('predictions',rows)
def stats(a):
 return dict(total=len(a),safe=sum(r["safe"] for r in a),exact=sum(r["exact"] for r in a),hits=sum(r['hit'] for r in a),mae=statistics.mean(r['error'] for r in a),cost=float(sum(Decimal(r['cost'].strip('¥')) for r in a)))
def pick(**kw):return [r for r in rows if all(r[k]==v for k,v in kw.items())]
def rounds(a):return [stats([r for r in a if r['round']==i]) for i in range(1,4)]
data=[]
for v,gs in [('full',[x['group'] for x in rank()]),('limited',top)]:
 for g in gs:
  a=pick(view=v,group=g);s=stats(a)
  data.append(dict(view=v,group=g,**s,**{f'r{i+1}_{k}':b[k] for i,b in enumerate(rounds(a)) for k in ['hits','mae']}))
save('groups',data)
print('all',stats(rows))
for name,a in [('Full',pick(view='full')),('Top Full',[r for r in pick(view='full') if r['group'] in top]),('Limited',pick(view='limited'))]+[(h,[r for r in pick(view='full') if h in r['group']]) for h in ['H0','H1','H2','N2','N3','D0','D1','P0','P1']]:
 print(name,stats(a),rounds(a))
for x in data:
 if x['group'] in top: print(x)
payload=json.dumps([rows,rank(),top,stats(rows)['cost']])
Path('rows.json').write_text(json.dumps(rows))
from analysis36 import report
Path('review.html').write_text(Path('review.tpl').read_text().replace('DATA_HERE',payload).replace('ANALYSIS_HERE',report(rows)))
