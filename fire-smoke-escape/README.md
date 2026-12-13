# Fire Escape with Smoke Signal & Floorplan

第三个多模态能力测试场景。模型结合地下设施的第一人称画面、平面图和本地烟雾读数，判断火从哪间房开始、每几步蔓延一格，并在视野外的火势封住通道前逃生。

## 预览

使用 Node.js 20.19 或更高版本。在本目录运行 `npm ci` 和 `npm run dev`，打开 `http://127.0.0.1:5193`。`npm run build:play` 生成可直接用浏览器打开的 `evidence/play.html`。

方向键 `↑` 前进，`←` 和 `→` 转向，空格等待。界面提供三个基础布局和一个通风变体，可切换 `Induced` 和 `Oracle information`。添加 `?layout=airflow` 直接打开通风变体，`?seed=167` 加载指定地图种子，`?showAgentOnMap=false` 隐藏位置标记和文字坐标。

![Service Annex 的第一人称画面、平面图和烟雾读数](evidence/01-service-annex.png)

[R2 起火特写](evidence/04-ignition-r2.png)与[双视角逃生 GIF](evidence/fire-smoke-escape-dual-view.gif)展示了 Service Annex 的一个 20 步成功回合。开头由 D1 门口的检查镜头拍摄起火点，随后左侧切换到玩家视角，右侧显示该步的火势、烟雾和已走路线。紫色地块表示烟雾超限。[烟雾失败示例](evidence/05-smoke-limit-failure.png)中，玩家在绕过卡口后的转角多等两步，第 11 步达到 365 PPM，而该格第 12 步才起火。

安装 Chromium 和 Python Pillow 后，运行 `node scripts/capture-replay.mjs /tmp/fire-escape-frames` 和 `python scripts/encode-replay.py /tmp/fire-escape-frames evidence` 可以重新生成回放。

## 回合与观测

- 每次行动推进一步，转向或等待也会让烟雾继续变化。系统基于当前位置和新步数计算浓度，在判定抵达出口之前检查火和烟。进入燃烧格会被判为烧伤，当前格浓度严格超过默认 **360 PPM** 会记录 `smoke_over_limit`。可通过 `ScenarioOptions.smokeLimitPpm` 配置其他上限，生成时仍会检查该地图是否可解。
- 防火门供玩家通过，门格的起火时间额外延迟两步。场景中的火焰受墙面和关闭门扇遮挡。
- `induced` 提供烟雾模型和最近读数，隐藏实际起火房间与蔓延间隔。`oracle` 告知这两个参数，用于单独测量火势外推与路线选择。
- 第 3 步随动作提交 `prediction`，包含 `source_room`、`spread_interval` 和可选的 `choke_closure_step`。回合记录保留预测、动作、前后遥测和评估指标。漏掉整个探针的终局在数值误差字段中记为 `null`。
- `src/protocol.ts` 的 `runEpisode` 接受图像采集函数与策略回调。浏览器中的 `window.fireSmokeEscape.observe()` 生成两张 PNG 加文字遥测的消息，`decide(rawJson)` 应用策略返回的 JSON，`metrics()` 返回当前评估数据。

## 通风变体

`Switchgear Wing · Airflow` 中，W1 在第 2 步开启，形成朝西的气流。基础蔓延间隔为 K，顺风边减去风力、逆风边增加风力，横风边采用 K。D2 从第 5 步起保持开启，去掉关闭时的两步延迟。正在传播的火势按每步的门窗状态重新判断是否已经达到相邻格的引燃时间。

烟雾也沿当前有方向的通道计算。顺风边降低传输阻力，逆风边提高阻力，防火门开启后去掉额外阻力。因此开窗后某些格子的浓度上升，另一些格子可能下降。首视画面显示门窗状态，平面图和通风面板显示 W1、风向、风力和处于保持开启状态的门。两个评估模式都知道门窗时序，`Induced` 仍需从读数反推起火房间与基础 K。门窗由时间表驱动，玩家的动作仍是移动、转向和等待。

## 验证

`npm test` 覆盖三个固定模板和十个随机种子。每个实例都验证最短路与低烟贪心失败、时序 A* 避开燃烧格与超限烟雾后从 B 出口成功、通过卡口时余量为 2–5 步，以及三次前进后烟雾样本唯一匹配起火房间与蔓延间隔。低烟基线先根据平面图规划两条静态路线，给穿越防火门设置固定代价，在分岔口用两个下一格的烟雾值选择路线。

通风测试在同一张平面图对照静风版本。启用通风后，中央卡口从第 11 步提前到第 9 步关闭，原先能逃生的三步延迟路线失败。时序 A* 将时间纳入状态并允许等待，验证通风变体仍能在第 21 步从 B 出口逃生。

`npx playwright install chromium` 安装浏览器，`npm run test:render` 在无头 Chromium 中验收关闭门和墙体遮挡、可见火焰、双图观测、消融开关和完整回合，并生成预览截图。也可用 `CHROME_BIN` 指定兼容的 Chromium。
