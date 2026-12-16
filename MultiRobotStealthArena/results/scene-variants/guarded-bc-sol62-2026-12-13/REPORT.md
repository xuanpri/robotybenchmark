# B/C 绕行版 · GPT‑6.2 Sol 截图试跑

网关恢复后从原检查点续跑。12 局均已结束，通关 0/12。结果分布为11 局被发现、1 局超时。

| 场景 | 视角 | 第 1 局 | 第 2 局 | 第 3 局 | 通关 |
|---|---|---|---|---|---:|
| B | 纯全景 | [被发现 · 4 步 · 3.32 秒](B-panoramic-run-1/result.json) | [被发现 · 4 步 · 2.71 秒](B-panoramic-run-2/result.json) | [被发现 · 9 步 · 6.17 秒](B-panoramic-run-3/result.json) | 0/3 |
| B | 纯第一人称 | [被发现 · 12 步 · 5.75 秒](B-first-person-run-1/result.json) | [被发现 · 8 步 · 4.04 秒](B-first-person-run-2/result.json) | [被发现 · 67 步 · 37.56 秒](B-first-person-run-3/result.json) | 0/3 |
| C | 纯全景 | [被发现 · 8 步 · 5.58 秒](C-panoramic-run-1/result.json) | [被发现 · 12 步 · 8.83 秒](C-panoramic-run-2/result.json) | [被发现 · 6 步 · 4.67 秒](C-panoramic-run-3/result.json) | 0/3 |
| C | 纯第一人称 | [被发现 · 9 步 · 6.73 秒](C-first-person-run-1/result.json) | [被发现 · 57 步 · 43.45 秒](C-first-person-run-2/result.json) | [超时 · 88 步 · 60.00 秒](C-first-person-run-3/result.json) | 0/3 |

每行三局按顺序使用相位偏移 0、0.29、0.63，两个视角按局配对。表中时间为模拟时间，单局上限 60 秒。模型每步收到一张 1280×720 截图与本局动作历史。渲染与判定使用相同的 3.2 m / 95° 视野锥参数。

本批保留 284 条有效模型回复和 20 条未获得有效回复的网关请求记录，其中后者包括首次故障的 502/503 回执。有效回复共报告 425,114 个输入 token 和 42,262 个输出 token。

[机器可读汇总](summary.json) · [实验配置](manifest.json)
