import os,csv,json
from collections import Counter
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
def table(x):return list(csv.DictReader(open(x+'.csv',encoding='utf-8-sig')))
s=table('scenes');t=table('trials');sums=table('summary');names={r['scene']:r['name'] for r in s}
count=Counter(r['reason'] for r in t)
def ratio(n,total):return f'{int(n):,} ({100*int(n)/int(total):.1f}%)'
def ids(rows):return '、'.join(r['scene'] for r in rows)
def summary(r):
    return '| '+' | '.join([r['group'],r['total']]+[ratio(r[k],r['total']) for k in ['hit','time_hit','exact','success']]+[str(int(r['total'])-int(r['parsed']))])+' |'
perfect=[r for r in s if r['exact']=='36']
feasible=[r for r in s if r['success']=='36']
disjoint=[r for r in s if r['counter']=='成功集不交']
early=[r for r in s if r['counter']=='最早解不交']
head=sums[0]
body=f"""# 阶段 C · Full v2.4 纯图像求解复核

[逐题看图](review.html) · [场地成绩](scenes.csv) · [各条件成绩](groups.csv) · [逐题预测与评分](trials.csv) · [独立反例](verified.json) · [复验日志](verify.log)

52 场 L2 共 1,872 个题位。最早方案和启动秒数同时正确 {ratio(head['exact'],1872)}，含较晚可行解的成功数 {ratio(head['success'],1872)}。无解输出也计入分母。没有调用付费模型，仅调整 8 场实验设备及相关读图说明。时间窗、动力学、合法方案与评分规则保持不变。

## 发布题实测

|条件|题位|最早方案|最早秒数|最早联合解|任意可行解|未解出|
|---|---:|---:|---:|---:|---:|---:|
"""+'\n'.join(map(summary,sums))+f"""

- 36/36 最早联合解的场地有 {len(perfect)} 个，编号为 {ids(perfect)}。
- 36/36 有可行解的场地有 {len(feasible)} 个。只达到全题可行、未全部命中最早解的场地为 {ids([r for r in feasible if r not in perfect])}。
- 逐题结果按互斥类别统计为 {'，'.join(f'{k} {v}' for k,v in count.items())}。时刻平均绝对误差 {head['mae']} 秒，仅对有输出的题计算。
- 每场是 9 个基础抽样族分别构成 4 种条件。36 个题位存在关联。命中率是当前开发集的描述性统计，不是独立泛化率。没有新设通过线，以下完整命中只描述已测范围。

## 原同图异解反例复测

原版 02、23、25、28 两侧没有共同可行解。20、21、24、31 两侧没有共同最早解。沿用 v2.3 的原始参数、选项与动作集，在新页面分别重绘左右两个世界。表中差异是五帧中最少的变化像素数，任一通道绝对差需超过 10。独立世界不计入 1,872 题。只对这八对已知反例下结论，不能据此排除其他反例或推断历史必要性。

[修改前的反例](../revision24/prior/phaseC/verified.json) · [复测输出](regression.json) · [前后看图](../phaseA/review.html)

|编号|设备改动|最少差异像素|两侧最早联合命中|发布题最早联合命中变化|发布题可行变化|
|---|---|---:|---:|---:|---:|
"""
before={r['scene']:r for r in table('../revision24/prior/phaseC/scenes')}
after={r['scene']:r for r in s}
notes=json.load(open('../revision24/notes.json'))
for k,v in sorted(json.load(open('regression.json')).items()):
    hits=sum(v[x]['exact'] for x in ('left','right'))
    a,b=before[k],after[k]
    body+=f"|[{k} {names[k]}](review.html#{k})|{notes[k]}|{min(v['delta'])}|{hits}/2|{a['exact']} → {b['exact']}|{a['success']} → {b['success']}|\n"
