# Out-of-View Benchmark Stage 1

The shared runner executes the legacy Temporal Gate single-route simulator and the Multi-Robot Stealth Arena discrete patrol. The patrol adapter covers the original calibration grid and the blind airlock variant. Both adapters invoke the existing transition functions, preserve their terminal outcomes, and expose their native decision observations. Existing source, experiment results and replays remain in their original locations.

## Run the conformance suite

Use the existing installed dependencies in `temporal-gate/` and `MultiRobotStealthArena/`. If those are absent, install them with `npm ci` in each directory. Install the pinned schema compiler dependencies with `npm ci` in this directory. The checks used Node 26.13.1 and the Temporal Gate Playwright/Three.js dependencies. The browser check requires local Chromium and its system libraries. On the audited host it used `LD_LIBRARY_PATH=/tmp/hod-libs/usr/lib/x86_64-linux-gnu`.

From `benchmark-stage1/`:

```sh
npm test
npm run typecheck
npm run test:browser
npm run --silent replay -- fixtures/gate.replay.json
npm run --silent replay -- fixtures/patrol.replay.json
```

The replay command takes a JSON object with `recipe`, `sensor` and `actions`. Include `member` when compiling a contrast recipe. It emits a **private** JSON replay containing the request, all command receipts, the event journal and the legacy trace. The checked-in replay inputs are the same cases used by headless and browser conformance.

## Implementation

- [Runner](src/runner.ts), [clock](src/clock.ts) and [interfaces](src/contracts.ts) define the shared contract. `createEpisode(compileScenario(recipe), sensor)` creates an independent reset session at tick 0. `episode.agent` exposes `actions()`, `observe()` and `execute({id, durationTicks?})`. `executeAt(action, expectedTick)` is the evaluator's clock-stamped submission entry point. `captureView()` yields a detached render projection for the selected sensor.
- One monotonic integer clock reports ticks and microseconds. A gate tick is one millisecond. A patrol tick is one native turn, reported as a nominal 100 ms in the shared unit. Both legacy engines keep their original time units internally. The runner commits only the elapsed portion of an action that terminates early. Gate `wait` accepts a positive integer duration, `depart` locks in the full native route, and every patrol action lasts one tick. Departing before a gate's configured opening for departures returns `accepted: false` without an advance. Invalid actions and actions sent after termination raise an error. Passive wall-clock elapsed time has no effect.
- Terminal event ordering respects the originating simulator. Patrol resolves physical hazards, then exit success, then deadline timeout. Temporal Gate allows success at the final exit deadline and applies timeout before an intermediate gate audit at the same tick. The runner orders normalized events by tick and resolves the order of simultaneous records with physical failure, success, timeout, then milestone priority. The adapter reports the native outcome, so the normalized order never manufactures an audit the legacy simulator skipped.
- The agent receives the current packet, the action receipt and allowed interval samples. The evaluator separately owns raw recipes, native traces, exact hidden state, audit events and render captures. The runner clones at this boundary. The gate's partial condition retains native glass edges, visibility changes and 250-ms samples; its full control uses the same WAIT sample times with current aperture values. The patrol partial control reuses the original window and optional one-action PEEK projection. Legacy known-rule disclosures remain available under the explicit known condition. World A's known condition is bound to the native phase because that condition legitimately discloses it.
- [Compiler](src/compiler.ts) uses pinned Ajv for Draft 2020-12 validation and checks raw JSON for duplicate keys. [Versioned registry](src/registry.ts) resolves each legacy backend and matches every declared component contract, including the dynamics, scene, clock, sensors, action durations, temporal predicates and outcome rules. Explicit two-member contrasts can vary only the registered latent phase. Compilation checks both members before returning either one. It makes no claim about whether the contrast passes history-necessity tests.
- [Schema](../benchmark-design/scenario.schema.json) adds an explicit `legacy_replay` compatibility branch. These replays can start at tick 0 and can omit an engineered history pair and certified hidden interval. Standard timed-action recipes still require a pair and a declared hidden interval, and standard recipes retain a positive observation duration. The example design recipe still validates as a standard recipe. Compilation fails clearly if a recipe asks for a plugin outside the Stage 1 registry.
- [Browser fixture](fixtures/browser.ts) runs the same command sequences as headless conformance. It uses Temporal Gate's existing Three.js renderer and a [patrol Three.js view](src/render-patrol.ts) driven by the legacy public grid projection. Both check repeated capture and observation reads against the private trace, then compare phase-shifted visible, hidden and full frames on the same renderer. Browser network requests are blocked during the fixture.

