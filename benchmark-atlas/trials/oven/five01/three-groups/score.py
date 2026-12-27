from experiment import jobs,modes,folder,build,sha,model
from pathlib import Path
from decimal import Decimal
from statistics import mean,median
from collections import Counter
import csv,json,re,sys
read=lambda p:json.loads(Path(p).read_text())
rows=[];cost=Decimal(0);tokens=0;ids=set()
for r in range(1,9):
 assert sorted(j['answer'] for j in jobs if j['round']==r)==[1,2,3,4,5]
assert len(set(t['initial'] for j in jobs for t in j['trays']))==200
assert len(set(t['power'] for j in jobs for t in j['trays']))==200
for j in jobs:
 r=j['round'];c=j['chain']
 times=[]
 for t in j['trays']:
  a=t['marks']
  assert all(y>x for x,y in zip(a,a[1:]))
  times.append(3+(.49-a[3])/(.4*max(y-x for x,y in zip(a,a[1:]))))
 assert abs(min(times)-j['gold'])<1e-9 and times.index(min(times))+1==j['answer']
 old=[h for h in jobs if h['round']<r and h['chain']==c]
 row=dict(round=r,chain=c,answer=j['answer'],gold=j['gold'],times=times,median=median(round(x['gold'],2) for x in old) if old else None)
 for m in modes:
  stem=Path(m)/folder(j).name
  out=stem.with_suffix('.response.json')
  if not out.exists():continue
  d=read(out);req=stem.with_suffix('.request.json')
  assert d['status']=='completed' and d['model']==model and d['id'] not in ids and d['requestHash']==sha(req.read_bytes())
  ids.add(d['id'])
  past=[] if m=='control' else [(h,read((Path(m)/folder(h).name).with_suffix('.response.json'))['answer']) for h in old]
  manifest=read(req)
  assert manifest==[dict(file=str(x),sha=sha(x.read_bytes())) if isinstance(x,Path) else x for x in build(j,past,m)]
  pics=[x['file'] for x in manifest if isinstance(x,dict)]
  assert pics==['../../gold3/gold.png']+[str(folder(h)/f'{i}.png') for h in ((old if m!='control' else [])+[j]) for i in range(4)]
  assert sum('正确答案是' in x for x in manifest if isinstance(x,str))==(r-1 if m=='feedback' else 0)
  if r==1:assert req.read_bytes()==(Path('control')/folder(j).name).with_suffix('.request.json').read_bytes() if (Path('control')/folder(j).name).with_suffix('.request.json').exists() else True
  match=re.fullmatch(r'([1-5])\s+(\d+(?:\.\d+)?)',d['answer'])
  if not match:raise ValueError((str(stem),d['answer']))
  k,seconds=int(match[1]),float(match[2])
  row[m]=dict(tray=k,seconds=seconds,correct=k==j['answer'],error=abs(seconds-j['gold']))
  tokens+=d['usage']['total_tokens'];cost+=Decimal(d['usage']['cost'].strip('¥'))
 rows.append(row)
def stats(a):
 result={}
 for m in modes:
  z=[x[m] for x in a if m in x]
  if not z:continue
  result[m]=dict(n=len(z),hits=sum(v['correct'] for v in z),mae=round(mean(v['error'] for v in z),3),within=sum(v['error']<=1 for v in z),bias=round(mean(x[m]['seconds']-x['gold'] for x in a if m in x),3),choices=[sum(v['tray']==i for v in z) for i in range(1,6)])
 return result
summary=dict(calls=len(ids),tokens=tokens,cost=str(cost),all=stats(rows),first=stats(rows[:20]),last=stats(rows[20:]),after1=stats(rows[5:]),rounds=[stats(rows[i:i+5]) for i in range(0,40,5)],medianMAE=round(mean(abs(x['median']-x['gold']) for x in rows[5:]),3))
print(len(ids),cost,tokens)
for k in ['all','first','last','after1']:print(k,summary[k])
for i,a in enumerate(summary['rounds']):print(i+1,[(k,v['hits'],v['n'],v['mae']) for k,v in a.items()])
if '--partial' in sys.argv:sys.exit()
assert len(ids)==120
for m in modes:
 summary['all'][m]['maeVsMedianWins']=sum(x[m]['error']<abs(x['median']-x['gold']) for x in rows[5:])
 summary['all'][m]['chainHits']=[[sum(x[m]['correct'] for x in h if x['chain']==c) for h in [rows[:20],rows[20:]]] for c in range(1,6)]
print('median',summary['medianMAE'])
Path('scores.json').write_text(json.dumps(dict(summary=summary,rows=rows),indent=1))
with open('scores.csv','w',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['轮次','序列','首盘','实际首次金黄秒']+[m+s for m in ['无历史','有历史无答案','有历史有答案'] for s in ['预测盘号','选盘命中','预测秒数','绝对误差秒']])
 for x in rows:w.writerow([x['round'],x['chain'],x['answer'],round(x['gold'],4)]+[x[m][k] for m in modes for k in ['tray','correct','seconds','error']])
Path('review.html').write_text(Path('template.html').read_text().replace('DATASET',Path('scores.json').read_text()))
