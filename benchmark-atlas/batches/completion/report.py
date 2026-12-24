"""Produce the batch handoff from inspected frames, publication state and UI logs."""
from pathlib import Path
import json
from PIL import Image,ImageDraw
from hashlib import sha256
root=Path(__file__).resolve().parent
collection=root.parents[1]/'collection'
names={r['设计 ID']:r['任务'] for r in json.loads((collection/'design.json').read_text())}
batches=['02 03 05 13 15','19 22 23 24 25','26 28 29 33 34','37 38 40 42 43','44 45 47 48 49 51']
added=json.loads((root/'published.json').read_text())
runs=json.loads((root/'checks/oracles.json').read_text())
assert len(added)==52 and len(runs)==416
entries=json.loads((collection/'inventory.json').read_text())
assert {r['id'] for r in entries}==set(names) and len(entries)==104
prior=json.loads((root/'prior-inventory.json').read_text())
assert [row for row in entries if row['id'] not in added]==prior
for line in (root/'frozen-thumbs.sha256').read_text().splitlines():
    digest, name=line.split(maxsplit=1)
    assert sha256((root.parents[1]/name).read_bytes()).hexdigest()==digest
assert '312 rendered views matched' in (root/'checks/frozen-final.log').read_text()
out=['# 总表补建批次 · 视觉抽查与交付','',
'[浏览图库](../../collection/gallery.html) · [可批注图库](../../collection/gallery-review.html) · [本批 26 个场地全景](checks/all-sites.jpg) · [已确认的文字设计](../../collection/待建场景设计-确认稿.md)','',
'104 个设计 ID 均有交互入口。原有 52 级沿用原 runner 与模型。新增 26 个语义任务、52 级，分五批发布。已登记开发种子 0–7。单世界 Oracle 对所有新关运行；双视角视觉抽查取 seed 0。此次没有配对认证，也没有更新任何已有配对证书。','',
'## 复核口径','',
'每次运行先观察 1 秒，再用 2 秒转往工位。等待每次耗时 1 秒，首次不可撤销动作按关卡和实际轨迹确定。Full 使用固定全景；Limited 相机在机器人光学头，取走向、转头、设备遮挡后的实际画面。两个画面按同一世界的同一时刻渲染。审阅者可逐 0.25 秒拖动、手动操作、保留或导出批注。','',
'按 4 Hz 从初始采到首次决定。移除各目标网格比较 RGB 差值，Full 合计至少 32 px，每个目标至少 12 px（逐通道阈值 10）。初始 Limited 目标合计至少 32 px，观察首秒画面变化至少 16 px。Limited 要在提交前出现连续零目标像素区间，单独重放同一指令前缀的决策边界也须为零。浏览页和批注页分别读取实际双画布，与初始、观察、遮挡、决定、后续操作及交付的归档 WebP 逐字节比对。每关另在批注页手动执行种子 0 的 Oracle 命令。','',
'原有 52 关封面摘要全部吻合。逐关比对旧图库与交付图库的时间线标记及开场、中段、终点的双画面，312 幅渲染一致。历史必要性、跨种子观察等价和图像策略成功率留待配对实验。美术签收可在批注图库逐帧记录。','',
'装置使用可回放的运动学和任务状态模型。例如，船闸依据水头差放行，分液台依据放杯窗口内的流量积分判定收集量。Oracle 能读取这些状态。当前视觉证据对应种子 0 的成功路径；其他种子和其他可达动作分支的像素覆盖率尚未测量。','',
'## 本轮看图后修订的实例','',
'- **37 浴缸。** 实心缸沿挡住了 Limited 观察位的水线。试水缸加了嵌在缸壁上的观察窗，机器人仍需转到背面的检修阀箱。','- **22、23、40 单机版。** 按 L1 的实际设备数量布置液压管、炉罩和料斗箍圈，清除了空工位上的悬置构件。','- **45、47、48、49、51。** 分别增加升降口卸货层、双摆的隔振基座、坡轨的剖开检修箱、带回水管的分液台，以及对接扫描门的折返滚道。遮挡开始与决定前均用正式机位重拍。','',
'表中 Full 为整个检查段的单目标最小值，时间以秒计。行为可解、视觉抽查和跨世界认证分开统计。','']
checks=[]
for batch,sites in enumerate(batches,1):
    assert (root/'checks'/f'batch-{batch}-ui.log').is_file()
    out += [f'## 批次 {batch} · {sites}','',f'[场地图版](checks/batch-{batch}.jpg) · [双版 Gallery 检查日志](checks/batch-{batch}-ui.log)','',
            '| 设计 ID | 任务 | Oracle | 首秒变化 px | Full 最小 px | 隐藏开始 → 决定 | 提交边界 Limited px | 实际输入和证据 |','|---|---|---:|---:|---:|---|---:|---|']
    for site in sites.split():
        for level in ('L1','L2'):
            id=site+'-'+level;d=json.loads((root/'checks'/f'{id}.json').read_text());checks.append(d)
            n=sum(r['id']==id and r['outcome']=='success' for r in runs)
            assert {r['seed'] for r in runs if r['id']==id and r['outcome']=='success'}==set(range(8))
            assert n==8 and d['pass'] and not d['boundary'] and id in added
            phases=[('initial','初始'),('history','观察'),('hidden','遮挡'),('decision','决定前')]
            phases += [(f'step-{step["k"]}',f'{step["k"]/4:g} s 后续工序') for step in d['later']]
            phases.append(('delivery','末帧'))
            files=' · '.join(f'[{label}](frames/{id}/{key}.webp)' for key,label in phases)
            out.append(f'| [{id}](../../collection/gallery-review.html#{id}) | {names[id]} | {n}/8 | {d["change"]} | {min(min(r["fullEach"]) for r in d["rows"])} | {d["onset"]/4:g} → {d["tick"]/4:g} | {d["boundary"]} | {files} · [逐帧值及动作](checks/{id}.json) |')
    out.append('')
out+=['## 复现','', '在本目录使用项目 Node、Playwright Chromium 和带 Pillow 的 Python；以第一批为例。','',
      '```sh','node --import ../../../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs headless.mjs','node inspect.mjs 02 03 05 13 15','python publish.py 1','# 五个批次发布后检查冻结关卡并生成汇总','node frozen.mjs "$(realpath ../../collection/gallery.html)" > checks/frozen-final.log','python report.py','```','',
      '开发集参数、可行动作及成功条件见 [tasks.js](tasks.js) 和 [runner.js](runner.js)。[Oracle 轨迹](checks/oracles.json) · [原 52 关渲染回归](checks/frozen-final.log)。']
(root/'验收记录.md').write_text('\n'.join(out)+'\n')
ps=sorted((root/'frames').glob('*-L2/initial.webp'));image=Image.new('RGB',(1024,7*181),'#f5f3ec')
draw=ImageDraw.Draw(image)
for j,p in enumerate(ps):
    x,y=j%4*256,j//4*181
    image.paste(Image.open(p).crop((0,0,512,320)).resize((256,160),Image.Resampling.LANCZOS),(x,y));draw.text((x+8,y+162),p.parent.name,fill='#254742')
image.save(root/'checks/all-sites.jpg',quality=95)
print(f'{len(checks)} visual passes; {len(entries)} catalogue entries.')
