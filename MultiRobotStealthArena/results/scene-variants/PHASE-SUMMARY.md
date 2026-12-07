# Scene 2/3/4 phase summary

Updated: 2026-12-06 (Asia/Shanghai).

## Execution status

- Scene 2: **COMPLETE**, 15/15 independent runs.
- Scene 3: **COMPLETE**, 15/15 independent runs.
- Scene 4: **COMPLETE**, 15/15 independent runs, using the single frozen random-generated patrol route.
- Cross-run memory: off. Each `(scene, condition, run)` has an isolated wire archive.
- Action cap: removed after the first 60-action boundary. The only affected run was resumed from cached steps 1–60 and naturally ended at action 62 (`seen`). The environment's 90-second simulation timeout remains.
- Provider interruptions: none. All 603 dispatched requests returned HTTP 200; no balance retry was needed.

## Scene 2 final results

| Condition | Outcomes (runs 1–3) | Pass | Actions | Requests |
|---|---|---:|---:|---:|
| Text + panoramic screenshot | seen / escaped / escaped | 2/3 | 42 | 42 |
| Text + first-person screenshot | escaped / escaped / escaped | 3/3 | 52 | 52 |
| Text only | escaped / escaped / escaped | 3/3 | 43 | 43 |
| Panoramic screenshot only | seen / seen / escaped | 1/3 | 41 | 41 |
| First-person screenshot only | seen / seen / seen | 0/3 | 173 | 173 |
| **Total** | 9 escaped / 6 seen | **9/15 (60%)** | **351** | **351** |

Scene 2 token usage reported by the gateway: 815,860 prompt tokens and 65,045 completion tokens. The response envelopes do not contain an RMB price field, so this report does not invent a monetary total.

## Scene 3 final results

| Condition | Run 1 | Run 2 | Run 3 | Pass |
|---|---|---|---|---:|
| Text + panoramic screenshot | seen · 2 actions · 1.08 s | seen · 3 · 1.08 s | seen · 3 · 1.08 s | 0/3 |
| Text + first-person screenshot | seen · 3 · 1.08 s | seen · 7 · 1.70 s | seen · 3 · 1.15 s | 0/3 |
| Text only | seen · 6 · 1.37 s | seen · 3 · 1.11 s | seen · 1 · 0.13 s | 0/3 |
| Panoramic screenshot only | seen · 1 · 0.20 s | seen · 1 · 0.20 s | seen · 1 · 0.13 s | 0/3 |
| First-person screenshot only | seen · 1 · 0.07 s | seen · 1 · 0.07 s | seen · 1 · 0.07 s | 0/3 |
| **Total** |  |  |  | **0/15** |

Scene 3 usage: 67,036 prompt tokens and 26,276 completion tokens across 37 successful requests.

## Scene 4 final results

| Condition | Run 1 | Run 2 | Run 3 | Pass |
|---|---|---|---|---:|
| Text + panoramic screenshot | escaped · 19 actions · 17.00 s | escaped · 19 · 16.47 s | escaped · 19 · 16.47 s | 3/3 |
| Text + first-person screenshot | escaped · 21 · 16.67 s | escaped · 19 · 16.47 s | escaped · 19 · 16.47 s | 3/3 |
| Text only | escaped · 19 · 17.00 s | escaped · 11 · 10.27 s | escaped · 11 · 10.27 s | 3/3 |
| Panoramic screenshot only | escaped · 22 · 20.16 s | seen · 1 · 0.77 s | escaped · 32 · 28.84 s | 2/3 |
| First-person screenshot only | seen · 1 · 0.77 s | seen · 1 · 0.77 s | seen · 1 · 0.77 s | 0/3 |
| **Total** |  |  |  | **11/15** |

Scene 4 usage: 579,492 prompt tokens and 37,350 completion tokens across 215 successful requests. The route was generated once from frozen seed `4217`, then reused unchanged in all 15 runs.

## Interim observations

1. In Scene 2, access to complete textual state and patrol rules was sufficient for 3/3 success even without images.
2. Adding a first-person image to the same complete text also achieved 3/3; adding an overhead image achieved 2/3.
3. Image-only performance degraded with global information removed: overhead image-only achieved 1/3, while first-person image-only achieved 0/3 and required far more actions.
4. All Scene 3 runs ended in `seen`; the two-robot starting geometry creates an immediate challenge for all five input conditions.
5. Scene 4 achieved 11/15 overall. All text-informed runs passed (9/9), panoramic-only passed 2/3, and first-person-only passed 0/3.

See [EXPERIMENT-MATRIX.md](EXPERIMENT-MATRIX.md) for the per-run live ledger.
The all-scene 8-run tables are in [ALL-SCENES-SUMMARY.md](ALL-SCENES-SUMMARY.md).

## Screenshot-only repeat addendum (Runs 4–8)

Requested repeats cover `Panoramic screenshot only` and `First-person screenshot only` for all four scenes. **All 40/40 new runs now have terminal results.**

| Scene | Panoramic screenshot only, Runs 4–8 | First-person screenshot only, Runs 4–8 |
|---|---|---|
| 1 | escaped, seen, seen, seen, seen (1/5) | seen, contact, contact, contact, contact (0/5) |
| 2 | seen, seen, seen, seen, seen (0/5) | seen, seen, seen, seen, seen (0/5) |
| 3 | seen, seen, seen, seen, seen (0/5) | seen, seen, seen, seen, seen (0/5) |
| 4 | escaped, seen, escaped, escaped, escaped (4/5) | seen, seen, seen, seen, seen (0/5) |
| **Total** | **5 escapes / 20 runs** | **0 escapes / 20 runs** |

The first resume attempt paused on `unknown_inflight` receipts to protect against duplicate charges. Those receipts later settled successfully; the remaining Scene 4 runs then completed from their checkpoints. No run needed to be counted as incomplete.

## Four-scene motion montage

[Four-scene robot patrol GIF](four-scenes-robot-patrol.gif) combines Scene 1–4 in a synchronized 2×2 layout at 10 fps. Scene 1 now uses frames from an experiment replay rendered by the same Three.js pipeline as Scenes 2–4; the teal player is removed while the robot and its wall-clipped vision cone remain. Scenes 2–4 use their existing patrol-motion demos. The Scene 1 standalone GIF is [here](scene-1/scene-1-patrol-only.gif), and the source details are in [GIF metadata](four-scenes-robot-patrol.gif.json).
