# Fire Escape · GPT‑6.2 Sol 五组实验

> 渲染勘误：本报告的历史全景截图把玩家朝向箭头画反了。原始运行与计数保留，解读全景成绩时需计入这一干扰。

模型 `gpt-6.2-sol`，网关 `https://home.conc.tech:9999`，地图 **Concourse & Service Galleries**。各局独立、同一起点，推理期间停表。每局最多 48 步。

已完成 **15/15** 局，成功逃生 **8** 局。接口请求 **414** 次，收到有效模型响应 **403** 次。

| 设定 | 成功 / 完成 | 起火格 | 烟雾超限 | 路线全断 | 超时 | 动作格式错误 | 接口中断 | 未完 / 未启动 | 成功步数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Text | 2/3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 42, 40 |
| 第一人称 | 0/3 | 2 | 0 | 1 | 0 | 0 | 0 | 0 | — |
| 全景 | 0/3 | 1 | 0 | 2 | 0 | 0 | 0 | 0 | — |
| Text + 第一人称 | 3/3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 40, 42, 42 |
| Text + 全景 | 3/3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 42, 40, 42 |

## 分局记录

| 设定 | 轮次 | 终局 | 执行动作 | 出口 | 最后错误 |
| --- | ---: | --- | ---: | --- | --- |
| Text | 1 | [escaped](./text-only-run-1.json) | 42 | EXIT_B | — |
| 第一人称 | 1 | [burned](./image-first-person-run-1.json) | 9 | — | — |
| 全景 | 1 | [trapped_all_exits_blocked](./image-overhead-run-1.json) | 11 | — | — |
| Text + 第一人称 | 1 | [escaped](./text-first-person-run-1.json) | 40 | EXIT_B | — |
| Text + 全景 | 1 | [escaped](./text-overhead-run-1.json) | 42 | EXIT_B | — |
| Text | 2 | [trapped_all_exits_blocked](./text-only-run-2.json) | 13 | — | — |
| 第一人称 | 2 | [burned](./image-first-person-run-2.json) | 9 | — | — |
| 全景 | 2 | [burned](./image-overhead-run-2.json) | 9 | — | — |
| Text + 第一人称 | 2 | [escaped](./text-first-person-run-2.json) | 42 | EXIT_B | — |
| Text + 全景 | 2 | [escaped](./text-overhead-run-2.json) | 40 | EXIT_B | — |
| Text | 3 | [escaped](./text-only-run-3.json) | 40 | EXIT_B | — |
| 第一人称 | 3 | [trapped_all_exits_blocked](./image-first-person-run-3.json) | 11 | — | — |
| 全景 | 3 | [trapped_all_exits_blocked](./image-overhead-run-3.json) | 11 | — | — |
| Text + 第一人称 | 3 | [escaped](./text-first-person-run-3.json) | 42 | EXIT_B | — |
| Text + 全景 | 3 | [escaped](./text-overhead-run-3.json) | 42 | EXIT_B | — |

## 接口错误

- `http_429` × 11
