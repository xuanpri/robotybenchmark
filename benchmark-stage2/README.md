# Out-of-View Benchmark Stage 2

The pilot generated **148 candidate worlds in 74 contrast pairs**. The automatic validator admitted **46 headless worlds in 23 complete pairs**. It assigned 30 worlds to development and 16 to the grouped frozen split. All accepted worlds replayed successfully under both the privileged oracle and the public-history witness.

## Pilot results

| Template | Candidate worlds | Headless worlds | Acceptance | Dev / frozen | Visual worlds |
|---|---:|---:|---:|---:|---:|
| Single-route Temporal Gate | 96 | 32 | 33.3% | 26 / 6 | 0 |
| Blind airlock patrol | 52 | 14 | 26.9% | 4 / 10 | 0 |
| **Total** | **148** | **46** | **31.1%** | **30 / 16** | **0** |

The 18 inherited Stage 1 goldens cover **12 distinct `LEGACY_REPLAY` worlds** after collapsing identical world configurations under different actions or sensor conditions. They are outside the pilot population. The three exclusive eligibility counts are 12 `LEGACY_REPLAY`, 46 `HEADLESS_VALIDATED`, and 0 `VISUAL_VALIDATED`. The scientific checks admitted three more pairs than the planning range. The pilot retained every passing pair and used the same thresholds throughout.

| Rejection reason | Gate pairs | Patrol pairs | Total pairs |
|---|---:|---:|---:|
| Shared successful timing window | 11 | 13 | 24 |
| Fixed-timing shortcut | 11 | 13 | 24 |
| Latest-observation-plus-live shortcut | 11 | 13 | 24 |
| No reachable successful window | 13 | 0 | 13 |
| Duplicate pair or member | 2 | 6 | 8 |
| Public-history witness could not identify a robust successful start | 7 | 0 | 7 |

The 51 rejected pairs can have multiple reasons. The first three rows overlap because one shared successful start certifies both shortcuts. [Pilot summary](evidence/pilot/summary.json) · [All proposals](evidence/pilot/proposals.json) · [Rejection ledger](evidence/pilot/rejections.json)

| Policy | Gate wins / 32 | Patrol wins / 14 | Wins / 46 | Both members solved / 23 |
|---|---:|---:|---:|---:|
| Privileged oracle | 32 | 14 | 46 | 23 |
| Public-history witness | 32 | 14 | 46 | 23 |
| Latest packet only | 14 | 7 | 21 | 0 |
| Fixed timing | 14 | 7 | 21 | 0 |
| Immediate commitment | 10 | 7 | 17 | 0 |
| Wait and reobserve | 0 | 0 | 0 | 0 |

The latest-only baseline selects the earliest start with maximal support among public hypotheses consistent with its cutoff packet. Fixed timing uses the same rule over the unconditional public hypothesis bank. They coincide here because the cutoff shows neither hidden target. Immediate selects the first registered decision tick. Wait-and-reobserve looks for a new visible sighting before committing and times out on accepted limited runs. These are executable baselines. The separate certificate checks every policy in the admitted reduced-information action space.

## How generation and certification work

The [pilot configuration](config/pilot.json) specifies the seed, proposal budgets and parameter domains. The [generator and versioned recipe builder](src/model.ts) derive independent streams for dynamics, layout, assets and sensors from the seed and proposal index. The asset stream is reserved with a pinned asset bundle for each current template. Dynamics and initial states vary gate hold duration and phase, or patrol initial phase. Layout bindings vary the gate route timing and patrol staging anchor. The patrol grid also supports horizontal reflection of the existing layout and sighting coordinates. Observation schedules and commitment durations are recorded in the recipes. Semantic duplicate detection normalizes reflection and pair member ordering, and rejects a pair if either member duplicates an accepted normalized world. Split membership is stable by gate preset and travel lineage or by the unordered patrol phase contrast.

The [standard profiles](src/profiles.ts) compile resolved manifests under the existing JSON Schema and use the Stage 1 runner and native transitions. The gate uses the existing analytic gate and shutter, and the patrol uses the existing blind airlock motion. The evaluator executes the recorded setup sequence. Once setup ends, the admitted protocol permits repeated fixed-duration WAIT or one irreversible commitment. The gate commitment is the original route. The patrol commitment runs the native RIGHT steps from the staging cell through the exit. Requests for staging outside setup are uniformly rejected and leave time unchanged. All model-facing receipts expose command boundaries. The native gate's intermediate samples are kept in evaluator traces and the Stage 2 channel emits only registered boundary packets.

For each accepted member the validator enumerates every registered start tick and replays its commitment through the actual runner. The pilot rechecked **2,112 commitment branches**. Each accepted world has legal successful starts and at least one physical failure at a start that could reach the destination before the deadline. This demonstrates timing sensitivity without relying on a timeout alone. The WAIT trace and private traces for each branch are compared against the autonomous kernel. Patrol truth is checked on every native turn and gate truth at every emitted native debug sample. The gate source evaluates aperture from immutable configuration and simulation time between those samples.

