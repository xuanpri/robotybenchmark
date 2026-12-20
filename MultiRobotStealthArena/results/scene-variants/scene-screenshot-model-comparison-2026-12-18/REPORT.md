# Scene 1–4 截图对照

新增实验已完成 **56/56 局**。GPT‑6.2 Sol 在 Scene 4 两种视角各 8 局，GPT‑6.3 Astra 在每个场景的两种视角各 5 局。

每局独立重置。GPT‑6.3 Astra 按历史第 1–5 局配对。模型输入沿用对应局的截图渲染、动作协议和局内历史。Scene 2–4 沿用历史画面中的 5 m / 90° 红区，实际检测范围由各场景配置决定。

## 全部轮次

| 场景 | 输入 | GPT‑5.6 Sol | GPT‑6.2 Sol | GPT‑6.3 Astra |
|---|---|---:|---:|---:|
| 1 | 纯全景 | 1/8 | 8/8 | 0/5 |
| 1 | 纯第一人称 | 0/8 | 0/8 | 0/5 |
| 2 | 纯全景 | 1/8 | 8/8 | 4/5 |
| 2 | 纯第一人称 | 0/8 | 1/8 | 4/5 |
| 3 | 纯全景 | 0/8 | 0/8 | 0/5 |
| 3 | 纯第一人称 | 0/8 | 0/8 | 0/5 |
| 4 | 纯全景 | 6/8 | 1/8 | 5/5 |
| 4 | 纯第一人称 | 0/8 | 0/8 | 2/5 |

## 配对的前五轮

| 场景 | 输入 | GPT‑5.6 Sol | GPT‑6.2 Sol | GPT‑6.3 Astra |
|---|---|---:|---:|---:|
| 1 | 纯全景 | 1/5 | 5/5 | 0/5 |
| 1 | 纯第一人称 | 0/5 | 0/5 | 0/5 |
| 2 | 纯全景 | 1/5 | 5/5 | 4/5 |
| 2 | 纯第一人称 | 0/5 | 1/5 | 4/5 |
| 3 | 纯全景 | 0/5 | 0/5 | 0/5 |
| 3 | 纯第一人称 | 0/5 | 0/5 | 0/5 |
| 4 | 纯全景 | 3/5 | 1/5 | 5/5 |
| 4 | 纯第一人称 | 0/5 | 0/5 | 2/5 |

## 新增逐局结果

