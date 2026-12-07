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

[World B](configs/world-b.json) 使用 6 s 观测窗和 10 s 液压门周期，门的四段时长为 1.5 / 2 / 1.5 / 5 s，初始相位偏移 2 s。保留指定表格中的 6 / 10 s 对照组，周期组合每 30 s 重复。World A 按整秒基准互质，World B 的周期最大公约数为 2 s。测试逐毫秒确认两组都能在 45 s 内通过透明窗观察到四类阶段边沿，边沿前后都至少有一个透明 tick。这验证了这两组的透明窗口覆盖，完整模型可辨识性仍需在未来的 Agent 实验中单独验证。

已知条件公开两个周期及其各区间、相位和任务规则。未知条件公开窗与门的周期性规则、80% 通过阈值、7 s 到 D、10 s 到 E 和 45 s 时限，具体时序依靠观察。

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
| [B 成功回放](evidence/world-b-success.replay.json) · [B 超时回放](evidence/world-b-timeout.replay.json) | World B 运行轨迹 |

## 目录

- `configs/` · 两组独立 JSON 参数。
- `src/core/` · 路线基准、解析动力学、时钟、事件、日志与重放。
- `src/rendering/` · 程序化设施、第一人称和轨道相机、截帧、光效。渲染后处理使用 Three.js [EffectComposer](https://threejs.org/docs/pages/EffectComposer.html)。
- `src/interface/` · Agent 接口与合法观测投影。
- `src/ui/` · 网页入口、控制台与日志面板。
- `tests/`、`scripts/`、`evidence/` · 自动化测试、重放与浏览器采集、可审阅运行产物。
