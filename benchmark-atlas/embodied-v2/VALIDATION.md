# 同步双视角审计与验证结果

20 个既有关卡、160 个登记开发世界。新版 Oracle 经共享 runner 成功 **160/160** 次；受限动作空间逐支执行了 **6,192** 个可达终结动作。按每关一对开发世界统计，最终视觉协议 **通过 12 关、未通过 8 关、待完成 0 关**。只有通过的配对成员计入 v2 VISUAL_VALIDATED。

种子 0 的同步录像在 **20/20** 关测得，从表列时刻至提交，Limited 的目标材质替换逐帧产生零像素差。录像按 4 Hz 采样；表列时刻是首个持续满足条件的样本，不推断采样间的精确连续时刻。单条示例的遮挡与多个可达策略上的配对认证分别计数。

## 修改前后逐关结果

|关卡|v1 归档等级|v2 Oracle|v2 展示轨迹的持续遮挡起点|v2 配对视觉结果|此次结论或缺口|
|---|---|---:|---:|---|---|
|[Oven Timing L1](evidence/oven-1/trajectory.json)|VISUAL_VALIDATED|8/8|2.5 s|[未通过](evidence/oven-1/certification.json)|相同动作与时刻的受限图像可区分配对世界|
|[Oven Timing L2](evidence/oven-2/trajectory.json)|HEADLESS_VALIDATED|8/8|3 s|[未通过](evidence/oven-2/certification.json)|历史图像差异不足|
|[Conveyor Sorting L1](evidence/conveyor-1/trajectory.json)|HEADLESS_VALIDATED|8/8|2.25 s|[通过](evidence/conveyor-1/certification.json)|两个成员的历史图像策略均重放成功|
|[Conveyor Sorting L2](evidence/conveyor-2/trajectory.json)|HEADLESS_VALIDATED|8/8|2.25 s|[未通过](evidence/conveyor-2/certification.json)|至少一个目标的可读像素不足|
|[Train Transfer L1](evidence/train-1/trajectory.json)|VISUAL_VALIDATED|8/8|1.75 s|[通过](evidence/train-1/certification.json)|两个成员的历史图像策略均重放成功|
|[Train Transfer L2](evidence/train-2/trajectory.json)|VISUAL_VALIDATED|8/8|2.5 s|[未通过](evidence/train-2/certification.json)|图像历史策略无法保证成功|
|[Tidal Dock L1](evidence/dock-1/trajectory.json)|HEADLESS_VALIDATED|8/8|2.75 s|[通过](evidence/dock-1/certification.json)|两个成员的历史图像策略均重放成功|
|[Tidal Dock L2](evidence/dock-2/trajectory.json)|VISUAL_VALIDATED|8/8|2.75 s|[通过](evidence/dock-2/certification.json)|两个成员的历史图像策略均重放成功|
|[Rotary Assembly L1](evidence/rotary-1/trajectory.json)|VISUAL_VALIDATED|8/8|2.25 s|[通过](evidence/rotary-1/certification.json)|两个成员的历史图像策略均重放成功|
|[Rotary Assembly L2](evidence/rotary-2/trajectory.json)|VISUAL_VALIDATED|8/8|2.25 s|[通过](evidence/rotary-2/certification.json)|两个成员的历史图像策略均重放成功|
|[Greenhouse Irrigation L1](evidence/green-1/trajectory.json)|HEADLESS_VALIDATED|8/8|1.25 s|[通过](evidence/green-1/certification.json)|两个成员的历史图像策略均重放成功|
|[Greenhouse Irrigation L2](evidence/green-2/trajectory.json)|HEADLESS_VALIDATED|8/8|2.25 s|[通过](evidence/green-2/certification.json)|两个成员的历史图像策略均重放成功|
|[Ferris Wheel Boarding L1](evidence/wheel-1/trajectory.json)|HEADLESS_VALIDATED|8/8|1.75 s|[通过](evidence/wheel-1/certification.json)|两个成员的历史图像策略均重放成功|
|[Ferris Wheel Boarding L2](evidence/wheel-2/trajectory.json)|HEADLESS_VALIDATED|8/8|2.5 s|[通过](evidence/wheel-2/certification.json)|两个成员的历史图像策略均重放成功|
|[Cleaning Robot L1](evidence/clean-1/trajectory.json)|INTERACTIVE|8/8|2.5 s|[未通过](evidence/clean-1/certification.json)|两个世界存在共用成功时机|
|[Cleaning Robot L2](evidence/clean-2/trajectory.json)|VISUAL_VALIDATED|8/8|12.25 s|[未通过](evidence/clean-2/certification.json)|有可达决策状态仍看得见目标；至少一个目标的可读像素不足；相同动作与时刻的受限图像可区分配对世界|
|[Fire Escape L1](evidence/fire-1/trajectory.json)|HEADLESS_VALIDATED|8/8|1.25 s|[未通过](evidence/fire-1/certification.json)|至少一个目标的可读像素不足|
|[Fire Escape L2](evidence/fire-2/trajectory.json)|INTERACTIVE|8/8|1.75 s|[未通过](evidence/fire-2/certification.json)|图像历史策略无法保证成功；历史图像差异不足；配对可见历史相同|
|[Hidden Ball Dynamics L1](evidence/ball-1/trajectory.json)|HEADLESS_VALIDATED|8/8|1.5 s|[通过](evidence/ball-1/certification.json)|两个成员的历史图像策略均重放成功|
|[Hidden Ball Dynamics L2](evidence/ball-2/trajectory.json)|HEADLESS_VALIDATED|8/8|2.75 s|[通过](evidence/ball-2/certification.json)|两个成员的历史图像策略均重放成功|

## 验证口径

- v1 列引用归档协议的最高等级及其原配对。v2 使用新版身体路线、视角、种子分组和动作时钟独立验证；两列的差别同时受这些因素影响。所有 v2 世界均为开发材料。
- 每关 8 个种子枚举每个合法选路、每个等待长度、终结动作、超时；配对检查选取首对不共享成功时机的种子。全无此类配对则保留反例。一个表内未通过项足以暂缓资格；其他未选配对可能有不同结果。
- 每个选中配对检查两个成员的每个可达非终止策略观测，包含选路前和各路线的每个等待 tick。渲染比较 512×320 RGBA8；可见目标要求合计至少 32 像素、单目标至少 12 像素（单通道差 >10）。遮挡使用严格的无像素差，配对受限图像要求逐字节相同。公开命令仅受已执行动作与时钟约束。
- 历史 witness 在 8 个种子的图像历史等价类上选一个共用成功操作，再通过仅提供图像和动作回执的接口回放。时间选择不能独立覆盖整对且同路线所有隐藏观测一致时，继续等待或查看最新图像也不能解决该对。此证据对应有限种子集，不衡量对未知规律的泛化。
- Full 采用外部全景和固定光学特写，隧道分拣和碰撞轨道另有内部服务镜头。Limited 使用身体光心、朝向、俯仰与真实场景深度；视锥之外和被实体挡住均能导致不可见。这次像素试验不区分二者的贡献。
- Gallery 的中间帧与标记属于研究者回放；Agent 只在初始和一个高层动作结束时获得分配的相机图像。身体与物品按版本化路线运动；保留原生火灾步进与任务特定的成功条件。固定流程 L1 仍主要测选时，路线与物体运动不能单独作为策略多样性的证据。

## 复核入口

[逐关摄像机审计](CAMERA-AUDIT.md) · [逐关动作审计](INTERACTION-AUDIT.md) · [回归与浏览器日志](evidence/logs/) · [逐关数值索引](evidence/summary.json)