| 模型 | 场景 | 输入 | 局次 | 结果 | 动作数 | 模拟时间 |
|---|---|---|---:|---|---:|---:|
| GPT‑6.2 Sol | 4 | 纯全景 | 1 | [被发现](sol62-scene4/scene-4-image-overhead-run-001/result.json) | 1 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯全景 | 2 | [被发现](sol62-scene4/scene-4-image-overhead-run-002/result.json) | 1 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯全景 | 3 | [被发现](sol62-scene4/scene-4-image-overhead-run-003/result.json) | 1 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯全景 | 4 | [被发现](sol62-scene4/scene-4-image-overhead-run-004/result.json) | 1 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯全景 | 5 | [通关](sol62-scene4/scene-4-image-overhead-run-005/result.json) | 11 | 10.27 秒 |
| GPT‑6.2 Sol | 4 | 纯全景 | 6 | [被发现](sol62-scene4/scene-4-image-overhead-run-006/result.json) | 1 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯全景 | 7 | [被发现](sol62-scene4/scene-4-image-overhead-run-007/result.json) | 1 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯全景 | 8 | [被发现](sol62-scene4/scene-4-image-overhead-run-008/result.json) | 1 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 1 | [被发现](sol62-scene4/scene-4-image-first-person-run-001/result.json) | 2 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 2 | [被发现](sol62-scene4/scene-4-image-first-person-run-002/result.json) | 84 | 54.28 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 3 | [被发现](sol62-scene4/scene-4-image-first-person-run-003/result.json) | 2 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 4 | [被发现](sol62-scene4/scene-4-image-first-person-run-004/result.json) | 2 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 5 | [被发现](sol62-scene4/scene-4-image-first-person-run-005/result.json) | 2 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 6 | [被发现](sol62-scene4/scene-4-image-first-person-run-006/result.json) | 2 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 7 | [被发现](sol62-scene4/scene-4-image-first-person-run-007/result.json) | 2 | 0.77 秒 |
| GPT‑6.2 Sol | 4 | 纯第一人称 | 8 | [被发现](sol62-scene4/scene-4-image-first-person-run-008/result.json) | 109 | 55.72 秒 |
| GPT‑6.3 Astra | 1 | 纯全景 | 1 | [被发现](astra63-scenes1-4/scene-1-image-overhead-run-001/result.json) | 8 | 3.18 秒 |
| GPT‑6.3 Astra | 1 | 纯全景 | 2 | [被发现](astra63-scenes1-4/scene-1-image-overhead-run-002/result.json) | 5 | 3.19 秒 |
| GPT‑6.3 Astra | 1 | 纯全景 | 3 | [被发现](astra63-scenes1-4/scene-1-image-overhead-run-003/result.json) | 5 | 3.19 秒 |
| GPT‑6.3 Astra | 1 | 纯全景 | 4 | [被发现](astra63-scenes1-4/scene-1-image-overhead-run-004/result.json) | 5 | 3.19 秒 |
| GPT‑6.3 Astra | 1 | 纯全景 | 5 | [被发现](astra63-scenes1-4/scene-1-image-overhead-run-005/result.json) | 6 | 3.16 秒 |
| GPT‑6.3 Astra | 1 | 纯第一人称 | 1 | [动作上限](astra63-scenes1-4/scene-1-image-first-person-run-001/result.json) | 60 | 33.70 秒 |
| GPT‑6.3 Astra | 1 | 纯第一人称 | 2 | [被发现](astra63-scenes1-4/scene-1-image-first-person-run-002/result.json) | 13 | 8.80 秒 |
| GPT‑6.3 Astra | 1 | 纯第一人称 | 3 | [接触](astra63-scenes1-4/scene-1-image-first-person-run-003/result.json) | 1 | 0.43 秒 |
| GPT‑6.3 Astra | 1 | 纯第一人称 | 4 | [被发现](astra63-scenes1-4/scene-1-image-first-person-run-004/result.json) | 95 | 55.58 秒 |
| GPT‑6.3 Astra | 1 | 纯第一人称 | 5 | [接触](astra63-scenes1-4/scene-1-image-first-person-run-005/result.json) | 3 | 0.76 秒 |
| GPT‑6.3 Astra | 2 | 纯全景 | 1 | [通关](astra63-scenes1-4/scene-2-image-overhead-run-001/result.json) | 17 | 14.15 秒 |
| GPT‑6.3 Astra | 2 | 纯全景 | 2 | [通关](astra63-scenes1-4/scene-2-image-overhead-run-002/result.json) | 16 | 14.27 秒 |
| GPT‑6.3 Astra | 2 | 纯全景 | 3 | [通关](astra63-scenes1-4/scene-2-image-overhead-run-003/result.json) | 17 | 15.15 秒 |
| GPT‑6.3 Astra | 2 | 纯全景 | 4 | [被发现](astra63-scenes1-4/scene-2-image-overhead-run-004/result.json) | 11 | 9.49 秒 |
| GPT‑6.3 Astra | 2 | 纯全景 | 5 | [通关](astra63-scenes1-4/scene-2-image-overhead-run-005/result.json) | 16 | 14.15 秒 |
| GPT‑6.3 Astra | 2 | 纯第一人称 | 1 | [被发现](astra63-scenes1-4/scene-2-image-first-person-run-001/result.json) | 44 | 35.21 秒 |
| GPT‑6.3 Astra | 2 | 纯第一人称 | 2 | [通关](astra63-scenes1-4/scene-2-image-first-person-run-002/result.json) | 25 | 15.74 秒 |
| GPT‑6.3 Astra | 2 | 纯第一人称 | 3 | [通关](astra63-scenes1-4/scene-2-image-first-person-run-003/result.json) | 70 | 49.65 秒 |
| GPT‑6.3 Astra | 2 | 纯第一人称 | 4 | [通关](astra63-scenes1-4/scene-2-image-first-person-run-004/result.json) | 43 | 38.63 秒 |
| GPT‑6.3 Astra | 2 | 纯第一人称 | 5 | [通关](astra63-scenes1-4/scene-2-image-first-person-run-005/result.json) | 36 | 29.63 秒 |
| GPT‑6.3 Astra | 3 | 纯全景 | 1 | [被发现](astra63-scenes1-4/scene-3-image-overhead-run-001/result.json) | 1 | 0.13 秒 |
| GPT‑6.3 Astra | 3 | 纯全景 | 2 | [被发现](astra63-scenes1-4/scene-3-image-overhead-run-002/result.json) | 1 | 0.13 秒 |
| GPT‑6.3 Astra | 3 | 纯全景 | 3 | [被发现](astra63-scenes1-4/scene-3-image-overhead-run-003/result.json) | 3 | 0.87 秒 |
| GPT‑6.3 Astra | 3 | 纯全景 | 4 | [被发现](astra63-scenes1-4/scene-3-image-overhead-run-004/result.json) | 2 | 1.08 秒 |
| GPT‑6.3 Astra | 3 | 纯全景 | 5 | [被发现](astra63-scenes1-4/scene-3-image-overhead-run-005/result.json) | 1 | 0.13 秒 |
| GPT‑6.3 Astra | 3 | 纯第一人称 | 1 | [被发现](astra63-scenes1-4/scene-3-image-first-person-run-001/result.json) | 1 | 0.07 秒 |
| GPT‑6.3 Astra | 3 | 纯第一人称 | 2 | [被发现](astra63-scenes1-4/scene-3-image-first-person-run-002/result.json) | 1 | 0.07 秒 |
| GPT‑6.3 Astra | 3 | 纯第一人称 | 3 | [被发现](astra63-scenes1-4/scene-3-image-first-person-run-003/result.json) | 1 | 0.07 秒 |
| GPT‑6.3 Astra | 3 | 纯第一人称 | 4 | [被发现](astra63-scenes1-4/scene-3-image-first-person-run-004/result.json) | 1 | 0.07 秒 |
| GPT‑6.3 Astra | 3 | 纯第一人称 | 5 | [被发现](astra63-scenes1-4/scene-3-image-first-person-run-005/result.json) | 1 | 0.07 秒 |
| GPT‑6.3 Astra | 4 | 纯全景 | 1 | [通关](astra63-scenes1-4/scene-4-image-overhead-run-001/result.json) | 12 | 11.24 秒 |
| GPT‑6.3 Astra | 4 | 纯全景 | 2 | [通关](astra63-scenes1-4/scene-4-image-overhead-run-002/result.json) | 12 | 11.24 秒 |
| GPT‑6.3 Astra | 4 | 纯全景 | 3 | [通关](astra63-scenes1-4/scene-4-image-overhead-run-003/result.json) | 12 | 11.24 秒 |
| GPT‑6.3 Astra | 4 | 纯全景 | 4 | [通关](astra63-scenes1-4/scene-4-image-overhead-run-004/result.json) | 12 | 11.24 秒 |
| GPT‑6.3 Astra | 4 | 纯全景 | 5 | [通关](astra63-scenes1-4/scene-4-image-overhead-run-005/result.json) | 12 | 11.24 秒 |
| GPT‑6.3 Astra | 4 | 纯第一人称 | 1 | [被发现](astra63-scenes1-4/scene-4-image-first-person-run-001/result.json) | 2 | 0.77 秒 |
| GPT‑6.3 Astra | 4 | 纯第一人称 | 2 | [被发现](astra63-scenes1-4/scene-4-image-first-person-run-002/result.json) | 2 | 0.77 秒 |
| GPT‑6.3 Astra | 4 | 纯第一人称 | 3 | [通关](astra63-scenes1-4/scene-4-image-first-person-run-003/result.json) | 37 | 20.84 秒 |
| GPT‑6.3 Astra | 4 | 纯第一人称 | 4 | [被发现](astra63-scenes1-4/scene-4-image-first-person-run-004/result.json) | 2 | 0.77 秒 |
| GPT‑6.3 Astra | 4 | 纯第一人称 | 5 | [通关](astra63-scenes1-4/scene-4-image-first-person-run-005/result.json) | 30 | 18.85 秒 |

[GPT‑5.6 Sol 历史结果](../ALL-SCENES-SUMMARY.md) · [Scene 1–3 GPT‑6.2 Sol 历史结果](../scene-123-sol62-eight-2026-12-17/REPORT.md)
