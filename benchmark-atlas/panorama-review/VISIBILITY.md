# 单全景逐关检查

在每关种子 0 的 Oracle 展示轨迹上，以 4 Hz 从初始帧测至终局，含转身、选路、等待和执行。每个时刻只从一个固定光心渲染 Full。下表链接打开本关最弱时刻。

在 512 × 320 图像中对真实任务目标单独替换材质，计单通道差超过 10 的像素。沿用旧版的筛查下限（合计 32、单目标 12）。表列各目标跨整段回放的最低值，各列的最低值可以发生在不同时刻。火灾出口的烟雾为零时，单独检查对应出口框和标志；原始记录保留烟雾零值和出口像素两个字段。

|关卡|帧数|检查目标（依次）|各目标最低像素|低于下限帧|
|---|---:|---|---|---:|
|[oven-1](../gallery-panorama-review.html#oven-1@15)|61|左烤盘面包|637|0|
|[oven-2](../gallery-panorama-review.html#oven-2@10)|41|左烤盘面包 / 右烤盘面包|810 / 440|0|
|[conveyor-1](../gallery-panorama-review.html#conveyor-1@10.5)|73|橙带包裹|1714|0|
|[conveyor-2](../gallery-panorama-review.html#conveyor-2@0)|73|橙带包裹 / 蓝带包裹|1714 / 847|0|
|[train-1](../gallery-panorama-review.html#train-1@15.25)|101|列车车身|1311|0|
|[train-2](../gallery-panorama-review.html#train-2@10.25)|101|列车车身 / 道岔指示杆|1311 / 71|0|
|[dock-1](../gallery-panorama-review.html#dock-1@11)|45|浮桥桥面|4785|0|
|[dock-2](../gallery-panorama-review.html#dock-2@11.25)|53|浮桥桥面|3244|0|
|[rotary-1](../gallery-panorama-review.html#rotary-1@1.5)|65|标记工件|120|0|
|[rotary-2](../gallery-panorama-review.html#rotary-2@6.25)|65|标记工件 / 第二主轴标记|86 / 165|0|
|[green-1](../gallery-panorama-review.html#green-1@13.5)|57|一号表针|81|0|
|[green-2](../gallery-panorama-review.html#green-2@3.75)|33|一号表针 / 二号表针|84 / 80|0|
|[wheel-1](../gallery-panorama-review.html#wheel-1@18.75)|77|橙色座舱|792|0|
|[wheel-2](../gallery-panorama-review.html#wheel-2@1.75)|61|橙色座舱 / 蓝色座舱 / 检票转闸|832 / 672 / 198|0|
|[clean-1](../gallery-panorama-review.html#clean-1@0)|57|第一台清洁机|509|0|
|[clean-2](../gallery-panorama-review.html#clean-2@6.75)|89|第一台清洁机 / 第二台清洁机|509 / 166|0|
|[fire-1](../gallery-panorama-review.html#fire-1@3)|65|燃烧区域 / 出口 A 烟雾 / 出口 B 烟雾|949 / 167 / 539|0|
|[fire-2](../gallery-panorama-review.html#fire-2@0)|53|燃烧区域 / 出口 A 烟雾 / 出口 B 烟雾|1167 / 656 / 743|0|
|[ball-1](../gallery-panorama-review.html#ball-1@6.75)|61|橙球|137|0|
|[ball-2](../gallery-panorama-review.html#ball-2@6.5)|69|橙球 / 蓝球|100 / 66|0|

共 1300 帧，低于下限 0 帧。这个检查覆盖展示轨迹。跨种子、其他行动路线、运动方向或细小色差能否被人或模型读出，需分别验证。

[逐帧计数](visibility.json) · [20 个提交时刻的画面](decision-frames.jpg) · [批注与后续造景](README.md)
