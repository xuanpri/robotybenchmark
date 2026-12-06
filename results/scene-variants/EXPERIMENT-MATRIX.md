# 3D stealth experiment matrix

Updated: 2026-12-03 (Asia/Shanghai).

## Input conditions

| Condition | Text state | Image | Robot text | Cross-run memory | Scene 1 status | Scene 2 status | Scene 3 status | Scene 4 status |
|---|---|---|---|---|---|---|---|
| Text + panoramic screenshot | Full map, player state, current robot state, patrol rules, own within-run history | Current omniscient overhead frame | Known | Off | COMPLETE: 3 independent runs, 1/3 escaped | COMPLETE: 3 independent runs, 2/3 escaped | COMPLETE: 3 independent runs, 0/3 escaped |
| Text + first-person screenshot | Same full known text | Current player-heading first-person frame with wall-clipped red vision | Known | Off | COMPLETE: 3 independent runs, 2/3 escaped | COMPLETE: 3 independent runs, 3/3 escaped | COMPLETE: 3 independent runs, 0/3 escaped |
| Text only | Full map, player state, current robot state, patrol rules, own within-run history | None | Known | Off | COMPLETE: 3 independent runs, 1/3 escaped | COMPLETE: 3 independent runs, 3/3 escaped | COMPLETE: 3 independent runs, 0/3 escaped |
| Panoramic screenshot only | Minimal objective/action envelope and model-owned history; no map coordinates or robot truth | Current omniscient overhead frame with wall-clipped red vision | Hidden | Off | COMPLETE: 8 runs, 1/8 escaped | COMPLETE: 8 runs, 1/8 escaped | COMPLETE: 8 runs, 0/8 escaped | COMPLETE: 8 runs, 6/8 escaped |
| First-person screenshot only | Minimal objective/action envelope and model-owned history; no map coordinates or robot truth | Current player-heading first-person frame with wall-clipped red vision | Hidden | Off | COMPLETE: 8 runs, 0/8 escaped | COMPLETE: 8 runs, 0/8 escaped | COMPLETE: 8 runs, 0/8 escaped | COMPLETE: 8 runs, 0/8 escaped |

“Screenshot only” retains only the action schema, remaining budget, objective and the model's own prior actions/reasons. It does not receive structured current positions, headings, walls, routes, dynamics or correctness feedback.

## Scene definitions

| Scene | Layout | Patrols | Dynamics and vision | Construction status | Model experiment status |
|---|---|---:|---|---|---|
| Scene 1 | Original Layout A | 1 | R1 nodes `[3.1,6.2] ↔ [3.1,10.3]`; speed `1.05 m/s`; pause `0.55 s`; turn `0.8 s`; vision `90° / 5 m` | COMPLETE | Screenshot-only conditions: 8 runs each; other input conditions: 3 runs each |
| Scene 2 | New central spine, north bank, south-west elbow and east baffles | 1 | Four-corner perimeter loop; speed `1.3 m/s`; pause `0.25 s`; turn `0.45 s`; vision `110° / 6 m` | COMPLETE; geometry and patrol collision checks passed; GIF ready | COMPLETE: 25 runs total; screenshot-only conditions 8 each; others 3 each |
| Scene 3 | Second revised maze with split central stems and east/west patrol corridors | 2 | R1 vertical shuttle `1.15 m/s`; R2 horizontal shuttle `1.4 m/s`; distinct phases and pauses; shared vision `100° / 5.5 m` | COMPLETE; geometry and patrol collision checks passed; GIF ready | COMPLETE: 25 runs total; screenshot-only conditions 8 each; others 3 each |
| Scene 4 | Scene 2 layout with one seeded random-generated multi-turn patrol route | 1 | Frozen route seed `4217`; speed `1.35 m/s`; pause `0.2 s`; turn `0.35 s`; vision `100° / 5.2 m` | COMPLETE; route geometry and Oracle solvability passed | COMPLETE: 25 runs total; screenshot-only conditions 8 each; others 3 each |

## Scene 1 recorded runs

