# Local performance

One Linux workstation run using four available CPUs, Python 3.12.13, headless Chromium 153 and FFmpeg n8.1.2. Other workloads may have been active. Repeat with make benchmark. See local.json for the raw report. The simulation numbers measure four five-second preflights after one warmup, including trajectory checks. They exclude graphics.

| Template | 10 bodies, steps/s | 50 | 100 |
|---|---:|---:|---:|
| escape_circle | 222222 | 96000 | 46243 |
| peg_race | 88889 | 31455 | 10794 |
| pendulum | 324324 | 55427 | 27875 |
| vortex | 375000 | 80402 | 37500 |
| territory | 227488 | 105727 | 53691 |

Two-second Orbit Break, 720 × 1280 at 30 fps, CPU libx264 veryfast, including launch, preflight, mux and media QA, took 7.63 seconds (7.87 output fps). Measured CPU time was 5.71 seconds from Python and reaped child resource counters. Peak RSS was 71,196 KiB for the measuring process and 168,316 KiB for the child high-water statistic. This is not a sum over concurrently live processes. An independent decode and H.264 transcode to a null sink ran at 66.07 fps. One editor observation in headless Chromium showed 23 preview fps at portrait 1080p, a short sample only. GPU utilization was unavailable.

## Five-job batch

Elapsed time is measured from claim to registration. Each job starts a new process and browser. Small sample sizes emphasize startup cost.

| Template | Output | Frames | Seconds elapsed | Effective fps |
|---|---|---:|---:|---:|
| escape_circle | 1080×1920 30 fps mp4 | 30 | 9.74 | 3.08 |
| peg_race | 360×640 30 fps mp4 | 60 | 5.69 | 10.54 |
| pendulum | 360×640 30 fps mp4 | 60 | 5.71 | 10.51 |
| vortex | 1080×1920 60 fps mp4 | 60 | 15.81 | 3.79 |
| territory | 360×640 30 fps webm | 60 | 10.86 | 5.53 |
