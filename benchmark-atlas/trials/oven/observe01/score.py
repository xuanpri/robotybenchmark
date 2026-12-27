from experiment import jobs,folder,sha,build
from decimal import Decimal
import json,re,csv,statistics as st,sys
from pathlib import Path
modes=['memory','control']
rows=[];cost=Decimal(0);tokens=0;ids=set()
for j in jobs:
 c,r=j['chain'],j['round']
 times=[3+(.49-a[-1])/(.4*max(y-x for x,y in zip(a,a[1:]))) for a in j['marks']]
 assert abs(min(times)-j['gold'])<1e-8 and ['LEFT','RIGHT'][times.index(min(times))]==j['truth']
 row={k:j[k] for k in ['round','chain','pair','truth','gold']}
 row['gold']=round(row['gold'],4)
 for m in modes:
  path=Path(m)/folder(j).name
  out=path.with_suffix('.response.json')
  if not out.exists():continue
  d=json.loads(out.read_text());assert d['id'] not in ids;ids.add(d['id'])
  req=path.with_suffix('.request.json');manifest=json.loads(req.read_text())
  assert sha(req.read_bytes())==d['requestHash'] and d['status']=='completed' and d['model']=='gpt-6.2-sol'
  files=[x['file'] for x in manifest if isinstance(x,dict)]
  past=[(h,json.loads((Path(m)/folder(h).name).with_suffix('.response.json').read_text())['answer']) for h in jobs if m=='memory' and h['chain']==c and h['round']<r]
  expected=build(j,past)
  assert [str(x) for x in expected]==[x['file'] if isinstance(x,dict) else x for x in manifest]
  assert len(files)==5+5*len(past)
  assert files[-4:]==[str(folder(j)/f'{i}.png') for i in range(4)]
  assert all(sha(Path(x['file']).read_bytes())==x['sha'] for x in manifest if isinstance(x,dict))
  cost+=Decimal(d['usage']['cost'].lstrip('¥'));tokens+=d['usage']['total_tokens']
  match=re.fullmatch(r'(LEFT|RIGHT)\s+(\d+(?:\.\d+)?)',d['answer'],re.I)
  side,t=(match[1].upper(),float(match[2])) if match else ('INVALID',None)
  err=abs(t-j['gold']) if t!=None else None
  row[m]=dict(side=side,t=t,correct=side==j['truth'],error=round(err,4) if err!=None else None,joint=bool(side==j['truth'] and err!=None and err<=1))
 rows.append(row)
def stats(a,m):
 vals=[q[m] for q in a if m in q]
 errors=[v['error'] for v in vals if v['error']!=None]
 return dict(n=len(vals),correct=sum(v['correct'] for v in vals),joint=sum(v['joint'] for v in vals),mae=round(st.mean(errors),2) if errors else None,right=sum(v['side']=='RIGHT' for v in vals),invalid=len(vals)-len(errors))
def group(a):return {m:stats(a,m) for m in modes}
rounds=[group([x for x in rows if x['round']==i]) for i in range(1,9)]
halves=[group(rows[:24]),group(rows[24:])]
summary=dict(cost=str(cost),tokens=tokens,calls=len(ids),overall=group(rows),halves=halves,rounds=rounds)
print(len(ids),cost,summary['overall'],halves)
for i,x in enumerate(rounds):print(i+1,*[(v['correct'],v['n'],v['joint'],v['mae']) for v in x.values()])
if '--partial' in sys.argv:sys.exit()
assert len(ids)==96
for m in modes:
 summary[m+'Pairs']=sum(all(row[m]['correct'] for row in rows if row['round']==i and row['pair']==p) for i in range(1,9) for p in range(3))
 summary[m+'ByChain']=[[sum(x[m]['correct'] for x in half if x['chain']==c) for half in (rows[:24],rows[24:])] for c in range(1,7)]
summary['pairedWins']=[sum(x[m]['correct'] and not x[other]['correct'] for x in rows) for m,other in [modes,modes[::-1]]]
Path('scores.json').write_text(json.dumps(dict(summary=summary,rows=rows),indent=1))
with open('scores.csv','w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['轮次','序列','配对','先成熟','金黄时刻']+[m+v for m in ['记忆组','对照组'] for v in ['猜测','秒','选盘正确','绝对误差','两项正确']])
 for x in rows:w.writerow([x[k] for k in ['round','chain','pair','truth','gold']]+[v for m in modes for v in x[m].values()])
for x in rows:
 t=st.median(round(h['gold'],2) for h in rows if h['chain']==x['chain'] and h['round']<x['round']) if x['round']>1 else None
 x['priorMedian']=t
sub=[x for x in rows if x['round']>1]
summary['afterFirst']=group(sub)
summary['priorMedianMAE']=round(st.mean(abs(x['priorMedian']-x['gold']) for x in sub),2)
summary['priorMedianMAEbyHalf']=[round(st.mean(abs(x['priorMedian']-x['gold']) for x in sub if (x['round']<=4)==b),2) for b in [True,False]]
summary['pairedTrend']=[sum(r['memory']['correct']-r['control']['correct'] for r in half) for half in [rows[:24],rows[24:]]]
Path('scores.json').write_text(json.dumps(dict(summary=summary,rows=rows),indent=1))
Path('review.html').write_text(Path('template.html').read_text().replace('DATASET',Path('scores.json').read_text()).replace('DESIGNSET',Path('design.json').read_text()))
print({k:v for k,v in summary.items() if k not in ('overall','halves','rounds')})
