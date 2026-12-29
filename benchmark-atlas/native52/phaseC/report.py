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
body=f"""# 阶段 C · Full v2.5 纯图像求解复核

[逐题看图](review.html) · [场地成绩](scenes.csv) · [各条件成绩](groups.csv) · [逐题预测与评分](trials.csv) · [独立反例](verified.json) · [复验日志](verify.log)

52 场 L2 共 1,872 个题位。最早方案和启动秒数同时正确 {ratio(head['exact'],1872)}，含较晚可行解的成功数 {ratio(head['success'],1872)}。无解输出也计入分母。没有调用付费模型，22 场更新读图求解，其中 42 与 49 还修正了实验版渲染，49 的公开题面补充了滑尺含义。时间窗、动力学、合法方案与评分规则保持不变。

## 发布题实测

|条件|题位|最早方案|最早秒数|最早联合解|任意可行解|未解出|
|---|---:|---:|---:|---:|---:|---:|
"""+'\n'.join(map(summary,sums))+f"""

- {len(perfect)} 场的最早联合解达到 36/36，{len(feasible)} 场的任意可行解达到 36/36。
- 逐题结果按互斥类别统计为 {'，'.join(f'{k} {v}' for k,v in count.items())}。时刻平均绝对误差 {head['mae']} 秒，仅对有输出的题计算。
- 每场是 9 个基础抽样族分别构成 4 种条件。36 个题位存在关联。命中率是当前开发集的描述性统计，不是独立泛化率。本次目标是全部场地均达到 36/36 最早联合命中。

## 22 场逐场处理

v2.4 的 22 场中，最早联合命中 708/792，另 30 场为 1,080/1,080。复验时逐题校验了原 30 场的输入、标定库、拟合轨迹、预测与成绩。原始评分器、动力学和阈值的摘要保持一致。[基线及评分核查](../revision25/verify.log) · [原成绩](../revision25/prior/scenes.csv) · [阶段 A 画面对照](../phaseA/review.html) · [阶段 B](../phaseB/review.html)

|编号和场地|v2.4 最早解|v2.5 最早解|处理方法|
|---|---:|---:|---|
"""
before={r['scene']:r for r in table('../revision25/prior/scenes')}
after={r['scene']:r for r in s}
notes=json.load(open('../revision25/methods.json'))
assert set(notes)=={i for i,r in before.items() if int(r['exact'])<36}
for k,method in notes.items():
    body+=f"|[{k} {names[k]}](review.html#{k})|{before[k]['exact']}/36|{after[k]['exact']}/36|{method}|\n"
body+="""
## 画面改动与独立反例

42 保留原烟层的扩散与推进，去除演示时钟额外驱动的垂直漂移。49 仅为原设备补充阀门开度线索，保留杯架、流量窗、操作顺序和时间窗。重新渲染两场 360 帧，其中 42 的第 0 秒不变，其余 144 帧改变。49 的 180 帧改变。其他 50 场的图像不变。

49 的独立压力测试在修正前产生了两组各自可解的世界。五帧逐字节相同，两侧无共同成功动作。修正后每帧至少有 1,115 个像素的通道差超过 10。两侧分别选到第 11 秒和第 10 秒启动的方案 6。[原图摘要](../revision25/old.json) · [修正后](../revision25/new.json) · [纯图像复测](../revision25/regression.json) · [看图](review.html#49)

另对原 8 组反例进行[独立复测](regression.json)。合计 9 组、18 个世界，均命中最早联合解。独立反例没有计入 1,872 题。成绩仅代表本轮开发集，无法证明不存在其他同图异解。
 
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
python score.py && python verify.py && python regression.py && python valve.py && python ../revision25/verify.py && python cues.py && python review.py && python report.py
node test.mjs
```

标定库已经随本地验收材料保存。新增的连续标定使用 fine.js、fine.mjs 和 fine.py。variants.py 和 variants.mjs 为近远支线、时刻相关光照和重复挂载建立独立模板。tides.py 与 tides.mjs 扫描浮标高度和倾角，spheres.py 从模拟球体图片标定分段透视。标定文件包含合成读数网格和 RGB 特征。请保留本次随结果归档的 banks 与 aux。重建联合标定还需要 charts、extra 和 fine 的合成数据。跨机模型运行包不包含这些本地开发证据。
"""
Path('报告.md').write_text(body)
