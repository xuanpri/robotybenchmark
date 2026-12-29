from pathlib import Path
p=Path('analysis36.py')
s=p.read_text()
s=s.replace(" heading('实验结论')",''' import csv
 old=list(csv.DictReader(open('../036_gallery/predictions.csv',encoding='utf-8-sig')))
 old=[dict(r,**{k:float(r[k]) for k in ['hit','safe','exact','error','time','gold','winner']}) for r in old if r['view']=='full']
 heading('36-L2 · 视觉推演版')
 para('本轮所有条件共用相同任务文字。模型看不到实验编号、运动规律、几何参数或未来事件。白色与浅橙色边线分别标识两条通道的安全范围。下方规则说明仅供审阅。')
 out.append('<details><summary>展开实际任务文字和输出要求</summary><p>'+Path('prompt.txt').read_text()+'</p></details>')
 heading('实验结论')''')
a=s.index(' heading(\'错误集中')
b=s.index(' def link',a)
s=s[:a]+''' heading('与旧版已知规则条件的同题比较')
 lines=[]
 for label in ('','P0','P1','N2','N3','H0','H1','H2'):
  a,b=sub(label,old),sub(label)
  lines.append([label or 'Full',pct(a,'hit'),pct(b,'hit'),f"{avg(a,'error'):.2f} s",f"{avg(b,'error'):.2f} s",pct(a,'safe'),pct(b,'safe'),delta('safe',b,a)])
 table(['条件','旧通道','新通道','旧 MAE','新 MAE','旧安全','新安全','安全率差'],lines)
 para('两次实验使用相同世界编号和可行解。P0 运动不变，两组都删去了规则和几何数值并增加视觉安全边线。P1 还改变了观察阶段轨迹，反向从第 5 秒后提前至第 2 秒。多项因素同时变化，不能把得分差异全部归于提示词。')
 heading('错误集中在哪里？')
 bad=[r for r in f if not r['safe']]
 para(f"Full 的 {len(bad)} 次失败中，{sum(r['time']<r['gold'] for r in bad)} 次早于最早可行时刻，{sum(r['time']==r['gold']-1 for r in bad)} 次只早 1 秒。{sum(r['hit'] for r in bad)} 次选对最早通道但未能安全通过。")
''' +s[b:]
a=s.index(" para('D0 固定");b=s.index(' pp=',a)
s=s[:a]+""" para('D0 固定各轨速度，D1 随机速度与初相。P1 在第 2 秒反向，之后没有额外反向。每个 P1 世界均有至少一台在远离端点处改变方向。P0 与 P1 初相不同。')
""" +s[b:]
a=s.index(" para('Full 有 7");b=s.index(" block('相同",a)
s=s[:a]+""" para(f"按预先规定的排名选择 {', '.join(freeze())}。这 27 次预测覆盖 {len(set(r['group'][2:] for r in paired))*9} 个不同世界。先筛选 Full 高分条件可能放大视角差距。")
""" +s[b:]
a=s.index(" heading('如何解读");b=s.index(" para('每个配置",a)
s=s[:a]+""" heading('检查范围与局限')
 para('72 个世界的 1,296 个出发方案经连续极值计算和 1 毫秒采样复算。36 个 P1 世界逐题检查第 1、2、3 秒图像。至少一台远离端点的扫地机在两个相邻区间的水平位移方向相反，两个区间中较短的位移在 Full 最少 17 像素，在 Limited 最少 21 像素。第 5 秒移除所有清洁机，Limited 画面不变。改动未来出发动作后，360 张 Full 输入均保持一致。')
 para('这说明观察期有异常证据，尚不能证明模型理解反向原因，或必须依赖多帧才能答对。参照线宽度、近景透视和末帧位置都可能影响判断。')
""" +s[b:]
p.write_text(s)
