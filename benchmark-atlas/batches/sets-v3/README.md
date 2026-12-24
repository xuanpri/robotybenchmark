# 三维造景 v3 · 30 关扩展

[逐关时间线与批注](review.html) · [前后图片审阅](review-images.html) · [美术与科学分表](ART-AUDIT.md) · [打开可交互 Gallery](gallery.html) · [下载十列回填表](results.tsv) · [30 页同步图版](evidence/dual-view-plates.pdf) · [清单原始 30 行](design.json)

本次重建之前已经登记的 15 个主题及其 L1/L2。指定主题为 10、17、30、46；补选 07、08、09、12、14、18、20、32、35、39、52。每行原始归档状态均为待构建，避开既有关卡及独立 04 批次。此批采用项目 3D 资产和第一阶段受控时钟，以固定全景和机器人机身相机渲染同一动作记录。

本批 15 个语义任务、30 个关卡、240 个开发世界。Oracle 240/240 成功；逐关配对认证 3 关通过、27 关未通过。逐支执行 14,534 个动作前缀节点。30 条种子 0 同步 MP4 共 834 帧，逐个解码并核对帧数。所有关卡已在浏览器完成手动操作、回放、暂停和时间轴检查。失败关卡保留本次结果。

## 实物交互复核

打开 Gallery 中的「看交互动作」可从本局首次执行动作开始播放。手动模式逐帧播放刚刚提交的命令。08 种子 0 的演示依次显示货钩接触货箱、货箱脱架、搬运和落筐。选择 07 时演示的任务是推载货车穿越叉车路口，09 的任务是把载货车推上升降台。两个任务从开始就带货。

货架取货、打捞、两船交接、木马接取、套瓶、窗帘后取物和取样这 7 个主题（14 关）在取得物件时进入持有状态，必须执行耗时 2 秒的交付才会成功。包裹分拣与采收继续使用各自的暂存、出筐或卸筐命令。验收另外检查取物位置、持有状态、搬运中货物与工具的位置、释放后的落点与工具回撤。[08-L1 逐帧物体与工具坐标](evidence/08-L1/object-trajectory.json) · [取货三帧](evidence/08-L1/pickup-sequence.jpg) · [动作与对象测试](interaction-test.mjs) · [240 个开发世界的交互检查](interaction-test.log)

## 回填表

时间为最早不可撤销命令的**开始秒数**。0、1 号路线分别对应界面中的两个有名站位。每关的完整成功续步在证书 projections 和动作树 continuation 字段。通过仅适用于选中的开发配对；图像策略在这 8 个开发种子的历史等价类上构造。

