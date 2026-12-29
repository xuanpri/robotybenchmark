from experiment import *
import csv
from statistics import mean
from decimal import Decimal
top=freeze()
rows=[r for v,gs in [('full',groups),('limited',top)] for g in gs for r in scores(v,g)]
assert len(rows)==63
ids=set();prompts=set()
for r in rows:
 i=3*(r['round']-1)+r['chain']-1
 g=r['group'];v=r['view'];stem=Path(v)/g/str(i)
 meta=json.loads(stem.with_suffix('.request.json').read_text())
 prompts.add(meta[0])
 assert not any('正确答案' in str(x) for x in meta)
 assert [x['file']for x in meta if isinstance(x,dict)]==[f'frames/{v}/{g[2:]}/{h}/{t}.png'for h in range(i%3,i+1,3)for t in times]
 ids.add(json.loads(stem.with_suffix('.response.json').read_text())['id'])
 assert 1<=r['pick']<=int(g[3]) and r['time'].is_integer() and 6<=r['time']<=15
assert len(ids)==63 and len(prompts)==1
cost=float(sum(Decimal(r['cost'].strip('¥'))for r in rows))
def save(name,a):
 with open(name+'.csv','w',encoding='utf-8-sig') as f:
  w=csv.DictWriter(f,fieldnames=a[0].keys());w.writeheader();w.writerows(a)
save('predictions',rows)
def values(name,a):
 return dict(name=name,total=len(a),hit=sum(r['hit']for r in a),mae=round(mean(r['error']for r in a),3),success=sum(r['safe']for r in a),exact=sum(r['exact']for r in a),early=sum(r['time']<r['gold'] for r in a))
f=[r for r in rows if r['view']=='full'];l=[r for r in rows if r['view']=='limited'];p=[r for r in f if r['group'] in top]
def sub(k,a=f):return [r for r in a if k in r['group']]
results=[values('Full',f)]+[values(k,sub(k))for k in ('N2','N3','P0','P1')]+[values('Full 第'+str(i)+'轮',[r for r in f if r['round']==i])for i in [1,2,3]]+[values('入选 Full',p),values('Limited',l)]
bygroup=[values(v+' '+g,sub(g,a))for v,a,gs in [('Full',f,groups),('Limited',l,top)]for g in gs]
save('groups',bygroup);save('summary',results)
for a in results+bygroup:print(*a.values())
print(cost)
def table(a):
 return '<section><table><tr>'+''.join('<th>'+x+'</th>'for x in ['条件','题次','选阀正确','时间 MAE','成功','最早成功','过早'])+'</tr>'+''.join('<tr>'+''.join(f'<td>{s}</td>'for s in [r['name'],r['total'],r['hit'],str(r['mae'])+' s',r['success'],r['exact'],r['early']])+'</tr>'for r in a)+'</table></section>'
def pct(a,k):return f"{mean(r[k]for r in a):.1%}"
def valid(r):
 return jobs[r['group'][2:]][3*(r['round']-1)+r['chain']-1]['valid']
baseline=max((sum([t,i]in valid(r) for r in f),i,t) for t in range(6,16)for i in [1,2])
matched=[(a,b) for a,b in zip(sub('P0'),sub('P1'))]
assert all(a['group'][:-1]==b['group'][:-1] and valid(a)==valid(b) for a,b in matched)
paired=[sum((a['safe'],b['safe'])==xy for a,b in matched) for xy in [(1,0),(0,1),(1,1),(0,0)]]
html=f"""<h2>实验结果</h2><p>Full 选阀正确率 {pct(f,'hit')}，成功率 {pct(f,'safe')}，最早成功率 {pct(f,'exact')}。{sum(r['hit'] and not r['safe'] for r in f)} 次选对阀门却错过了时间窗。表中除时间外均为次数。</p>{table(results)}
<p>成功要求关阀完成时所选表在绿色范围内且读数最高。时间误差按全部题目的最早起转时刻计算。固定阀号和起转秒数的样本内最佳策略为第 {baseline[1]} 阀、第 {baseline[2]} 秒起转，成功 {baseline[0]}/36。均匀随机选阀和秒数的期望成功率为 {mean(len(valid(r))/(10*int(r['group'][3]))for r in f):.1%}。</p>
<h2>成对对照</h2><p>两种 P 条件第 2 秒开始状态相同，答案完全一致。18 对中仅 P0 成功 {paired[0]} 对，仅 P1 成功 {paired[1]} 对，两者均成功 {paired[2]} 对，均失败 {paired[3]} 对。由于第 2 秒后的输入相同，不能据此证明必须记住早期反向才能答对。</p>
<p>三支路保留双支路的前两条。第三支路改变了每组九题中的三题。N2 成功率 {pct(sub('N2'),'safe')}，N3 成功率 {pct(sub('N3'),'safe')}。随机猜对阀号的概率分别为 1/2、1/3。各配置只有九题，未设置无历史或反馈对照，不能将轮次差异归因于学习。</p>
<h2>各组执行结果</h2>{table(bygroup)}
<p>入选 Full 与 Limited 在同一批题上比较。每个视角拥有独立历史。三组共覆盖 {len(set((r['group'][3],r['round'],r['chain'])for r in l))} 套不同的支路参数，P0 和 P1 的可见前史不同。</p>
<details><summary>核对模型提示词与检查范围</summary><p>{Path('prompt.txt').read_text()}</p><p>36 个世界、900 种操作。逐表移除检测的最小可见面积为 Full 410、Limited 351 像素。所有异常题在第 1、2、3 秒可见指针反向，第 5 秒 Limited 无指针像素差。开环视觉预测未做新配对认证。</p></details>
<details><summary>未成功的预测与回放</summary>"""
for r in rows:
 if not r['safe']:
  i=(r['round']-1)*3+r['chain']-1
  html+=f"""<p><a href="gallery.html#{r['group']}-{i}-{r['view']}">{r['view']} · {r['group']} · 第 {r['round']} 轮 序列 {r['chain']}</a>预测 {r['pick']} 号阀 / {r['time']:g} 秒，最早方案 {r['winner']} 号阀 / {r['gold']} 秒</p>"""
html+='</details>'
from diagnose import diagnose
diag=diagnose(rows)
save('diagnosis',diag)
text='<h2>为什么选对阀门却没有成功？</h2><p>按模拟器读数独立核对完成时刻，并以最近两个可见时刻的变化速度直线外推。对照读取了精确状态，只用于事后诊断。</p>'
for name in ['full','limited']:
 a=[r for r in diag if r['view']==name]
 text+=f"<p>{name.upper()} 共 {len(a)} 次，完成时仍低于目标 {sum(r['below'] for r in a)} 次。按最后可见读数最高选阀，会命中 {sum(r['last_hit'] for r in a)} 次。直线外推命中阀门 {sum(r['linear_hit']for r in a)} 次，成功 {sum(r['linear_success']for r in a)} 次，与模型的阀号和秒数同时一致 {sum(r['same']for r in a)} 次。</p>"
text+='<p>本关进水逐渐变慢，直接沿用近期速度会偏早。预测结果与这种偏差相符，无法确定模型内部采用了哪种方法。<a href="diagnosis.csv">逐题复算 ↗</a></p>'
html=text+html
Path('rows.json').write_text(json.dumps(rows))
Path('review.html').write_text(Path('review.tpl').read_text().replace('DATA_HERE',json.dumps([rows,rank(),top,cost])).replace('ANALYSIS_HERE',html))
