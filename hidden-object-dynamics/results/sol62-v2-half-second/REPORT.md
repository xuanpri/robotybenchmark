# Hidden Object Dynamics · V2 · GPT-6.2 Sol

Front scored **1/3** and overhead scored **3/3**. The three paired runs cover S0, S1 and S3. The sample is too small to establish a camera effect.

| Round | Seed | Speed (m/s) | Final fork (s) | Lead (s) | Actual | Front | Overhead |
|---|---|---|---|---|---|---|---|
| 1 | 0 | 7.4 | 11.875 | 1.375 | S1 | [S3](front-0.json) | [S1](top-0.json) |
| 2 | 1 | 5.9 | 11.853 | 1.353 | S3 | [S3](front-1.json) | [S3](top-1.json) |
| 3 | 2 | 4.5 | 12.105 | 1.605 | S0 | [S1](front-2.json) | [S0](top-2.json) |

## Protocol

Each request used one view of the original V2 course. Eight complete white calibration runs preceded 22 target frames from 0 to 10.5 seconds inclusive, sampled every 0.5 seconds. Each request contained 240 frames in 27 chronological grids. The catcher stayed centered. Both views used identical speeds and sampling times.

## Prompt

Read each 3 by 3 grid from left to right, then top to bottom. The screenshots are in chronological order. The balls move along a track and may be hidden from view at times.
Observe how the white balls move and where they land. Predict which exit the red ball will come out of.
Reply with only one exit label: S0, S1, S2, or S3.

## Verification

The resumed run reused five responses after verifying their request hashes and submitted only the missing third front case. Failed and cancelled requests are excluded. All six completed responses have distinct IDs and valid labels. Scoring uses exact matches against the simulator after trimming whitespace.

[Machine-readable results](summary.json)
