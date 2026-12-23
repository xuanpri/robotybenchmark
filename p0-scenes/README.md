# 有限视角场景 · P0

用浏览器直接打开 [preview.html](preview.html)，默认使用有限视角。可随时切换到全知视角查看同一步的完整地图，青框标出玩家视野，切换保留进度和答题结果。全知视角供复核使用，会显示屏外事件。选择场景和样例，播放到提问处。回答后继续播放，观察返回视野后的状态。三项均为固定动作轨迹，每项两个提问，验证离屏演化和判分链路。尚未做模型评测、规则归纳训练或随机实例扩展。

| 上游环境 | 适配方式 | 实测结果 |
|---|---|---|
| [JaxMARL OvercookedV2](https://github.com/bold-lab-ai/JaxMARL) | 自定义厨房，锅内已有两份洋葱，玩家放入第三份，向右下取盘，队友静止。调用 step_env。 | 放入当步记作第 1 步，计时已减至 19。第 19 步未熟，第 20 步熟，随后返回。 |
| [Pommerman](https://github.com/MultiAgentLearning/playground) | 单玩家固定地图，预置两枚相距两格的炸弹，倒计时 5 和 10。调用 ForwardModel.step。 | 第 5 步第一枚强度为 3 时引爆第二枚并毁墙，强度为 2 时墙仍在。 |
| [Crafter](https://github.com/danijar/crafter) | 固定草地和树，提供一株树苗，关闭随机生物补充。实际执行种植、移动、采集、等待、返回。 | 种下记作第 0 步。横向距离 5 格，超出视野半宽 4，仍在更新范围内。第 300 步未熟，第 301 步成熟。 |

厨房调用 JaxMARL 的 OvercookedV2Visualizer._render_state，裁出玩家周围 3×3 格（288×288）。三角形厨师是该版本的原生造型。Pommerman 使用 PommeViewer.render_board 和 ResourceManager 原版贴图绘制完整棋盘，对照迷雾观测核验后截取 5×5 格（400×400）。原图只显示引信进度，题面另给初始强度。农场保留原生 RGB，用独立的 LocalView 展示 24×24 全图，青框对应 9×7 地图区，不含背包栏。等待期间每步执行，仅省略第 9 至 297 步的回放帧。回放和 traces.json 均包含判分真值，不能直接作为模型输入。正式评测应排除 full、box 和判分字段，只发送提问时及之前的 image、动作、时间步及题面已知条件。

## 重新生成

在本目录使用 Python 3.10 和 CPU，Pommerman 离屏渲染需要 EGL 和 OpenGL（可用 Mesa 软件渲染）。上游克隆位于 upstream，保留各自许可证和 Git 历史，由 fetch.sh 固定版本，不纳入父仓库。适配集中在 run.py，绕过无关环境的自动注册。

```sh
sh fetch.sh
python3.10 -m venv .venv
.venv/bin/pip install -r requirements.lock
.venv/bin/python run.py
```

脚本校验可见性、事件边界和连锁对照，生成 traces.json 与 preview.html。已安装相邻 hidden-object-dynamics 的 Playwright 和 Chromium 时，可运行 `node check.mjs` 检查六次答题及揭晓流程。本机若缺少浏览器共享库，可设置 `LD_LIBRARY_PATH=/tmp/hod-libs/usr/lib/x86_64-linux-gnu`。
