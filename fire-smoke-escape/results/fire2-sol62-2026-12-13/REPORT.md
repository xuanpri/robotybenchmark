# Fire2 · GPT‑6.2 Sol 纯截图实验

> 渲染勘误：本报告的历史全景截图把玩家朝向箭头画反了。原始运行与计数保留，解读全景成绩时需计入这一干扰。

模型 `gpt-6.2-sol`，网关 `https://home.conc.tech:9999`，地图 **Fire2 · Service Corridor**。各局独立、同一起点，推理期间停表。每局最多 48 步。

已完成 **6/6** 局，成功逃生 **0** 局。接口请求 **57** 次，收到有效模型响应 **57** 次。

| 设定 | 成功 / 完成 | 起火格 | 烟雾超限 | 路线全断 | 超时 | 动作格式错误 | 接口中断 | 未完 / 未启动 | 成功步数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 第一人称 | 0/3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 全景 | 0/3 | 0 | 1 | 2 | 0 | 0 | 0 | 0 | — |

## 分局记录

| 设定 | 轮次 | 终局 | 执行动作 | 出口 | 最后错误 |
| --- | ---: | --- | ---: | --- | --- |
| 第一人称 | 1 | [burned](./image-first-person-run-1.json) | 6 | — | — |
| 全景 | 1 | [trapped_all_exits_blocked](./image-overhead-run-1.json) | 12 | — | — |
| 第一人称 | 2 | [burned](./image-first-person-run-2.json) | 6 | — | — |
| 全景 | 2 | [smoke_over_limit](./image-overhead-run-2.json) | 11 | — | — |
| 第一人称 | 3 | [burned](./image-first-person-run-3.json) | 10 | — | — |
| 全景 | 3 | [trapped_all_exits_blocked](./image-overhead-run-3.json) | 12 | — | — |
