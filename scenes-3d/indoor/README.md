# 第四批 · MiniWorld 室内导航

[打开离线回放](preview.html)。6 个环境各 61 帧，时长 6 秒，3.3 秒时暂停提问。第一人称、全知俯视和同步对照共用一个时间轴。俯视图的红色三角表示观察者。

克隆 [Farama MiniWorld](https://github.com/Farama-Foundation/Miniworld/tree/c660156dd73994e55ad81a4e2925582399446aba/miniworld/envs)，使用其原生 render_obs 与 render_top_view。保留各环境的房间轮廓、门洞和墙体。地板和墙面在原素材库中重新选材，部分地图布置了库中的办公桌、座椅和桶。原版普通物体没有自主运动。本批适配在 motion() 中按仿真时间更新位置，observer() 控制预设观察路线。两台相机各自渲染同一状态。没有训练导航策略，也没有进行刚体动力学求解。上游采用 [Apache 2.0](LICENSE-miniworld)。

| 地图 | 视线遮挡 | 预测目标 |
|---|---|---|
| FourRooms | 原门洞侧墙 | 红箱是否折返 |
| ThreeRooms | 原小房间隔墙 | 球心到墙的距离 |
| TMaze | 原丁字转角 | 支路里的红箱是否掉头 |
| YMaze | 原斜墙 | 红箱是否到达折返点 |
| MazeS2 | 原砖墙内角 | 红箱是否穿过下一房间入口 |
| OneRoom | 在原房间中布置的上游办公桌椅 | 蓝球是否越过中线 |

[遮挡归因](visibility.json) 按帧记录渲染目标与隐藏目标后的差异像素数。前 3 项依次为第一人称、俯视、原机位只渲染目标。第 30、33 帧的第 4 项保留原静态建筑、移除其他活动物体与家具。前五张地图在此条件下仍为 0，办公室中恢复为 832。第 0、60 帧验证目标可见，逐帧按原墙线段检查相机与目标半径。此验证只覆盖采样时刻。[问题与答案记录](checks.json) 供复核。离线页包含答案与俯视图，不能整体作为盲测输入。

## 重建

使用 Python 3.10、Mesa EGL、GLU 和上层项目的 Playwright。系统缺少 GLU 时，可在 libs 中运行 apt-get download libglu1-mesa libopengl0 后将两个 deb 分别用 dpkg-deb -x 解包至 libs。env.sh 已包含该目录的动态库路径。

```sh
sh fetch.sh
python3.10 -m venv .venv
.venv/bin/pip install -r requirements.txt
. ./env.sh
.venv/bin/python generate.py --probe
.venv/bin/python generate.py
.venv/bin/python build.py
node check.mjs
```
