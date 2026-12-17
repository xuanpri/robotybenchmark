# Hidden Object Dynamics

Open `evidence/play.html` in a WebGL 2 browser. The front camera shows the two early forks and the later left or right turn. The bridge blocks the final fork and catch. The overhead camera shows the whole route. Both views share one scene. Ball shadows are disabled in both to avoid disclosing the hidden trajectory.

![Early forks](evidence/early.png)
![Left or right turn](evidence/comparison.png)

## V3–V5 tracks

Open the [offline track gallery](evidence/tracks.html) and select a layout in the first row. Use **Replay target** to watch the full route, **Next rear fork** to inspect each alternate lane and **Blind spot** to compare the same instant from both cameras. The gallery starts on the original V2 layout. Each alternative has a dedicated link in the development server, using `?track=1`, `?track=2` or `?track=3`.

| Layout | Geometry after the front bridge | Distance at 4.4 m/s | Arrival range at 2–8 m/s |
|---|---|---:|---:|
| [V3 · Grand horseshoe](evidence/track-1-compare.png) | Two side gates and a pair across the back | 79.29 m | 12.20–13.46 s |
| [V4 · Folded comb](evidence/track-2-compare.png) | Four parallel runs linked by three hairpins | 91.76 m | 14.14–15.47 s |
| [V5 · Twin peaks](evidence/track-3-compare.png) | Four diagonal gates on a W-shaped path | 84.27 m | 12.99–14.35 s |

All three use the V2 thresholds, height changes, speed losses and exit mapping. The front camera uses a wider field of view to include the outer turns. The overhead camera looks straight down. The original bridge still carries the incoming ball and hides the final junction from the front. The 19-second preview cycle leaves time to inspect the result. The [paired pilot report](results/V3-V5.md) uses 0.5-second sampling through 10.5 s for V3, 12.5 s for V4 and 11.5 s for V5. To reproduce a run, follow the V2 commands below with the corresponding directory and version flag, for example `results/sol62-v4-half-second` and `--v4`. Run `node scripts/compare-pilots.mjs` after verifying all four summaries.

Run `npm run build && node scripts/gallery.mjs` to generate the gallery and check visibility with Playwright Chromium. Run `npm test` to compare all 61 launch speeds against the V2 gate choices and check trajectory continuity.

## V2 long course

Open [the offline V2 preview](evidence/play-v2.html) or visit [the V2 dev page](http://127.0.0.1:5194/?v=2). Use **Next rear fork** to cycle through gates 3–6. The default preview and the original API pilot still use V1.

![V2 at the first rear fork](evidence/v2-comparison.png)

The long course adds two rows of speed gates and a return bend. At the default 4.4 m/s, the track length up to the drop increases from 39.82 m to 78.53 m. The time from launch to catch increases from 6.42 s to 12.75 s. Eight white calibration runs precede the red target. The history abbreviates arcs as A and straight lanes as S.

Each ball starts with both diverters reset. Taking an arc at gates 1, 3 or 5 toggles the exit within the selected pair. An arc at gates 2, 4 or 6 toggles the pair. Straight lanes leave the corresponding state unchanged. The four new thresholds are 6.4, 6.3, 6.43 and 6.43 m/s. Arc speed retention is 92.5%, 96%, 98% and 99%, respectively. The same six choices always produce the same exit.

Run `npm run test:v2` to rebuild the standalone preview and check visibility. The course test in `npm test` sweeps the 61 available launch speeds. Each of the four two-gate prefixes can lead to any exit. The V1 prediction cutoff of 5.5 seconds would miss most added gates. The [V2 pilot](results/sol62-v2-half-second/REPORT.md) samples every 0.5 seconds through 10.5 seconds, ending 1–2 seconds before the final fork for seeds 0, 1 and 2. Each camera receives 218 white calibration frames and 22 red target frames in 27 chronological grids. The last three cells are blank.

## V1 preview

Choose **Front** and **Restart** to watch four white calibration balls followed by the red target. **First fork**, **Left or right**, **Blind spot** and **Result** jump to specific moments. The actual exit lights up after the ball reaches the catcher. The history shows completed calibration runs.

Click S0 through S3 to move the catcher. The red base shows its position. The catcher starts in the middle and moves at up to 1.5 m/s. A catch requires the horizontal distance between the two centres to be at most 0.38 m at arrival. The preview keeps moving toward the last selected slot. Changing launch speed resets the target controls.

## Mechanics

Speed changes with height. The deflector retains 90% of the incoming speed. The two visible forks send balls onto elevated arcs at speeds of at least 5.9 and 5.3 m/s, respectively. The arcs retain 73% and 95% of speed on rejoining. Each fork sets a downstream diverter for the current ball. The second fork sets the side and the first selects the exit within that side.

| Launch speed | First fork | Second fork | Exit |
| --- | --- | --- | --- |
| 2 m/s | Straight | Straight | S0 |
| 4 m/s | Straight | Arc | S2 |
| 6 m/s | Arc | Straight | S1 |
| 8 m/s | Arc | Arc | S3 |

The preview uses simplified constrained motion, collision losses and a staged final drop. Track geometry and calibration order are fixed.

## Local checks

Use Node.js 20.19 or later. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:5194. Run `npm run test:render` to regenerate the offline preview and screenshots. This requires Playwright Chromium and its system libraries. The visibility check samples the four calibration trajectories at 120 Hz.

The interactive episode interface in `src/experiment.ts` accepts S0 through S3 or STAY every 0.25 s. Repeat the action to continue moving. The score includes success, distance, exit, arrival time and action history. Run `npm test` for 50 paired seeds using a mock capture callback.

## V2 pilot reproduction

Use a new output directory for a fresh run. The third command calls the model API. The last command verifies the saved answers against the simulated exits offline.

```sh
out=results/sol62-v2-half-second
node scripts/render-inputs.mjs "$out/inputs" --v2
node scripts/pack-grids.mjs "$out"
node scripts/run-pilot.mjs "$out" --v2
node scripts/report-pilot.mjs "$out" --v2
```

## V1 single prediction pilot

The pilot asks for one exit label per request. Each independent request includes the same English prompt, four white calibration sequences with outcome frames, and the first 5.5 seconds of the target run sampled every 0.25 s. Only one camera is used per request. The catcher stays centred. No preview UI, speed values, history, rules or target outcome are included.

From this directory, generate inputs for seeds 0, 1 and 2 with `node scripts/render-inputs.mjs results/sol62-pilot/inputs`. Pack each sequence of 135 frames into 15 chronological 3 × 3 grids with `node scripts/pack-grids.mjs results/sol62-pilot`. Use `node scripts/run-pilot.mjs results/sol62-pilot` to submit the six requests. This step uses Python 3.11+ and the configured host-specific Responses provider. The API base and model are separate settings. Completed requests are reused only when the request hash matches. Use a new directory for a fresh run.
