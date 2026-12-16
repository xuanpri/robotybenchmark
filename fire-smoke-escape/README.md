# Fire Escape with Smoke Signal & Floorplan

第三个多模态能力测试场景。模型结合地下设施的第一人称画面、平面图和本地烟雾读数，判断火从哪间房开始、每几步蔓延一格，并在视野外的火势封住通道前逃生。

## 预览

使用 Node.js 20.19 或更高版本。在本目录运行 `npm ci` 和 `npm run dev`，打开 `http://127.0.0.1:5193`。`npm run build:play` 生成可直接用浏览器打开的 `evidence/play.html`。

方向键 `↑` 前进，`←` 和 `→` 转向，空格等待。默认进入 **Fire1 · Concourse & Service Galleries**。布局菜单可切换 Fire2 至 Fire5、三个基础布局和旧通风变体。添加 `?layout=fire2`、`?layout=fire3`、`?layout=fire4-a`、`?layout=fire4-b`、`?layout=fire5-a` 或 `?layout=fire5-b` 可直接打开对应布局，`?layout=airflow` 打开旧通风变体，`?seed=167` 加载指定地图种子，`?showAgentOnMap=false` 隐藏位置标记和文字坐标。

## Fire4 弯道配对版

Fire4 仍有 15 个可走格。两个入口都要过一个弯，分别通向 A、B。案例 1 的火藏在 A 侧弯后，案例 2 移到 B 侧。出生点、朝向、路牌、动作和烟雾阈值一致，两侧安全路径均为 8 步。先向危险侧探一步可以获得不同的烟雾读数，随后仍有时间折返。

[出生画面对照](evidence/fire4-view-comparison.png)通过无头浏览器验收。两个案例的第一人称 PNG 逐字节相同，全景 PNG 显示不同一侧的烟雾。`npm run build:play` 后可用 `node scripts/check-fire4.mjs` 重录并验证两条逃生路线。

## Fire5 疏散指引

两个案例的起火点、地图和初始烟雾相同。第 7 步，案例 1 打开西侧防火门 D1，案例 2 打开东侧防火门 D2。现场疏散牌从第 0 步就指向各自的安全出口。全景在第 0 至 6 步给出相同的烟雾分布，第 7 步才显示门状态和烟雾分布的变化。

直走安全支路在第 10 步逃生，直走危险支路在第 8 步烟雾超限。对两个案例中共同可达的姿态逐一规划后，第 7 步已找不到可同时满足两个案例的后续起点。用 `npm run build:play` 构建，再用 `node scripts/check-fire5.mjs <截图目录>` 验证实际渲染和终局。[双案例画面对照](evidence/fire5-view-comparison.png) · [纯截图输入预览](evidence/fire5-api-input-review/index.html)

## Fire3 入门版

Fire3 有 15 个可走格，玩家从唯一岔路口开始。北面的 A 路线可以从出生点看到明火，右侧 B 路线有箭头指示。B 只需右转一次、前进五次即可抵达。火和烟雾仍随行动推进，失败阈值仍为 360 PPM。前方 A 路线直行两步会遇火，B 路线允许先多等三步再出发。

[Fire3 双视角 GIF](evidence/fire3-dual-view.gif)是六步 B 出口的本地规划器回放。用 `node scripts/capture-expanded-replay.mjs /tmp/fire3-frames --fire3` 和 `python scripts/encode-expanded-replay.py /tmp/fire3-frames evidence/fire3-dual-view.gif` 可重录。

搭建 Fire3 时发现，早期全景渲染的玩家箭头与真实朝向相反。可玩预览已按地图坐标修正方向。Fire1、Fire2 的历史全景实验使用了旧箭头，解读结果时需计入这项干扰。

## Fire2 简化版

Fire2 有 41 个可走格。入口走廊在同一个路口分向 A、B，门牌从第一人称可见。场景为静风、一个防火门，仍使用原来的逐步行动、360 PPM 阈值和共享色标。从起点直走的 A 路径在第 6 步碰到火势，B 路径可在第 15 步完成，沿途峰值 275 PPM。B 路径第 3 步到达中央路口，该路口第 12 步起火。额外等待三步的 B 路径也经过了可解性验证。

[Fire2 纯截图输入审阅](evidence/fire2-api-input-review/index.html)包含第一人称与全景两组计划各三局的英文提示、动作历史和原始截图。历史报告里原名 `Concourse & Service Galleries` 的同一扩建地图对应 Fire1。

[Fire2 完整双视角 GIF](evidence/fire2-dual-view.gif)展示了本地规划器的 15 步 B 出口路线。可用 `node scripts/capture-expanded-replay.mjs /tmp/fire2-frames --fire2` 和 `python scripts/encode-expanded-replay.py /tmp/fire2-frames evidence/fire2-dual-view.gif` 重录。

## 扩建地图与双图观测

扩建版包含 308 个可走位置，主廊局部宽三格（约 6.9 米），连接服务大厅、北侧廊道、装卸区、南侧设备区和东侧回环。防火门和连接卡口保留窄口。渲染使用连续地坪和无网格线的剖视烟雾层，导航与回合判定继续按离散步执行。