The [paired certificate](src/validator.ts) compares the cutoff packets and all later WAIT packets and receipts byte-for-byte under canonical JSON. It compares positions, current sightings, timestamps, public rule fields, decision receipts and empty public intermediate-sample lists against the registered projection. The accepted limited pairs have different ordered histories before cutoff and disjoint successful commitments. An indistinguishable policy must make the same first commitment in both members, so its success ceiling on equally weighted members is one half, even with randomized action selection. The search also computes the exact reachable branch after any first distinguishing live packet. In the full-sensor control, **22 of 23 pairs** admit a jointly winning latest-plus-live policy. The remaining pair requires earlier information in that control under this action schedule. The public-history witness tests all hypotheses in the shared public family against the observed ordered sightings and chooses a start that works across the consistent hypotheses. The witness never receives the pair ID, member label, hidden phase, or oracle output.

Known-rule gate disclosure and interactive patrol PEEK are distinct diagnostic conditions. The negative tests reject known-rule latent disclosure and a reachable PEEK that reveals the hidden robot. The same [tests](tests/validator.test.ts) inject overlapping windows, leaked intermediate samples, action-coupled state, timing-insensitive success, unreachable windows, and nondeterministic generation. The [test log](evidence/stage2-tests.log) records the expected and actual rejection codes.

## Renderer eligibility

The [renderer report](evidence/pilot/visual-report.json) covers all 16 accepted gate pairs. The Chromium/SwiftShader audit checked **1,100 paired observation ticks**, including **876 hidden paired ticks**. It compared fixed-camera frames with actual shutter geometry and repeated each hidden render after supplying the true aperture in place of logical redaction. It also checked a full-camera control and earlier visible differences. Cache reuse covers identical stationary render inputs. The fixed capture uses age zero, and the original renderer uses timestamps only for interactive human camera motion. The audit covers every registered historical frame and reachable pre-commitment observation, including the entire WAIT path. A commitment locks control until its terminal receipt.

All gate pairs passed hidden-frame pixel equality, including the counterfactual draws with logical masking bypassed. All failed the separate clear-view requirement of 12 visible blade probes. The center sightline was clear and the opaque shutter blocked all probes, but the clear camera exposed only **3 of 12**. No pair was promoted. The 14 patrol worlds retain headless eligibility because the grid image describes the existing sighting projection. Geometric occlusion certification for patrol requires an independent camera and scene. The renderer audit stores frame hashes and gate sightline outcomes. It does not establish that an image-only agent can infer the correct timing. The headless witness uses the audited structured sighting channel.

## Artifacts and reproduction

Run from this directory with the Stage 1 dependencies installed and Node 26 available. The browser audit uses the Stage 1 Chromium and Three.js dependencies, the documented Chromium system libraries, and a local intercepted page with external requests blocked.

```sh
npm test
npm run typecheck
npm run pilot -- evidence/fresh-pilot
npm run visual -- evidence/fresh-pilot
npm run verify -- evidence/fresh-pilot
```

- [Accepted manifests](evidence/pilot/accepted) include schema recipes, pair and world IDs, splits, per-world feasible start ticks, compact windows, validation reports and baseline results. Each manifest points to a [compressed replay bundle](evidence/pilot/replays) with private ground truth, oracle, limited and full witness replays, and both passive observation histories. These are evaluator artifacts and should remain separate from agent inputs.
- [Provenance](evidence/pilot/provenance.json) records source and input digests. A second full generation produced **51 byte-identical files** including the candidate ledger, accepted manifests, compressed replays and visual inputs. [Reproduction log](evidence/reproduction.log)
- The verifier reopened the resolved manifests and independently replayed **138 oracle and witness traces** through the shared runner. It also checked split assignments, unique IDs, the rejection ledger and browser certificate coverage. [Verification log](evidence/verify.log)
- All **10 Stage 2 tests**, **26 Stage 1 tests**, and **120 legacy regression tests** passed. The legacy total is 53 Temporal Gate, 36 Stealth Arena and 31 discrete patrol tests. Both TypeScript checks and the original Stage 1 Chromium conformance check passed. [Stage 2 typecheck](evidence/stage2-typecheck.log) · [Stage 1 tests](evidence/stage1-tests.log) · [Stage 1 typecheck](evidence/stage1-typecheck.log) · [Stage 1 Chromium](evidence/stage1-browser.log) · [Gate regression](evidence/temporal-gate-regression.log) · [Stealth Arena regression](evidence/stealth-arena-regression.log) · [Discrete patrol regression](evidence/discrete-patrol-regression.log)

The pilot covers finite published hypothesis banks and a single decisive timing commitment per episode. Multi-stage commitments, adaptive camera control, independent patrol geometry, and renderer conformance across machines remain open. Real-time use requires an interruptible adapter interface with begin, bounded advance, and finish or abort operations, including passive advancement and observations while an action is pending. The current runner advances in controlled time only. Existing environments and archived experiment results were preserved. This stage made zero model calls.
