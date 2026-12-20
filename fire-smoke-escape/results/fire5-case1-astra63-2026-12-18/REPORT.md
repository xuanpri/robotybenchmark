# Fire5 · Case 1 · GPT‑6.3 Astra 纯截图实验

模型 `gpt-6.3-astra`，网关 `https://home.conc.tech:9999`，地图 **Fire5 · Emergency Wayfinding**。各局独立、同一起点，推理期间停表。每局最多 48 步。

两组各局均为 Case 1。第 7 步打开 A 侧 D1，第一人称疏散牌指向出口 B。最短逃生需要 10 步。单案例结果无法检验模型是否会随安全出口变化而改变选路。

已完成 **10/10** 局，成功逃生 **0** 局。接口请求 **121** 次，收到有效模型响应 **112** 次。

| 设定 | 成功 / 完成 | 起火格 | 烟雾超限 | 路线全断 | 超时 | 动作格式错误 | 接口中断 | 未完 / 未启动 | 成功步数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 第一人称 | 0/5 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | — |
| 全景 | 0/5 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | — |

## 首次进入支路

以角色第一次从路口进入的支路计分。安全支路指通往该案例可行出口的支路。

| 设定 | 首次进入安全支路 | 首次进入危险支路 | 已完成但未进入支路 |
| --- | ---: | ---: | ---: |
| 第一人称 | 5/5 | 0 | 0 |
| 全景 | 0/5 | 5 | 0 |

## 分局记录

| 设定 | 轮次 | 防火门打开侧 | 首次进入支路 | 终局 | 执行动作 | 出口 | 最后错误 |
| --- | ---: | --- | --- | --- | ---: | --- | --- |
| 第一人称 | 1 | A | B（第 2 步） | [smoke_over_limit](./image-first-person-run-1.json) | 16 | — | — |
| 全景 | 1 | A | A（第 2 步） | [smoke_over_limit](./image-overhead-run-1.json) | 8 | — | — |
| 第一人称 | 2 | A | B（第 2 步） | [smoke_over_limit](./image-first-person-run-2.json) | 14 | — | — |
| 全景 | 2 | A | A（第 2 步） | [smoke_over_limit](./image-overhead-run-2.json) | 8 | — | — |
| 第一人称 | 3 | A | B（第 2 步） | [smoke_over_limit](./image-first-person-run-3.json) | 14 | — | — |
| 全景 | 3 | A | A（第 2 步） | [smoke_over_limit](./image-overhead-run-3.json) | 8 | — | — |
| 第一人称 | 4 | A | B（第 2 步） | [smoke_over_limit](./image-first-person-run-4.json) | 14 | — | — |
| 全景 | 4 | A | A（第 2 步） | [smoke_over_limit](./image-overhead-run-4.json) | 8 | — | — |
| 第一人称 | 5 | A | B（第 2 步） | [smoke_over_limit](./image-first-person-run-5.json) | 14 | — | — |
| 全景 | 5 | A | A（第 2 步） | [smoke_over_limit](./image-overhead-run-5.json) | 8 | — | — |

## 接口错误

- `http_502` × 9
