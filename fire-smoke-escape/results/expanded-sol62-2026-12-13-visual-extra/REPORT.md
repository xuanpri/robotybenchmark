# Fire Escape · GPT‑6.2 Sol 纯视觉追加实验

> 渲染勘误：本报告的历史全景截图把玩家朝向箭头画反了。原始运行与计数保留，解读全景成绩时需计入这一干扰。

模型 `gpt-6.2-sol`，网关 `https://home.conc.tech:9999`，地图 **Concourse & Service Galleries**。各局独立、同一起点，推理期间停表。每局最多 48 步。

已完成 **10/10** 局，成功逃生 **0** 局。接口请求 **97** 次，收到有效模型响应 **97** 次。

| 设定 | 成功 / 完成 | 起火格 | 烟雾超限 | 路线全断 | 超时 | 动作格式错误 | 接口中断 | 未完 / 未启动 | 成功步数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 第一人称 | 0/5 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | — |
| 全景 | 0/5 | 1 | 0 | 4 | 0 | 0 | 0 | 0 | — |

## 与原实验合并

| 设定 | 原有成功 / 完成 | 新增成功 / 完成 | 合计成功 / 完成 |
| --- | ---: | ---: | ---: |
| 第一人称 | 0/3 | 0/5 | 0/8 |
| 全景 | 0/3 | 0/5 | 0/8 |

[原实验报告](../expanded-sol62-2026-12-13/REPORT.md)

## 分局记录

| 设定 | 轮次 | 终局 | 执行动作 | 出口 | 最后错误 |
| --- | ---: | --- | ---: | --- | --- |
| 第一人称 | 4 | [burned](./image-first-person-run-4.json) | 9 | — | — |
| 全景 | 4 | [trapped_all_exits_blocked](./image-overhead-run-4.json) | 11 | — | — |
| 第一人称 | 5 | [burned](./image-first-person-run-5.json) | 9 | — | — |
| 全景 | 5 | [trapped_all_exits_blocked](./image-overhead-run-5.json) | 11 | — | — |
| 第一人称 | 6 | [burned](./image-first-person-run-6.json) | 7 | — | — |
| 全景 | 6 | [trapped_all_exits_blocked](./image-overhead-run-6.json) | 11 | — | — |
| 第一人称 | 7 | [burned](./image-first-person-run-7.json) | 9 | — | — |
| 全景 | 7 | [trapped_all_exits_blocked](./image-overhead-run-7.json) | 11 | — | — |
| 第一人称 | 8 | [burned](./image-first-person-run-8.json) | 9 | — | — |
| 全景 | 8 | [burned](./image-overhead-run-8.json) | 10 | — | — |
