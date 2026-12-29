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
body=f"""# 阶段 C · Full v2.3 纯图像求解复核

[逐题看图](review.html) · [场地成绩](scenes.csv) · [各条件成绩](groups.csv) · [逐题预测与评分](trials.csv) · [独立反例](verified.json) · [复验日志](verify.log)

52 场 L2 共 1,872 个题位。最早方案和启动秒数同时正确 {ratio(head['exact'],1872)}，含较晚可行解的成功数 {ratio(head['success'],1872)}。无解输出也计入分母。没有调用付费模型，未改题、场景、时间窗或评分器。

## 发布题实测

|条件|题位|最早方案|最早秒数|最早联合解|任意可行解|未解出|
|---|---:|---:|---:|---:|---:|---:|
"""+'\n'.join(map(summary,sums))+f"""

- 36/36 最早联合解的场地有 {len(perfect)} 个，编号为 {ids(perfect)}。
- 36/36 有可行解的场地有 {len(feasible)} 个。只达到全题可行、未全部命中最早解的场地为 {ids([r for r in feasible if r not in perfect])}。
- 逐题结果按互斥类别统计为 {'，'.join(f'{k} {v}' for k,v in count.items())}。时刻平均绝对误差 {head['mae']} 秒，仅对有输出的题计算。
- 每场是 9 个基础抽样族分别构成 4 种条件。36 个题位存在关联。命中率是当前开发集的描述性统计，不是独立泛化率。没有新设通过线，以下完整命中只描述已测范围。

## 同图异解

独立压力测试检索了 17 个可能含未显示参数的任务，使用另一组随机样本改变附加参数，保留公开目标、选项、对象数、P0 和观察时刻。每个候选分别从新页面实际渲染两遍，核对五张 PNG 的 SHA-256，再枚举可行动作。下列反例是模拟器允许且各自可解的独立世界，未计入 1,872 个题位，不主张它们已同时进入发布集或经过正式配对筛选。

- {ids(disjoint)} 的两侧全部成功解不相交。相同画面不能保证都答对，即使允许晚一些行动。
- {ids(early)} 的两侧最早解不相交，但存在共同的较晚可行解。只统计可行率会漏掉最早决策歧义。
- 问题涉及 02 的关火余量、20 的摆幅、21 和 24 的对齐偏差、23 的工具热效应、25 的第三销选择、28 的遮阳偏差和 31 的非首座舱约束。建议先给判定所需的附加量补上视觉线索，或使成功条件只依赖已展示量。其他失误可能是视觉拟合误差、时间取整、条件歧义或求解器能力边界，不据此判定任务不可解。

|编号|世界甲最早解|世界乙最早解|共同可行解数量|
|---|---|---|---:|
"""
for k,v in sorted(json.load(open('verified.json')).items()):
    if not v['identical']:continue
    left,right=[v[x]['valid'] for x in ['left','right']]
    first=lambda a:'、'.join(f'方案 {j} @ {i} 秒' for i,j in a if i==a[0][0])
    body+=f"|[{k} {names[k]}](review.html#{k})|{first(left)}|{first(right)}|{len(set(map(tuple,left))&set(map(tuple,right)))}|\n"
body+="""
## 读图方法和证据边界

1. 用相同画风和镜位对独立网格参数做扫描渲染。只从标定 RGB 图的变化提取像素区域和模板，未使用被测题渲染的对象 ID、深度或阶段 A 掩膜。模板按场地和物体数复用。固定提示词决定使用哪个任务的规则，若两种对象数的题面相同则用图像选择。标定脚本和模型见 chart.mjs、calibrate.js、aux.js、build.py、banks 和 aux。
2. predict.py 在外层解码并校验图片，随机打乱题序。在独立工作目录运行 worker.py，标准输入只有公开题面和 0、1、2、3、5 秒的五帧 512×320 三通道原图。工作目录只放程序、公开题面映射、已标定模板和固定动力学规则。没有接收题号、文件路径、种子、N/P 标签、真值、未来帧或可行答案。每题只利用题内历史。没有跨题拟合或 H1 学习对比。
3. vision.py 和 special.py 在模板间插值，按整体时间序列拟合进度、速率、振幅或相位。船只、旋转设备、回弹和碰撞等用专门的拟合方法。未能观察的部分标量用中性假设估计。physics.py 由固定任务规则导出，只对视觉估计值规划。它知道研究者定义的动力学和判定公式，不能代表从自然语言自行推导规律的通用模型。对无已知可行解的拟合不会用答案补全。
4. score.py 在预测落盘后独立读取发布答案，采用原运行器 hit、time_hit、exact、success 口径。预测和标定输入摘要随结果归档。研发中参考了分场成绩并改进了模板和拟合，非盲测。没有对 Limited、其他种子分布、历史必要性和捷径作认证。独立反例只验证信息不足，不替代阶段 D。
5. [逐题页](review.html) 可查看每道题的五帧、测量值、输出和评分。标注同图异解的场地可展开独立反例。发布题集与原始模型调用包未变。

## 离线复现

从 native52/phaseC 目录运行，使用装有 NumPy、SciPy 和 OpenCV 的 Python 环境。保留 banks、aux、public.json、physics.py 和上级目录的发布图片。predict.py 默认复用相同程序和模板摘要的结果。下面另存一遍预测进行比对，不覆盖归档。

```sh
python -c "import predict; predict.run(range(1,53),'replay')"
python -c "import json,pathlib; assert all(json.loads(p.read_bytes())==json.loads((pathlib.Path('replay')/p.name).read_bytes()) for p in pathlib.Path('predictions').glob('??.json'))"
python score.py && python verify.py && python review.py
node test.mjs
```

如需重新生成标定库，在原始仓库环境中执行 node chart.mjs、python build.py、node extra.mjs 16 20 32 48 50、python compile_extra.py。复现独立反例执行 python aliases.py 和 node aliases.mjs。离线验收材料不加入跨机模型调用包。
"""
Path('报告.md').write_text(body)
