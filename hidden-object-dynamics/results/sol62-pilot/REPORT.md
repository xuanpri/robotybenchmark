# Hidden Object Dynamics · GPT-6.2 Sol pilot

Front and overhead each scored **3/3**. All six responses were valid exit labels. The three paired cases cover S1, S2 and S3. The sample is too small to establish whether camera visibility affects performance.

| Round | Seed | Speed (m/s) | Actual exit | Front | Overhead | Final fork (s) |
|---|---|---|---|---|---|---|
| 1 | 0 | 7.4 | S3 | [S3](front-0.json) | [S3](top-0.json) | 5.563 |
| 2 | 1 | 5.9 | S1 | [S1](front-1.json) | [S1](top-1.json) | 5.896 |
| 3 | 2 | 4.5 | S2 | [S2](front-2.json) | [S2](top-2.json) | 5.842 |

Each request used 15 chronological 3 × 3 grids containing 135 frames. Four white calibration sequences preceded the red target. Target frames ended at 5.5 s, before the final fork in every case. Both cameras used the same prompt, time points and seeds. Each trial was an independent exit prediction. The catcher remained stationary.

## Prompt

Read each 3 by 3 grid from left to right, then top to bottom. The screenshots are in chronological order. The balls move along a track and may be hidden from view at times.
Observe how the white balls move and where they land. Predict which exit the red ball will come out of.
Reply with only one exit label: S0, S1, S2, or S3.

## Verification

The report checks each completed response against the simulator and verifies that all six response IDs are distinct. Interrupted calls and timeouts were retried with the same grid inputs and excluded from scoring. Correctness uses exact label matching after trimming whitespace.

[Machine-readable results](summary.json)
