# Library audit · 31 December 2026 PKT

Run `python -m scripts.audit_library` from the project root after building the runtime. Use `--only blade_bloom B060-1` for a focused check. Use a new `--output storage/audit-fresh` directory to force a fresh run after a browser, validator, flag asset or audit script change. The cache checks the runtime and configuration hashes only.

Each case validates against Scene and runs two complete preflights in headless Chromium. A mismatch in the returned summaries, a validation error or a reported simulation warning fails the command. Each recipe uses its first file ID and merges settings and presentation onto template defaults. Multiple source cuts sharing the same recipe count once. The CLI can vary title, palette and parameters, so preflight every actual production batch separately.

A full run writes storage/audit/summary.csv. Individual JSON files include goal details where available. Default templates also get JPEG strips at 4%, 25%, 52%, 78% and 98% of the timeline at 270 × 480. Motion measures mean absolute channel change between downsampled frames. Contrast is the lowest sampled standard deviation across pixels and channels. Cues counts audio events through the last sample. Blank metric fields indicate recipe-only checks.

## Straight paddle correction

B060-1, B060-2 and B060-3 share a single four-arm straight paddle recipe. At seed 42 the old ten-second scene reached 84 marbles without releasing them. The twelve-second scene released at 9.275 seconds. A CLI production run resumed from the saved manifest after a service interruption and downloaded a 10,163,587-byte 1080 × 1920 H.264 MP4 at 30 fps. QA passed dimensions, duration, frame rate, audio and visibility. Five decoded frames showed multiplication, pressure, burst and settling. Reproduce with the API and worker running using `./simstudio produce --reference B060-1 --seed 42 --output storage/auditVideos --json`.

## Scope

The replay comparison covers simulation summaries. It cannot establish frame-level identity across browsers, artistic quality, fidelity to every reference, or reliable endings at arbitrary seeds. The preview samples include the HUD. Low motion can be appropriate for a quiz. Manual checks included Blink, Star Maze, Lissajous, Loom, Blade Bloom and Kite Rescue. The full catalog was not individually encoded or watched in this audit.

## Results

[Per-case results](quality-audit.csv) cover 300 defaults and 1,091 recipe rows at seed 42. All 1,391 validated and replayed with matching summaries and zero remaining preflight warnings after the duration correction. The reports total 4,181,760 simulation steps per pass. All 300 default strips showed measurable change and logged at least three cues. The two Python test files tests/test_library_audit.py and tests/test_studio.py passed 35 tests with one dependency deprecation warning.

## Seed comparison and rebuild

The CSV records the full audit before the seed changes. All 300 templates varied using remix. Six initially gave identical samples with only the seed changed. Stripe Keys now varies drop order, Moon Mail changes orbit phase, Ladder Loop varies its starting side, Wish Lamp varies smoke direction and amplitude, Ant Bridge varies sag and rider height, and Theater varies the first occupied seat. Seed 42 retains the original layout.

After the production build, all six defaults and their six affected recipes passed repeated preflight. A separate eight-template rerun covering the changes found no identical seed pairs. I compared the six pairs visually at 46% of the timeline. The final build received targeted verification. The original full sweep remains tied to its recorded runtime hash.

To reproduce the frame comparison run `python -m scripts.check_variations` or use half-open index ranges with `--start 0 --stop 100`, then 100–200 and 200–300. The first range also decoded all 250 flag entries. This compares three frame samples at seeds 42 and 43. A visible difference does not establish unique outcomes for every seed.
