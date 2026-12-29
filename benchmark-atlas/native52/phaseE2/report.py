from stats import *
from collections import Counter
design=json.load(open('../design52/variables52.json'))
notes={s:(state,note) for s,state,note in [line.split('\t') for line in (here/'findings.tsv').read_text().splitlines()]}
data=[];db={}
assert len(design)==len(notes)==52
for row in design:
 sid=row['ID'];state,note=notes[sid];a=stats(sid)
 a.update(name=row['场景'],result=state,design=row['P1 早期可见异常'],finding=note)
 if state=='符合':assert a['pattern']==a['all_objects']==18 and a['diagnostic']==10 and not a['weak'] and not a['normal_pattern']
 data.append(a)
 entries=[]
 for x in sub(pr,sid):
  uid=x['id'];p0=uid.replace('P1','P0')
  paths=[os.path.relpath(root('base',u,eye),here) for eye in ['full','limited'] for u in [p0,uid]]
  entries.append(dict(id=uid,paths=paths,delta=[x['full'],x['limited']],change='无共同可行解' if int(x['disjoint']) else '可行集改变但有交集' if int(x['changed']) else '可行集相同'))
 db[sid]=dict(**a,entries=entries)
save('scenes.csv',data)
assert len(tr)==2912 and len(tm)==5824 and len(pr)==936
p=rows('phaseE2/pixels.csv')
assert len(p)==1872 and all(int(x['visible']) for x in p)
assert len({(x['id'],x['eye']) for x in p})==1872
assert len(rows('phaseE2/objects.csv'))==7280
assert all(x['pool']=='base' or x['pool']=='cross' for x in tr)
print(Counter(a['result'] for a in data))
# Guard the narrative review against stale conclusions after any revision.
assert Counter(a['result'] for a in data)=={'符合':12,'缺口':18,'待核':22}
assert [count(data,k) for k in ['weak','mode_errors','changed','disjoint','early_disjoint','plan_disjoint','time_disjoint','base_full','base_limited','cross_full','cross_limited']]==[46,100,41,37,40,25,26,1855,1842,1024,1024]
assert {x['id'][:2] for x in p if int(x['initial'])}=={'01','27','36','46'}
assert count(p,'initial')==144
assert {a['id']:a['changed'] for a in data if a['changed']}=={'34':5,'36':18,'50':18}
assert len(set((r['pool'],r['id'],r['eye']) for r in tm))==5824
for s,m,c in [('10',0,0),('20',18,10),('32',0,0),('34',2,2),('36',15,6),('50',0,0)]:
 special=rows('phaseE2/special.csv')
 assert [count(sub(special,s,pool=k),'matched') for k in ('base','cross')]==[m,c]
