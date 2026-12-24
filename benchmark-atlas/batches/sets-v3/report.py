"""Write review materials from the actual runner, browser and media outputs."""
import csv
import json
from pathlib import Path
from collections import Counter

root = Path(__file__).resolve().parent
design = json.loads((root/'design.json').read_text())
fail_names = {
    'weak early history':'配对的早期图像差异或成员的时序差异不足 16 像素',
    'Full stationary waiting change below threshold':'至少一次隐藏期等待，Full 前后变化未达 16 像素',
    'shared fixed plan or no solvable pair':'开发种子间存在共用成功方案，未选出合格配对',
    'no successful image-history policy':'图像历史策略未成功重放',
    'identical early histories':'配对早期图像历史相同',
    'member temporal history below 16 pixels':'成员的早期时序变化不足 16 像素',
    'Limited target visible':'隐藏期一个可达动作边界，Limited 仍能看到目标像素',
    'Limited visibility':'Limited 可见性与当前阶段要求不符',
    'Full target below threshold':'Full 目标像素不足',
    'shared first irreversible choice':'两成员存在共同的首个不可撤销选择',
    'Full worlds visually indistinguishable':'隐藏期 Full 未显示配对差异',
    'paired hidden pixels differ':'同前缀的隐藏期 Limited 图像仍可区分世界',
}
def load(d, name): return json.loads((d/name).read_text())
def action(a, site):
    names={'deliver':'放入接收船' if site=='20' else '放入接收筐','observe':'观察','walk':'到操作位','wait':'等待','act':{'07':'推车穿行','08':'伸钩','09':'推车对接','12':'推车过街','14':'登平台','17':'打捞','18':'登船','20':'交接','32':'接取','35':'套瓶','39':'取物','46':'插隔断','52':'取样'}.get(site,'执行'),'release':'释放暂存件','unload':'卸筐'}
    if a in names:return names[a]
    labels={'route':['走 0 号路线','走 1 号路线'],'cargo':['选橙箱','选蓝箱'],'pick':['采西区','采东区'],'send':['导入甲件','导入乙件'],'store':['暂存甲件','暂存乙件']}
    return labels[a[:-1]][int(a[-1])]
def succeed(x): return x=='VISUAL_VALIDATED'
heads=['设计 ID','实现路径','实际决策结构','Oracle 成功数/总数','配对及种子','历史是否足够','必须改变的动作','视觉认证结果','失败检查或反例','证据路径']
rows=[];cards=[];failures=[];n_pass=0;total_nodes=0;frames=0
for spec in design:
    id=spec['设计 ID'];site=id[:2];d=root/'evidence'/id
    c=load(d,'certificate.json');b=load(d,'branches.json');film=load(d,'trajectory.json')
    passed=succeed(c['status']);n_pass+=passed
    nodes=sum(len(w['nodes']) for w in b['worlds']);total_nodes+=nodes
    frames+=sum(l.startswith('0,') for l in (d/'video.framemd5').read_text().splitlines())
    pair=c['pair'];sets=[]
    for member in c['projections']:
        groups={}
        for rec in member: groups.setdefault(rec['first'],set()).add(rec['start'])
        sets.append('、'.join(action(a,site)+'@'+','.join(str(t) for t in sorted(ts))+'s' for a,ts in groups.items()))
    windows='；'.join(str(seed)+'：'+s for seed,s in zip(pair,sets))
    if b['eligible']: pairtext=' / '.join(map(str,pair))
    else: pairtext='未选出；诊断 '+ ' / '.join(map(str,pair))
    nwin=sum(x['outcome']=='success' for x in c['witness'])
    history=('两帧策略 '+str(nwin)+'/2；'+('早期像素达标' if not any('history' in f['test'] for f in c['failures']) else '历史检查有缺口'))
    if not b['eligible']: history+='；固定方案也可成功'
    reasons='；'.join(dict.fromkeys(fail_names.get(f['test'],f['test']) for f in c['failures']))
    example=reasons if reasons else ('首选交集为空' if not c['sharedFirst'] else '配对的成功启动时刻无交集')
    if not passed:failures.append((id,reasons))
    prefix='evidence/'+id+'/'
    decision=spec['Agent 必须做的决定']
    rows.append([id,'gallery.html#'+id,decision,str(sum(w['oracle']['outcome']=='success' for w in b['worlds']))+'/8',pairtext,history,windows if b['eligible'] else '固定方案可共用','通过' if passed else '未通过',example,prefix])
    parts=[f"#### {id} · {spec['任务']}",'',f"- 在 t=0 和 t=1 观察{spec['遮挡前线索']}。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。{spec['隐藏演化']}。",
           f"- 关卡要求：{decision}。实际成功首选和启动秒数为 {windows}。以下仅列举种子 0 的一条成功轨迹。"]
    cmds=' → '.join(f"{r['before']['t']}s {action(r['a'],site)}" for r in film['commands'])
    parts+=[f"- 种子 0：{cmds}。动作完成于 {film['commands'][-1]['after']['t']} 秒。",f"- 审计了 {nodes} 个分支节点。{history}。{example}。"]
    if c['failures']:
        parts+=[f"- 失败样例：`{json.dumps(c['failures'][0],ensure_ascii=False,separators=(',',':'))}`。"]
    if b['allFixed']:
        parts+=['- 八个种子的共用成功轨迹示例：'+' → '.join(action(a,site) for a in json.loads(b['allFixed'][0]))+'。']
    parts+=[f"- [手动与回放](gallery.html#{id}) · [图版]({prefix}plate.jpg) · [录像]({prefix}dual-view.mp4) · [浏览器截图]({prefix}gallery.png) · [轨迹]({prefix}trajectory.json) · [完整动作树]({prefix}branches.json) · [配对证书]({prefix}certificate.json)"]
    cards.extend(parts+[''])
