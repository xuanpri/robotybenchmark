# 04 双锅同步出餐 · 三维造景 v3

[新版厨房 Gallery](gallery.html) · [同刻双视角图版](evidence/dual-view-plates.pdf) · [跨任务美术审阅](../sets-v3/review.html) · [原厨房](../04/gallery.html)

双灶承担观察与取锅，独立通风架用于离火暂存，滑轨另一端为出餐盘。机器人从灶岛绕到备餐台侧面，沿两边工位之间通道行走。两锅从灶心到暂存位移动 1.64 m，联合装盘再移动 1.30 m。沿用原有热演化、冷却率、动作耗时和开发种子。L2 的先后选择与装盘时刻均通过 runner 执行。手动和 Oracle 回放共享同一双视角场景。

|关卡|Oracle|配对|逐关材料|
|---|---|---|---|
|04-L1|8/8|0、1，通过|[证书](evidence/04-L1/certificate.json) · [动作树](evidence/04-L1/branches.json) · [轮下探针](evidence/04-L1/footing.json) · [轨迹](evidence/04-L1/trajectory.json) · [MP4](evidence/04-L1/dual-view.mp4)|
|04-L2|8/8|0、1，通过|[证书](evidence/04-L2/certificate.json) · [动作树](evidence/04-L2/branches.json) · [轮下探针](evidence/04-L2/footing.json) · [轨迹](evidence/04-L2/trajectory.json) · [MP4](evidence/04-L2/dual-view.mp4)|

[受控动作回归](kernel-tests.log) · [配对、图像历史和浏览器操作日志](release-check.log) · [录像解码日志](media.log)

在本目录使用仓库现有依赖复现：

```sh
node --import ../../../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs headless.mjs
node --import ../../../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs test.mjs
node build.mjs
node validate.mjs
FFMPEG=/path/to/ffmpeg python3 publish.py
```
