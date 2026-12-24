from pathlib import Path
import json,hashlib,base64,csv
from solver import Policy
read=lambda f:json.loads(Path(f).read_text())
enc=lambda f:base64.b64encode(Path(f).read_bytes()).decode()
ref=enc('../gold3/gold.png')
raw=read('results.json')
assert len({r['id'] for r in raw})==len(raw)==32
wins={(x['level'],x['seed']):x['wins'] for l in (1,2) for x in read(f'audit/tree{l}.json')['worlds']}
rows=[];cards=[];n=0
for r in raw:
 l,s,v,id=r['l'],r['s'],r['v'],r['id']
 assert r['policy']==hashlib.sha256(Path('solver.py').read_bytes()).hexdigest()
 p=Path('runs')/id
 pol=Policy(ref)
 frames=[]
 for step in r['steps']:
  t=step['t'];f=p/f'{t}.png'
  d=pol.act(enc(f),t,step['legal'],step['previous'],3)
  assert all(d[k]==step[k] for k in d)
  n+=1
  est=' / '.join(f'{x:.2f}' for x in d['predictedGold'][:l]) if d['predictedGold'] else '待观察'
  frames.append(f'<figure><img loading="lazy" src="{f}"><figcaption>{t} 秒　{d["action"]}　·　{"测色" if d["measured"] else "沿用历史"}<br>预计金黄时刻　{est}</figcaption></figure>')
 end=r['steps'][-1];route=next(a for a in r['steps'] if a['action'].startswith('route'))
 k=int(route['action'][-1]);t=end['t'];ok=r['outcome']=='success'
 legal=wins[l,s]
 assert ok==(str(k)+'@'+str(t) in legal and end['action']=='execute'+str(k))
 times=[int(i.split('@')[1]) for i in legal]
 reason='成功' if ok else ('选错盘' if str(k)!=legal[0][0] else '过早' if t<min(times) else '过晚')
 row=[id,'校准' if s<4 else '留出','左右'[k],round(end['predictedGold'][k],2),t,r['end'],'左右'[int(legal[0][0])]+f' {min(times)}–{max(times)}',reason]
 rows.append(row)
 cards.append(f'<details id="r{id}"><summary>{"　".join(map(str,row))}</summary><a href="{p}/trace.json">动作与测量</a><article>{"".join(frames)}<figure><img loading="lazy" src="{p}/end.png"><figcaption>终局 · {reason}</figcaption></figure></article></details>')
head=['等级-种子-机位','组别','选盘','最终预测金黄秒','出发秒','完成秒','成功盘及出发窗','结果']
with open('scores.csv','w',encoding='utf-8-sig') as f:csv.writer(f).writerows([head,*rows])
summary=[]
for l in [1,2]:
 for v in ['full','limited']:
  a=[r for r in raw if r['l']==l and r['v']==v]
  x,y=[sum(r['outcome']=='success' for r in a if (r['s']<4)==c) for c in [True,False]]
  summary.append([f'L{l} · {v}',f'{x}/4',f'{y}/4',f'{x+y}/8'])
print(summary,n,[a for a in rows if a[-1]!='成功'])
fmt=lambda rows:'\n'.join('| '+' | '.join(map(str,row))+' |' for row in rows)
Path('结果.md').write_text('# 01 纯 RGB 策略实测\n\n'+fmt([['条件','校准','留出','全部'],['---']*4,*summary])+f'\n\n{n} 次动作从 PNG 离线重算一致。窗口仅在策略结束后评分。\n\n'+fmt([head,['---']*8,*rows])+'\n')
Path('review.html').write_text('''<!doctype html><meta charset=utf-8><title>01 · 纯图像求解器</title><style>body{margin:4%;font:16px/1.7 system-ui;color:#163a38;background:#faf8ef}summary,td{padding:9px;border-bottom:1px solid #b8c8bd}summary{cursor:pointer}article{display:flex;overflow:auto;gap:12px}figure{margin:4px}a{color:teal}table{width:100%}figure img{width:512px}</style><h2>01　分段加热 · 烤箱取餐　/　纯 RGB 求解器</h2><img src="../gold3/gold.png"><p>开局 0–3 秒，每秒一帧。按三个区间的最大色差与平均色差之比识别加热模式，结合色样估计达到参考色的时刻，提前 3 秒出发。校准种子 0–3，留出种子 4–7。点击下方试次，横向滚动查看真实输入与动作。终局图和成功窗仅供评分。</p><table>'''+''.join('<tr>'+''.join(f'<td>{x}</td>' for x in row)+'</tr>' for row in [['条件','校准','留出','全部'],*summary])+'</table><h3>逐步复核</h3><p>'+'　'.join(head)+'</p>'+''.join(cards))