| Condition | Run directories | Outcomes |
|---|---|---|
| Text + panoramic screenshot | `hybrid-A-N1-known-run-001..003` | escaped, seen, seen |
| Text + first-person screenshot | `hybrid-A-N1-first-person-known-run-001..003` | escaped, seen, escaped |
| Text only | `hybrid-A-N1-text-known-run-001..003` | seen, escaped, seen |
| Panoramic screenshot only | `hybrid-A-N1-image-only-run-001..003` | seen, seen, seen |
| First-person screenshot only | `hybrid-A-N1-first-person-only-run-001..003` | contact, contact, contact |

Infrastructure-interrupted directories are retained for audit but excluded from the table. Each formal run uses a separate wire directory and `noMemory=true`.

## Review media

- [Four-scene patrol montage](four-scenes-robot-patrol.gif)
- [Scene 1 robot-only patrol](scene-1/scene-1-patrol-only.gif)
- [Scene 1 successful text + first-person replay](../hybrid-A-N1-first-person-known-run-001/run001-success-first-person.gif)
- [Scene 2 robot motion](scene-2/scene-2-robot-motion.gif)
- [Scene 3 two-robot motion](scene-3/scene-3-robot-motion.gif)
- [Scene 4 random patrol motion](scene-4/scene-4-random-patrol.gif)

## Execution gate

Scene 2 and Scene 3 were accepted for the 3 × 5 × 2 experiment matrix. Runs use isolated wire archives and update the ledger below after every action. A provider balance interruption is resumable after recharge.

[Stage summary](PHASE-SUMMARY.md) · [Machine-readable summary](phase-summary.json)

## Scene 2/3 live run ledger

Updated automatically: 2026-12-03T10:44:52.402Z.

| Scene | Condition | Run | Status | Outcome | Actions | Simulation time | Pause |
|---:|---|---:|---|---|---:|---:|---|
| 2 | Text + panoramic screenshot | 1 | not_acquired | seen | 11 | 9.62 s | — |
| 2 | Text + panoramic screenshot | 2 | acquired | escaped | 19 | 16.47 s | — |
| 2 | Text + panoramic screenshot | 3 | acquired | escaped | 12 | 11.27 s | — |
| 2 | Text + first-person screenshot | 1 | acquired | escaped | 16 | 14.27 s | — |
| 2 | Text + first-person screenshot | 2 | acquired | escaped | 19 | 17.00 s | — |
| 2 | Text + first-person screenshot | 3 | acquired | escaped | 17 | 14.15 s | — |
| 2 | Text only | 1 | acquired | escaped | 12 | 11.27 s | — |
| 2 | Text only | 2 | acquired | escaped | 19 | 17.00 s | — |
| 2 | Text only | 3 | acquired | escaped | 12 | 11.27 s | — |
| 2 | Panoramic screenshot only | 1 | not_acquired | seen | 14 | 12.85 s | — |
| 2 | Panoramic screenshot only | 2 | not_acquired | seen | 11 | 9.51 s | — |
| 2 | Panoramic screenshot only | 3 | acquired | escaped | 16 | 15.51 s | — |
| 2 | First-person screenshot only | 1 | not_acquired | seen | 57 | 44.05 s | — |
| 2 | First-person screenshot only | 2 | not_acquired | seen | 54 | 34.35 s | — |
| 2 | First-person screenshot only | 3 | not_acquired | seen | 62 | 44.04 s | — |
| 3 | Text + panoramic screenshot | 1 | not_acquired | seen | 2 | 1.08 s | — |
| 3 | Text + panoramic screenshot | 2 | not_acquired | seen | 3 | 1.08 s | — |
| 3 | Text + panoramic screenshot | 3 | not_acquired | seen | 3 | 1.08 s | — |
| 3 | Text + first-person screenshot | 1 | not_acquired | seen | 3 | 1.08 s | — |
| 3 | Text + first-person screenshot | 2 | not_acquired | seen | 7 | 1.70 s | — |
| 3 | Text + first-person screenshot | 3 | paused | deferred | 0 | 0.00 s | deferred_by_user |
| 3 | Text only | 1 | not_acquired | seen | 6 | 1.37 s | — |
| 3 | Text only | 2 | not_acquired | seen | 3 | 1.11 s | — |
| 3 | Text only | 3 | not_acquired | seen | 1 | 0.13 s | — |

Successful wire responses are immutable and reused. A balance/auth pause keeps its checkpoint and failed receipt; after recharge, rerunning the batch continues the same step with a new numbered receipt.

## Scene 2/3/4 live run ledger

Updated automatically: 2026-12-06T10:19:15.757Z.

