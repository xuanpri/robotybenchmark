# Out of View · 三维任务图集

[全部 104 关 · 图库浏览版](collection/gallery.html) · [逐帧批注版](collection/gallery-review.html) · [新增 26 个场地的逐关验收记录](batches/completion/验收记录.md) · [建模前确认的文字设计](collection/待建场景设计-确认稿.md)

[21 关修订 · 可批注 Gallery](batches/places-v6/gallery.html) · [同刻图版与逐级指标](batches/places-v6/审阅索引.html) · [造景与机位改动](batches/places-v6/场地卡.md)

[15 个场地 v5 · 可批注时间线](batches/places-v5/gallery.html) · [逐级三阶段审阅](batches/places-v5/审阅索引.html) · [造景与验收流程](SCENE-PIPELINE.md)

[04 双锅出餐档口 · 本轮造景](batches/04-stall/gallery.html) · [04 同步图版与验收记录](batches/04-stall/验收记录.md)

[场地与动线 v4 · 32 关可批注时间线](batches/sets-v4/review-pre-places.html) · [16 个场地同刻双视角图](batches/sets-v4/preview/contact.jpg)

[三维造景 v3 · 逐关时间线与批注](batches/sets-v3/review.html) · [前后对照与盲审](batches/sets-v3/review-images.html) · [16 主题美术审计与逐关复验](batches/sets-v3/ART-AUDIT.md) · [新版 30 关 Gallery](batches/sets-v3/gallery.html) · [新版双锅厨房](batches/kitchen-v3/gallery.html)

[30 关扩展 Gallery](batches/expansion30/gallery.html) · [逐关结果、配对证书与回填表](batches/expansion30/README.md)

[04 批次 · 双锅同步出餐 Gallery](batches/04/gallery.html) · [回填表与录像](batches/04/README.md)


[打开单机位全景审阅 Gallery](gallery-panorama-review.html) · [逐关目标可见性](panorama-review/VISIBILITY.md) · [批注与复查](panorama-review/README.md)


[打开新版同步双视角 Gallery](gallery.html) · [具身版审计、20 页图版与录像](embodied-v2/README.md)

## 原始版本 v1

[打开原版图集](gallery-v1.html)　[十个场景总览](evidence/overview.jpg)　[论文图版 PDF](evidence/task-plates.pdf)　[逐关结果与录像](RESULTS.md)

十个原创三维环境各提供 L1 和 L2，另收录 Temporal Gate 与 Discrete Patrol 的开发集演示。每个新关卡都有全景、任务机构特写、受限视角和实际执行的 Oracle 录像。PDF 每页对应一关，相同版式的 2240 × 1280 PNG 可从逐关结果下载。网页直接打开即可在支持 WebGL 2 的浏览器中运行，也可从本目录运行 `npm start` 后访问终端输出的本机地址。

本版新增 20 个开发关卡。18 关建立了需要历史观测的对照对，其中 7 关的选定对照对（14 个世界）通过最终视觉认证。其余最高等级分别为 HEADLESS_VALIDATED 11 关、INTERACTIVE 2 关。两个旧模板另有 46 个通过视觉认证的世界。新关卡的 160 次特权 Oracle 回放全部成功；41 个重新生成的配置、索引与回放文件逐字节一致。[汇总数据](evidence/release.json) · [复现证据](evidence/reproduction.json)

## 看图与操作

- 以场景名或演化机制搜索，按难度筛选。封面显示关卡所达到的最高资格。进入后，资格标签对应当前选中的成员。
- 先用“等待一步”观察。进入决策区间后，可以继续等待或提交耗时操作。提交后的中间帧供回看，操作锁定到结束。点击“运行 Oracle”会从该成员的初态重置并执行成功计划。
- Full、Limited 和 Debug 机位都读取同一世界。同步视图在同一个模拟时刻绘制两次。暂停、拖动回放轴与切换机位只改变显示。Gallery 是可查看配置、真值回放与种子的研究者工具。部署给被测策略的接口应仅转发受限图像或选定的公开观测。
- 主要设备与环境在三维空间持续存在。备餐台、分拣控制台、码头系缆台、阀门、检票台等操作区共用实体隔板和镜头切换协议。受限阶段画面中的工作器材取决于场景主题，独立于潜变量。几何模型、配色、材质和授权来源见[资产说明](assets/README.md)。

## Stage 2B · 两个旧模板

旧报告中的 **3/12** 测量的是观察室清晰状态到闸叶的射线。原生 Full 全景是另一机位。复测时十二点都在观察室相机视锥中，原始 FOV 为 51°，裁剪面为 0.035 和 115。下三排中的九条射线先与末段通道的侧墙或顶板相交；同样位于原探针平面的上排三点可见。增大 FOV 无法移走这些结构。[逐探针对照](evidence/calibration/gate-probes.json)