body+="\n场景与读图器同步更新，分数变化包含两方面影响。旧版全库最早联合命中 1,709 题，可行 1,765 题。剩余失误见逐题页筛选。\n"
body+="""
### 本轮剩余误差

8 场共 288 题，最早联合命中由 204 提高到 283。其余 44 场逐题评分不变。24 的 N2、N3 与 P0、P1 四个条件中，编号后缀为 7 的同一抽样族都选对方案 1，但在第 9 秒启动，早于最早可行的第 10 秒。28 的 N2D1P1-5 未输出可行解，真值为第 12 秒启动方案 2。两处均存在细小的视觉拟合误差，未发现新的同图异解证据。保留评分与失败记录，不按题号修改预测。

### 新增设备读数

在预测落盘后核对[逐对象读数](cues.csv)。[逐场摘要](cues.log) 依次为编号、读数数量、绝对误差中位数和最大值。02、20、21、23、24、28、31 共 630 次连续读数，使用模拟器归一化单位。25 只核对 N3 的 18 次二值联锁。此项不把其他运动量的测量误差算作仪表误差。重复条件不视为独立样本。

## 读图方法和证据边界

1. 用相同画风和镜位对独立网格参数做扫描渲染。只从标定 RGB 图的变化提取像素区域和模板，未使用被测题渲染的对象 ID、深度或阶段 A 掩膜。模板按场地和物体数复用。固定提示词决定使用哪个任务的规则，若两种对象数的题面相同则用图像选择。标定脚本和模型见 chart.mjs、calibrate.js、aux.js、build.py、banks 和 aux。
2. predict.py 在外层解码并校验图片，随机打乱题序。在独立工作目录运行 worker.py，标准输入只有公开题面和 0、1、2、3、5 秒的五帧 512×320 三通道原图。工作目录只放程序、公开题面映射、已标定模板和固定动力学规则。没有接收题号、文件路径、种子、N/P 标签、真值、未来帧或可行答案。每题只利用题内历史。没有跨题拟合或 H1 学习对比。
3. vision.py 和 special.py 在模板间插值，按整体时间序列拟合进度、速率、振幅或相位。双船交接从各自的升程尺独立读取吊点状态。旋转设备、回弹和碰撞等用专门的拟合方法。未能观察的部分标量用中性假设估计。physics.py 由固定任务规则导出，只对视觉估计值规划。它知道研究者定义的动力学和判定公式，不能代表从自然语言自行推导规律的通用模型。对无已知可行解的拟合不会用答案补全。
4. score.py 在预测落盘后独立读取发布答案，采用原运行器 hit、time_hit、exact、success 口径。预测和标定输入摘要随结果归档。研发中参考了分场成绩并改进了模板和拟合，非盲测。没有对 Limited、其他种子分布、历史必要性和捷径作认证。独立复测只检查已知歧义，不替代阶段 D。
5. [逐题页](review.html) 可查看每道题的五帧、测量值、输出和评分。标注反例复测的场地可展开左右两组图。

## 离线复现

从 native52/phaseC 目录运行，使用装有 NumPy、SciPy 和 OpenCV 的 Python 环境。保留 banks、aux、public.json、physics.py 和上级目录的发布图片。predict.py 默认复用相同程序和模板摘要的结果。下面另存一遍预测进行比对，不覆盖归档。

```sh
python -c "import predict; predict.run(range(1,53),'replay')"
python -c "import json,pathlib; assert all(json.loads(p.read_bytes())==json.loads((pathlib.Path('replay')/p.name).read_bytes()) for p in pathlib.Path('predictions').glob('??.json'))"
python score.py && python verify.py && python regression.py && python cues.py && python review.py && python report.py
node test.mjs
```

如需重新生成标定库，在原始仓库环境中执行 node chart.mjs、python build.py、node extra.mjs 16 20 32 48 50、python compile_extra.py。复现独立反例执行 node aliases.mjs 和 python regression.py，保留原 pairs.json。离线验收材料不加入跨机模型调用包。
"""
Path('报告.md').write_text(body)
