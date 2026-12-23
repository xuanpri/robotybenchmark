# 第二批 · Control Suite 视野外预测

打开 [离线回放](preview.html)，选择左栏任务。每条有 61 个双相机采样点，约 5 秒慢放，按仿真时间提问。第一人称使用绕柱弧行、抬高俯视、侧探返回、斜向推进和降低视点五种路线。全知相机从实验区上方拍摄，同步对照同时显示两台相机的独立渲染结果。答题暂停在第 33 帧（从 0 开始），继续播放可查看后续。

## 提取范围

从 [DeepMind Control Suite](https://github.com/google-deepmind/dm_control/tree/45eab8c8187dcc87cb460cceb336c6da6a363226/dm_control/suite) 直接加载十个 MJCF 模型和配套材质，使用 MuJoCo 原生步进和 RGB、分割渲染。上游许可见 [Apache 2.0](LICENSE-dm_control)。未安装上游训练框架。初始姿态、速度、零控制输入、观察者路线、遮挡物、提问和标签由本项目定义。原 benchmark 的策略、奖励与排行榜分数不适用于这些回放。

| 上游模型 | 观察对象 | 判断依据 |
|---|---|---|
| pendulum | 单摆末端 | 相对固定轴的高度 |
| acrobot | 第二连杆中点 | 相对肩轴的高度 |
| ball_in_cup | 系绳球 | 离地高度 |
| cartpole | 倒立摆中点 | 是否低于滑轨 |
| reacher | 机械臂指尖 | 沿 Y 轴的位移 |
| hopper | 单腿机器人的上段躯干 | 落地后的高度 |
| walker | 双足机器人躯干 | 失衡后的高度 |
| cheetah | 机械猎豹头部 | 腾跃后的高度 |
| humanoid | 人形机器人头部 | 倾倒时的高度 |
| fish | 鱼身中心 | 沿初始朝向的位移 |

十个模型采用圆柱、双层护栏、桥墩或设备柜。可对照[旧版回放](previous.html)。部分关节被上游约束为平面运动。各模型当前各取一条轨迹，不能据此推断跨场景泛化能力。遮挡物位置按目标轨迹布置，正式评测前需控制位置提示、阴影和可见连杆等线索，加入遮挡布局相同但答案相反的样本。回放内含真值与全知画面，不可直接提交给被测模型。

## 验证与重建

[checks.json](checks.json) 中 checks 每项为第一人称、全知视角下目标几何体的可见像素数。第 0、60 帧要求观察者能看到目标。第 30、33 帧要求目标在第一人称下不可见且全知视角可见。unblocked 是只在渲染列表中移除遮挡物后的第一人称像素数。两次检查之间目标位置必须变化。另将 61 帧的目标坐标逐一与无遮挡物的原模型轨迹对照。检查针对指定几何体，不代表整台机器人不可见。

在本目录用 Python 3.10、EGL 和相邻项目的 Playwright Chromium 重建。已有离线回放无需安装依赖。

```sh
sh fetch.sh
python3.10 -m venv .venv
.venv/bin/pip install -r requirements.txt
LP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1 .venv/bin/python generate.py --probe
LP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1 .venv/bin/python generate.py
.venv/bin/python build.py
node check.mjs
```

新增模型时，在 generate.py 里设置 CASES 和 QUESTIONS，配套更新 viewer.html 的提示。先跑 --probe 验证机位，再生成完整轨迹。media 中每张 WebP 横排两幅原生画面，左侧和右侧分别为 576 × 324。离线文件将帧内嵌，扩展时按批次打包。