新版将检修镜头安装到闸门另一侧。Limited 检修镜头位于 `(0, 2.1, −20)`，Full 位于 `(−2.4, 2.6, −19.8)`，均为 46° 透视，相同近远裁剪面。原来的三列四行闸叶探针、通道几何、玻璃周期和原生通行判定全部保留。Limited 的实体遮光板受原玻璃时序驱动。透明时 12/12 条检修射线通畅，遮光时 12/12 条被拦截，同时 Full 的 12/12 条通畅。初始校准图和同一开发集时刻的原生及新传感器输出均已保存。[原生观察室](evidence/calibration/matched-nativeRoom.png) · [原生全景](evidence/calibration/matched-nativePanorama.png) · [新检修机位](evidence/calibration/matched-inspection-limited.png) · [遮光状态](evidence/calibration/matched-inspectionClosed.png) · [匹配时刻](evidence/calibration/matched-views.json)

巡逻走廊直接使用原生墙格、气闸边和演员状态。墙体与气闸有厚度，并提供独立的射线碰撞几何。巡逻机器人在双相机中使用同一个可运动模型。出生位置使用观察口的共享高位镜头；离开后 Limited 切到面向气闸的镜头。该映射复现离散协议的可见性，采用的是切换式检修监控。运动、互换与碰撞裁决来自原生离散模拟器。[巡逻建模与探针](src/patrol-camera.js) · [全景](evidence/calibration/patrol-cover.png)

只用 15 个开发对调试。冻结编译后相机源码摘要及开发证据摘要，随后对 8 个冻结对执行一次测量。合计 1,317 个配对时刻，覆盖 Gate 所有可达提交前的发射时刻及 Patrol 的完整被动观测链。检查五点机器人视线或十二点闸叶视线、可见历史差异、遮挡期间演化、配对受限像素一致，以及强制换入固定目标状态后的受限像素一致。最终 Gate 32 个世界、Patrol 14 个世界获得 **VISUAL_VALIDATED**。单独计数时，本批 46 个世界全部有 headless 与 visual 两层证据；最高等级为 HEADLESS_VALIDATED 的世界数为 0。另有 12 个 LEGACY_REPLAY 世界（18 条黄金用例）。全观测专用巡逻校准未计入视觉任务。[协议锁](evidence/calibration/lock.json) · [开发集](evidence/calibration/dev.json) · [冻结集](evidence/calibration/frozen.json)

## Stage 3 · 场景、动力学与证书

[版本化集合](config/collection.json)登记模板、难度、种子集与受控时钟。[任务注册表](src/tasks.js)解析每个世界的初态、潜变量、观测截止、动作时长、合法分支和结果判据。十个模板均调用 Stage 1 的 `createEpisode`。Stage 3 单独实现适配这些动力学的有限域生成与验证；Stage 2 的标准 schema 编译器仍负责旧模板。每关的 `validation.json` 保存八个已解析成员、历史、可行动作窗口、分支结果与所有 28 个候选配对的去留原因。可以直接从此文件重放某一成员。

| 场景 | 关键演化与可见历史 | L2 的新增依赖 |
|---|---|---|
| 厨房 | 烤盘以一阶饱和曲线上色；观察颜色、膨胀趋势 | 比较两盘不同的增长率并选择先到阈值的一盘 |
| 仓储 | 两件带不同标记的包裹沿滚筒位移 | 联合判断分流时刻和相对先后 |
| 车站 | 列车减速、在限时区间停靠、随后离开 | 停靠段与道岔指示相位共同决定接驳站台 |
| 码头 | 浮桥按余弦相位升降，与固定桥对齐 | 甲板纵摇改变两个桥端的相对高度 |
| 车间 | 观测带标记夹具的回转相位 | 分度盘和第二主轴共同限定压头和提交时刻 |
| 温室 | 从仪表读出供水与损失合成的含水量变化 | 比较两个苗床的变化率，确定支路阀门 |
| 游乐场 | 带标记座舱沿完整轮缘运动，吊舱保持竖直 | 联合外推座舱身份与检票闸相位 |
| 客厅 | 清洁机在通道端点折返 | 两条清洁轨迹和搬运时间共同限定安全通道 |
| 办公楼 | 使用原生 Fire4/Fire5 路网、着火时刻、烟雾和逐步路线裁决 | 通风门延迟开启，原生路线要在火烟封路前通过 |
| 实验室 | 解析加速导轨、滚动与出口到达 | 两个运动球按等质量、恢复系数 0.82 的一维碰撞交换动量，下游速度决定分岔 |

Fire 重用原生寻路器生成固定候选路线，再用原生危险场逐步执行。球台重用旧接收器的有界移动函数，轨道与双球冲量是本阶段的新解析实现。以上场景采用解析动力学或离散规则；没有刚体接触引擎。十种任务语义复用了积累、输运、周期、路径封闭、碰撞等机制。多数决策仍是等待加一次不可撤回的耗时提交，L2 增加联合预测与分支选择。办公楼提交的是连续执行的原生动作序列。普通关卡一拍为 0.5 秒，办公楼一拍映射一个原生步骤，录像按每步 1 秒展示。

