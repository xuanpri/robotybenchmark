# Scene D · 双机器人双门试跑

保留两台独立巡逻机器人，每台覆盖一道必经门。两道门均宽 2.8 米，门间是一块开阔区域。玩家需要在中间向南横移，到达第二道门。出生点和中间观察点距离最近的机器人路线均至少 3.65 米，超过 3.20 米视野距离。

离线 Oracle 在三个配对初始相位均通关，模拟耗时 10.95–12.95 秒。无机器人地图算出的固定路线，在有真实巡逻的三组相位下均被发现。

[场景平面图](../guarded-simple-d-v1/layout.svg) · [离线验证](../guarded-simple-d-v1/D/validation.json)

## GPT‑6.2 Sol 试跑

纯全景与纯第一人称各使用相位偏移 0、0.29、0.63，协议与 B/C 相同。表中是模拟时间，门线数表示曾跨过的巡逻门中线数量。

| 视角 | 第 1 局 | 第 2 局 | 第 3 局 | 通关 |
|---|---|---|---|---:|
| 纯全景 | [被发现 · 8 步 · 3.81 秒 · 门线 1/2](D-panoramic-run-1/result.json) | [被发现 · 2 步 · 1.59 秒 · 门线 0/2](D-panoramic-run-2/result.json) | [被发现 · 2 步 · 0.96 秒 · 门线 0/2](D-panoramic-run-3/result.json) | 0/3 |
| 纯第一人称 | [被发现 · 42 步 · 23.04 秒 · 门线 0/2](D-first-person-run-1/result.json) | [被发现 · 2 步 · 1.59 秒 · 门线 0/2](D-first-person-run-2/result.json) | [被发现 · 16 步 · 10.81 秒 · 门线 0/2](D-first-person-run-3/result.json) | 0/3 |

已记录 6 局。6 局被发现。

[实验配置](manifest.json) · [机器可读结果](summary.json)