模型每步收到[第一人称烟雾 PNG](evidence/08-model-first-person.png)和[全设施 3D 烟雾等值线 PNG](evidence/09-model-smoke-overview.png)。两张图共用同一时刻的浓度场、固定 PPM 色标和本地浓度色样。第一人称沿视线按各位置的浓度和距离叠加可见烟雾，北朝上的斜俯视图按位置着色。烟雾场在开放连通处插值，裁在墙体边界内。这里的“全知”指全图烟雾可见，仍由模式决定是否直接公布起火房间与基础 K。全图浓度为归纳提供了额外信息，和只有局部读数的基础布局应分别报告成绩。

![第 12 步的扩建地图双视角](evidence/07-expanded-dual-view.png)

[扩建版完整双视角逃生 GIF](evidence/fire-smoke-escape-expanded-dual-view.gif)包含从出生点到 B 出口的全部 40 步。回放使用网页的两张观测画布和时序规划器生成的路线。安装 Chromium 与 Python Pillow 后，运行 `npm run build:play`、`node scripts/capture-expanded-replay.mjs /tmp/fire-escape-expanded-frames`，再用 `python scripts/encode-expanded-replay.py /tmp/fire-escape-expanded-frames evidence/fire-smoke-escape-expanded-dual-view.gif` 可重录。

## 基础版回放

![Service Annex 的第一人称画面、平面图和烟雾读数](evidence/01-service-annex.png)

[R2 起火特写](evidence/04-ignition-r2.png)与[双视角逃生 GIF](evidence/fire-smoke-escape-dual-view.gif)展示了 Service Annex 的一个 20 步成功回合。开头由 D1 门口的检查镜头拍摄起火点，随后左侧切换到玩家视角，右侧显示该步的火势、烟雾和已走路线。紫色地块表示烟雾超限。[烟雾失败示例](evidence/05-smoke-limit-failure.png)中，玩家在绕过卡口后的转角多等两步，第 11 步达到 365 PPM，而该格第 12 步才起火。

安装 Chromium 和 Python Pillow 后，运行 `node scripts/capture-replay.mjs /tmp/fire-escape-frames` 和 `python scripts/encode-replay.py /tmp/fire-escape-frames evidence` 可以重新生成回放。

## 回合与观测

- 每次行动推进一步，转向或等待也会让烟雾继续变化。系统基于当前位置和新步数计算浓度，在判定抵达出口之前检查火和烟。进入燃烧格会被判为烧伤，当前格浓度严格超过默认 **360 PPM** 会记录 `smoke_over_limit`。可通过 `ScenarioOptions.smokeLimitPpm` 配置其他上限，生成时仍会检查该地图是否可解。
- 防火门供玩家通过，门格的起火时间额外延迟两步。场景中的火焰受墙面和关闭门扇遮挡。
- `induced` 提供烟雾模型和最近读数，隐藏实际起火房间与蔓延间隔。`oracle` 告知这两个参数，用于单独测量火势外推与路线选择。
- 第 3 步随动作提交 `prediction`，包含 `source_room`、`spread_interval` 和可选的 `choke_closure_step`。回合记录保留预测、动作、前后遥测和评估指标。漏掉整个探针的终局在数值误差字段中记为 `null`。
- `src/protocol.ts` 的 `runEpisode` 接受图像采集函数与策略回调。扩建布局使用 `{ firstPerson, smokeOverview }`，基础布局接受 `{ firstPerson, floorplan }`。浏览器中的 `window.fireSmokeEscape.observe()` 生成两张 PNG 加文字遥测的消息，`decide(rawJson)` 应用策略返回的 JSON，`metrics()` 返回当前评估数据。

## 通风变体

`Switchgear Wing · Airflow` 中，W1 在第 2 步开启，形成朝西的气流。基础蔓延间隔为 K，顺风边减去风力、逆风边增加风力，横风边采用 K。D2 从第 5 步起保持开启，去掉关闭时的两步延迟。正在传播的火势按每步的门窗状态重新判断是否已经达到相邻格的引燃时间。

烟雾也沿当前有方向的通道计算。顺风边降低传输阻力，逆风边提高阻力，防火门开启后去掉额外阻力。因此开窗后某些格子的浓度上升，另一些格子可能下降。首视画面显示门窗状态，平面图和通风面板显示 W1、风向、风力和处于保持开启状态的门。两个评估模式都知道门窗时序，`Induced` 仍需从读数反推起火房间与基础 K。门窗由时间表驱动，玩家的动作仍是移动、转向和等待。

## 验证

`npm test` 覆盖三个固定模板和十个随机种子。每个实例都验证最短路与低烟贪心失败、时序 A* 避开燃烧格与超限烟雾后从 B 出口成功、通过卡口时余量为 2–5 步，以及三次前进后烟雾样本唯一匹配起火房间与蔓延间隔。低烟基线先根据平面图规划两条静态路线，给穿越防火门设置固定代价，在分岔口用两个下一格的烟雾值选择路线。

通风测试在同一张平面图对照静风版本。启用通风后，中央卡口从第 11 步提前到第 9 步关闭，原先能逃生的三步延迟路线失败。时序 A* 将时间纳入状态并允许等待，验证通风变体仍能在第 21 步从 B 出口逃生。

扩建版保留所有可解性约束，时序 A* 第 40 步从 B 出口逃生，途中最高 339 PPM。无头渲染验收同时提取第 12 步模型实际收到的两张 PNG。

`npx playwright install chromium` 安装浏览器，`npm run test:render` 在无头 Chromium 中验收关闭门和墙体遮挡、可见火焰、双图观测、消融开关和完整回合，并生成预览截图。也可用 `CHROME_BIN` 指定兼容的 Chromium。
