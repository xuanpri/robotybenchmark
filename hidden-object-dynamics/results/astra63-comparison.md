# GPT-6.3 Astra, GPT-6.2 Astra and Sol · matched V2 and V3 runs

Each model received the same prompt and images for each track, seed and camera. The Sol reference uses its first three runs. Each trial included eight white calibration runs and 22 red target frames from 0 to 10.5 seconds at 0.5-second intervals.

| Track | Camera | 6.3 Astra | 6.2 Astra | 6.2 Sol |
|---|---|---:|---:|---:|
| V2 | Front | 2/3 | 2/3 | 1/3 |
| V2 | Overhead | 3/3 | 3/3 | 3/3 |
| V3 | Front | 2/3 | 1/3 | 0/3 |
| V3 | Overhead | 2/3 | 3/3 | 3/3 |

| Track | Round | Speed (m/s) | Truth | 6.3 Astra front | 6.3 Astra overhead | 6.2 Astra front | 6.2 Astra overhead | 6.2 Sol front | 6.2 Sol overhead |
|---|---:|---:|---|---|---|---|---|---|---|
| V2 | 1 | 7.4 | S1 | [S1](astra63-v2/front-0.json) | [S1](astra63-v2/top-0.json) | [S1](astra62-v2/front-0.json) | [S1](astra62-v2/top-0.json) | [S3](sol62-v2-half-second/front-0.json) | [S1](sol62-v2-half-second/top-0.json) |
| V2 | 2 | 5.9 | S3 | [S3](astra63-v2/front-1.json) | [S3](astra63-v2/top-1.json) | [S3](astra62-v2/front-1.json) | [S3](astra62-v2/top-1.json) | [S3](sol62-v2-half-second/front-1.json) | [S3](sol62-v2-half-second/top-1.json) |
| V2 | 3 | 4.5 | S0 | [S3](astra63-v2/front-2.json) | [S0](astra63-v2/top-2.json) | [S3](astra62-v2/front-2.json) | [S0](astra62-v2/top-2.json) | [S1](sol62-v2-half-second/front-2.json) | [S0](sol62-v2-half-second/top-2.json) |
| V3 | 1 | 7.4 | S1 | [S3](astra63-v3/front-0.json) | [S0](astra63-v3/top-0.json) | [S3](astra62-v3/front-0.json) | [S1](astra62-v3/top-0.json) | [S2](sol62-v3-half-second/front-0.json) | [S1](sol62-v3-half-second/top-0.json) |
| V3 | 2 | 5.9 | S3 | [S3](astra63-v3/front-1.json) | [S3](astra63-v3/top-1.json) | [S3](astra62-v3/front-1.json) | [S3](astra62-v3/top-1.json) | [S1](sol62-v3-half-second/front-1.json) | [S3](sol62-v3-half-second/top-1.json) |
| V3 | 3 | 4.5 | S0 | [S0](astra63-v3/front-2.json) | [S0](astra63-v3/top-2.json) | [S3](astra62-v3/front-2.json) | [S0](astra62-v3/top-2.json) | [S3](sol62-v3-half-second/front-2.json) | [S0](sol62-v3-half-second/top-2.json) |

All 36 response IDs are distinct. The saved request hashes match the same image bytes and prompt with only the model changed. Each case is scored once by exact label match after trimming whitespace. These three repeated speeds cover S1, S3 and S0. S2 is absent, so the scores are descriptive.