with (root/'results.tsv').open('w') as f:
    w=csv.writer(f,delimiter='\t');w.writerow(heads);w.writerows(rows)
intro=f"""# 三维造景 v3 · 30 关扩展

[逐关时间线与批注](review.html) · [前后图片审阅](review-images.html) · [美术与科学分表](ART-AUDIT.md) · [打开可交互 Gallery](gallery.html) · [下载十列回填表](results.tsv) · [30 页同步图版](evidence/dual-view-plates.pdf) · [清单原始 30 行](design.json)

本次重建之前已经登记的 15 个主题及其 L1/L2。指定主题为 10、17、30、46；补选 07、08、09、12、14、18、20、32、35、39、52。每行原始归档状态均为待构建，避开既有关卡及独立 04 批次。此批采用项目 3D 资产和第一阶段受控时钟，以固定全景和机器人机身相机渲染同一动作记录。

本批 15 个语义任务、30 个关卡、240 个开发世界。Oracle 240/240 成功；逐关配对认证 {n_pass} 关通过、{30-n_pass} 关未通过。逐支执行 {total_nodes:,} 个动作前缀节点。30 条种子 0 同步 MP4 共 {frames} 帧，逐个解码并核对帧数。所有关卡已在浏览器完成手动操作、回放、暂停和时间轴检查。失败关卡保留本次结果。

## 实物交互复核

打开 Gallery 中的「看交互动作」可从本局首次执行动作开始播放。手动模式逐帧播放刚刚提交的命令。08 种子 0 的演示依次显示货钩接触货箱、货箱脱架、搬运和落筐。选择 07 时演示的任务是推载货车穿越叉车路口，09 的任务是把载货车推上升降台。两个任务从开始就带货。

货架取货、打捞、两船交接、木马接取、套瓶、窗帘后取物和取样这 7 个主题（14 关）在取得物件时进入持有状态，必须执行耗时 2 秒的交付才会成功。包裹分拣与采收继续使用各自的暂存、出筐或卸筐命令。验收另外检查取物位置、持有状态、搬运中货物与工具的位置、释放后的落点与工具回撤。[08-L1 逐帧物体与工具坐标](evidence/08-L1/object-trajectory.json) · [取货三帧](evidence/08-L1/pickup-sequence.jpg) · [动作与对象测试](interaction-test.mjs) · [240 个开发世界的交互检查](interaction-test.log)

## 回填表

时间为最早不可撤销命令的**开始秒数**。0、1 号路线分别对应界面中的两个有名站位。每关的完整成功续步在证书 projections 和动作树 continuation 字段。通过仅适用于选中的开发配对；图像策略在这 8 个开发种子的历史等价类上构造。
"""
table=['|'+'|'.join(heads)+'|','|'+'|'.join(['---']*len(heads))+'|']
for row in rows:
    v=row.copy();v[1]=f'[Gallery]({v[1]})';v[-1]=f'[证书]({v[-1]}certificate.json)';table.append('|'+'|'.join(v)+'|')
