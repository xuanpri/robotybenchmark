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
 heading('实验结论')
 para(f"Full 共 216 次。最早通道答对 {count(f,'hit')} 次，其中恰好在最早时刻安全通过 {count(f,'exact')} 次。另有 {count(f,'safe')-count(f,'exact')} 次出发较晚但安全。选择了正确的最早通道却违反净空规则的有 {sum(r['hit'] and not r['safe'] for r in f)} 次。")
 para('这是一次开环计划预测。安全通过按提交的通道和整秒出发时刻回放判定，整段 4 秒都要满足净空。最早通道命中不要求时间正确，时间 MAE 按所有题计算。')
 block('各因素对照 · Full',[('全部',f)]+[(k,sub(k[:2])) for k in ['H0 无历史','H1 历史无答案','H2 历史有答案','N2 两台','N3 三台','D0 固定速度','D1 随机速度','P0 边界折返','P1 额外反向']])
 heading('错误集中在哪里？')
 bad=[r for r in f if not r['safe']]
 para(f"Full 的 {len(bad)} 次失败全部早于最早可行时刻。其中 {sum(r['error']==1 for r in bad)} 次只早 1 秒，{sum(r['hit'] for r in bad)} 次选对通道。若只看通道准确率，会漏掉多数失败。")
 para('例如 D0、P0 第三轮第一题，两机和三机在 H0、H1、H2 下共六次都选择左道并报第 11 秒，实际要等到第 12 秒。可在下表打开原始输入和回放，检查这个反复出现的边界误差。')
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
 para('D0 固定三条轨道的速度，各题初相不同。D1 随机速度和初相，题目并非相同难度。P1 仅在第 5 秒拍完后额外反向一次，事先明确告知模型。P0 与 P1 使用相同观察图，因此这项比较考察按规则外推，不能解释为模型自行发现反常规律。')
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
 para('Full 有 7 组并列满分，按事前约定的组名字典序选出 3 组。三组恰好全是 N2，且 H0 与 H1 共用 D0P1 的 9 个世界，所以 27 次预测只覆盖 18 个不同世界。此对比不能说明三机的遮挡效应。')
 block('相同 27 题的视角比较' ,[('Full',paired),('Limited',l)])
 para(f"Limited 相对入选 Full 的安全通过率变化为 {delta('safe',l,paired)}，时间 MAE 变化为 {avg(l,'error')-avg(paired,'error'):+.2f} 秒。入选只用通道和时间排名，未使用安全率。")
 table(['组别','Full 安全','Limited 安全','Full 最早通过','Limited 最早通过'],[[g]+[pct(sub(g,a),k) for k in ('safe','exact') for a in (f,l)] for g in freeze()])
 heading('如何解读这次实验')
 para('最明显的困难是出发时间的边界。三机下通道判断仍然很准，但可选时间更少，过早出发从 6 次增加到 13 次。即使模型只差 1 秒，也可能违反整段净空。')
 para('与 01 烤箱题不同，本次已明确给出轨道长度、速度恒定、折返规则和通道净空。H0 的表现已经接近上限，后续两轮没有看到正确反馈带来稳定的安全率提升。两关任务和时间范围不同，不能直接按秒数比较其难度。')
 para('入选的两机题中，Limited 有 3 次晚 1 秒但全部安全。初始四帧足以支持不少判断，当前数据没有显示安全率下降。建议下一步用独立题目固定选择 N2 与 N3，比较相同初始视角下不同的遮挡起点，并加入末帧与打乱时间的对照。')
 heading('检查范围与局限')
 pixels=[x for line in open('visibility.jsonl') for x in json.loads(line)['data']]
 hidden=[x for line in open('hidden.jsonl') for x in json.loads(line)['data']]
 assert len(pixels)==900 and len(hidden)==90 and max(x['count'] for x in hidden)==0
 para(f"72 个世界，1,296 种出发组合，连续极值和 1 毫秒离散复算一致。P0/P1 共用 36 套观察。832 × 520 下逐机移除，按任一颜色通道差值大于 20 计，Full 五帧最低 {min(x['count'] for x in pixels if not x['l'])} 像素，Limited 前四帧最低 {min(x['count'] for x in pixels if x['l'] and x['t']<5)} 像素。初版收杆后有 {sum(x['count']>0 for x in pixels if x['l'] and x['t']==5)} 次单机移除导致画面差异，修正后第 5 秒全部 90 次比较均为零像素差。")
 para('对 180 张 Full 输入改变未来通道和时刻、切换至 P1 重渲染，全部 PNG 与已发送图像逐字节一致。该检查只排除了这些变量造成的直接渲染差异。仍未验证打乱历史、单帧、纯文本等捷径。')
 para('每个配置只有 9 题。三种历史重复使用同一世界，三轮题目各异，第一轮没有历史，题目经可解性、唯一最早通道和分布平衡筛选。没有独立测试集或同题多次采样。结果是探索性描述，不能证明稳定学习或泛化。此实验扩展原关，不代表原 runner 的认证或闭环执行成绩。')
 return ''.join(out)
