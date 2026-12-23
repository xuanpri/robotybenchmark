# 第三批 · Ravens 桌面操作

[离线回放](preview.html) 支持第一人称、全知视角、同步对照。每条仿真 0.5 秒，按约 5 秒慢放，0.2 秒处暂停。每个样例可单独跳转、判断和复核。

从 [Google Research Ravens](https://github.com/google-research/ravens/tree/4752ffab487ebd387781ad7890aa540ae2780970/ravens/tasks) 的 15 个注册项中选用 6 个任务类。原项目采用 [Apache 2.0](LICENSE-ravens)。generate.py 直接调用上游任务 reset、Environment.add_object、Environment.render_camera 以及 PyBullet DIRECT。保留物体几何、碰撞、材质和绳结约束。省略机械臂抓取阶段，把随机布局改为固定起点，设置释放姿态和速度，用 PyBullet 几何体搭建交错箱垛、圆筒、矮货架、工装立柱、线轴与双层货箱。每个任务分别采用弧线绕行、高位俯身、侧探返回、斜向推进、反向绕行或升降观察。可对照[旧版回放](previous.html)。按物体运动定义新的二选一问题，不使用原始机器人操作成功率。

| 上游任务 | 预测事件 |
|---|---|
| stack-block-pyramid | 顶层红块横移超过一个边长 |
| towers-of-hanoi | 释放的小盘中心低于中杆顶端 |
| place-red-in-green | 红块与绿碗的瞬时接触 |
| block-insertion | 旋转下落的 L 形块中心低于 3 厘米 |
| manipulating-rope | 原本最高的白色绳端横移超过 7 厘米 |
| align-box-corner | 箱体顶面翻过 90 度 |

[检查记录](checks.json) 的 checks 按帧号列出第一人称、全知视角的目标像素数。第 21、24 帧额外记录同一相机移开遮挡物后的可见像素数。生成器要求这两帧在遮挡时目标像素为零，全知和移开遮挡物后大于零，且两帧间目标位置改变。第 0 和 60 帧验证目标可见。正式评测需隔离答案与全知视图，并增加不同初态和答案相反的同场景轨迹。本批是六个任务模板，共用一个桌面布景。

## 重建

使用 Python 3.10，浏览器测试使用上层项目的 Playwright。

```sh
sh fetch.sh
python3.10 -m venv .venv
.venv/bin/pip install -r requirements.txt
OPENBLAS_NUM_THREADS=1 .venv/bin/python generate.py --probe
OPENBLAS_NUM_THREADS=1 .venv/bin/python generate.py
.venv/bin/python build.py
node check.mjs
```