body="""# 阶段 E2 · P1 异常运动语义审查

[逐题画面](review.html) · [52 场总表](scenes.csv) · [设计依据](../../design52/protocol.md) · [原始设计](../../design52/variables52.csv)

**12 场核心运动符合，18 场存在设计缺口，22 场证据不足。** 这一结论针对 native52 的 L2 开环实验。未改模型、关卡、判分或相机，未调用 API。E1 评的是能否选中最早成功方案，E2 问的是图像里发生的事是否符合设计。没有将 E1 的正确率当成 E2 证书。

## 证据范围

- 使用 D 的 fixed 世界、E1 最终机位。主测 936 对，N2、N3 各 9 对每场。同一对核对参数、公开题面和方案一致。另有 520 道 P1 诊断和 520 道 P0 诊断，生成方式不保证同参数，不对它们做因果配对。未涉及 L1。
- 对 2912 题的双视角五帧核对文件摘要。只用 0、1、2、3 秒评事件，不拿第 5 秒补齐。读取 B/D 的实体快照，对 7280 条对象轨迹测量世界坐标、姿态、材质或尺度。世界坐标固定，不能替代具体滚筒、刻线、泊位等局部参照。15 的闸角由控制公式重建，20 的船距由控制公式推算，50 使用接触日志。详见[逐对象四帧](objects.csv)、[逐题判据](trials.csv)、[专项测量](special.csv)和[判据代码](geometry.py)。
- 采用[总表](findings.tsv)逐项对照设计与实际渲染代码。符合表示核心事件有直接物体证据，所有主测和诊断 P1 均出现，主测 P0 未触发该判据，且无 D 的目标弱信号预警。待核表示缺少参照、因果、时序或排他性证据。缺口表示代码或实际轨迹与设计不符。此分级是研究审查结论，非人类辨识率或盲测证书。未逐帧人工看完所有图片。[浏览器检查](browser.log)覆盖每场首尾两对，共解码 1664 张图，并测试同步播放和逐题切换。
- 表中的形态命中按每题至少一个对象触发计算，不等于完整语义。一般折返检测相邻位移换向，短停检查中段位移小于两侧较小值的十分之一。44、46 要求在第 2 或 3 秒下游倾角超过 0.5 弧度而上游小于 0.1 弧度。36 用距端点 0.03 单位作初筛，另列大于上一步位移的保守检查。以上是诊断阈值，未修改 A–E1。03、34、40、49 等的短流、弹板偏转、颗粒移动、液柱压缩均只算代理信号。实际应用前必须单独解决对应缺口。

## 画面与决策

- [像素证据](pixels.csv)中双视角各 936/936 对至少一个早期时刻有 16 个像素以上的通道差超过 10。01、27、36、46 各 18 对第 0 秒就有差异。只说明匹配样本存在静态线索，不能据此断言可以单帧解题。D 的 Full 目标区域弱信号仍有 46 对，分布为 15 场 17 对、44 场 7 对、46 场 4 对、50 场 18 对。局部异常不要求所有对象一起变化。Limited 的逐对象消隐像素说明对象可见，不直接证明局部事件可辨。
- [图像时序诊断](temporal.csv)单独对每个场地、对象数和视角，用四帧间六组差分面积与强度分别归一化，按最近时序形状分类。主测同时留出同一道 P0/P1，训练只用其余 8 对。Full 1855/1872，Limited 1842/1872。诊断集用全部主测作参照，均为 1024/1040。诊断题可与主测共享帧，不是独立盲测。该探针会利用无关运动，不能替代语义检查。
- [E1 模式](trials.csv)有 100 题与 P 标签不一致，03、15、49 各 28 题，44 有 14 题，46 有 2 题。该求解器只优化动作，未要求输出 P。独立时序诊断与 E1 内部变量应分开解释。
- [可行解对照](pairs.csv)显示 895/936 对成功集合完全相同。41 对改变，37 对无共同可行解，40 对无共同最早解。25 对必须换方案，26 对必须换启动秒，两类可重叠。34、36、50 分别有 5、18、18 对改变可行集，其中 5、15、17 对无共同可行解。其余 49 个场地只能据此研究前史干扰。27 的前史干扰符合设计，无需强制改变答案。
- 优先复核决策确实发生变化的 34、36、50。34 仅 2/18 道主测在观察期越过首个路径顶点。36 的 15/18 道主测、6/10 道诊断满足所有机器人转向时距端点超过上一步位移。50 主测目标球再次碰撞时刻为 3.71–5.74 秒。其后优先处理无法完整看到事件的 03、32、40、44、46、49。未经修正和受影响阶段复验，不冻结 P1 语义。

## 逐场地

形态列为主测命中 /18 和诊断命中 /10。判定另计指定物体、参照及完整事件。

|场地|判定|形态|原设计|证据或缺口|
|---|---|---|---|---|
"""
for a in data:body+=f"|[{a['id']} {a['name']}](review.html#{a['id']})|{a['result']}|{a['pattern']} / {a['diagnostic']}|{a['design']}|{a['finding']}|\n"
body+='\n在 native52 下使用项目 Python 环境运行 `bash phaseE2/check.sh`。复算全部数据并保留人工整理的设计对照。报告生成器核对本轮统计快照，后续数据变化时须重新审查文字结论。用 `node phaseE2/test.mjs` 复查页面。\n'
(here/'阶段E2审查.md').write_text(body)
(here/'review.html').write_text((here/'review.in').read_text().replace('__DATA__',json.dumps(db,ensure_ascii=False,separators=(',',':'))))