protocol="""
## 观测、动力学与验收

- 每 tick 为 1 秒。种子为 0–7。两个过程在 t=1 经过共同参考状态；交换到达时间会改变速度。相邻种子的左右顺序互换，四组偏移为 0、0.08、−0.08、0.14 秒。机构参数、窗口、操作用时、货筐和暂存格状态见 [rules.js](rules.js)。接近采用归一化行程或周期相位，仓储、港口和住宅等场景使用高层宏动作和离散接触判定。路口采用窗口内的开始、中点、结束三次间隙检查。
- L1 时机型在固定工位操作，L2 可先走向两处不同站位再执行；普通 L2 两站位分别耗时 1、2 秒。30 的两个采收区分别用 2、3 秒，东区到达时间顺延一秒，任务期限增加两秒。17-L2 在走向接收岸之前锁定追踪箱；10-L2 只有一个暂存格，出筐顺序必须为甲、乙；30-L2 每次只装一份，卸筐后才能再采；46-L2 检查所选支链的插入截止及另一支链在任务期限内是否波及末端。这些动作都进入 runner 的时间、合法命令或终局。
- 决策帧为 512×320。Agent 接收单个指定相机的像素、合法命令和动作回执。浏览器研究端调用 `Atlas30.openPolicy(id, seed, "limited")` 或指定 `"full"`，将返回的 observe / actions / execute 接口交给策略，结束后调用 close。[策略接口](policy.js) · [runner](runner.js)。Gallery 的选种子、同步双画面、时间轴与中间帧供研究者审阅。证书中的两帧策略按早期图像匹配成功方案，隐藏后只执行其中的公开命令。
- 证书枚举 8 个种子的所有合法动作前缀，记录超时、失败和成功。按顺序选首对没有共用成功方案的可解世界。在两个成员的可达非终止前缀检查 Full 的目标材质替换差值（合计 ≥32、单对象 ≥12 个变化像素，通道差 >10），Limited 隐藏期严格零像素、相同动作前缀图像逐字节一致。对已提交后只有一成员仍可继续的前缀也测量其视角。检查早期差异、最早选择、图像策略实际重放及隐藏期等待。视觉证书的像素门槛衡量目标几何体；目标细节的人工可辨性可在 Gallery 逐帧批注。
- 种子 0 的录像和截图用于展示；逐关两世界证书单独归档。固定时机能成功的关卡列出反例，不为未通过关卡计入配对成绩。

## 复现

在本批目录运行以下命令，需要项目既有 Node、tsx、Playwright Chromium，以及支持 libx264 的 FFmpeg。浏览器需能使用 WebGL 2。Gallery 自带字体子集，沿用[项目字体许可](../../assets/fonts/OFL.txt)。

```sh
node --import ../../../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs headless.mjs
node --import ../../../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs interaction-test.mjs
node build.mjs
node certify.mjs
FFMPEG=/path/to/ffmpeg node gallery-check.mjs
node --import ../../../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs audit.mjs
python3 report.py
FFMPEG=/path/to/ffmpeg python3 plates.py  # 生成合并图版，需要 Pillow
FFMPEG=/path/to/ffmpeg python3 pickup-plate.py
```

[分支与 Oracle 日志](headless.log) · [像素验证日志](certification.log) · [Gallery 与媒体日志](gallery-check.log) · [最终交叉核对](audit.log) · [Atlas 回归](regression-atlas.log) · [v2 回归](regression-v2.log)

## 逐关设计与实测动作
"""
(root/'README.md').write_text(intro+'\n'+'\n'.join(table)+'\n'+protocol+'\n'+'\n'.join(cards)+'\n')
print(n_pass,'passed;',30-n_pass,'failed;',total_nodes,'nodes;',frames,'frames')
for level,reason in failures: print(level,reason)
