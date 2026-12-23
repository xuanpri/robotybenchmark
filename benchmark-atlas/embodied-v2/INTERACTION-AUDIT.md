# 具身交互审计

v1。以下统计取每关冻结的展示种子。移动数为策略可单独发出的移动动作，交互数为成功回放中的终结宏动作。决策数是 cutoff 起可选择继续等待或提交的回合数（含提交），不计之前的强制等待。空间列统计可选路线，不把选择阀门或托盘计作导航。[高层动作与成功判定](../src/tasks.js#L78) · [人物插值](../src/studio.js#L38)

|关卡|seed|展示轨迹（共同前缀：观察位瞬移到侧站）|移动|交互|决策|空间选项|镜头硬切|策略简化|证据|
|---|---:|---|---:|---:|---:|---|---:|---|---|
|oven-1|0|插值至炉前|0|1|7|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/oven-1/oracle.json)|
|oven-2|0|插值至炉前|0|1|2|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/oven-2/oracle.json)|
|conveyor-1|0|插值至分拣杆|0|1|11|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/conveyor-1/oracle.json)|
|conveyor-2|0|插值至分拣杆|0|1|11|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/conveyor-2/oracle.json)|
|train-1|0|两支均插值至同一站台点|0|1|16|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/train-1/oracle.json)|
|train-2|0|两支均插值至同一站台点|0|1|16|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/train-2/oracle.json)|
|dock-1|0|两支均插值至同一浮桥点|0|1|4|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/dock-1/oracle.json)|
|dock-2|0|两支均插值至同一浮桥点|0|1|2|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/dock-2/oracle.json)|
|rotary-1|0|插值至所选压头|0|1|9|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/rotary-1/oracle.json)|
|rotary-2|0|插值至所选压头|0|1|9|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/rotary-2/oracle.json)|
|green-1|0|插值至所选阀|0|1|6|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/green-1/oracle.json)|
|green-2|0|插值至所选阀|0|1|1|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/green-2/oracle.json)|
|wheel-1|0|两支均插值至同一入口|0|1|11|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/wheel-1/oracle.json)|
|wheel-2|0|两支均插值至同一入口|0|1|6|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/wheel-2/oracle.json)|
|clean-1|0|人物插值；推车图形独立沿通道移动|0|1|2|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/clean-1/oracle.json)|
|clean-2|0|人物插值；推车图形独立沿通道移动|0|1|5|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/clean-2/oracle.json)|
|fire-1|0|原生网格逃生动作逐步执行，人物显示原生路径|0|1|1|2 条原生路线|1|时间 + 二选一|[动作记录](../evidence/levels/fire-1/oracle.json)|
|fire-2|0|原生网格逃生动作逐步执行，人物显示原生路径|0|1|1|2 条原生路线|1|时间 + 二选一|[动作记录](../evidence/levels/fire-2/oracle.json)|
|ball-1|0|人物插值；杯位按提交进度插值|0|1|8|0 条独立导航路线|1|时间选择|[动作记录](../evidence/levels/ball-1/oracle.json)|
|ball-2|0|人物插值；杯位按提交进度插值|0|1|10|0 条独立导航路线|1|时间 + 二选一|[动作记录](../evidence/levels/ball-2/oracle.json)|

普通关卡人物位置不进入 runner 的状态或可执行性判断。清洁任务对选定条带计算整个穿越时段的占用；接球判定包含一个从固定原点出发的可达性公式。两者都没有可由策略预先搬运或定位的物体状态。火灾是例外，所选出口宏在原生模拟器中重放实际动作，包括朝向、步进和危险判定。[火灾路线](../src/tasks.js#L23) · [清洁与接球](../src/tasks.js#L96)

## v2 逐关执行统计

计数取展示 seed 0。移动计入具有实际位移的高层动作；交互计入选线／装备与最终执行，有搬运或登乘的动作可同时属于两列。决策数只计至少有两种合法命令的回合。空间选项数统计导致不同身体路线的互斥分支，同地点工具选择单列说明。相机硬切数排除研究者主动切换 Presentation。

|关卡|移动动作|选路或交互动作|决策回合|不同空间路线|身体路程（场景米）|相机硬切|决策结构|
|---|---:|---:|---:|---:|---:|---:|---|
|[oven-1](evidence/oven-1/trajectory.json)|3|2|8|1|3.17|0|固定流程后选时|
|[oven-2](evidence/oven-2/trajectory.json)|3|2|4|2|4.45|0|先选空间路线，再决定执行时刻|
|[conveyor-1](evidence/conveyor-1/trajectory.json)|2|2|12|1|2.09|0|固定流程后选时|
|[conveyor-2](evidence/conveyor-2/trajectory.json)|2|2|13|2|2.38|0|先选空间路线，再决定执行时刻|
|[train-1](evidence/train-1/trajectory.json)|3|2|17|1|5.13|0|固定流程后选时|
|[train-2](evidence/train-2/trajectory.json)|3|2|18|2|5.13|0|先选空间路线，再决定执行时刻|
|[dock-1](evidence/dock-1/trajectory.json)|3|2|4|1|3.23|0|固定流程后选时|
|[dock-2](evidence/dock-2/trajectory.json)|3|2|7|2|3.15|0|先选空间路线，再决定执行时刻|
|[rotary-1](evidence/rotary-1/trajectory.json)|1|2|10|1|0.49|0|固定流程后选时|
|[rotary-2](evidence/rotary-2/trajectory.json)|1|2|11|1|0.49|0|选压头，再选时|
|[green-1](evidence/green-1/trajectory.json)|3|2|7|1|1.62|0|固定流程后选时|
|[green-2](evidence/green-2/trajectory.json)|3|2|2|2|1.99|0|先选空间路线，再决定执行时刻|
|[wheel-1](evidence/wheel-1/trajectory.json)|3|2|12|1|3.85|0|固定流程后选时|
|[wheel-2](evidence/wheel-2/trajectory.json)|3|2|9|2|5.14|0|先选空间路线，再决定执行时刻|
|[clean-1](evidence/clean-1/trajectory.json)|3|2|6|1|6.67|0|固定流程后选时|
|[clean-2](evidence/clean-2/trajectory.json)|3|2|15|2|8.11|0|先选空间路线，再决定执行时刻|
|[fire-1](evidence/fire-1/trajectory.json)|1|2|7|2|5.24|0|先选空间路线，再决定执行时刻|
|[fire-2](evidence/fire-2/trajectory.json)|1|2|2|2|6.41|0|先选空间路线，再决定执行时刻|
|[ball-1](evidence/ball-1/trajectory.json)|3|2|7|1|9.99|0|固定流程后选时|
|[ball-2](evidence/ball-2/trajectory.json)|3|2|10|2|9.99|0|先选空间路线，再决定执行时刻|
