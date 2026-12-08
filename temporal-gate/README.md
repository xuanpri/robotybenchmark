# Temporal Gate v2

用于测试连续动力学规律归纳和视野外推断的 Three.js + TypeScript 环境。场景、智能变色窗、液压门和光效全部由代码生成，可离线运行。项目独立于旁边的 Multi-Robot Stealth Arena，不依赖模型 API 或外部美术资产。

## 启动与复现

需要 Node.js 20.19+ 和支持 WebGL 2 的浏览器。

直接在浏览器打开 [play.html](play.html) 即可运行独立交互场景，无需启动本地服务。选择世界后点击「开始观察」，自行选择「出发」时机。角色按 Agent 规则沿固定路线前进。途中可用按钮或数字键 `1` / `2` 切换第一人称和全景剖面，全景支持拖拽旋转及滚轮或双指缩放。用 `npm run build:play` 可重新生成独立文件。以下命令启动带完整日志和配置的研究工作台。

独立交互页面内嵌按界面用字提取的中文字体，源字体为 [Noto Sans CJK SC](https://github.com/notofonts/noto-cjk)。授权文本随页面及字体文件分发。

```bash
cd /home/jiaxuanren/interview/temporal-gate
# 当前服务器的 Node.js 安装位置
export PATH=/home/jiaxuanren/miniconda3/envs/codex-env/bin:$PATH
npm run dev
```

在新环境首次运行前执行 `npm ci`。打开 [本地环境](http://127.0.0.1:5192/)。从其他主机访问时可转发 5192 端口。也可以运行 `npm run build` 后使用 `npm run preview` 预览生产构建。

```bash
npm test
npm run build
npx playwright install chromium
npm run evidence
npm run replay -- evidence/*.replay.json
```

浏览器验收读取 `dist/`，通过 Playwright 本地拦截静态资源请求，无需 Web 服务。可用 `CHROME_BIN=/path/to/chromium npm run evidence` 复用本地 Chromium，或加 `-- --screenshots-only` 跳过录屏。验收产物写到 `evidence/`。当前服务器用预装的无头 Chromium 和 SwiftShader 验证。若宿主沙箱阻止 Chromium 进程间通信，需要在允许本地浏览器运行的终端执行采集命令。

## 操作与场景

- **Limited view** 默认第一人称。观察位可拖动查看工作间，双击回中。出发后相机沿封闭坡道、维修管道和转角随 Agent 自动移动。
- **Research view** 支持旋转和缩放，展示半透明管道顶棚、出发轨迹、D 区碰撞框、精确开合度、相位和预计抵达时刻。此视角可以暂停时钟和导出真值回放。
- **Start** 从仿真时间 0 启动观察和倒计时。**Depart** 提交一次不可撤销的出发。**Reset** 回到未启动状态，可更改世界和已知／未知条件。
- A 是高架控制室，B 是观测窗，C 是有侧壁和金属顶棚的检修通道，D 是液压安全区，E 是金色终端。D 区入口的审核线位于升降板前 2.4 个场景单位。Debug 线框标明这一整段区域。
- 到达 D 区入口时执行一次开合度审核，期间 Agent 匀速前进。通过后继续前往 E。撞击、超时和成功分别触发红色报警与顿挫、降照度以及金色信标脉冲。

## 世界与时间规则

[World A](configs/world-a.json) 使用 5 s 观测窗和 12 s 液压门周期。门依次用 2 / 3 / 2 / 5 s 开启、保持、关闭和锁闭，初始相位偏移 0 s。

[World B](configs/world-b.json) 的观察窗周期为 6 s，前 3.5 s 不透明，后 2.5 s 透明。D 门每 13 s 重复一次，四阶段依次为 3 / 0.5 / 1 / 8.5 s，窗和门的组合每 78 s 重复。25 s 时限，出发后 8 s 到 D、11 s 到 E，门在到达 D 时需至少开启 90%。六组都在 3.5 s 解锁出发，最晚可在 14 s 出发。

使用主界面或 [离线场景](play.html) 选择 **World B · Trial 1–3**，可交互体验三个配对实例。原始 **World B** 选项使用配置文件中的基准相位。对照实验复用 `T-Known`、`T-Unknown`、`P-Known`、`P-Unknown`、`E-Known`、`E-Unknown`，每组使用相同的三局。两种实验相机在玻璃不透明时都看不到 D 门。Known 组的英文输入公开 B 窗和 D 门规律，隐藏 D 门初始相位。实验脚本通过 `--world=world-b` 选择 World B。第七组 `P-Unknown-Unshielded` 使用同样的三组相位、采样时刻和动作约束，同时让固定全景在 B 窗不透明时也能看到 D 门。

以下时间为研究者真值。首末边界都按门开合度达到 90% 计入合法区间。示例出发按 100 ms 动作步长，取安全窗口中心最近的时刻。

| World B 局次 | 隐藏相位 | 合法出发（秒） | 示例出发 / 抵达 E（秒） |
| --- | ---: | ---: | ---: |
| 1 | 9.812 s | 10.888–11.788 | 11.300 / 22.300 |
| 2 | 12.145 s | 8.555–9.455 | 9.000 / 20.000 |
| 3 | 8.134 s | 12.566–13.466 | 13.000 / 24.000 |

三局的第二个透明窗里 D 门全程关闭。未加出发锁时，第 3 局在 0–0.466 s 也可出发通过。

[World C](configs/world-c.json) 使用 5 s 观察窗，前 2.5 s 不透明。D 门每 9 s 重复，依次用 2 / 0.5 / 1 / 5.5 s 开启、保持、关闭、锁闭，85% 开合度可通过。总时限 28 s，出发后 8 s 到 D、11 s 到 E，最晚 17 s 出发。三组固定隐藏偏移依次为 7.215、4.630、8.420 s。主界面和离线场景均可选择 World C 与三局实例。

通过 `--world=world-c` 运行 T-Unknown、P-Unknown、E-Unknown，每组与三个相位配对。以该批次作为 `--unshielded-panorama-from` 可追加三局无遮挡全景。受遮挡组沿用每 250 ms 的透明期采样与不透明段端点，无遮挡组全程每 500 ms 采样以保留全部历史及 50 张图片上限。

[World M1](configs/world-m1.json) 和 [World M2](configs/world-m2.json) 为独立的中间难度世界，各有八个可选配对相位。两世界的开门周期为 11 s、10 s，通过阈值均为 85%。M1 的任务时限为 34 s，出发后 7 s 到 D、10 s 到 E；M2 的任务时限为 31 s，出发后 6 s 到 D、9 s 到 E。两世界分别允许 13、12 次决策，最后一次决策可到 24 s、22 s。

M1、M2 的两种视觉观测都以 500 ms 为周期采样。遮挡第一人称在透明时可见 D 门，不透明段保留首末帧。无遮挡全景在整个等待阶段可见 D 门。往期报告中 9 s 门周期、28 s 时限对应 World C。

`SimulationClock` 只以整数毫秒推进。浏览器将绝对单调时钟映射到任务时钟，出发沿用同一时间原点。门的运动用分段线性解析函数计算，闭区间阈值是 `openRatio >= passThreshold`。在同一毫秒内，已通过 D 且恰好抵达 E 优先判成功。恰好到 D 且超时则优先判超时。先于时限发生的碰撞立即终止。

## Agent 接口与隔离

`src/interface/agent.ts` 提供 `AgentInterface` 和 `createAgent`。每个实例维护自己的一次实验。程序化 `reset('world-a', 'unknown')` 相当于重置后立即 Start，并返回合法的 0 ms 首帧。人机界面在 Start 前维持 `idle`。

```ts
import { createAgent } from './src/interface/agent'

const agent = createAgent()
const initial = agent.reset('world-a', 'unknown')
const { observation, samples } = agent.step({ type: 'WAIT', durationMs: 7000 })
const done = agent.step({ type: 'DEPART' }).observation
console.log(initial.timeMs, observation.timeMs, samples.length, done.result)
```

- `observe()` 和 `OBSERVE` 不推进时间。WAIT 从当前时刻推进指定的整数毫秒，返回可见状态的 250 ms 固定网格样本、现场可观测的变化和终止事件。不可见的门相位边沿不会出现在样本中。DEPART 一次推进到终止。
- Agent 观测中的开合度按 5% 取整。Limited 渲染收到 HIDDEN 时，场景使用固定占位板、灯色和阴影几何。Debug 快照单独提供真值。渲染器只消费快照，碰撞审核由模拟器完成。
- 将 `scene.captureFixed.bind(scene)` 传给 `createAgent` 可启用 `captureFrame()`，返回 960 × 540 PNG Data URL。固定机位使用同一场景的 Limited 快照，与拖拽角度、Debug 轨道相机和实时界面渲染独立。
- 程序化实验可由研究端创建 `createAgentSession()`，将其中的 `agent` 交给执行方，并用 `exportAgentLog()` 和 `exportResearcherLog()` 归档。
- 接入外部 Agent 时只提供 `AgentInterface` 的数据或像素。应用内的 Research view、配置文件和真值日志属于研究端。浏览器工作台用于本地研究，CPU 和 WebGL 资源在同一页面。

## 日志与验收

新版 World A 试跑使用 [六组英文输入审阅页](evidence/api-world-a-v2-review/review.html) 中的 T / P / E × Known / Unknown 协议。每组 3 次，三轮各抽取一个不同的毫秒相位，同一轮六组共享该相位。Known 组只收到周期和阶段时长。实际初始偏移仅进入研究者归档，每局都使用独立模型上下文。旧五组输入保留在 [历史审阅页](evidence/api-world-a-review/review.html)，旧运行目录不能用新版协议续跑。

三种模态在同一仿真时刻采样。透明段每 250 ms 取样，不透明段只有首末两个采样点。每次重开时同时保留最后一个不透明毫秒（如 4.999 s）和第一个透明毫秒（如 5.000 s）。T 组收到合法状态文本；P / E 组收到“英文时刻标签、PNG”交替数组。全景和第一视角都读取 Limited 快照，全景在隐藏时还会显示实体屏蔽幕。两种机位的门框行程刻度都随同一块装甲板运动。

WAIT 为 100 ms 的整数倍，每次 500–2,000 ms。每局最多 11 个决策轮，包括 DEPART；这是保留原 2 秒 WAIT 上限并遵守 50 图网关配额的最大轮数。最迟的决策时刻是 20 s，其完整视觉历史有 49 张图。若用完轮次而未抵达终态，单列为 `TURN_LIMIT`。模型等待和网关重试只消耗墙钟时间，英文请求、图片哈希、响应与耗时写入 `wire/`。

DEPART 后的 `result.json` 使用 `arrivals.D`、`arrivals.E` 记录研究者真值。`arrivalErrorMs` 是实际时刻减计划时刻。D 的 `timingErrorMs` 为抵达时刻相对最近可通过窗口的有符号误差，负值是过早，正值是过晚，通过时为零。通过时另外记录离最近阈值边界的 `timingMarginMs`。E 保存截止余量和该时刻的真实开合度。未抵达的点为 `null`。这些指标能区分擦边与偏离窗口较远的失败，无法单独证明模型内部如何归纳周期。

经授权才能启动实时试跑。首次用新目录，遇到可重试的明确 HTTP 网关错误可在同一目录使用 `--resume`，从已有已验收动作恢复。成功、撞门、超时和接口错误分开统计。`<provider-config.toml>` 是授权使用的本地凭证文件路径，运行器仅读取匹配主机的指定提供方字段，凭证不会写入结果目录。

```bash
node scripts/run-api-pilot.mjs <provider-config.toml> results/<run-name>
node scripts/run-api-pilot.mjs <provider-config.toml> results/<run-name> --resume
```

全景持续可见的配对变体使用 `--unshielded-panorama-from=results/<baseline-run>`。它只运行三个 `P-Unknown` 配对局，沿用参考实验的相位、采样时刻和决策预算。遮挡期间全景仍显示门和行程指针，规则先验保持未知。变体写入新的运行目录。

- **Agent 日志**保存公开规则、动作时间和合法观察。**研究日志**保存完整配置副本、动作、真实开合度轨迹、预计和实际抵达时间，以及 D 区阈值审核结果。浏览器的被动观察时间导出为 WAIT。轨迹在固定网格及事件边界取样。
- `replay()` 使用研究日志内的配置和动作重建同一次运行。`npm run replay` 逐字段比对整条重建轨迹与归档。
- Vitest 覆盖解析周期、整数时钟、玻璃边沿、0.79 / 0.80 门槛、同时刻事件、隐藏快照、Agent WAIT、不同帧步长和重放。
- Chromium 检查从生产包启动的 UI、时间与条件锁、成功／碰撞／超时、机位隔离、真实网格射线，以及隐藏 PNG 的字节级一致性。像素测试用相同机位与时间对比不同真实门状态。
- 射线审计覆盖 C 内 293 个头部位置和门板上的 12 个采样点。在固定第一人称视锥内，C 区的 293 个位置均无可见门板采样点，进入 D 区时有 4 个。光学窗透明时，A 的默认机位可直接看到门板上部。出口附近的少量斜向视线落在视锥之外，C 区不会把真实门状态交给 Limited 渲染。

| 产物 | 内容 |
| --- | --- |
| [01 透窗观察](evidence/01-limited-clear.png) · [02 观测窗遮蔽](evidence/02-limited-opaque.png) | 同一观察位的 clear / opaque 对照 |
| [03 通道内部](evidence/03-limited-corridor.png) · [04 研究剖面](evidence/04-debug-cutaway.png) | 同一仿真时刻的 Limited / Debug 对照 |
| [05 成功](evidence/05-limited-success.png) · [06 碰撞](evidence/06-limited-collision.png) | 终止画面 |
| [演示录屏](evidence/temporal-gate-demo.webm) | World A 观察、出发、切换视角、过门、抵达 |
| [双视角成功过程 GIF](evidence/temporal-gate-success-dual-view.gif) | 同一条 World A 成功回放的第一人称与研究全景，按仿真时间同步并排 |
| [浏览器审计](evidence/browser-audit.json) | 像素一致性、网格射线、回放一致性及 WebGL 错误记录 |
| [A 成功 Agent 日志](evidence/world-a-success.agent.json) · [A 成功回放](evidence/world-a-success.replay.json) · [A 碰撞回放](evidence/world-a-collision.replay.json) | World A 运行轨迹 |
| [B 成功回放](evidence/world-b-success.replay.json) · [B 超时回放](evidence/world-b-timeout.replay.json) | 旧版 World B 的历史运行轨迹 |

## 目录

- `configs/` · 两组独立 JSON 参数。
- `src/core/` · 路线基准、解析动力学、时钟、事件、日志与重放。
- `src/rendering/` · 程序化设施、第一人称和轨道相机、截帧、光效。渲染后处理使用 Three.js [EffectComposer](https://threejs.org/docs/pages/EffectComposer.html)。
- `src/interface/` · Agent 接口与合法观测投影。
- `src/ui/` · 网页入口、控制台与日志面板。
- `tests/`、`scripts/`、`evidence/` · 自动化测试、重放与浏览器采集、可审阅运行产物。
