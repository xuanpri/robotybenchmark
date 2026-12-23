# 逐关结果

共 20 个交互关卡，160 次 Oracle 成功回放，6,280 条可达提交分支。按完整结构化全观测及分支结果在各关内去重，共 112 种行为记录。
其中 18 个关卡建立了完整的 headless 对照证书，7 对通过渲染协议（14 个成员）。新关卡全部属于开发集。

下表的资格对应每关选出的对照成员。Oracle 列为每关八个登记种子实际回放的成功次数。研究者可以在 Gallery 中切换到同关的其他种子，成员标签随之更新。

| 场景 | 难度 | 演化机制 | 决策 | 可交互 | Oracle | Headless | Visual | 图版 / 回放 | 未通过项 |
|---|---|---|---|---|---|---|---|---|---|
| Oven Timing | L1 | 热传导与上色 | 在金黄窗口取出烤盘 | 是 | 8/8 | ✓ | ✓ | [PNG](evidence/levels/oven-1/figure.png) · [WebM](evidence/levels/oven-1/oracle.webm) | 通过当前协议 |
| Oven Timing | L2 | 热传导与上色 | 比较两盘受热，先取达到目标的一盘 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/oven-2/figure.png) · [WebM](evidence/levels/oven-2/oracle.webm) | 两段可见历史的像素差异不足 |
| Conveyor Sorting | L1 | 匀速运输与分流 | 在目标件通过分流点时拨杆 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/conveyor-1/figure.png) · [WebM](evidence/levels/conveyor-1/oracle.webm) | 部分时刻缺少单个目标的充分像素 |
| Conveyor Sorting | L2 | 匀速运输与分流 | 考虑第二件到达的先后，选择空闲支线 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/conveyor-2/figure.png) · [WebM](evidence/levels/conveyor-2/oracle.webm) | 部分时刻缺少单个目标的充分像素 |
| Train Transfer | L1 | 减速、停车与发车 | 提前走到站台，在停车期间登车 | 是 | 8/8 | ✓ | ✓ | [PNG](evidence/levels/train-1/figure.png) · [WebM](evidence/levels/train-1/oracle.webm) | 通过当前协议 |
| Train Transfer | L2 | 减速、停车与发车 | 观察支线列车与道岔节拍，选择接驳站台 | 是 | 8/8 | ✓ | ✓ | [PNG](evidence/levels/train-2/figure.png) · [WebM](evidence/levels/train-2/oracle.webm) | 通过当前协议 |
| Tidal Dock | L1 | 潮位与浮桥纵摇 | 在桥面齐平时走上浮桥 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/dock-1/figure.png) · [WebM](evidence/levels/dock-1/oracle.webm) | 受限视角看得到目标；末观测或后续受限画面不同；等待期间受限画面发生变化 |
| Tidal Dock | L2 | 潮位与浮桥纵摇 | 同时预测潮位和桥面倾角，选择齐平的一端 | 是 | 8/8 | ✓ | ✓ | [PNG](evidence/levels/dock-2/figure.png) · [WebM](evidence/levels/dock-2/oracle.webm) | 通过当前协议 |
| Rotary Assembly | L1 | 相位同步与分度 | 在工件进入压装位前启动压头 | 是 | 8/8 | ✓ | ✓ | [PNG](evidence/levels/rotary-1/figure.png) · [WebM](evidence/levels/rotary-1/oracle.webm) | 通过当前协议 |
| Rotary Assembly | L2 | 相位同步与分度 | 根据夹具转角和第二主轴的位置选择压头 | 是 | 8/8 | ✓ | ✓ | [PNG](evidence/levels/rotary-2/figure.png) · [WebM](evidence/levels/rotary-2/oracle.webm) | 通过当前协议 |
| Greenhouse Irrigation | L1 | 供水累积与蒸散 | 提前转动截止阀，使苗床含水量落入目标区间 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/green-1/figure.png) · [WebM](evidence/levels/green-1/oracle.webm) | 全视角目标总像素不足；部分时刻缺少单个目标的充分像素 |
| Greenhouse Irrigation | L2 | 供水累积与蒸散 | 两条支路蒸散速率不同，优先关闭适宜的阀门 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/green-2/figure.png) · [WebM](evidence/levels/green-2/oracle.webm) | 全视角目标总像素不足；部分时刻缺少单个目标的充分像素 |
| Ferris Wheel Boarding | L1 | 圆周运动与座舱身份 | 在橙色座舱到达登乘口时登乘 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/wheel-1/figure.png) · [WebM](evidence/levels/wheel-1/oracle.webm) | 受限视角看得到目标；末观测或后续受限画面不同；等待期间受限画面发生变化 |
| Ferris Wheel Boarding | L2 | 圆周运动与座舱身份 | 预测相邻蓝色座舱和检票闸节拍，选择入口 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/wheel-2/figure.png) · [WebM](evidence/levels/wheel-2/oracle.webm) | 受限视角看得到目标；末观测或后续受限画面不同；等待期间受限画面发生变化 |
| Cleaning Robot | L1 | 反射运动与扫掠接触 | 搬运推车时避开移动清洁机 | 是 | 8/8 | — | — | [PNG](evidence/levels/clean-1/figure.png) · [WebM](evidence/levels/clean-1/oracle.webm) | 存在共用成功策略 |
| Cleaning Robot | L2 | 反射运动与扫掠接触 | 两台清洁机交错运动，选择安全通道 | 是 | 8/8 | ✓ | ✓ | [PNG](evidence/levels/clean-2/figure.png) · [WebM](evidence/levels/clean-2/oracle.webm) | 通过当前协议 |
| Fire Escape | L1 | 图上传播与通风 | 根据初期火势及时选择可通行出口 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/fire-1/figure.png) · [WebM](evidence/levels/fire-1/oracle.webm) | 部分时刻缺少单个目标的充分像素；两段可见历史的像素差异不足 |
| Fire Escape | L2 | 图上传播与通风 | 跟踪风门打开后的烟雾传播，选择逃生路线 | 是 | 8/8 | — | — | [PNG](evidence/levels/fire-2/figure.png) · [WebM](evidence/levels/fire-2/oracle.webm) | 可见历史不足以确定成功操作 |
| Hidden Ball Dynamics | L1 | 碰撞、滚动与到达 | 根据来球速度把接收杯送到出口 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/ball-1/figure.png) · [WebM](evidence/levels/ball-1/oracle.webm) | 部分时刻缺少单个目标的充分像素 |
| Hidden Ball Dynamics | L2 | 碰撞、滚动与到达 | 预测两球碰撞后的速度及分岔，选择接收杯位置 | 是 | 8/8 | ✓ | — | [PNG](evidence/levels/ball-2/figure.png) · [WebM](evidence/levels/ball-2/oracle.webm) | 部分时刻缺少单个目标的充分像素 |

[完整分支、可行窗口与逐目标像素证据](evidence/levels/) · [基线结果](evidence/baselines.json) · [汇总 JSON](evidence/release.json)
