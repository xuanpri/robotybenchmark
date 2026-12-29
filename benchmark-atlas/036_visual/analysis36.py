from experiment import *
from statistics import mean
def report(rows):
 out=[]
 def heading(s):out.append(f'<h2>{s}</h2>')
 def para(s):out.append(f'<p>{s}</p>')
 def table(cols,lines):
  out.append('<section><table><thead><tr>'+''.join('<th>'+s+'</th>' for s in cols)+'</tr></thead><tbody>')
  for l in lines:out.append('<tr>'+''.join('<td>'+str(s)+'</td>' for s in l)+'</tr>')
  out.append('</tbody></table></section>')
 def count(a,k):return sum(r[k] for r in a)
 def avg(a,k):return mean(r[k] for r in a)
 def pct(a,k):return f'{avg(a,k):.1%}'
 def jobof(r):return jobs[r['group'][2:]][(r['round']-1)*3+r['chain']-1]
 def values(a):return [len(a),pct(a,'hit'),f"{avg(a,'error'):.2f} s",pct(a,'safe'),pct(a,'exact')]
 def block(title,parts):
  heading(title);table(['条件','题次','最早通道命中 ↑','时间 MAE ↓','安全通过 ↑','最早通过 ↑'],[[k]+values(a) for k,a in parts])
 f=[r for r in rows if r['view']=='full'];l=[r for r in rows if r['view']=='limited']
 paired=[r for r in f if r['group'] in freeze()]
 def sub(k,a=f):return [r for r in a if k in r['group']]
 def delta(k,a,b):return f'{100*(avg(a,k)-avg(b,k)):+.1f} 个百分点'
 import csv
 old=list(csv.DictReader(open('../036_gallery/predictions.csv',encoding='utf-8-sig')))
 old=[dict(r,**{k:float(r[k]) for k in ['hit','safe','exact','error','time','gold','winner']}) for r in old if r['view']=='full']
 heading('36-L2 · 视觉推演版')
 para('本轮所有条件共用相同任务文字。模型看不到实验编号、运动规律、几何参数或未来事件。白色与浅橙色边线分别标识两条通道的安全范围。下方规则说明仅供审阅。')
 out.append('<details><summary>展开实际任务文字和输出要求</summary><p>'+Path('prompt.txt').read_text()+'</p></details>')
 heading('实验结论')
 para(f"Full 共 216 次。最早通道答对 {count(f,'hit')} 次，其中恰好在最早时刻安全通过 {count(f,'exact')} 次。另有 {count(f,'safe')-count(f,'exact')} 次出发较晚但安全。选择了正确的最早通道却违反净空规则的有 {sum(r['hit'] and not r['safe'] for r in f)} 次。")
 para('这是一次开环计划预测。安全通过按提交的通道和整秒出发时刻回放判定，整段 4 秒都要满足净空。最早通道命中不要求时间正确，时间 MAE 按所有题计算。')
 block('各因素对照 · Full',[('全部',f)]+[(k,sub(k[:2])) for k in ['H0 无历史','H1 历史无答案','H2 历史有答案','N2 两台','N3 三台','D0 固定速度','D1 随机速度','P0 边界折返','P1 额外反向']])
 heading('观察期的反向证据')
 para('同一题第 1、2、3 秒的原始画面。上排是 Full，下排是 Limited 的本地复核图。点击放大。Limited 复核图未发送给模型。')
 out.append('<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+''.join(f'<a href="frames/{v}/N3D1P1/0/{t}.png" target="_blank">{label} · {t} 秒<img src="frames/{v}/N3D1P1/0/{t}.png"></a>' for v,label in [('full','Full'),('optics','Limited')] for t in [1,2,3])+'</div>')
 out.append('<a href="gallery.html#H0N3D1P1-0">查看三机反向回放 ↗</a>')
 heading('与旧版已知规则条件的同题比较')
 lines=[]
 for label in ('','P0','P1','N2','N3','H0','H1','H2'):
  a,b=sub(label,old),sub(label)
  lines.append([label or 'Full',pct(a,'hit'),pct(b,'hit'),f"{avg(a,'error'):.2f} s",f"{avg(b,'error'):.2f} s",pct(a,'safe'),pct(b,'safe'),delta('safe',b,a)])
 table(['条件','旧通道','新通道','旧 MAE','新 MAE','旧安全','新安全','安全率差'],lines)
 para('两次实验使用相同世界编号和可行解。P0 运动不变，两组都删去了规则和几何数值并增加视觉安全边线。P1 还改变了观察阶段轨迹，反向从第 5 秒后提前至第 2 秒。多项因素同时变化，不能把得分差异全部归于提示词。')
 heading('错误集中在哪里？')
 bad=[r for r in f if not r['safe']]
 para(f"Full 的 {len(bad)} 次失败中，{sum(r['time']<r['gold'] for r in bad)} 次早于最早可行时刻，{sum(r['time']==r['gold']-1 for r in bad)} 次只早 1 秒。{sum(r['hit'] for r in bad)} 次选对最早通道但未能安全通过。")
 def link(r):
  key=r['group']+'-'+str((r['round']-1)*3+r['chain']-1)
  return f'<a href="gallery.html#{key}-{r["view"]}">方案回放 ↗</a><a href="review.html#{key}">输入 ↗</a>'
 def errors(a):
  return [[r['view'],r['group'],str(r['round'])+' / '+str(r['chain']),str(r['pick'])+' 道 / '+str(int(r['time']))+' s',str(r['winner'])+' 道 / '+str(r['gold'])+' s',link(r)] for r in a if not r['safe']]
 out.append('<details><summary>展开全部未通过的预测和对应回放</summary>')
 table(['视角','组别','轮 / 序列','模型','最早方案','核对'],errors(rows))
 out.append('</details>')
 heading('第三台清洁机改变了什么？')
 a,b=sub('N2'),sub('N3')
 pairs=[(j,jobs[k.replace('N2','N3')][i]) for k in jobs if k.startswith('N2') for i,j in enumerate(jobs[k])]
 assert all(x['bots']==y['bots'][:2] and all(v in x['valid'] for v in y['valid']) for x,y in pairs)
 para(f"36 对世界中，增加第三台后有 {sum(x['valid'][0]!=y['valid'][0] for x,y in pairs)} 对改变最早方案，其中 {sum(x['winner']!=y['winner'] for x,y in pairs)} 对改变最早通道。每题平均安全组合从 {mean(len(x['valid']) for x,y in pairs):.2f} 个降至 {mean(len(y['valid']) for x,y in pairs):.2f} 个。N3 相对 N2 的安全通过率变化为 {delta('safe',b,a)}。")
 def changed(r):
  j=jobof(r);return jobs['N2'+r['group'][4:]][j['index']]['valid'][0]!=jobs['N3'+r['group'][4:]][j['index']]['valid'][0]
 table(['配对条件','N2 安全','N3 安全','仅 N2 通过','仅 N3 通过','均通过','均失败'],[[name,pct(x,'safe'),pct(y,'safe')]+[sum((u['safe'],v['safe'])==z for u,v in zip(x,y)) for z in [(1,0),(0,1),(1,1),(0,0)]] for flag,name in [(True,'最早方案改变'),(False,'最早方案不变')] for x,y in [tuple(sorted([r for r in sub(k) if changed(r)==flag],key=lambda r:(r['group'][:2],r['group'][4:],r['round'],r['chain'])) for k in ['N2','N3'])]])
 post=[r for r in f if r['round']>1]
 block('真正收到历史的第 2、3 轮',[(k,sub(k,post)) for k in ['H0','H1','H2']])
 for h in ['H1','H2']:
  wins=ties=loss=0
  for k in jobs:
   d=count(sub(h+k,post),'safe')-count(sub('H0'+k,post),'safe')
   wins+=d>0;ties+=d==0;loss+=d<0
  para(f"{h} 相对 H0 的安全通过率变化为 {delta('safe',sub(h,post),sub('H0',post))}。固定 N、D、P 的 8 组对比中，{wins} 组提高，{ties} 组持平，{loss} 组降低。")
 block('逐轮结果 · Full',[(f'{h} · 第 {i} 轮',[r for r in sub(h) if r['round']==i]) for h in ('H0','H1','H2') for i in (1,2,3)])
 block('数量与动力学交叉对照',[(k,sub(k)) for k in sorted(jobs)])
 para('D0 固定各轨速度，D1 随机速度与初相。P1 在第 2 秒反向，之后没有额外反向。每个 P1 世界均有至少一台在远离端点处改变方向。P0 与 P1 初相不同。')
 pp=[(j,jobs[k[:-1]+'1'][i]) for k in jobs if k.endswith('0') for i,j in enumerate(jobs[k])]
 para(f"36 对 P0/P1 世界中有 {sum(x['winner']!=y['winner'] for x,y in pp)} 对最早通道不同，{sum(x['gold']!=y['gold'] for x,y in pp)} 对最早出发时间不同。")
 heading('无图像基线与出发偏差')
 lines=[]
 for label,a in [('Full',f),('N2',sub('N2')),('N3',sub('N3')),('前三组 Full',paired),('前三组 Limited',l)]:
  actions=list(itertools.product(range(7,16),(1,2)))
  safe=lambda act:mean(list(act) in jobof(r)['valid'] for r in a)
  best=max(actions,key=safe)
  lines.append([label,pct(a,'safe'),f'{mean(map(safe,actions)):.1%}',f'{safe(best):.1%}（{best[1]} 道 / {best[0]} s）',f"{mean(r['time']-r['gold'] for r in a):+.2f} s",sum(r['time']<r['gold'] for r in a),sum(r['time']>r['gold'] for r in a)])
 table(['条件','模型安全率','均匀随机期望','样本内最佳固定方案','有符号时间偏差','过早','晚于最早'],lines)
 para('随机策略在 18 个通道和秒数组合中均匀选择。最佳固定方案使用本样本真值事后挑选，属于偏乐观的无图基线。左右通道随机猜中的期望为 50%，同时猜中通道与最早时刻为 5.56%。')
 para(f"按预先规定的排名选择 {', '.join(freeze())}。这 27 次预测覆盖 {len(set(r['group'][2:] for r in paired))*9} 个不同世界。先筛选 Full 高分条件可能放大视角差距。")
 block('相同 27 题的视角比较' ,[('Full',paired),('Limited',l)])
 para(f"Limited 相对入选 Full 的安全通过率变化为 {delta('safe',l,paired)}，时间 MAE 变化为 {avg(l,'error')-avg(paired,'error'):+.2f} 秒。入选只用通道和时间排名，未使用安全率。")
 table(['组别','Full 安全','Limited 安全','Full 最早通过','Limited 最早通过'],[[g]+[pct(sub(g,a),k) for k in ('safe','exact') for a in (f,l)] for g in freeze()])
 heading('本轮如何解读')
 para('Full 的 P1 时间误差为 1.08 秒，P0 为 0.46 秒。P1 在第 2 秒就出现反向，模型仍需判断此后能否沿当前方向继续。不能仅凭误差确认模型是否察觉了反向。')
 para('第 2、3 轮的 48 题中，H0 安全通过 36 次，H1 为 37 次，H2 为 34 次。提供正确答案的条件没有表现出稳定优势。三机相较两机少通过 14 次，三机可用窗口也更少。')
 para('三组 Limited 全为 N2-D1-P0，无法衡量三机或反向条件下的视角差异。')
 heading('检查范围与局限')
 para('72 个世界的 1,296 个出发方案经连续极值计算和 1 毫秒采样复算。36 个 P1 世界逐题检查第 1、2、3 秒图像。至少一台远离端点的扫地机在两个相邻区间的水平位移方向相反，两个区间中较短的位移在 Full 最少 17 像素，在 Limited 最少 21 像素。第 5 秒移除所有清洁机，Limited 画面不变。改动未来出发动作后，360 张 Full 输入均保持一致。')
 para('这说明观察期有异常证据，尚不能证明模型理解反向原因，或必须依赖多帧才能答对。参照线宽度、近景透视和末帧位置都可能影响判断。')
 para('每个配置只有 9 题。三种历史重复使用同一世界，三轮题目各异，第一轮没有历史，题目经可解性、唯一最早通道和分布平衡筛选。没有独立测试集或同题多次采样。结果是探索性描述，不能证明稳定学习或泛化。此实验扩展原关，不代表原 runner 的认证或闭环执行成绩。')
 return ''.join(out)
