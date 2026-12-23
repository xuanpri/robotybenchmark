# 摄像机与观测接口审计

审计对象为留档 v1 的 20 关。下表的坐标为 Three.js 世界坐标 (x,y,z)。每一行均同时适用以下接口发现。

1. Full 使用正交镜头，位置见表，朝向 (0,1.05,-0.12)，摩天轮瞄准高度 2.15。Limited 在截止 tick 前完全复用 Full，随后硬切至表内位置，朝向 (−4.55,1.42+h,1.03)。只有码头 h=1.10。独立调试镜头位于 (0.02,17,3.8)。[镜头和切换](../src/studio.js#L32)
2. 旧图版 A 是 Full 的裁切展示，B 是造景特写，在 A 的时刻另设透视镜头，C 是 cutoff 时的 Limited。三张图没有组成同步的 Full / Limited 输入对。[图版绘制与坐标](../src/figures.js#L5)
3. 旧 Gallery 双画面共享世界与 tick，绘制不推进 runner。实际策略读取含 tick、deadline、outcome、signal 的结构化 packet；受限时直接令 signal=null。旧图片见证回放是单独的验证通道。[播放器](../src/gallery.js#L30) · [Agent 接口](../src/tasks.js#L113) · [旧视觉认证](../src/visual-level.js)
4. 所有关卡的相机都未挂到 Agent 上。场景含实体隔墙；渲染中遮挡和视锥可生效，结构化观测的隐藏规则只查时刻。是否有足够可见历史与持续遮挡见每行原认证。每关均有一次硬切。移动与 Oracle 的逐关核对见 [交互审计](INTERACTION-AUDIT.md)。

|关卡|Full 位置|遮挡后 Limited 位置|硬切 tick|B 特写内容|原视觉结果及逐帧证据|
|---|---|---|---:|---|---|
|oven-1|8.6,7.4,13.6|−6.28,1.88,1.51|5|炉腔、烤盘|[VISUAL_VALIDATED](../evidence/levels/oven-1/visual.json)|
|oven-2|8.6,7.4,13.6|−6.28,1.88,1.51|5|炉腔、烤盘|[HEADLESS_VALIDATED](../evidence/levels/oven-2/visual.json)|
|conveyor-1|8.6,7.4,13.6|−6.28,1.88,1.51|5|传送带入口|[HEADLESS_VALIDATED](../evidence/levels/conveyor-1/visual.json)|
|conveyor-2|8.6,7.4,13.6|−6.28,1.88,1.51|5|传送带入口|[HEADLESS_VALIDATED](../evidence/levels/conveyor-2/visual.json)|
|train-1|8.6,7.4,13.6|−6.28,1.88,1.51|5|列车、隧道口|[VISUAL_VALIDATED](../evidence/levels/train-1/visual.json)|
|train-2|8.6,7.4,13.6|−6.28,1.88,1.51|5|列车、隧道口|[VISUAL_VALIDATED](../evidence/levels/train-2/visual.json)|
|dock-1|9,8.5,12|−6.28,2.98,1.51|5|浮桥、水尺|[HEADLESS_VALIDATED](../evidence/levels/dock-1/visual.json)|
|dock-2|9,8.5,12|−6.28,2.98,1.51|5|浮桥、水尺|[VISUAL_VALIDATED](../evidence/levels/dock-2/visual.json)|
|rotary-1|8.6,7.4,13.6|−6.28,1.88,1.51|5|夹具与压头|[VISUAL_VALIDATED](../evidence/levels/rotary-1/visual.json)|
|rotary-2|8.6,7.4,13.6|−6.28,1.88,1.51|5|夹具与压头|[VISUAL_VALIDATED](../evidence/levels/rotary-2/visual.json)|
|green-1|8.6,7.4,13.6|−6.28,1.88,1.51|5|灌溉阀、苗床|[HEADLESS_VALIDATED](../evidence/levels/green-1/visual.json)|
|green-2|8.6,7.4,13.6|−6.28,1.88,1.51|5|灌溉阀、苗床|[HEADLESS_VALIDATED](../evidence/levels/green-2/visual.json)|
|wheel-1|8,6.8,14|−6.28,1.88,1.51|5|吊舱、检票闸|[HEADLESS_VALIDATED](../evidence/levels/wheel-1/visual.json)|
|wheel-2|8,6.8,14|−6.28,1.88,1.51|5|吊舱、检票闸|[HEADLESS_VALIDATED](../evidence/levels/wheel-2/visual.json)|
|clean-1|8.6,7.4,13.6|−6.28,1.88,1.51|5|清洁通道|[INTERACTIVE](../evidence/levels/clean-1/visual.json)|
|clean-2|8.6,7.4,13.6|−6.28,1.88,1.51|5|清洁通道|[VISUAL_VALIDATED](../evidence/levels/clean-2/visual.json)|
|fire-1|8.6,7.4,13.6|−6.28,1.88,1.51|2|出口、隔烟区|[HEADLESS_VALIDATED](../evidence/levels/fire-1/visual.json)|
|fire-2|8.6,7.4,13.6|−6.28,1.88,1.51|3|出口、隔烟区|[INTERACTIVE](../evidence/levels/fire-2/visual.json)|
|ball-1|8.6,7.4,13.6|−6.28,1.88,1.51|5|撞击轨道|[HEADLESS_VALIDATED](../evidence/levels/ball-1/visual.json)|
|ball-2|8.6,7.4,13.6|−6.28,1.88,1.51|5|撞击轨道|[HEADLESS_VALIDATED](../evidence/levels/ball-2/visual.json)|
