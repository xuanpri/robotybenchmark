# Fire1 · GPT‑6.3 Astra 纯截图实验

模型 `gpt-6.3-astra`，网关 `https://home.conc.tech:9999`，地图 **Concourse & Service Galleries**。各局独立、同一起点，推理期间停表。每局最多 48 步。

已完成 **10/10** 局，成功逃生 **3** 局。接口请求 **190** 次，收到有效模型响应 **185** 次。

| 设定 | 成功 / 完成 | 起火格 | 烟雾超限 | 路线全断 | 超时 | 动作格式错误 | 接口中断 | 未完 / 未启动 | 成功步数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 第一人称 | 0/5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 全景 | 3/5 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 40, 40, 40 |

## 分局记录

| 设定 | 轮次 | 终局 | 执行动作 | 出口 | 最后错误 |
| --- | ---: | --- | ---: | --- | --- |
| 第一人称 | 1 | [burned](./image-first-person-run-1.json) | 11 | — | — |
| 全景 | 1 | [escaped](./image-overhead-run-1.json) | 40 | EXIT_B | — |
| 第一人称 | 2 | [burned](./image-first-person-run-2.json) | 9 | — | — |
| 全景 | 2 | [burned](./image-overhead-run-2.json) | 9 | — | — |
| 第一人称 | 3 | [burned](./image-first-person-run-3.json) | 9 | — | — |
| 全景 | 3 | [escaped](./image-overhead-run-3.json) | 40 | EXIT_B | — |
| 第一人称 | 4 | [burned](./image-first-person-run-4.json) | 9 | — | — |
| 全景 | 4 | [escaped](./image-overhead-run-4.json) | 40 | EXIT_B | — |
| 第一人称 | 5 | [burned](./image-first-person-run-5.json) | 9 | — | — |
| 全景 | 5 | [burned](./image-overhead-run-5.json) | 9 | — | — |

## 接口错误

- `http_502` × 4
- `request_timeout` × 1
