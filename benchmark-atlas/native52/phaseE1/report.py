from pathlib import Path
import csv
e=Path(__file__).resolve().parent
def read(name):
 return list(csv.DictReader((e/name).open(encoding='utf-8-sig')))
sites=read('scenes.csv')
scores=read('scores.csv')
assert len(sites)==52 and len(scores)==2912
wins=sum(int(s['passE1']) for s in sites)
main=sum(int(s['base']) for s in sites)
extra=sum(int(s['cross']) for s in sites)
fails=[s for s in scores if not int(s['earliest'])]
assert len(fails)==2912-main-extra
import json
mistakes={}
for row in sites:
 sid=row['scene']
 r=json.loads((e/'results'/(sid+'.json')).read_text())
 count=sum(q['mode']!=int(uid.split('-')[1][-1]) for pool in ['base','cross'] for uid,q in r[pool].items())
 if count:mistakes[sid]=count
body=f"""# 阶段 E1 · 52 个场地的 Limited 图像可解性

[双视角回放与批注](review.html) · [逐场地汇总](scenes.csv) · [逐题记录](scores.csv) · [未命中清单](failures.csv)

## 结论

本次仅覆盖 native52 的 **L2 开环预测**。每场 56 题全部命中最早合法的启动秒与方案才通过。通过 {wins}/52 个场地。Limited 主测 {main}/1872，诊断 {extra}/1040，合计 {main+extra}/2912。{len(fails)} 题未命中，其中 {sum(int(s['feasible']) for s in fails)} 题选择可执行但未达到最早解标准。Full 的既有预测复评为 2912/2912。

L1 保留在原版 104 关及其早期检查中。本轮没有为 L1 生成同等变量题、测量可解率或验证历史必要性。N2、N3 是任务对象数量。当前数据不支持 L1 与 L2 难度比较。未调用模型 API，未冻结题库。

## 一道题与一对世界

固定 H1、D1，N2/N3 与 P0/P1 交叉成四组，每组 3 轮、每轮 3 题。单题是一个世界的一段观测及一次方案和启动秒预测。两种视角共用同一道题。另有每组 5 道诊断题，分别锁定 0、1、2、3、5 秒中的一帧与参照题一致。诊断不计入主测。批次与题号合起来才唯一。

阶段 A 检查 Full 的视觉证据，B 检查共享世界的物理与身份连续性，C 的原始求解器读 Full。D 已检查 Limited 的可见性、遮挡、配对及单帧捷径。E1 在此基础上独立求解 Limited。未用跨题历史，不能据此声称模型学会了 H1，也没有证明未知场地泛化或交互式任务成功率。

## 输入隔离和验收

- [运行器](solve.py) 打乱顺序，临时目录内独立进程接收公开题面和 5 张 512 × 320 的原始 BGR 图。求解仅使用前四帧，第 5 秒用于核验遮挡。每题的种子、文件名、世界参数、答案、Full 和判分表不传给求解器。评分进程单独读取合法解集。
- [策略](policy.py) 事先知道设备类型、运动方程、公开设备常量与方案规则，用像素估计物体数、状态和运动，再模拟可行动作。中间的模式估计并非所有场地都正确，判据只认最终方案和最早秒。不能把结果解释成通用模型从零发现物理规律。
- 这是开发集上的标定。独立合成的 RGB 扫描覆盖各设备的轴和不同角度。部分精细网格按所有题的初步图像估计范围生成，分轴取整去重，不读取判分和真值。50 另以 100 组合成球测量投影误差，再对图像估计附近的球体位置和尺寸做局部扰动。标定用到了这批图像的分布，未做独立盲测。冻结前应固定标定和策略，在未参与调试的种子上重验。
- [对齐记录](alignment.csv) 核对每题每帧的 Full 和 Limited 摘要及世界一致标记。前四帧每目标至少 12 像素、合计至少 32，隐藏帧为零。同场同组末帧一致。[配对](pairs.csv) 沿用 D 的 208 对和 1040 个诊断对，其他早期帧至少一处差异达到 16 像素，诊断锚帧、末帧逐字节一致。[同图冲突](conflicts.json) 为空。
- [A/B 复验](observations.csv) 使用存档的几何、图像探针和原规则。Full 图像与动作规则未变，[C 的既有预测](full.csv) 按实际世界重新评分，未重新运行 Full 图像推理。[D 复验](fullD.log) 使用 fixed 版本。原版场景、动线和 Full 均未改动。
- [Limited 机位](lens.js) 仅调整观察期的固定视点。04 看双锅，16 看浮标，20 正对两排仪表，31 纳入整列仪表，32 同时看转盘与木马，35 看瓶体，36 看清扫通道，48 看小车与平台，50 从顶棚下方侧看碰撞球。未验证各视点能否由真实机器人头部机械行程达到。approved 只记录相机对齐通过，不能代替解题判定。
- 两版实验图库均可进入 E1 时间线。索引检查覆盖全部帧。浏览器抽查每个场地主测和诊断各一题，每题三时刻、双视角，共 624 张，不等于逐帧人工评价。

## 接近秒边界时的处理

- 20、29 仅在其他读数一致时剔除单点异常。48 使用更密的投影标定。50 根据多帧球体轮廓、颜色和碰撞约束估算位置与质量。
- 38、42、49 将测量误差传播到可用窗口，在估计区间内优先选择两端都可行的最早方案。38 的不确定度以上限 10 秒的投影范数截断。49 第三张图可能出现脉冲，仅用其余三帧估算流速。此类参数属于开发集调试，评分器始终使用原世界的最早解集，不给予时间容差。
- [批量求解日志](accepted.log) 中 wrong N 和 P 仅诊断模型内部的数量与模式估计。共 {sum(mistakes.values())} 题的内部模式与 P 标签不一致，分布为 {"、".join(f"{s} 场 {n} 题" for s,n in mistakes.items())}。通过数不能解释为所有 P0、P1 都能由图像区分。
- [浏览器复核](browser-final.log) · [场地和相机复验](final-abcd.log) · [相机修订前后的版本选择](evidence.py)

## 逐场地

|场地|主测 /36|诊断 /20|未命中|Limited 机位|
|---|---:|---:|---:|---|
"""
for s in sites:
 body+=f"|[{s['scene']} {s['name']}](review.html#{s['scene']})|{s['base']}|{s['cross']}|{s['fail']}|{s['camera']}|\n"
body+="""
## 离线复现

在 benchmark-atlas/native52 目录使用项目的 Python、Node、Chromium 和既有阶段证据。当前工作区已有缓存，直接执行 `bash phaseE1/validate.sh`。如只缺合成标定缓存，先运行 `bash phaseE1/calibrate.sh`。缓存依赖相同的渲染环境。要单独复测一个场地可运行 `python phaseE1/solve.py 20`，随后运行 `python phaseE1/gallery.py` 和 `python phaseE1/check.py`。完整性检查成功仅表示记录相符，通过数以逐场地表为准。
"""
(e/'阶段E1验收.md').write_text(body)
