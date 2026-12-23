# 多模态能力测试场景

- [Out of View · 交互三维任务图集](benchmark-atlas/gallery.html) · [同步双视角论文图版](benchmark-atlas/embodied-v2/evidence/dual-view-task-plates.pdf) · [逐关验证](benchmark-atlas/embodied-v2/VALIDATION.md) · [截图与回放](benchmark-atlas/embodied-v2/report.html) · [原版结果](benchmark-atlas/RESULTS.md)
- [Multi-Robot Stealth Arena](MultiRobotStealthArena/README.md) · 多机器人潜行环境与导航研究。
- [Temporal Gate](temporal-gate/README.md) · 时序门环境，用于测试连续动力学规律归纳和视野外推断。
- [Fire Escape with Smoke Signal & Floorplan](fire-smoke-escape/README.md) · 火灾疏散环境，用于测试从烟雾时序归纳起火房间和蔓延速率，以及预测视野外的卡口封闭时间。
- [Hidden Object Dynamics](hidden-object-dynamics/README.md) · 物体运动与碰撞，观察小球在遮挡轨道中的反弹和分流（渲染预览）。

进入对应的项目目录后，运行 `npm ci` 安装依赖，再运行 `npm run dev` 启动环境。

- [有限视角 P0](p0-scenes/README.md) · 基于 OvercookedV2、Pommerman、Crafter 的离屏演化验证与离线回放。

- [视野之外 · 三维场景回放](scenes-3d/README.md) · 东京电车、地牢铁闸、飞船货舱，支持第一人称和全知视角。

- [Control Suite 第二批](scenes-3d/control-suite/README.md) · 从 10 个上游物理模型提取的视野外预测任务，附双视角同步回放。

- [Ravens 第三批](scenes-3d/ravens/README.md) · 桌面积木、圆盘、容器、软绳和箱体动力学。

- [MiniWorld 第四批](scenes-3d/indoor/README.md) · 6 个室内门洞、墙角和家具遮挡任务。

- [三时刻轨迹预测](scenes-3d/forecast/preview.html) · 三张大场景、九组条件，支持连续标点、误差评分和全知回放。
