from pathlib import Path
p=Path('phaseC/report.py')
s=p.read_text().replace('Full v2.4','Full v2.5').replace('仅调整 8 场实验设备及相关读图说明','22 场更新读图求解，其中 42 与 49 还修正了实验版渲染，49 的公开题面补充了滑尺含义')
s=s[:s.index('- 36/36 最早')]+'''- {len(perfect)} 场的最早联合解达到 36/36，{len(feasible)} 场的任意可行解达到 36/36。
'''+s[s.index('- 逐题结果'):];s=s.replace('没有新设通过线，以下完整命中只描述已测范围。','本次目标是全部场地均达到 36/36 最早联合命中。')
s=s[:s.index('## 原同图')]+'''## 22 场逐场处理

v2.4 的 22 场中，最早联合命中 708/792，另 30 场为 1,080/1,080。复验时逐题校验了原 30 场的输入、标定库、拟合轨迹、预测与成绩。原始评分器、动力学和阈值的摘要保持一致。[基线及评分核查](../revision25/verify.log) · [原成绩](../revision25/prior/scenes.csv) · [阶段 A 画面对照](../phaseA/review.html) · [阶段 B](../phaseB/review.html)

|编号和场地|v2.4 最早解|v2.5 最早解|处理方法|
|---|---:|---:|---|
"""
before={r['scene']:r for r in table('../revision25/prior/scenes')}
after={r['scene']:r for r in s}
notes=json.load(open('../revision25/methods.json'))
assert set(notes)=={i for i,r in before.items() if int(r['exact'])<36}
for k,method in notes.items():
    body+=f"|[{k} {names[k]}](review.html#{k})|{before[k]['exact']}/36|{after[k]['exact']}/36|{method}|\\n"
body+="""
## 画面改动与独立反例

42 保留原烟层的扩散与推进，去除演示时钟额外驱动的垂直漂移。49 仅为原设备补充阀门开度线索，保留杯架、流量窗、操作顺序和时间窗。重新渲染两场 360 帧，其中 42 的第 0 秒不变，其余 144 帧改变。49 的 180 帧改变。其他 50 场的图像不变。

49 的独立压力测试在修正前产生了两组各自可解的世界。五帧逐字节相同，两侧无共同成功动作。修正后每帧至少有 1,115 个像素的通道差超过 10。两侧分别选到第 11 秒和第 10 秒启动的方案 6。[原图摘要](../revision25/old.json) · [修正后](../revision25/new.json) · [纯图像复测](../revision25/regression.json) · [看图](review.html#49)

另对原 8 组反例进行[独立复测](regression.json)。合计 9 组、18 个世界，均命中最早联合解。独立反例没有计入 1,872 题。成绩仅代表本轮开发集，无法证明不存在其他同图异解。
 
'''+s[s.index('## 读图方法和证据边界'):]
s=s.replace('python regression.py && python cues.py','python regression.py && python valve.py && python ../revision25/verify.py && python cues.py')
s=s[:s.index('如需重新生成标定库')]+'''标定库已经随本地验收材料保存。新增的连续标定使用 fine.js、fine.mjs 和 fine.py。variants.py 和 variants.mjs 为近远支线、时刻相关光照和重复挂载建立独立模板。tides.py 与 tides.mjs 扫描浮标高度和倾角，spheres.py 从模拟球体图片标定分段透视。标定文件包含合成读数网格和 RGB 特征。请保留本次随结果归档的 banks 与 aux，单独运行旧 compile_extra.py 会覆盖部分新标定。跨机模型运行包不包含这些本地开发证据。
"""
Path('报告.md').write_text(body)
'''
p.write_text(s)
p=Path('phaseA/验收说明.md')
p.write_text(p.read_text().replace('## 当前发布 v2.4','''## 当前发布 v2.5

42 和 49 重绘 360 帧并重采深度，其他 50 场沿用原始深度。按原版规则重算全部 9,360 帧，1,872 题无预警。原 30 场通过题的输入、评分与预测保持一致。对照基准为 revision25/prior 的 v2.4。[画面对照](review.html) · [逐场复算](../revision25/recheck.log) · [跨机渲染复验](../revision25/ship.log)

## 历史版本 v2.4'''))
p=Path('phaseB/报告.md')
p.write_text('''# Full v2.5 · 逐场修正后复验

重新采集 42 和 49 的运动与原生姿态数据，对其他场地复用相同原图对应的原始采样。全库 1,872 题和 676 个原生检查点复算，未检出异常，没有待复看项。结论限于既有检查项和采样点。[逐题查看](review.html) · [复验日志](../revision25/audit.log) · [纯图像求解](../phaseC/报告.md)

## 以下为历史记录

'''+p.read_text())