**资格协议。** Headless 验证穷举每个存活时刻和所有合法提交，检查不同动作下的自治世界、时限、时机敏感性、可见历史和简化信息策略。历史 witness 在所有公开历史相同的种子上求共同可行操作，再回到 runner 执行。配对必须有解、历史可区分、首个决策包等价，且仅使用末观测及后续观测的策略无法两边同时成功。仅最后一次提交之后才会暴露结果。每关保留首个通过的对照对。八个种子是有限的研究域，其中存在等价行为，计数和去重口径见[结果](RESULTS.md)。

**图像验证。** 新关卡的传感器协议为 512 × 320 固定渲染。逐一枚举选中对照对的可达提交前时刻，在不改变几何、时钟或投影的条件下置换目标材质。Full 总目标至少有 32 个变化像素，每个登记目标至少 12 个，通道差值阈值为 10。遮挡期 Limited 要求置换前后逐像素完全一致、两成员完全一致且等待期间稳定。另检查可见历史差异、每个成员在隐藏期的 Full 画面变化，以及使用同一渲染器、全种子域历史哈希匹配的策略能否实际成功。未登记充分的目标、看不到的目标或隐藏期像素泄露都会阻止晋级。证书仅适用于所列对照成员、固定机位和渲染分辨率。论文特写、录像压缩帧、Debug 机位均用于展示。

**基线。** 对全部 160 个成员分别运行固定时间、末观测、立即行动、等待再观测四种基线，总计 640 次。固定和末观测策略各成功 78 次，立即行动成功 29 次，等待再观测为 0 次。受限公开等待链在可决策时仅给出时钟和相同的遮挡标记，因此两种前者策略的最优公开先验选择相同。在有 headless 证书的对照对上，这些策略同时解出两个成员的次数均为 0。[逐关基线](evidence/baselines.json) · [执行实现](tools/baselines.mjs)

## 复现与检查

使用现有 Stage 1、Temporal Gate、Stealth Arena、Hidden Object Dynamics 与 Fire 环境及其已安装依赖。此处使用 Node 26.13.1、Three.js 0.178.0、Chromium 159 的 SwiftShader。离线视频工具默认使用 Playwright 的 FFmpeg，可用 `FFMPEG` 指定可执行文件。本机 Chromium 依赖路径为 `/tmp/hod-libs/usr/lib/x86_64-linux-gnu`。

```sh
npm run validate
npm run baselines
npm run replay -- evidence/levels/dock-2/validation.json 0 witness
npm run visual
npm run media
npm run figures
npm run report
npm run build
npm test
npm run test:browser
```

复现旧相机认证时，可以在全新输出目录依次执行 `npm run certify -- dev /tmp/oov-calibration`、`npm run certify -- freeze /tmp/oov-calibration` 和 `npm run certify -- frozen /tmp/oov-calibration`。默认的已归档目录拒绝重复写入。

最后用安装了 Pillow 的 Python 执行 `python tools/print.py` 可拼装总览和 PDF。开发及冻结阶段的旧证据保存在相邻的 [Stage 1](../benchmark-stage1/README.md) 和 [Stage 2](../benchmark-stage2/README.md) 目录中。本次运行重新检查了 18 条黄金轨迹、Stage 1 的 26 项测试、Stage 2 的 10 项测试和 120 项旧回归，并重新执行了 138 条旧 oracle/witness 回放。[Stage 1](evidence/stage1.log) · [Stage 2](evidence/stage2.log) · [Gate](evidence/gate.log) · [Stealth](evidence/arena.log) · [离散巡逻](evidence/discrete.log) · [旧回放复核](evidence/legacy-verify.log) · [Atlas 的 24 项测试](evidence/atlas-tests.log) · [浏览器交互与视频检查](evidence/gallery-test.json)

## 已知限制与下一步

1. 新关卡和配对筛选均属于开发工作。只有原 Stage 2 的 16 个冻结世界经过独立冻结视觉协议。新域下一步需要扩展独立参数、布局与分组，再发布未参与调试的测试集。
2. 工作位采用脚本化的机位切换。场景体现任务空间，任务得分由各内核判定。角色行走、拿取和工具动画为动作示意；这里没有验证自由导航、抓取或碰撞接触控制。待开展的真实时间执行需要可中断的动作开始、分段推进、完成与取消接口，以及模型推理期间的被动世界推进。
3. 图像 witness 是已登记渲染域上的可解性构造。跨显卡一致性、对未见时间尺度的归纳和模型能力尚待实验。逐关表列出读数过小、机构自遮挡等未通过项。客厅 L1 的全部候选配对均有共同策略；Fire5 在危险侧可见分歧出现前就必须出发，因而保留为可交互反例。
4. 当前艺术风格为可复用的定尺剖面模型。每个主题独立布置主要设备与环境，决策工作位仍共享一类观察协议。下一轮应优先为失败个案改善 Full 仪表可读性和目标分区，扩展与任务机构共同设计的移动观察路径，并在冻结前复查配对泄露。

本阶段未调用模型 API。[进度与证据索引](PROGRESS.md)
