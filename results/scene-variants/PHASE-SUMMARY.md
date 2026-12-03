# Scene 2/3 phase summary

Updated: 2026-12-03 (Asia/Shanghai).

## Execution status

- Scene 2: **COMPLETE**, 15/15 independent runs.
- Scene 3: **PARTIAL / DEFERRED BY USER** after 8 completed runs. Image-only conditions remain undispatched.
- Cross-run memory: off. Each `(scene, condition, run)` has an isolated wire archive.
- Action cap: removed after the first 60-action boundary. The only affected run was resumed from cached steps 1–60 and naturally ended at action 62 (`seen`). The environment's 90-second simulation timeout remains.
- Provider interruptions: none. All 379 dispatched requests returned HTTP 200; no balance retry was needed.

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

## Scene 3 completed slice

| Condition | Completed runs | Outcomes | Pass | Actions | Requests | Status |
|---|---:|---|---:|---:|---:|---|
| Text + panoramic screenshot | 3/3 | seen / seen / seen | 0/3 | 8 | 8 | Complete |
| Text + first-person screenshot | 2/3 | seen / seen | 0/2 | 10 | 10 | Run 3 deferred before API |
| Text only | 3/3 | seen / seen / seen | 0/3 | 10 | 10 | Complete |
| Panoramic screenshot only | 0/3 | — | — | 0 | 0 | Deferred |
| First-person screenshot only | 0/3 | — | — | 0 | 0 | Deferred |

Scene 3 completed-slice token usage: 52,716 prompt tokens and 23,283 completion tokens across 28 successful requests.

## Interim observations

1. In Scene 2, access to complete textual state and patrol rules was sufficient for 3/3 success even without images.
2. Adding a first-person image to the same complete text also achieved 3/3; adding an overhead image achieved 2/3.
3. Image-only performance degraded with global information removed: overhead image-only achieved 1/3, while first-person image-only achieved 0/3 and required far more actions.
4. Scene 3's completed known-information slice failed very early: all eight completed runs ended in `seen`, including pure-text runs after 1, 3, and 6 actions. This suggests the two-robot spawn/initial phase creates an immediate control bottleneck. It remains an interim finding because both image-only conditions were intentionally deferred.

## Resume instructions

Scene 3 is guarded by `STOP-SCENE-3`. To resume later, remove that guard and rerun `scripts/run-scene-variant-matrix.ts`; successful wire steps will be reused and only unfinished runs will dispatch new requests.

See [EXPERIMENT-MATRIX.md](EXPERIMENT-MATRIX.md) for the per-run live ledger.