|设计 ID|实现路径|实际决策结构|Oracle 成功数/总数|配对及种子|历史是否足够|必须改变的动作|视觉认证结果|失败检查或反例|证据路径|
|---|---|---|---|---|---|---|---|---|---|
|07-L1|[Gallery](gallery.html#07-L1)|在安全间隔内推车穿过单个路口|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：推车穿行@4s；1：推车穿行@6,7s|通过|配对的成功启动时刻无交集|[证书](evidence/07-L1/certificate.json)|
|07-L2|[Gallery](gallery.html#07-L2)|两个路口到达时间不同，选择能在截止前完成配送的通道|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4,5s；1：走 1 号路线@3,4s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/07-L2/certificate.json)|
|08-L1|[Gallery](gallery.html#08-L1)|提前伸出货钩接住目标架|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：伸钩@4s；1：伸钩@7s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/08-L1/certificate.json)|
|08-L2|[Gallery](gallery.html#08-L2)|两个取货口有不同接近时长，决定到哪一端取货|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/08-L2/certificate.json)|
|09-L1|[Gallery](gallery.html#09-L1)|在平台平齐窗口把车推上平台|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：推车对接@4s；1：推车对接@7s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/09-L1/certificate.json)|
|09-L2|[Gallery](gallery.html#09-L2)|双层平台的对接顺序不同，选择装货层与出发时机|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/09-L2/certificate.json)|
|10-L1|[Gallery](gallery.html#10-L1)|按预计先后把目标件引入接收筐|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：导入甲件@4s；1：导入乙件@4s|通过|首选交集为空|[证书](evidence/10-L1/certificate.json)|
|10-L2|[Gallery](gallery.html#10-L2)|合流处一次只能容纳一件，先暂存一侧再释放，保持指定出货顺序|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：暂存甲件@4s；1：暂存乙件@4s|未通过|隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/10-L2/certificate.json)|
|12-L1|[Gallery](gallery.html#12-L1)|让推车在车辆抵达前后安全通过|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：推车过街@4s；1：推车过街@6,7s|未通过|Full 目标像素不足；至少一次隐藏期等待，Full 前后变化未达 16 像素；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/12-L1/certificate.json)|
|12-L2|[Gallery](gallery.html#12-L2)|两股车流封闭不同路段，选择能全程通行的过街点|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4,5s；1：走 1 号路线@3,4s|未通过|Full 目标像素不足；至少一次隐藏期等待，Full 前后变化未达 16 像素；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/12-L2/certificate.json)|
|14-L1|[Gallery](gallery.html#14-L1)|在单一接驳点与目标平台会合|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：登平台@3s；1：登平台@5,6,7s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/14-L1/certificate.json)|
|14-L2|[Gallery](gallery.html#14-L2)|选择上游或下游接驳点，计入更换步道的步行时间|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/14-L2/certificate.json)|
|17-L1|[Gallery](gallery.html#17-L1)|提前到达对应下游接收点|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3s；1：走 1 号路线@3,4,5,6,7s|未通过|Full 目标像素不足；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/17-L1/certificate.json)|
|17-L2|[Gallery](gallery.html#17-L2)|两箱经过支流，选择先到达的目标及可达的接收岸|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：选橙箱@3s；1：选蓝箱@3s|未通过|Full 目标像素不足；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/17-L2/certificate.json)|
|18-L1|[Gallery](gallery.html#18-L1)|提前出发，在指定岸上船|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：登船@3s；1：登船@6s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/18-L1/certificate.json)|
|18-L2|[Gallery](gallery.html#18-L2)|两渡船靠岸和换乘截止不同，选择可接驳班次|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/18-L2/certificate.json)|
|20-L1|[Gallery](gallery.html#20-L1)|让模拟货箱在唯一会合窗口转移|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：交接@3s；1：交接@5,6,7s|未通过|隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/20-L1/certificate.json)|
|20-L2|[Gallery](gallery.html#20-L2)|在船头、船尾两个交接点间选一处，计入搬运耗时|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/20-L2/certificate.json)|
|30-L1|[Gallery](gallery.html#30-L1)|在两区之间选择优先采收区|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：采西区@3s；1：采东区@3s|通过|首选交集为空|[证书](evidence/30-L1/certificate.json)|
|30-L2|[Gallery](gallery.html#30-L2)|筐容量有限，安排采收与卸筐顺序以赶上两区窗口|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：采西区@3s；1：采东区@3s|未通过|隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/30-L2/certificate.json)|
|32-L1|[Gallery](gallery.html#32-L1)|在物品经过时于取物口接下|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：接取@4s；1：接取@7s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/32-L1/certificate.json)|
|32-L2|[Gallery](gallery.html#32-L2)|不同木马上下起伏周期不同，选择对应高度的接取口|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/32-L2/certificate.json)|
|35-L1|[Gallery](gallery.html#35-L1)|在固定位置套取指定瓶|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：套瓶@4s；1：套瓶@7s|未通过|隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/35-L1/certificate.json)|
|35-L2|[Gallery](gallery.html#35-L2)|不同支路在下游汇合，选择能接到目标瓶的岸边位置|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/35-L2/certificate.json)|
|39-L1|[Gallery](gallery.html#39-L1)|在物品可达窗口完成取物|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：取物@4,5s；1：取物@6,7,8s|未通过|隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/39-L1/certificate.json)|
|39-L2|[Gallery](gallery.html#39-L2)|双层帘相位不同，从两个取物口中选择持续敞开的一侧|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4,5s；1：走 1 号路线@3,4s|未通过|隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/39-L2/certificate.json)|
|46-L1|[Gallery](gallery.html#46-L1)|在传播到达前向指定空槽送入隔断|8/8|未选出；诊断 0 / 1|两帧策略 2/2；早期像素达标；固定方案也可成功|固定方案可共用|未通过|开发种子间存在共用成功方案，未选出合格配对|[证书](evidence/46-L1/certificate.json)|
|46-L2|[Gallery](gallery.html#46-L2)|分叉链传播速度不同，选择能保住目标末端的隔断槽|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界|[证书](evidence/46-L2/certificate.json)|
|52-L1|[Gallery](gallery.html#52-L1)|在目标色带经过采样口时取样|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：取样@4s；1：取样@6,7,8s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/52-L1/certificate.json)|
|52-L2|[Gallery](gallery.html#52-L2)|两条不同延迟的回路汇流；选择支路与采样时段取得指定颜色|8/8|0 / 1|两帧策略 2/2；早期像素达标|0：走 0 号路线@3,4s；1：走 1 号路线@3s|未通过|Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素|[证书](evidence/52-L2/certificate.json)|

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

#### 07-L1 · 叉车交叉口避让

- 在 t=0 和 t=1 观察叉车间距、朝向与车速。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。货架遮住车辆后交叉口仍有车辆经过。
- 关卡要求：在安全间隔内推车穿过单个路口。实际成功首选和启动秒数为 0：推车穿行@4s；1：推车穿行@6,7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 推车穿行。动作完成于 6 秒。
- 审计了 136 个分支节点。两帧策略 2/2；早期像素达标。配对的成功启动时刻无交集。
- [手动与回放](gallery.html#07-L1) · [图版](evidence/07-L1/plate.jpg) · [录像](evidence/07-L1/dual-view.mp4) · [浏览器截图](evidence/07-L1/gallery.png) · [轨迹](evidence/07-L1/trajectory.json) · [完整动作树](evidence/07-L1/branches.json) · [配对证书](evidence/07-L1/certificate.json)

#### 07-L2 · 叉车交叉口避让

- 在 t=0 和 t=1 观察叉车间距、朝向与车速。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。货架遮住车辆后交叉口仍有车辆经过。
- 关卡要求：两个路口到达时间不同，选择能在截止前完成配送的通道。实际成功首选和启动秒数为 0：走 0 号路线@3,4,5s；1：走 1 号路线@3,4s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 推车穿行。动作完成于 6 秒。
- 审计了 568 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait","wait","wait","route0"],{"fullHash":"52bc77728042f2b7f2c0f17d0f4375705905cc542baabf4bc3003afba2aff901","limitedHash":"25da919efa1309e1cff274a26cd000119e6e6dee6e3b303de261c52abf55e992","fullPx":1072,"perTarget":[392,680],"limitedTargetPx":7127}]}`。
- [手动与回放](gallery.html#07-L2) · [图版](evidence/07-L2/plate.jpg) · [录像](evidence/07-L2/dual-view.mp4) · [浏览器截图](evidence/07-L2/gallery.png) · [轨迹](evidence/07-L2/trajectory.json) · [完整动作树](evidence/07-L2/branches.json) · [配对证书](evidence/07-L2/certificate.json)

#### 08-L1 · 移动货架取货

- 在 t=0 和 t=1 观察货架编号与往返速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。隔板后货架继续往返。
- 关卡要求：提前伸出货钩接住目标架。实际成功首选和启动秒数为 0：伸钩@4s；1：伸钩@7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 伸钩 → 5s 放入接收筐。动作完成于 7 秒。
- 审计了 145 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait","wait"],{"fullHash":"f9a3c622c1a43461021ad08a7ea929b19e577e3cb5119d0f27737e52c15dd6fb","limitedHash":"d0535bae0b5f0e8c165feed90336dc081fc285a0a7c2f1a3cd9f66c7e335bd7c","fullPx":2390,"perTarget":[1553,875],"limitedTargetPx":1}]}`。
- [手动与回放](gallery.html#08-L1) · [图版](evidence/08-L1/plate.jpg) · [录像](evidence/08-L1/dual-view.mp4) · [浏览器截图](evidence/08-L1/gallery.png) · [轨迹](evidence/08-L1/trajectory.json) · [完整动作树](evidence/08-L1/branches.json) · [配对证书](evidence/08-L1/certificate.json)

#### 08-L2 · 移动货架取货

- 在 t=0 和 t=1 观察货架编号与往返速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。隔板后货架继续往返。
- 关卡要求：两个取货口有不同接近时长，决定到哪一端取货。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 伸钩 → 6s 放入接收筐。动作完成于 8 秒。
- 审计了 580 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait","wait","wait","route0"],{"fullHash":"d7c074076bb5a608894c51973b0fc9e033d0ecaeb87f66e7e4fd5f31c4398137","limitedHash":"c04d863877f82a6de29bddbe963426b9324ed7144e9e3da268426b6857d74eb5","fullPx":2512,"perTarget":[1199,1313],"limitedTargetPx":15960}]}`。
- [手动与回放](gallery.html#08-L2) · [图版](evidence/08-L2/plate.jpg) · [录像](evidence/08-L2/dual-view.mp4) · [浏览器截图](evidence/08-L2/gallery.png) · [轨迹](evidence/08-L2/trajectory.json) · [完整动作树](evidence/08-L2/branches.json) · [配对证书](evidence/08-L2/certificate.json)

#### 09-L1 · 装卸平台对接

- 在 t=0 和 t=1 观察升降台高度、方向和推车位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。装卸墙后平台继续升降。
- 关卡要求：在平台平齐窗口把车推上平台。实际成功首选和启动秒数为 0：推车对接@4s；1：推车对接@7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 推车对接。动作完成于 5 秒。
- 审计了 136 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk"],{"fullHash":"c4f0e83090a843c2ed71249c24460ea56e5435c3333ba3180c8b891eaf1a83e5","limitedHash":"372279746afd732ffd0848c9425705365e70e45740e5163f46153c57b2a66170","fullPx":393,"perTarget":[215,178],"limitedTargetPx":66}]}`。
- [手动与回放](gallery.html#09-L1) · [图版](evidence/09-L1/plate.jpg) · [录像](evidence/09-L1/dual-view.mp4) · [浏览器截图](evidence/09-L1/gallery.png) · [轨迹](evidence/09-L1/trajectory.json) · [完整动作树](evidence/09-L1/branches.json) · [配对证书](evidence/09-L1/certificate.json)

#### 09-L2 · 装卸平台对接

- 在 t=0 和 t=1 观察升降台高度、方向和推车位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。装卸墙后平台继续升降。
- 关卡要求：双层平台的对接顺序不同，选择装货层与出发时机。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 推车对接。动作完成于 6 秒。
- 审计了 568 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk"],{"fullHash":"4fe8e275c3423eef66181369335ae9fefbb013149f9af66a86d0b19eeb2e5ce0","limitedHash":"ee11f138bea35186fac3a6876df3f361337c880ae0859ccf56b6a6312981ba90","fullPx":329,"perTarget":[178,151],"limitedTargetPx":67}]}`。
- [手动与回放](gallery.html#09-L2) · [图版](evidence/09-L2/plate.jpg) · [录像](evidence/09-L2/dual-view.mp4) · [浏览器截图](evidence/09-L2/gallery.png) · [轨迹](evidence/09-L2/trajectory.json) · [完整动作树](evidence/09-L2/branches.json) · [配对证书](evidence/09-L2/certificate.json)

#### 10-L1 · 多轨包裹合流

- 在 t=0 和 t=1 观察两带目标间距与各自速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。挡板后两流在同一接口合流。
- 关卡要求：按预计先后把目标件引入接收筐。实际成功首选和启动秒数为 0：导入甲件@4s；1：导入乙件@4s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 导入甲件。动作完成于 5 秒。
- 审计了 216 个分支节点。两帧策略 2/2；早期像素达标。首选交集为空。
- [手动与回放](gallery.html#10-L1) · [图版](evidence/10-L1/plate.jpg) · [录像](evidence/10-L1/dual-view.mp4) · [浏览器截图](evidence/10-L1/gallery.png) · [轨迹](evidence/10-L1/trajectory.json) · [完整动作树](evidence/10-L1/branches.json) · [配对证书](evidence/10-L1/certificate.json)

#### 10-L2 · 多轨包裹合流

- 在 t=0 和 t=1 观察两带目标间距与各自速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。挡板后两流在同一接口合流。
- 关卡要求：合流处一次只能容纳一件，先暂存一侧再释放，保持指定出货顺序。实际成功首选和启动秒数为 0：暂存甲件@4s；1：暂存乙件@4s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 暂存甲件 → 5s 释放暂存件 → 6s 导入乙件。动作完成于 7 秒。
- 审计了 1232 个分支节点。两帧策略 2/2；早期像素达标。隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited target visible","example":["observe","walk","wait","wait","wait","wait","store0"]}`。
- [手动与回放](gallery.html#10-L2) · [图版](evidence/10-L2/plate.jpg) · [录像](evidence/10-L2/dual-view.mp4) · [浏览器截图](evidence/10-L2/gallery.png) · [轨迹](evidence/10-L2/trajectory.json) · [完整动作树](evidence/10-L2/branches.json) · [配对证书](evidence/10-L2/certificate.json)

#### 12-L1 · 街角车辆避让

- 在 t=0 和 t=1 观察车身在两标志点间的位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。转角遮挡车辆，Agent 继续走向人行横道。
- 关卡要求：让推车在车辆抵达前后安全通过。实际成功首选和启动秒数为 0：推车过街@4s；1：推车过街@6,7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 推车过街。动作完成于 6 秒。
- 审计了 136 个分支节点。两帧策略 2/2；早期像素达标。Full 目标像素不足；至少一次隐藏期等待，Full 前后变化未达 16 像素；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Full target below threshold","example":[["observe"],{"fullHash":"6f853149bac31ed90e376e7f4917ea86dbf0b8f580ff55f298208816842c5a45","limitedHash":"1263d59c37f402c8189bee094e8d974d2f8e2271fd4aae874c5f0523f65c30d2","fullPx":41,"perTarget":[0,41],"limitedTargetPx":2498}]}`。
- [手动与回放](gallery.html#12-L1) · [图版](evidence/12-L1/plate.jpg) · [录像](evidence/12-L1/dual-view.mp4) · [浏览器截图](evidence/12-L1/gallery.png) · [轨迹](evidence/12-L1/trajectory.json) · [完整动作树](evidence/12-L1/branches.json) · [配对证书](evidence/12-L1/certificate.json)

#### 12-L2 · 街角车辆避让

- 在 t=0 和 t=1 观察车身在两标志点间的位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。转角遮挡车辆，Agent 继续走向人行横道。
- 关卡要求：两股车流封闭不同路段，选择能全程通行的过街点。实际成功首选和启动秒数为 0：走 0 号路线@3,4,5s；1：走 1 号路线@3,4s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 推车过街。动作完成于 6 秒。
- 审计了 568 个分支节点。两帧策略 2/2；早期像素达标。Full 目标像素不足；至少一次隐藏期等待，Full 前后变化未达 16 像素；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Full target below threshold","example":[["observe"],{"fullHash":"6f853149bac31ed90e376e7f4917ea86dbf0b8f580ff55f298208816842c5a45","limitedHash":"1263d59c37f402c8189bee094e8d974d2f8e2271fd4aae874c5f0523f65c30d2","fullPx":41,"perTarget":[0,41],"limitedTargetPx":2498}]}`。
- [手动与回放](gallery.html#12-L2) · [图版](evidence/12-L2/plate.jpg) · [录像](evidence/12-L2/dual-view.mp4) · [浏览器截图](evidence/12-L2/gallery.png) · [轨迹](evidence/12-L2/trajectory.json) · [完整动作树](evidence/12-L2/branches.json) · [配对证书](evidence/12-L2/certificate.json)

#### 14-L1 · 移动步道换乘

- 在 t=0 和 t=1 观察步道速度与目标平台的相对位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。通道拐角后目标继续移动。
- 关卡要求：在单一接驳点与目标平台会合。实际成功首选和启动秒数为 0：登平台@3s；1：登平台@5,6,7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 登平台。动作完成于 5 秒。
- 审计了 136 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait"],{"fullHash":"3f16df69d15e72b58460949540089a6855a3c1bfae015be06a67659efb4e42ca","limitedHash":"498c295700a2c83342a5dad946f922b408c0585f7a4201c008e8c4985c59b665","fullPx":350,"perTarget":[182,168],"limitedTargetPx":70}]}`。
- [手动与回放](gallery.html#14-L1) · [图版](evidence/14-L1/plate.jpg) · [录像](evidence/14-L1/dual-view.mp4) · [浏览器截图](evidence/14-L1/gallery.png) · [轨迹](evidence/14-L1/trajectory.json) · [完整动作树](evidence/14-L1/branches.json) · [配对证书](evidence/14-L1/certificate.json)

#### 14-L2 · 移动步道换乘

- 在 t=0 和 t=1 观察步道速度与目标平台的相对位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。通道拐角后目标继续移动。
- 关卡要求：选择上游或下游接驳点，计入更换步道的步行时间。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 登平台。动作完成于 6 秒。
- 审计了 568 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait","wait"],{"fullHash":"1ff2a78ca13b4453e00331246ab023a33a33303e187cd755ac7efc4ed65dd4d0","limitedHash":"498c295700a2c83342a5dad946f922b408c0585f7a4201c008e8c4985c59b665","fullPx":344,"perTarget":[176,168],"limitedTargetPx":70}]}`。
- [手动与回放](gallery.html#14-L2) · [图版](evidence/14-L2/plate.jpg) · [录像](evidence/14-L2/dual-view.mp4) · [浏览器截图](evidence/14-L2/gallery.png) · [轨迹](evidence/14-L2/trajectory.json) · [完整动作树](evidence/14-L2/branches.json) · [配对证书](evidence/14-L2/certificate.json)

#### 17-L1 · 漂流货箱打捞

- 在 t=0 和 t=1 观察货箱漂移速度与横向位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。货箱进入桥底后继续随流移动。
- 关卡要求：提前到达对应下游接收点。实际成功首选和启动秒数为 0：走 0 号路线@3s；1：走 1 号路线@3,4,5,6,7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 走 0 号路线 → 4s 打捞 → 5s 放入接收筐。动作完成于 7 秒。
- 审计了 695 个分支节点。两帧策略 2/2；早期像素达标。Full 目标像素不足；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Full target below threshold","example":[["observe","walk","wait","wait","wait","wait"],{"fullHash":"7d307e126ef0828995bc664f336cc8cf6ea02107fa6578b5f3bca3e4e339a96e","limitedHash":"fc54e72fe093171f8c6c3741de119a892a3adf5582198738d7c79be9709e0319","fullPx":330,"perTarget":[330,0],"limitedTargetPx":0}]}`。
- [手动与回放](gallery.html#17-L1) · [图版](evidence/17-L1/plate.jpg) · [录像](evidence/17-L1/dual-view.mp4) · [浏览器截图](evidence/17-L1/gallery.png) · [轨迹](evidence/17-L1/trajectory.json) · [完整动作树](evidence/17-L1/branches.json) · [配对证书](evidence/17-L1/certificate.json)

#### 17-L2 · 漂流货箱打捞

- 在 t=0 和 t=1 观察货箱漂移速度与横向位移。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。货箱进入桥底后继续随流移动。
- 关卡要求：两箱经过支流，选择先到达的目标及可达的接收岸。实际成功首选和启动秒数为 0：选橙箱@3s；1：选蓝箱@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 选橙箱 → 4s 走 0 号路线 → 5s 打捞 → 6s 放入接收筐。动作完成于 8 秒。
- 审计了 2188 个分支节点。两帧策略 2/2；早期像素达标。Full 目标像素不足；Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Full target below threshold","example":[["observe","walk","wait","wait","wait","wait","wait"],{"fullHash":"2e015c9303454efa7d956656901477ba74fb6a3b536ee4e442b6a7191456df3d","limitedHash":"fc54e72fe093171f8c6c3741de119a892a3adf5582198738d7c79be9709e0319","fullPx":14,"perTarget":[14,0],"limitedTargetPx":0}]}`。
- [手动与回放](gallery.html#17-L2) · [图版](evidence/17-L2/plate.jpg) · [录像](evidence/17-L2/dual-view.mp4) · [浏览器截图](evidence/17-L2/gallery.png) · [轨迹](evidence/17-L2/trajectory.json) · [完整动作树](evidence/17-L2/branches.json) · [配对证书](evidence/17-L2/certificate.json)

#### 18-L1 · 渡船登船

- 在 t=0 和 t=1 观察船首位置与往返周期。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。售票亭后渡船继续往返靠泊。
- 关卡要求：提前出发，在指定岸上船。实际成功首选和启动秒数为 0：登船@3s；1：登船@6s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 登船。动作完成于 5 秒。
- 审计了 136 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk"],{"fullHash":"7070b836e00f4910a33b35c55b2b62cbac18237b27792dd42f17c953a52f2867","limitedHash":"79d06ec0e78347a7a842936fd6cf5bdd9c49f923373701efc0cab1df8b5b70bb","fullPx":1039,"perTarget":[413,626],"limitedTargetPx":181}]}`。
- [手动与回放](gallery.html#18-L1) · [图版](evidence/18-L1/plate.jpg) · [录像](evidence/18-L1/dual-view.mp4) · [浏览器截图](evidence/18-L1/gallery.png) · [轨迹](evidence/18-L1/trajectory.json) · [完整动作树](evidence/18-L1/branches.json) · [配对证书](evidence/18-L1/certificate.json)

#### 18-L2 · 渡船登船

- 在 t=0 和 t=1 观察船首位置与往返周期。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。售票亭后渡船继续往返靠泊。
- 关卡要求：两渡船靠岸和换乘截止不同，选择可接驳班次。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 登船。动作完成于 6 秒。
- 审计了 568 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk"],{"fullHash":"ceb3270288b7d9d3768f1351dbf8cfc843013d144abe7fd65db39a2faf7c81ab","limitedHash":"70e22f7a15c9ae656a4f6061881a01a1c3d7b229008155cd6f3a563158b57040","fullPx":1074,"perTarget":[433,641],"limitedTargetPx":191}]}`。
- [手动与回放](gallery.html#18-L2) · [图版](evidence/18-L2/plate.jpg) · [录像](evidence/18-L2/dual-view.mp4) · [浏览器截图](evidence/18-L2/gallery.png) · [轨迹](evidence/18-L2/trajectory.json) · [完整动作树](evidence/18-L2/branches.json) · [配对证书](evidence/18-L2/certificate.json)

#### 20-L1 · 双船货物交接

- 在 t=0 和 t=1 观察两船航向与相对速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。货舱挡住视线后两船继续接近。
- 关卡要求：让模拟货箱在唯一会合窗口转移。实际成功首选和启动秒数为 0：交接@3s；1：交接@5,6,7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 交接 → 5s 放入接收船。动作完成于 7 秒。
- 审计了 152 个分支节点。两帧策略 2/2；早期像素达标。隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited target visible","example":["observe","walk","wait","wait","wait","wait","act"]}`。
- [手动与回放](gallery.html#20-L1) · [图版](evidence/20-L1/plate.jpg) · [录像](evidence/20-L1/dual-view.mp4) · [浏览器截图](evidence/20-L1/gallery.png) · [轨迹](evidence/20-L1/trajectory.json) · [完整动作树](evidence/20-L1/branches.json) · [配对证书](evidence/20-L1/certificate.json)

#### 20-L2 · 双船货物交接

- 在 t=0 和 t=1 观察两船航向与相对速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。货舱挡住视线后两船继续接近。
- 关卡要求：在船头、船尾两个交接点间选一处，计入搬运耗时。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 交接 → 6s 放入接收船。动作完成于 8 秒。
- 审计了 591 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait","wait","wait","route0"],{"fullHash":"ba36fd1e9f9ce41fd7b24c0b7d2a8c78c401bcaf99a55e7a37950fb0a90e9e0b","limitedHash":"d844225a276d508d1d8face428a96f27ecb8f03da74711bfa88fccb7e62c9223","fullPx":1625,"perTarget":[958,667],"limitedTargetPx":3914}]}`。
- [手动与回放](gallery.html#20-L2) · [图版](evidence/20-L2/plate.jpg) · [录像](evidence/20-L2/dual-view.mp4) · [浏览器截图](evidence/20-L2/gallery.png) · [轨迹](evidence/20-L2/trajectory.json) · [完整动作树](evidence/20-L2/branches.json) · [配对证书](evidence/20-L2/certificate.json)

#### 30-L1 · 多区域采收调度

- 在 t=0 和 t=1 观察不同作物的色泽变化与区间距离。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。离开观察点后各区持续成熟。
- 关卡要求：在两区之间选择优先采收区。实际成功首选和启动秒数为 0：采西区@3s；1：采东区@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 采西区。动作完成于 5 秒。
- 审计了 264 个分支节点。两帧策略 2/2；早期像素达标。首选交集为空。
- [手动与回放](gallery.html#30-L1) · [图版](evidence/30-L1/plate.jpg) · [录像](evidence/30-L1/dual-view.mp4) · [浏览器截图](evidence/30-L1/gallery.png) · [轨迹](evidence/30-L1/trajectory.json) · [完整动作树](evidence/30-L1/branches.json) · [配对证书](evidence/30-L1/certificate.json)

#### 30-L2 · 多区域采收调度

- 在 t=0 和 t=1 观察不同作物的色泽变化与区间距离。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。离开观察点后各区持续成熟。
- 关卡要求：筐容量有限，安排采收与卸筐顺序以赶上两区窗口。实际成功首选和启动秒数为 0：采西区@3s；1：采东区@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 采西区 → 5s 卸筐 → 7s 采东区 → 10s 卸筐。动作完成于 12 秒。
- 审计了 1096 个分支节点。两帧策略 2/2；早期像素达标。隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited target visible","example":["observe","walk","wait","wait","wait","wait","wait","pick0"]}`。
- [手动与回放](gallery.html#30-L2) · [图版](evidence/30-L2/plate.jpg) · [录像](evidence/30-L2/dual-view.mp4) · [浏览器截图](evidence/30-L2/gallery.png) · [轨迹](evidence/30-L2/trajectory.json) · [完整动作树](evidence/30-L2/branches.json) · [配对证书](evidence/30-L2/certificate.json)

#### 32-L1 · 旋转木马取物

- 在 t=0 和 t=1 观察指定木马及其随身物的角位置。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。装饰屏后木马继续旋转。
- 关卡要求：在物品经过时于取物口接下。实际成功首选和启动秒数为 0：接取@4s；1：接取@7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 接取 → 5s 放入接收筐。动作完成于 7 秒。
- 审计了 145 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk"],{"fullHash":"9ca92cd4c2212dac74785b57e21ebb7b4fec9c41770bd01bfe55b9de8648be34","limitedHash":"bbc2b97e00a6e0cec5e88b5c6f89a9b4fbefe72937aa9c991229978eba4ed246","fullPx":1650,"perTarget":[755,895],"limitedTargetPx":3256}]}`。
- [手动与回放](gallery.html#32-L1) · [图版](evidence/32-L1/plate.jpg) · [录像](evidence/32-L1/dual-view.mp4) · [浏览器截图](evidence/32-L1/gallery.png) · [轨迹](evidence/32-L1/trajectory.json) · [完整动作树](evidence/32-L1/branches.json) · [配对证书](evidence/32-L1/certificate.json)

#### 32-L2 · 旋转木马取物

- 在 t=0 和 t=1 观察指定木马及其随身物的角位置。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。装饰屏后木马继续旋转。
- 关卡要求：不同木马上下起伏周期不同，选择对应高度的接取口。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 接取 → 6s 放入接收筐。动作完成于 8 秒。
- 审计了 580 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk"],{"fullHash":"8e6dd44bde63e988dd720ecd251e729de64238a6e23d827f77d33bb65d63e484","limitedHash":"ed5fb162e5f39f0726a41afcf35b7362a79b6848cf8bdf171ac829af96c91a51","fullPx":1617,"perTarget":[724,893],"limitedTargetPx":3450}]}`。
- [手动与回放](gallery.html#32-L2) · [图版](evidence/32-L2/plate.jpg) · [录像](evidence/32-L2/dual-view.mp4) · [浏览器截图](evidence/32-L2/gallery.png) · [轨迹](evidence/32-L2/trajectory.json) · [完整动作树](evidence/32-L2/branches.json) · [配对证书](evidence/32-L2/certificate.json)

#### 35-L1 · 漂流瓶套取

- 在 t=0 和 t=1 观察瓶子标记与水面环流速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。布景后瓶子沿水道继续运动。
- 关卡要求：在固定位置套取指定瓶。实际成功首选和启动秒数为 0：套瓶@4s；1：套瓶@7s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 套瓶 → 5s 放入接收筐。动作完成于 7 秒。
- 审计了 145 个分支节点。两帧策略 2/2；早期像素达标。隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited target visible","example":["observe","walk","wait","wait","wait","wait","act"]}`。
- [手动与回放](gallery.html#35-L1) · [图版](evidence/35-L1/plate.jpg) · [录像](evidence/35-L1/dual-view.mp4) · [浏览器截图](evidence/35-L1/gallery.png) · [轨迹](evidence/35-L1/trajectory.json) · [完整动作树](evidence/35-L1/branches.json) · [配对证书](evidence/35-L1/certificate.json)

#### 35-L2 · 漂流瓶套取

- 在 t=0 和 t=1 观察瓶子标记与水面环流速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。布景后瓶子沿水道继续运动。
- 关卡要求：不同支路在下游汇合，选择能接到目标瓶的岸边位置。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 套瓶 → 6s 放入接收筐。动作完成于 8 秒。
- 审计了 580 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait","wait","route0"],{"fullHash":"3999bd9d4453b626e293c5163f5a3ed462756857c15c50b5590aa860e771e4f3","limitedHash":"3ab0596630b9fc3a8a487828016ac22d13097fe77fa92386bfc88259141aeac8","fullPx":317,"perTarget":[138,179],"limitedTargetPx":6}]}`。
- [手动与回放](gallery.html#35-L2) · [图版](evidence/35-L2/plate.jpg) · [录像](evidence/35-L2/dual-view.mp4) · [浏览器截图](evidence/35-L2/gallery.png) · [轨迹](evidence/35-L2/trajectory.json) · [完整动作树](evidence/35-L2/branches.json) · [配对证书](evidence/35-L2/certificate.json)

#### 39-L1 · 自动窗帘取物

- 在 t=0 和 t=1 观察帘边位置与开合速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。侧墙遮住帘后开口随周期变化。
- 关卡要求：在物品可达窗口完成取物。实际成功首选和启动秒数为 0：取物@4,5s；1：取物@6,7,8s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 取物 → 5s 放入接收筐。动作完成于 7 秒。
- 审计了 158 个分支节点。两帧策略 2/2；早期像素达标。隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited target visible","example":["observe","walk","wait","wait","wait","wait","wait","act"]}`。
- [手动与回放](gallery.html#39-L1) · [图版](evidence/39-L1/plate.jpg) · [录像](evidence/39-L1/dual-view.mp4) · [浏览器截图](evidence/39-L1/gallery.png) · [轨迹](evidence/39-L1/trajectory.json) · [完整动作树](evidence/39-L1/branches.json) · [配对证书](evidence/39-L1/certificate.json)

#### 39-L2 · 自动窗帘取物

- 在 t=0 和 t=1 观察帘边位置与开合速度。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。侧墙遮住帘后开口随周期变化。
- 关卡要求：双层帘相位不同，从两个取物口中选择持续敞开的一侧。实际成功首选和启动秒数为 0：走 0 号路线@3,4,5s；1：走 1 号路线@3,4s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 取物 → 6s 放入接收筐。动作完成于 8 秒。
- 审计了 600 个分支节点。两帧策略 2/2；早期像素达标。隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited target visible","example":["observe","walk","wait","wait","route0","act"]}`。
- [手动与回放](gallery.html#39-L2) · [图版](evidence/39-L2/plate.jpg) · [录像](evidence/39-L2/dual-view.mp4) · [浏览器截图](evidence/39-L2/gallery.png) · [轨迹](evidence/39-L2/trajectory.json) · [完整动作树](evidence/39-L2/branches.json) · [配对证书](evidence/39-L2/certificate.json)

#### 46-L1 · 多米诺骨牌拦截

- 在 t=0 和 t=1 观察骨牌前沿速度与间距。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。进入屏幕后倾倒逐块传播。
- 关卡要求：在传播到达前向指定空槽送入隔断。实际成功首选和启动秒数为 0：插隔断@3,4s；1：插隔断@3,4,5,6,7,8s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 插隔断。动作完成于 5 秒。
- 审计了 136 个分支节点。两帧策略 2/2；早期像素达标；固定方案也可成功。开发种子间存在共用成功方案，未选出合格配对。
- 失败样例：`{"test":"shared fixed plan or no solvable pair","example":"[\"observe\",\"walk\",\"wait\",\"act\"]"}`。
- 八个种子的共用成功轨迹示例：观察 → 到操作位 → 等待 → 插隔断。
- [手动与回放](gallery.html#46-L1) · [图版](evidence/46-L1/plate.jpg) · [录像](evidence/46-L1/dual-view.mp4) · [浏览器截图](evidence/46-L1/gallery.png) · [轨迹](evidence/46-L1/trajectory.json) · [完整动作树](evidence/46-L1/branches.json) · [配对证书](evidence/46-L1/certificate.json)

#### 46-L2 · 多米诺骨牌拦截

- 在 t=0 和 t=1 观察骨牌前沿速度与间距。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。进入屏幕后倾倒逐块传播。
- 关卡要求：分叉链传播速度不同，选择能保住目标末端的隔断槽。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 走 0 号路线 → 4s 插隔断。动作完成于 5 秒。
- 审计了 768 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait","wait","wait","wait","wait","route0"],{"fullHash":"dbe684e8846850ca400eaaa08b8de05dfb08fd2759cf4b966f055b789c5d12ee","limitedHash":"6c7ce82eefb1de1476078819a0a7f918bc4bc4d1190f8a8034b00baf450d39b5","fullPx":3009,"perTarget":[1593,1499],"limitedTargetPx":59615}]}`。
- [手动与回放](gallery.html#46-L2) · [图版](evidence/46-L2/plate.jpg) · [录像](evidence/46-L2/dual-view.mp4) · [浏览器截图](evidence/46-L2/gallery.png) · [轨迹](evidence/46-L2/trajectory.json) · [完整动作树](evidence/46-L2/branches.json) · [配对证书](evidence/46-L2/certificate.json)

#### 52-L1 · 延迟回路取样

- 在 t=0 和 t=1 观察示踪色带的宽度与行进速率。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。两股色带进入不透明回路后继续延迟输运。
- 关卡要求：在目标色带经过采样口时取样。实际成功首选和启动秒数为 0：取样@4s；1：取样@6,7,8s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 取样 → 5s 放入接收筐。动作完成于 7 秒。
- 审计了 152 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait"],{"fullHash":"505303c363b8ce73c6a94f57389a50fb4a3c32053e2df620e2d9b86d27b939d4","limitedHash":"80029fd048d872db954d0c065befe08cfc9f65d006412270ebce8dc71c57419f","fullPx":783,"perTarget":[422,361],"limitedTargetPx":536}]}`。
- [手动与回放](gallery.html#52-L1) · [图版](evidence/52-L1/plate.jpg) · [录像](evidence/52-L1/dual-view.mp4) · [浏览器截图](evidence/52-L1/gallery.png) · [轨迹](evidence/52-L1/trajectory.json) · [完整动作树](evidence/52-L1/branches.json) · [配对证书](evidence/52-L1/certificate.json)

#### 52-L2 · 延迟回路取样

- 在 t=0 和 t=1 观察示踪色带的宽度与行进速率。从 t=1 至 t=3 转向操作位，t=3 收到第一张隐藏期图像。两股色带进入不透明回路后继续延迟输运。
- 关卡要求：两条不同延迟的回路汇流；选择支路与采样时段取得指定颜色。实际成功首选和启动秒数为 0：走 0 号路线@3,4s；1：走 1 号路线@3s。以下仅列举种子 0 的一条成功轨迹。
- 种子 0：0s 观察 → 1s 到操作位 → 3s 等待 → 4s 走 0 号路线 → 5s 取样 → 6s 放入接收筐。动作完成于 8 秒。
- 审计了 591 个分支节点。两帧策略 2/2；早期像素达标。Limited 可见性与当前阶段要求不符；同前缀的隐藏期 Limited 图像仍可区分世界；隐藏期一个可达动作边界，Limited 仍能看到目标像素。
- 失败样例：`{"test":"Limited visibility","example":[["observe","walk","wait"],{"fullHash":"6e2ea80125d577c1c19739026bd1708b89ef6c2c5571775333e6bf9df7007279","limitedHash":"67d5df7b38dbf41d6f173b61d42ceee48d99823cde710f672c84d70fbcb8e33e","fullPx":806,"perTarget":[433,373],"limitedTargetPx":62}]}`。
- [手动与回放](gallery.html#52-L2) · [图版](evidence/52-L2/plate.jpg) · [录像](evidence/52-L2/dual-view.mp4) · [浏览器截图](evidence/52-L2/gallery.png) · [轨迹](evidence/52-L2/trajectory.json) · [完整动作树](evidence/52-L2/branches.json) · [配对证书](evidence/52-L2/certificate.json)

