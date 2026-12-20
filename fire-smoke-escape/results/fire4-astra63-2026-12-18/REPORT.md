# Fire4 · GPT‑6.3 Astra 纯截图实验

模型 `gpt-6.3-astra`，网关 `https://home.conc.tech:9999`，地图 **Fire4 · Offset Junction**。各局独立、同一起点，推理期间停表。每局最多 48 步。

两组按相同顺序配对，起火侧依次为 B、A、B、A、B。两种起火布局的首帧第一人称截图完全相同，全景截图显示各自的烟雾分布。两条无火支路在各自布局中的最短逃生用步均为 8。

已完成 **10/10** 局，成功逃生 **5** 局。接口请求 **147** 次，收到有效模型响应 **145** 次。

| 设定 | 成功 / 完成 | 起火格 | 烟雾超限 | 路线全断 | 超时 | 动作格式错误 | 接口中断 | 未完 / 未启动 | 成功步数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 第一人称 | 0/5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 全景 | 5/5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8, 8, 8, 8, 8 |

## 首次进入支路

以角色第一次从路口进入的支路计分。安全支路指通往该案例可行出口的支路。

| 设定 | 首次进入安全支路 | 首次进入危险支路 | 已完成但未进入支路 |
| --- | ---: | ---: | ---: |
| 第一人称 | 3/5 | 2 | 0 |
| 全景 | 5/5 | 0 | 0 |

## 分局记录

| 设定 | 轮次 | 起火侧 | 首次进入支路 | 终局 | 执行动作 | 出口 | 最后错误 |
| --- | ---: | --- | --- | --- | ---: | --- | --- |
| 第一人称 | 1 | B | A（第 2 步） | [burned](./image-first-person-run-1.json) | 21 | — | — |
| 全景 | 1 | B | A（第 2 步） | [escaped](./image-overhead-run-1.json) | 8 | EXIT_A | — |
| 第一人称 | 2 | A | A（第 2 步） | [burned](./image-first-person-run-2.json) | 21 | — | — |
| 全景 | 2 | A | B（第 2 步） | [escaped](./image-overhead-run-2.json) | 8 | EXIT_B | — |
| 第一人称 | 3 | B | A（第 2 步） | [burned](./image-first-person-run-3.json) | 21 | — | — |
| 全景 | 3 | B | A（第 2 步） | [escaped](./image-overhead-run-3.json) | 8 | EXIT_A | — |
| 第一人称 | 4 | A | A（第 2 步） | [burned](./image-first-person-run-4.json) | 21 | — | — |
| 全景 | 4 | A | B（第 2 步） | [escaped](./image-overhead-run-4.json) | 8 | EXIT_B | — |
| 第一人称 | 5 | B | A（第 2 步） | [burned](./image-first-person-run-5.json) | 21 | — | — |
| 全景 | 5 | B | A（第 2 步） | [escaped](./image-overhead-run-5.json) | 8 | EXIT_A | — |

## 接口错误

- `http_502` × 2
