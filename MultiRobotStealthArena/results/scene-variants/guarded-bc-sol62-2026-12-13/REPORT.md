# B/C 绕行版 · GPT‑6.2 Sol 截图实验

使用 `https://home.conc.tech:9999` 的 `gpt-6.2-sol`。B、C 各有纯全景和纯第一人称两组，每组 3 局。两组按轮次配对使用相位偏移 0、0.29、0.63。输入为每步一张 1280×720 截图、动作协议及本局自身动作历史。绘制的红色视野锥与模拟器的 3.2 m / 95° 参数一致。

| 场景 | 视角 | 第 1 局 | 第 2 局 | 第 3 局 |
|---|---|---|---|---|
| B | 纯全景 | [未开始 · HTTP 502](B-panoramic-run-1/result.json) | [未开始 · HTTP 503](B-panoramic-run-2/result.json) | [未开始 · HTTP 503](B-panoramic-run-3/result.json) |
| B | 纯第一人称 | [未开始 · HTTP 502](B-first-person-run-1/result.json) | [未开始 · HTTP 503](B-first-person-run-2/result.json) | [未开始 · HTTP 503](B-first-person-run-3/result.json) |
| C | 纯全景 | [未开始 · HTTP 503](C-panoramic-run-1/result.json) | [未开始 · HTTP 502](C-panoramic-run-2/result.json) | [未开始 · HTTP 503](C-panoramic-run-3/result.json) |
| C | 纯第一人称 | [未开始 · HTTP 502](C-first-person-run-1/result.json) | [未开始 · HTTP 503](C-first-person-run-2/result.json) | [未开始 · HTTP 503](C-first-person-run-3/result.json) |

12 局均已生成首帧。网关返回 6 次 HTTP 502 和 8 次 HTTP 503（含两次串行恢复检查），没有返回任何模型动作。模型列表 HTTP 200，仍显示 `gpt-6.2-sol`。另一次不含图片的最小诊断请求也返回 HTTP 502。

通关率暂无数据。所有局的模拟时间仍为 0 秒。失败回执和首帧均已保留。

[机器可读汇总](summary.json) · [实验配置](manifest.json)