The clock-stamped command boundary and bounded backend advance keep the timing driver separate from rendering and policy code. A future real-time driver can deliver time-stamped commands and elapsed intervals through that boundary. It will need an interruptible backend action interface for observations during a commitment or passive physical advancement when the agent is idle.

## Verification and saved evidence

| Check | Result |
|---|---|
| Shared runner, schema compiler, isolation and replay | 26 tests passed. Includes replay of native oracle paths at all 22 legal patrol phases. [Test log](evidence/runner-tests.log) |
| Direct legacy parity | Eight gate and ten patrol golden traces. They preserve initial and per-action observations, native actions, internal state, and native terminal ticks. The tests also compare exact gate samples, audit timing and outcome, and the final legacy logs. [Gate goldens](evidence/gate.golden.json), [patrol goldens](evidence/patrol.golden.json) |
| Shared runner replay examples | Gate succeeds at tick 16,600. The blind patrol rush terminates by guard vision at tick 4. Both example scripts also run in Chromium. [Gate runner replay](evidence/gate.runner.json), [patrol runner replay](evidence/patrol.runner.json) |
| Chromium and Three.js | PASS in Chromium with SwiftShader. The gate fixture compares native rendered pixels and checks read-only behavior at ticks 0, 2,000, 2,800, 6,600 and 16,600. The patrol fixture checks ticks 0 through 4 against the native public projection. Phase changes behind occlusion leave the selected limited frames pixel-identical. [Browser log](evidence/browser.log) |
| Existing Temporal Gate | 53 tests passed, including the unchanged Cross-3 and API-input tests. [Regression log](evidence/temporal-gate-regression.log) |
| Existing Multi-Robot Stealth Arena | 36 project tests and 31 discrete base/blind/dynamics tests passed. [Project log](evidence/stealth-arena-regression.log), [discrete log](evidence/discrete-patrol-regression.log) |
| TypeScript | Passed with no type errors. [Typecheck log](evidence/typecheck.log) |

Golden recording calls the native environments directly, without going through the compiler or runner. Each file records source and preset checksums. `npm run record:goldens` is a deliberate baseline refresh command and overwrites these two Stage 1 goldens. It has no historical experiment output paths. [Recording log](evidence/record-goldens.log)

## Limits and Stage 2 readiness

- The runner supports Temporal Gate A/B/C and M1/M2 single-route presets, with registered legacy phase variants. Cross-3 remains a regression target in its original package. The basic patrol calibration variant has a full current-state sensor only. The blind airlock exposes full and partial current-state sensors. The original look-ahead hint, provider prompts and cross-attempt memory belong to the old experiment harnesses.
- The patrol Three.js fixture is a visualization of the legacy public grid and sighting policy. It does not establish geometric occlusion for a new camera. Pixel comparisons are within one browser session, and the fixture does not certify pixel equality across GPUs or browsers.
- The compatibility schema does not enforce scientific eligibility. Stage 2 still needs candidate sampling, grouped splits, independent time-window/history certificates, validity tests across reachable views and rejected-candidate records. The registered phase contrasts provide deterministic inputs for those checks.

Stage 1 is ready for Stage 2 generation and validation work on these adapters. No new scenario family or simulator backend was added. No model endpoints were called.