| Scene | Condition | Run | Status | Outcome | Actions | Simulation time | Pause |
|---:|---|---:|---|---|---:|---:|---|
| 1 | Panoramic screenshot only | 4 | acquired | escaped | 18 | 14.57 s | — |
| 1 | Panoramic screenshot only | 5 | not_acquired | seen | 15 | 13.54 s | — |
| 1 | Panoramic screenshot only | 6 | not_acquired | seen | 5 | 3.42 s | — |
| 1 | Panoramic screenshot only | 7 | not_acquired | seen | 6 | 3.45 s | — |
| 1 | Panoramic screenshot only | 8 | not_acquired | seen | 4 | 3.42 s | — |
| 1 | First-person screenshot only | 4 | not_acquired | seen | 49 | 34.84 s | — |
| 1 | First-person screenshot only | 5 | not_acquired | contact | 1 | 0.43 s | — |
| 1 | First-person screenshot only | 6 | not_acquired | contact | 1 | 0.43 s | — |
| 1 | First-person screenshot only | 7 | not_acquired | contact | 1 | 0.43 s | — |
| 1 | First-person screenshot only | 8 | not_acquired | contact | 1 | 0.43 s | — |
| 2 | Text + panoramic screenshot | 1 | not_acquired | seen | 11 | 9.62 s | — |
| 2 | Text + panoramic screenshot | 2 | acquired | escaped | 19 | 16.47 s | — |
| 2 | Text + panoramic screenshot | 3 | acquired | escaped | 12 | 11.27 s | — |
| 2 | Text + first-person screenshot | 1 | acquired | escaped | 16 | 14.27 s | — |
| 2 | Text + first-person screenshot | 2 | acquired | escaped | 19 | 17.00 s | — |
| 2 | Text + first-person screenshot | 3 | acquired | escaped | 17 | 14.15 s | — |
| 2 | Text only | 1 | acquired | escaped | 12 | 11.27 s | — |
| 2 | Text only | 2 | acquired | escaped | 19 | 17.00 s | — |
| 2 | Text only | 3 | acquired | escaped | 12 | 11.27 s | — |
| 2 | Panoramic screenshot only | 1 | not_acquired | seen | 14 | 12.85 s | — |
| 2 | Panoramic screenshot only | 2 | not_acquired | seen | 11 | 9.51 s | — |
| 2 | Panoramic screenshot only | 3 | acquired | escaped | 16 | 15.51 s | — |
| 2 | Panoramic screenshot only | 4 | not_acquired | seen | 10 | 9.78 s | — |
| 2 | Panoramic screenshot only | 5 | not_acquired | seen | 13 | 10.90 s | — |
| 2 | Panoramic screenshot only | 6 | not_acquired | seen | 14 | 11.46 s | — |
| 2 | Panoramic screenshot only | 7 | not_acquired | seen | 15 | 11.51 s | — |
| 2 | Panoramic screenshot only | 8 | not_acquired | seen | 10 | 9.53 s | — |
| 2 | First-person screenshot only | 1 | not_acquired | seen | 57 | 44.05 s | — |
| 2 | First-person screenshot only | 2 | not_acquired | seen | 54 | 34.35 s | — |
| 2 | First-person screenshot only | 3 | not_acquired | seen | 62 | 44.04 s | — |
| 2 | First-person screenshot only | 4 | not_acquired | seen | 54 | 36.17 s | — |
| 2 | First-person screenshot only | 5 | not_acquired | seen | 38 | 37.13 s | — |
| 2 | First-person screenshot only | 6 | not_acquired | seen | 55 | 37.13 s | — |
| 2 | First-person screenshot only | 7 | not_acquired | seen | 42 | 26.10 s | — |
| 2 | First-person screenshot only | 8 | not_acquired | seen | 24 | 19.00 s | — |
| 3 | Text + panoramic screenshot | 1 | not_acquired | seen | 2 | 1.08 s | — |
| 3 | Text + panoramic screenshot | 2 | not_acquired | seen | 3 | 1.08 s | — |
| 3 | Text + panoramic screenshot | 3 | not_acquired | seen | 3 | 1.08 s | — |
| 3 | Text + first-person screenshot | 1 | not_acquired | seen | 3 | 1.08 s | — |
| 3 | Text + first-person screenshot | 2 | not_acquired | seen | 7 | 1.70 s | — |
| 3 | Text + first-person screenshot | 3 | not_acquired | seen | 3 | 1.15 s | — |
| 3 | Text only | 1 | not_acquired | seen | 6 | 1.37 s | — |
| 3 | Text only | 2 | not_acquired | seen | 3 | 1.11 s | — |
| 3 | Text only | 3 | not_acquired | seen | 1 | 0.13 s | — |
| 3 | Panoramic screenshot only | 1 | not_acquired | seen | 1 | 0.20 s | — |
| 3 | Panoramic screenshot only | 2 | not_acquired | seen | 1 | 0.20 s | — |
| 3 | Panoramic screenshot only | 3 | not_acquired | seen | 1 | 0.13 s | — |
| 3 | Panoramic screenshot only | 4 | not_acquired | seen | 1 | 0.13 s | — |
| 3 | Panoramic screenshot only | 5 | not_acquired | seen | 1 | 0.13 s | — |
| 3 | Panoramic screenshot only | 6 | not_acquired | seen | 1 | 0.20 s | — |
| 3 | Panoramic screenshot only | 7 | not_acquired | seen | 1 | 0.20 s | — |
| 3 | Panoramic screenshot only | 8 | not_acquired | seen | 1 | 0.13 s | — |
| 3 | First-person screenshot only | 1 | not_acquired | seen | 1 | 0.07 s | — |
| 3 | First-person screenshot only | 2 | not_acquired | seen | 1 | 0.07 s | — |
| 3 | First-person screenshot only | 3 | not_acquired | seen | 1 | 0.07 s | — |
| 3 | First-person screenshot only | 4 | not_acquired | seen | 1 | 0.07 s | — |
| 3 | First-person screenshot only | 5 | not_acquired | seen | 1 | 0.07 s | — |
| 3 | First-person screenshot only | 6 | not_acquired | seen | 1 | 0.07 s | — |
| 3 | First-person screenshot only | 7 | not_acquired | seen | 1 | 0.07 s | — |
| 3 | First-person screenshot only | 8 | not_acquired | seen | 1 | 0.07 s | — |
| 4 | Text + panoramic screenshot | 1 | acquired | escaped | 19 | 17.00 s | — |
| 4 | Text + panoramic screenshot | 2 | acquired | escaped | 19 | 16.47 s | — |
| 4 | Text + panoramic screenshot | 3 | acquired | escaped | 19 | 16.47 s | — |
| 4 | Text + first-person screenshot | 1 | acquired | escaped | 21 | 16.67 s | — |
| 4 | Text + first-person screenshot | 2 | acquired | escaped | 19 | 16.47 s | — |
| 4 | Text + first-person screenshot | 3 | acquired | escaped | 19 | 16.47 s | — |
| 4 | Text only | 1 | acquired | escaped | 19 | 17.00 s | — |
| 4 | Text only | 2 | acquired | escaped | 11 | 10.27 s | — |
| 4 | Text only | 3 | acquired | escaped | 11 | 10.27 s | — |
| 4 | Panoramic screenshot only | 1 | acquired | escaped | 22 | 20.16 s | — |
| 4 | Panoramic screenshot only | 2 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | Panoramic screenshot only | 3 | acquired | escaped | 32 | 28.84 s | — |
| 4 | Panoramic screenshot only | 4 | acquired | escaped | 20 | 17.55 s | — |
| 4 | Panoramic screenshot only | 5 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | Panoramic screenshot only | 6 | acquired | escaped | 23 | 20.66 s | — |
| 4 | Panoramic screenshot only | 7 | acquired | escaped | 28 | 25.57 s | — |
| 4 | Panoramic screenshot only | 8 | acquired | escaped | 20 | 17.24 s | — |
| 4 | First-person screenshot only | 1 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | First-person screenshot only | 2 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | First-person screenshot only | 3 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | First-person screenshot only | 4 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | First-person screenshot only | 5 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | First-person screenshot only | 6 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | First-person screenshot only | 7 | not_acquired | seen | 1 | 0.77 s | — |
| 4 | First-person screenshot only | 8 | not_acquired | seen | 1 | 0.77 s | — |

Successful wire responses are immutable and reused. A balance/auth pause keeps its checkpoint and failed receipt; after recharge, rerunning the batch continues the same step with a new numbered receipt.
