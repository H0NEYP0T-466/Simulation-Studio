# Verification journal

First vertical slice, Dec 18. Built separate SPA and worker runtime bundles. Browser smoke on loopback saved Orbit Break, submitted 30 portrait frames and displayed the queue. Worker produced 1080×1920 H.264 in MP4, 1 s, decoded peak 0.487, motion 3.87, 240 simulation steps. HTTP download matched the disk file byte-for-byte. Local Chromium headless shell 153, Python 3.12, Node 22.

Five-template expansion. Actual five-item batch via tests/render_batch.py completed and downloaded with QA, including a 60 fps vertical Tidal Core and silent WebM. Two additional CLI submissions completed. Generated and validated 100 CLI scenes. Vitest 8 passed including 100 trajectory checks. Pytest 5 passed after correcting DELETE size handling. Browser workflow passed in headless Chromium with save/import, video playback and download. Checked desktop editor and template gallery, mobile library. Fixed false low-motion warnings for angular coordinates. Two-second peg races can end without a finisher.

## Final pass on the local release

* Pinned Python dependencies installed in a fresh .venv. A separate locked npm ci succeeded from offline cache. Production Vite UI and IIFE runtime builds passed. Original environment has Chromium 153.0.8010.12 available via STUDIO_CHROME. No fresh Chromium download, physical air-gap or different Linux distribution was tested.
* Started the production build with make start. API and worker restarted during development, retaining completed records. Alembic baseline bootstrapped both a fresh profile and the pre-migration SQLite database. Ruff, mypy with untyped body checks, TypeScript strict build, ESLint, 9 Vitest and 5 pytest checks passed. Job tests exercised two competing claims, database reconnect, forced stale lease, stale writer rejection, failure, retry and cancellation. Abrupt host power loss was not tested.
* Playwright workflow passed with the separate diagnostics overlay, Timeline, JSON round trip, project save, actual job, SSE-driven completion, WebM playback and download. Visual inspection included desktop and mobile screenshots. Browser test required running outside the restricted process sandbox. Starlette warned about TestClient transport deprecation. Vite warned about bundle size.
* 100 generated scenes, seeds 800–899 across five templates. First three-second preflight reported no finisher for peg_race 876. Increased just that scene to six seconds. Validated all 100 again and preflight returned 100 reports with zero warnings. No claim that all 100 were encoded.
* Latest real five-scene integration run passed and downloaded each file. ZIP contained eight entries per video. An intentionally short two-second race produced a no-finisher warning. Video validity and simulation outcomes are separate.
* Compared unshifted decoded MP4 PCM to a fresh synthesis from replayed runtime events via scripts/verify_audio.py. Correlations in template order were 0.99794, 0.99976, 0.99990 and 0.98950. The fifth clip was deliberately silent. This exercises exported audio timing. Live Web Audio latency was not measured.
* Showcase Orbit Break 8124 completed 240 frames, 8 seconds, 1080 × 1920, 30 fps in 46.53 seconds. H.264 with audio, peak 0.487, 19 escapes, no QA warnings. Saved local pack storage/orbit-break.zip. Additional one-second 60 fps example in storage/tidal-core.zip.

See [measurements](../benchmarks/README.md) and [open work](known-issues.md). The test artifacts and local database are intentionally ignored by Git.

## Archive expansion, December 18

- Added 95 hand-authored recipes to the original five. [Archive notes](archive/README.md) document 1,282 indexed files, 1,255 sampled visually and 27 undecodable additional cuts. Full-length review and individual concept coverage are still open.
- Built both production bundles with strict TypeScript. Ruff, mypy, ESLint, Prettier checks on changed TS files, 5 Pytest tests, 113 Vitest tests and 2 Playwright workflows passed. Coverage includes seeded replay across schedules, all new default trajectories, additional generated scenes, split limits, brick depletion, contact rules, shuffle answers, puzzle replay, popcorn and bubble timing.
- The isolated collection profile ran a batch of 85 exports and a second batch of 16 including a repeat of Patient Zero after color tuning. All 101 outputs covering 100 different template IDs passed technical checks, frame counts, HTTP download size checks and ZIP checks. Two one-second portrait exports ran at 1080×1920 and 30/60 fps. Other exports were two seconds at 360×640 and 30 fps. Snow used silent WebM in the first batch. Plinko Rush reported no winner within two seconds. Local evidence is in storage/results.json and storage/selected.json. These reports are ignored and overwritten on later integration runs.
- Visually inspected a preview frame for each of the first 85, multiple decoded frames from the additional 15 and the gallery. Rechecked storm, lighthouse and harmonic flower at a higher sampling rate to separate phases. Browser tests covered paging, archive-range search, filtering, favorites, editing and exporting Ink Horizon plus the existing full project, video and download workflow.
- Tests used a loopback server with local Chromium. The Vite chunk size warning and Starlette TestClient deprecation remain. Full-size long-duration encoding of every template and every possible parameter combination remains untested.

## Seeded variation, December 19

- All 100 templates now offer Dynamic mode. The prior scene rules remain available through Classic. Five templates use named content pools. The editor, API and CLI share numeric limits, explicit answer assignments and seed behavior. See [variation](variation.md).
- The CLI generated and validated 100 two-flag scenes with 200 unique answer codes starting at seed 1000. The API test also allocated all 250 codes across 125 scenes with grouping off and returned HTTP 409 when asked for a 126th. The generated configurations are separate from the small encoded test batch.
- Local Chromium decoded the 250 flag assets. Comparing three sampled frames per template with the HUD, caption and spark effects disabled found different frame sequences for seeds 42 and 43 in all 100 templates, both with fixed settings and with numeric variation. This compares encoded frames for one seed pair. It cannot assess visual originality.
- Four Playwright workflows passed including the Ireland and Germany selection, JSON import, mixed batch, gallery and project workflow. Inspected the editor, batch workspace, flag artwork, frames from a decoded flag MP4 and all eight One Stroke solutions. Adjusted the crown path to avoid backtracking.
- An export using mismatched schema and renderer builds failed. After rebuilding both bundles and restarting the test service, its retry completed. The subsequent eight exports passed technical QA, download size and ZIP checks. They covered flag, combination, fit, one_line, mosaic, wrap, propeller and peg_race at 360×640 for two seconds each. The race emitted a no-finisher warning. Finish or pause queued work and deploy matching bundles together when the contract changes.
- Rebuilt after correcting default-seed restoration. The updated Playwright tests passed for the flag editor and mixed batch. The editor showed Vietnam and Seychelles with grid size 12, Montenegro and Venezuela with grid size 8, then restored the original answers and grid at seed 42. All 100 saved flag configurations passed CLI preflight without warnings. Local examples are under storage/flags-100-dynamic and the report is storage/flags-100-qa.json.
- Final production build, Ruff, mypy, ESLint, strict TypeScript, eight Pytest and 118 Vitest tests passed. Two runs under high system load timed out on different swarm templates at five seconds. The four pairwise swarm replay tests now allow 30 seconds, with the same physics steps and assertions. Vite's chunk-size warning and the Starlette test-client deprecation remain.

## Machine progression, December 19

- Reviewed A002, A011 and A034 notes, the A011 progression sheet, A034 contact and pack logic and the related press concepts. Planetary Mill previously started with 60 active marbles. Its new default starts with one and reaches a limit of 96. Nine machine recipes now share the chamber goal.
- Exercised six generated settings per machine with seeds 42–47 and a ten-second duration in Node. All 54 reached a burst between 6.08 and 8.25 seconds. Planetary Mill ranged from 6.42 to 8.00 seconds. Node and Chromium can differ slightly. Check ending uses the worker runtime.
- Ran the real queue on an isolated profile and downloaded a ten-second 1080×1920 H.264/AAC MP4 at 30 fps. Chromium preflight reported 95 splits and 76.6% sampled coverage at the burst, 7.525 seconds into seed 42. Inspected decoded frames before, during and after the break. Added outlines to protect text during the shatter and re-exported. The second video passed media QA without warnings. Correlation of the decoded audio and replay synthesis was 0.9998. Local files include storage/planetary-mill.mp4, storage/planetary-mill.scene.json and storage/planetary-mill.jpg.
- Production build, type checks, lint, 9 Pytest tests, 122 Vitest tests and 6 browser workflows passed. Tests cover contact and recharge, a full pool without spatial fill, rupture and dispersion, deterministic replay, old files, the inspector and batch warnings. Full-length MP4 inspection in this pass covered Planetary Mill. Other machines were tested in the simulation.

## Remaining template outcomes, December 19

- Reviewed the remaining 91 installed templates. Added Finish defaults, explicit viewer prompts, simulation results, end cues, an inspector check and preflight warnings. Nine machine recipes retain Fill & burst. [Rules by template](endings.md) describe scoring, physical triggers and choreographed sequences. The scope here is the installed catalog. A complete playback review of every archive cut is still open.
- Examined three Chromium frames per default and checked decoded samples from 12 worker exports. Fixed a duel finish on the wrong side, repeated supernova resets, timing of eliminations, premature completions, an undersampled hammer strike and a late hourglass collection. A browser regression exposed a shared quiz and result panel selector. Separated those panels and reran the suite.
- [Measured results](ending-checks.md) cover 91 ten-second default runs in the rebuilt Chromium runtime and 182 generated variations in Node. All reached an outcome without preflight warnings. Deliberately restricted runs exercise incomplete goals separately.
- A local isolated worker rendered and downloaded 12 ten-second 360×640 MP4s at 30 fps with audio. Event Horizon, Heartbreaker, Closing Time, Tower Duel, Power Drop, Patient Zero, Last Thread, Shell Break, Petal Engine, Flag Decoder, Crest Rider and Totality passed video QA. Decoded audio correlations against replayed cues ranged from 0.99676 to 0.99990. The local storage/finish-samples.zip holds those videos and scene configs. The 12 were exported before the final changes to Cascade, Hourglass, shield charging and escape orbit placement. The full catalog was not re-encoded at 1080p.
- Production build, Ruff, mypy, ESLint, TypeScript, 10 Pytest tests, 129 Vitest tests and 7 Playwright workflows passed. Vite bundle size and TestClient deprecation warnings remain.

## Visual review, first 20 numbered folders

Inspected chronological images from 30 cuts in A001–010 and B001–010. Added 14 drives to the 100-template catalog. Verified the production build, Ruff, mypy, ESLint, TypeScript, 12 pytest and 146 Vitest cases. An isolated CLI run generated, preflighted, submitted and downloaded 15 ten-second 270×480 MP4s at 24 fps with all 14 new drives and both wave axes. All passed QA. Inspected one frame per second across each export. The sifter initially failed pressure checks with three seeds because unreachable space was counted. Reran all three after correcting its domain. See [visual review](archive/visual-review.md).

## Visual review through A020 and B020

60 cut IDs mapped to 33 recipes. Expanded to 128 templates and added exact cut presets to the gallery, JSON download and editor. 12 pytest, 163 Vitest and 8 Playwright cases passed. Build and static checks passed. A 20-video batch and seven more MP4s exercised every recipe row through A020 and B020 across the first three runs. The cuts were inspected separately even where playback rules were shared. Checked one rendered frame per second. Corrected the return limits of the B011 cups and the travel of B013, tested extreme strokes, then inspected the revised exports. New MP4 checks used 270×480 at 24 fps. The additional two-scene production test confirmed identical job IDs and usable sidecars on a repeated command. Runtime changes now invalidate the CLI batch key. These checks do not establish full-resolution coverage.

## Visual review through A025 and B025

75 cut IDs across 50 folders. Added nine machines and one four-stud preset. All ten ten-second 270×480, 24 fps MP4s passed QA and their one-second samples were inspected. Build, static checks, 12 pytest and 174 Vitest cases passed, including impact-driven spring response, moving hinge bounds and pressure checks. B021 and B022 now measure the playable region above the plates and between the jaws. A024 uses a segmented iris and a simplified feed. B022 removes the jaws at rupture instead of animating their detachment.

## Visual review through A030 and B030

The gallery now has 146 templates. Visually sampled 90 MP4s across 60 numbered folders, including both B cuts. The new feeds, dual hammers, rectangular presses and drainage rules passed the production build, static checks, 12 pytest, 185 Vitest and 8 Playwright tests. Inspected one frame per second across the last ten CLI exports and checked playback and filtering in Chromium. The local, Git-ignored storage/productions/review.html collects one passing ten-second 270×480, 24 fps MP4 per reviewed folder with links to the actual QA and scene files. These checks cover 51 template IDs and 60 recipes. They do not establish full-resolution performance or full playback review. The next folders are A031 and B031.

## Visual review through A035 and B035

105 sampled cuts across 70 folders map to 58 template IDs in a catalog of 152. Ten new ten-second MP4s passed technical QA and one-second samples were inspected. Two gate exports burst early. The build, 12 pytest cases, lint and type checks passed. Selecting the full catalog for the 100-scene regression exposed a hard-coded 150-ID limit. The request limit now accommodates the installed catalog. The aggregate Vitest trajectory test ran over its time budget during rendering. Split that check into individually timed tests for every template. Full rerun pending in the next checkpoint.

## Visual review through A040 and B040

Verified the ledger covers all 130 local MP4 paths in these 80 numbered folders. The ledger has 85 recipes across 72 template IDs. The full catalog now has 165 templates, including 95 Finish and 70 Fill & burst defaults. The next folders are A041 and B041. Of 2,094 local MP4 paths, 1,964 remain unsampled in this pass. Full playback, intervening frames and reference audio remain outstanding even for sampled cuts.

- Verified all 15 new recipes with the production CLI, one MP4 per rule. Inspected chronological samples from the 15 exports and four additional gate timing checks. Revised B031 and B032 bursts occurred at 6.35 and 6.20 seconds with seeds 47 and 48. B034 reached 6.40 seconds with seed 50. Numerical checks only apply to the tested settings. One separate B031 remix at seed 49 burst too late for a ten-second clip. Preflight rejects late outcomes.
- Fixed a locked inner passage in the triple transfer and an incorrect Star Catch dispatcher branch affecting older machines. The 19 latest samples use the build before the dispatch repair. Those samples exercise other branches. The rebuilt runtime has passed per-template trajectory and chamber tests. The local gallery mixes builds. All 85 clips have passing technical QA, 270×480 at 24 fps for ten seconds. The new recipes have no full-resolution export claims.
- Verified the production build, Ruff, mypy, ESLint, TypeScript, 13 pytest tests and 441 Vitest tests. The increase includes splitting aggregate trajectory and pressure tests into separate cases per template. The API test includes generation of 100 configurations using the full catalog as the selection. A Chromium playback check loaded 85 review entries, found both A036 activities and played the lightning bolt variant.

All eight Playwright workflows passed against the rebuilt production runtime. Replayed each of the 85 gallery scene configurations with the rebuilt Chromium worker. The score, burst timestamp, result object and warning list matched the stored preflight on all 85. This comparison covers simulation results. It does not establish encoded byte equality. In a separate Node/Vite replay only 15 matched the selected outcome fields exactly, including event timing. B025-1 missed the burst in that environment. Use the worker preflight for production decisions.

## Visual review through A045 and B045

The ledger matches every MP4 path in the first 90 numbered folders. 157 sampled cuts map to 101 recipes across 87 template IDs. The full catalog has 179 templates, including 101 Finish and 78 Fill & burst defaults. This batch adds 14 templates and 16 presets from 27 separately sampled cuts. Reference audio and intervening frames are unverified. See [visual review](archive/visual-review.md) for the mechanics, assumptions and limits.

- Fixed overlapping cam area estimates, pressure stalls at discharge ports, a fuse shortcut across touching fruits, late ice tile removal and early sun hits. Tested the fuse at six grid sizes. The new folder search includes matching base templates.
- Verified the production build, Ruff, mypy, ESLint, TypeScript, 15 pytest cases, 488 Vitest cases and nine Playwright workflows. The combined test process was interrupted during Vitest. A separate full run with two Vitest workers passed. FastAPI's test client reported an httpx deprecation warning. Vite reported chunks exceeding its size advisory.
- Preflighted all three A045 activities using the CLI dry run. Tested folder-based recovery of an interrupted 16-video production. The original reference list and expanded folder list resolved to the same manifest. All 16 ten-second clips passed technical QA at 270×480 and 24 fps. Inspected decoded one-second samples from every export. No new full-resolution claims.
- The local comparison page contained 101 passing exports. Verified folder filtering and clover playback in Chromium. All 101 saved scenes reproduced their recorded score, burst time, outcome and warnings in the rebuilt Chromium runtime.

## Visual review through A046 and B046

Sampled five additional MP4s, including all three A cuts. All 162 MP4 paths in 92 folders have an entry. The 104 recipes use 90 template IDs. The catalog now has 181 templates, 102 with Finish and 79 with Fill & burst. 1,932 inventory paths remain unsampled in this pass. Resume at A047 and B047.

A closer look at the B046 counter revealed an overflow message. Replaced the provisional score goal with the attempted load rule, then tested a load exactly at capacity followed by overflow. Inspected one-second samples of the revised race, folding iris and cam discharge. All three passed QA at 270×480, 24 fps, ten seconds. The race shows a three-lane lap board with brighter colored lanes. In the final batch seed 44 reached a requested load of 101 at 8,700 points while respecting the physical pool limit. The larger archive load and exact timing remain approximations.

Verified the production build, type checks, lint, 15 pytest and 498 Vitest cases, local playback of A046-1 and replay of all 104 gallery outcome summaries in Chromium. Gallery examples span multiple builds. The nine editor and queue browser workflows were last run at the previous 045 milestone.

### Closing score checks

Inspected enlarged closing counters for the first B041–045 cuts. Added Pinball Drum's 2,000-point exit score and changed Spiral Jackpot to credit 1,500 per completed descent. The seeded B045-1 export showed 12 finishers for 18,000 points shortly after rupture and 16 for 24,000 points at the end. The revised B044 and B045 exports passed technical QA. A regression check requires all four switch counts to agree with the total number of entrants once the track drains.

The gallery contains one passing clip for every one of the 104 ledger rows, with the expected template and pinned values. All 19 recipes added for folders 041–046 have ten-second 270×480 samples at 24 fps. All 104 preflight outcome summaries matched in Chromium after rebuilding. Rechecked local page playback and the 15 Python tests.

The final build passed TypeScript, ESLint, Ruff, mypy, all 499 Vitest cases and all nine Playwright workflows. The FastAPI test client deprecation and Vite bundle size advisory remain.

## Visual review through A050 and B050

Inspected chronological samples from 20 more MP4 paths. The running totals are 182 paths in 100 numbered folders, 116 recipes using 101 template IDs and a catalog of 192 templates (107 Finish and 85 Fill & burst). The CLI produced twelve ten-second 270×480 MP4s at 24 fps for the eight folders. All passed media QA. I inspected one frame per second from each export. The offline gallery played the selected A050 clip, and all 116 saved summaries matched Chromium replay. Rendering and checks ran separately after the isolated server wrapper exited during shutdown.

Build, type checks, lint, 535 Vitest and 16 pytest cases passed. All ten browser tests passed after using role selectors to distinguish the Seconds input from Split Seconds and select the Housing combobox. This pass does not verify every intervening source frame, audio matching, or full-resolution rendering of these new scenes.

## Visual review through A052 and B052

Sampled all ten cuts from four additional folders. Six new recipes bring the ledger to 192 MP4 paths across 104 numbered folders, with 122 recipes covering 107 Studio template IDs. The catalog has 198 templates (109 Finish and 89 Fill & burst). This leaves 616 numbered folders and 1,902 MP4 paths including extras. The next folders are A053 and B053.

All six recipes produced ten-second 270×480 MP4s at 24 fps with passing QA. I inspected one frame per second from each export. Paint Flood initially used hard-to-distinguish brushes and nearly coincident paths. The revised seed 44 render ended at 97 to 99, with readable colors and 196 of 225 squares painted. The Flex Shaft default initially burst at 9.6 seconds. Opening the tip clearance and adjusting recharge moved the burst into 7.45–7.825 seconds across eight Node runs for seeds 42 through 49 with the four-link preset.

The build, lint, type checks, 16 pytest cases, 556 Vitest cases and ten Playwright workflows passed. The revised brush run also passed a focused test rerun, a fresh production build and the browser suite. All 122 saved outcome summaries matched replay in Chromium. The latest 18 gallery exports from folders 047–052 passed the encoded waveform comparison against the current simulation cues. The correlation range was 0.99724–0.99997. These measurements check Studio audio timing only. Source audio, full-speed review and full-resolution exports of these recipes remain unverified.

## Visual review through A055 and B055

Reviewed chronological samples from fifteen additional paths and implemented nine rules. The catalog has 207 templates, with 116 Finish and 91 Fill & burst. The ledger covers 207 paths across 110 folders with 131 recipes using 116 template IDs. This leaves 610 numbered folders and 1,887 paths including extras.

All nine folder recipes rendered ten-second 270×480 MP4s at 24 fps and passed QA. All 131 gallery outcomes matched Chromium replay. The build, type checks, lint and 584 Vitest tests passed. Sector occupancy was corrected after seed 42 failed to rupture. Eight seeded reruns passed. One-second export samples revealed a lingering white flash at the end of both collapses. The pulse envelope now reaches zero before the end.

Re-rendered the two orbital clips and checked the flash clears in the last samples. Both replacements passed QA. Audio waveform correlation with Studio cues ranged from 0.99850 to 0.99995 across the nine clips. All 16 pytest tests passed with the existing TestClient deprecation warning.

## Visual review through A057 and B057

Twelve additional sampled cuts map to eight recipes. The ledger now covers 219 MP4 paths from 114 numbered folders, 139 recipes and 124 template IDs. Studio has 215 templates, with 118 Finish and 97 Fill & burst. All eight new 270×480, 24 fps, ten-second exports passed QA and their encoded audio correlated with the cue mixes at 0.99884–0.99982. Inspected one frame per second from each. Moved the tower base up for caption clearance. The 12 focused physics and scoring tests passed. Lucky Seven completed without warnings at seeds 40–59 and 123 with the pinned recipe after the late drop adjustment.

## Visual review through A058 and B058

Eight sampled MP4 paths added, including both pressure-column cuts. All five new recipes produced passing ten-second clips at 270×480 and 24 fps in the isolated Hermes run. Inspected one frame per second per clip and checked encoded audio against simulation cues. The updated gallery includes 144 recipes from 129 templates. There are 220 catalog templates. The ledger covers 227 paths in 116 numbered folders.

Early tests exposed missed splits on capsule contacts during overlap recovery and on entry into the air stream. Corrected those contacts, adjusted recharge and pinned widths. Other speeds and opening angles can still produce late or missed endings. Check every variation before committing to expensive renders.

## Visual review through A060 and B060

Eleven more MP4s sampled across four folders. Seven recipes added, including three extensions of existing systems. This brings the ledger to 238 paths, 120 numbered folders and 151 playable recipes across 133 templates. The catalog has 224 templates.

The nine ten-second 270×480 H.264 exports at 24 fps included both A056 recipes after the floor adjustment. All passed worker QA. Inspected one decoded frame per second and checked playback and search on the 151-clip local review page. The regression suite and audio check caught a routing error where Sector Trap used the drain system. Restored its machine routing and rebuilt. All 151 saved preflight signatures matched for score, result, burst time and warnings. The 29 recent encodes correlated at 0.99850–0.99995 against regenerated Studio cue mixes. This comparison does not cover source audio. All 16 Python and 11 Playwright tests passed, including the crown controls and export.

## Visual review through A062 and B062

Twelve MP4 paths, eight recipes and three new templates bring coverage to 250 paths across 124 folders and 159 recipes across 136 templates. Studio has 227 catalog entries. Each new recipe produced a ten-second 270×480 H.264 clip at 24 fps. Inspected one decoded sample per second from all eight and compared generated audio with the encoded tracks. The two transit banners originally hid their final hit totals. After correcting them, both rerenders passed and showed 83 with 84/96 and 97 with 96/96. The eight latest mixes correlated at 0.99961–0.99997.

The full simulation suite passed 677 checks after regenerating the contract. The final result-caption adjustment passed all 16 focused tests. All 17 Python tests and 12 browser tests passed, including an API batch of 100 configurations, per-template limits and the editor's conditional transit controls. Vite still reports a large chunk warning. Hermes currently reports an AnyIO pytest deprecation warning.

## Visual review through A064 and B064

The ledger now covers 261 MP4s in 128 folders and 166 recipes across 139 templates. Studio has 230 templates. Initial tests caught a late roof release, a late shower and a stalled drain. After adjusting the flight speed and wall guidance the seven recipes reached their goals at seeds 40–51. All seven ten-second 270×480 H.264 clips at 24 fps passed QA. Inspected one sample per second from each export. Correlation with regenerated audio was 0.99675–0.99992. All 166 saved preflight signatures matched on score, burst time, result and warnings. The production build, 696 Vitest tests, 18 Python tests, 12 Playwright tests, Ruff, mypy and ESLint passed.

## Visual review through A066 and B066

The ledger covers 271 MP4s in 132 folders with 172 recipes across 142 of the 233 templates. The first seed sweep caught a jammed rotor and stragglers after the fountain. After correcting the vanes, retraction and falling arc, all six recipes finished at seeds 40–51. All six ten-second 270×480 exports at 24 fps passed QA. Inspected one frame per second from each and checked local playback. Audio correlations ranged from 0.99963 to 0.99997. All 172 saved preflight signatures matched.
The production build, 718 Vitest checks, 19 Python tests, 13 Playwright workflows, Ruff, mypy and ESLint passed. The browser suite includes switching brush modes and downloading the edited configuration.

## Visual review through A068 and B068

Reviewed 283 MP4s in 136 numbered folders. There are 180 production recipes across 147 of 238 templates. The eight recipes passed the seed sweep from 40 through 51. Each ten-second 270×480 MP4 at 24 fps passed worker QA and was sampled at one frame per second. The original 180 signatures matched. Visual inspection then caught a marble still bouncing in a cleared arena. The revised grouped escape has a narrower gap, a real exit and an arc finale. Reran all 12 escape seeds, the 16 focused tests and the production build. Rendered and inspected the corrected shot. The latest eight audio correlations span 0.99467–0.99992. The API and UI passed 19 Python and 13 browser tests before the final ring change. The full Vitest run was interrupted and needs repeating.

## Visual review through A070 and B070

Every one of the 295 indexed cuts in these 140 numbered folders has a ledger entry. There are 188 recipes across 152 of 241 templates. The original converting wall missed six of twelve seed deadlines. After adjusting release delay, homing and speed, all twelve seeds cleared 182 bricks in 7.01–8.91 seconds. The remaining seven presets also reached their goals at seeds 40–51.

All eight ten-second 270×480 MP4 exports at 24 fps passed QA and were inspected at one frame per second. Audio correlations were 0.99875–0.99984. All 188 saved preflight signatures matched, including the revised escape. The production build, all 770 Vitest checks, 20 Python tests, 13 browser workflows, Ruff, ESLint and mypy passed. Offline range discovery returned 188 unique reference IDs. The API preflight for A069-A070,B069-B070 returned eight scenes without warnings. Production rendering for those folders was tested using their explicit comma-separated IDs.

## Visual review through A076 and B076

The ledger covers 325 MP4s in 152 numbered folders, with 206 recipes across 155 of 243 templates. Added Gate Drop and Figure Eight Swarm. The first tests found an inverted crystal mask and an airborne ninth marble. The corrected crystal cleared all 171 cells for seeds 40–60. The revised cup preset landed all nine for seeds 40–139. All other new settings reached an ending at seeds 40–51 in the Node sweep.

The production build and 42 focused Vitest checks passed. The range command rendered 18 ten-second 270×480 MP4s at 24 fps. The process was interrupted with 16 exports complete. Repeating the same command resumed production. All 18 passed worker QA and were visually sampled at one frame per second. The regenerated review page lists 206 clips. Full suite, gallery playback and audio rechecks were interrupted or unconfirmed at this checkpoint.

## Visual review through A080 and B080

345 cuts across 160 folders now map to 218 recipes in 157 of the 243 templates. For the twelve recipes from 077–080, seeds 40–51 reached the intended ending. A quick finish in B077 led to a tighter gap. B080 now delays each release and slows the volley. At seeds 40–64 the new ring race resolved in 6.29–8.06 seconds and the orbs in 5.92–8.63 seconds.

All twelve ten-second 270×480 MP4s at 24 fps passed worker QA. Inspected each export at one frame per second. Confirmed gallery search, playback and reference notes in Chromium. The 30 exports from 071–080 had correlations of 0.99402–0.99997 against their regenerated Studio event tracks. This tests encoded cue timing, not similarity to the original soundtracks.

The production build, 821 Vitest checks, 21 Python tests, ESLint, Ruff and mypy passed. Browser workflows and replay comparisons are tracked separately.

## Visual review through A081 and B081

350 playable cuts from the first 162 folders have 221 recipes across 158 of 244 templates. B081-3 is an additional empty file. All three new recipes resolved at seeds 40–51. Each ten-second 270×480 export at 24 fps passed QA and was inspected at one frame per second. Audio correlations were 0.99401–0.99964. The six focused checks passed after correcting the jammed-shutter test to expect the engine's explicit timeout. The finite default sweep, production build, Ruff, mypy and ESLint passed. The earlier browser run stopped after eleven passes.

All five remaining browser workflows passed on the 081 build, including editable ray counts and JSON export. All 21 Python tests passed.

## Visual review through A082 and B082

The first 164 folders contain 355 visually sampled cuts plus the empty B081-3. There are 224 recipes across 159 of 245 templates. The CLI coverage report reads the checked-in file counts and manual ledger. The offline planner returned twelve batches for all 224 recipes at size twenty.

A082 and B082 reached the expected goals at seeds 40–51. All three ten-second 270×480 exports at 24 fps passed QA. Inspected one frame per second per export. Audio correlations were 0.99709–0.99964. All 224 Chromium replay signatures matched on score, burst time, result and warnings before the slit cue fix. A regression test caught the lack of intermediate events in the slit simulation. It now emits a cue at the crossing or obstruction. The focused tests and repeat render passed.

The corrected slit export had 44 cues and an audio correlation of 0.99930. All 22 Python tests and 17 Playwright workflows passed. The full Vitest retry was interrupted after 734 passes, including the corrected event checks.

## Visual review through A083 and B083

361 cuts sampled across 166 folders include one partial recovery. The empty file B081-3 remains separate. The 227 recipes use 160 of 246 templates. All three new settings reached their goals at seeds 40–51. The three ten-second 270×480 MP4s at 24 fps passed QA and were inspected at one frame per second. Audio correlations were 0.99822–0.99995. The build and all 843 Vitest tests passed in two groups (628 and 215). In Chromium the recovered cut opened with 184 final pairs and the ending check reported 287 meetings at 9.32 seconds.

All 22 Python checks passed.

## Visual review through A084 and B084

The first 168 numbered folders contain 366 visually sampled clips and the empty B081-3. The 230 reviewed recipes use 161 of 247 installed templates. All three new recipes reached their goals with seeds 40–51. The tower landed eighteen floors, the rotor burst between 6.83 and 7.42 seconds and the last reservoir return landed at 9.34–9.43 seconds in ten-second runs.

All three ten-second 270×480 MP4s at 24 fps passed QA. I checked one frame per second from each export. Audio correlations were 0.99927–0.99954. Chromium matched all 230 saved preflight signatures for score, burst time, result and warnings. The two focused browser tests passed, including editing the final fan to 212 rays. All 22 Python tests passed.

The strict production build, lint, Ruff, mypy and all 849 Vitest cases passed in three groups of 219, 251 and 379.

## Visual review through A085 and B085

The ledger now covers 372 sampled cuts, including two partial recoveries. One additional file is empty. The 233 reviewed recipes use 162 of 248 templates. The offline planner returned twelve batches at size twenty. At seeds 40–51 all eleven balls landed by 7.87 seconds, all the rotors released by 7.45 seconds and all the duet runs scored 197 pairs by 9.49 seconds.

I inspected one frame per second of the three ten-second 270×480 MP4s at 24 fps. All passed QA and audio correlation ranged from 0.99958 to 0.99970. Cup five won the first export outright. The original is a tie. The rotor burst at 7.425 seconds. The last group of 160 pairs arrived together.

Strict build, ESLint, mypy, Ruff, 22 Python tests and two focused browser tests passed. The editor accepted 194 pairs for B085-3. Vitest passed 33 ending and optics tests, a local 36-run seed check and 14 selected replay and trajectory tests. Late and misdirected rays independently prevent a win.

## Visual review through A086 and B086

The 172 numbered folders account for 377 visually sampled cuts plus the empty B081-3. The ledger holds 236 recipes using 163 of 249 installed templates. It includes two partial recoveries. The planner returned twelve batches at size twenty. There are still 1,716 pending paths, including 66 outside numbered folders.

At seeds 40–51, Crosscourt collected all 94 orbs at 8.65 seconds, the Halo rotor burst between 6.97 and 7.88 seconds and the last 322-mirror fan focused between 9.40 and 9.57 seconds. All three ten-second 270×480 MP4s at 24 fps passed QA. I checked frames at one-second intervals from all three. Audio correlations were 0.99904–0.99989.

The strict production build, ESLint, Ruff and mypy passed. Vitest passed 36 ending and optics cases plus nine selected trajectory and replay checks. The 23 Python tests passed. The live CLI compact schema for flat_focus returned three controls and the correct limit of 400. The local review page listed 236 QA-passing exports across the saved builds.

All 21 Playwright workflows passed, including playback and download. The current Chromium build matched all 236 saved score, burst time, ending and warning signatures.

## Paddle profiles and review through A087 and B087

The 174 numbered folders contain 382 visually sampled files including two partial recoveries, plus one empty file. Of 2,094 indexed paths, 1,711 still need review. The 239 reviewed production recipes use 164 of 250 installed templates. A size-twenty offline plan yielded twelve batches. The offline review page contains 239 exports across the saved builds.

All three 087 recipes reached the goal at seeds 40–51. The 138 tiles cleared by 7.82 seconds, the rotor burst by 7.10 seconds and all 207 quartets landed at 9.46 seconds in ten-second runs. The three 270×480 MP4s at 24 fps passed QA. Audio correlations were 0.99846–0.99972. I checked frames at one-second intervals from these and all six paddle exports.

The first Ripple profile held a Spiral Bloom run too long. Reducing the wave amplitude let all 18 tested profile and machine combinations finish without warnings. The CLI ran six three-arm propeller variations with consecutive seeds 42–47, one of each shape. The six ten-second 270×480 MP4s at 24 fps passed QA and burst at 7.025–7.725 seconds. Other seeded settings also varied. These examples are local under storage/paddle-samples/index.html. Extreme combinations remain untested.

Strict build, lint, Ruff, mypy, 24 Python tests and 42 focused Vitest cases passed. The new browser test initially failed to locate a nested label. Locating the combobox by its accessible role and name fixed the test. All four selected browser workflows passed. I inspected the editor showing three Whirl arms after loading the straight four-arm cut. The full browser and Vitest suites have not been rerun on this build.

## Review through A088 and B088

The ledger covers 387 visually sampled files across 176 folders, including two partial recoveries. One file is empty and 1,706 paths remain pending. There are 242 reviewed recipes across 164 of 250 templates. No new template IDs were needed for this pair.

All three presets finished at seeds 40–51. The first timing sweep exposed a late result for some fans. The updated travel timing produced the last hit at 9.43–9.54 seconds. The exported ten-second 270×480 MP4s at 24 fps passed QA. I inspected frames every second. Runner four won, the rotor burst at 6.825 seconds and all 221 final rays reached the gold focus. Audio correlation ranged from 0.99967 to 0.99993.

Production build, ESLint, Ruff, mypy, 24 Python tests, 35 focused Vitest checks plus the local seed sweep, and three focused Playwright checks passed. The browser loaded B088-2, checked the 221-ray result and switched modes without losing the count.

## A089 and B089

392 files visually sampled across 178 numbered folders, including two partial recoveries. One file is empty and 1,701 paths remain pending. The local review page contains 245 rendered recipes across 164 of 250 installed templates.

All three recipes reached their endpoints at seeds 40–51. Three ten-second MP4 exports at 270×480 and 24 fps passed QA. I checked one frame per second and saw the 128-light wave, a rotor burst (recorded at 7.45 seconds) and 121 completed mirror laps. Audio correlations against Studio synthesis ranged from 0.99936 to 0.99997. Reference audio remains unverified.

Production build, TypeScript, ESLint, Ruff, mypy, 38 focused Vitest checks, 24 Python tests and four targeted Playwright workflows passed. The latter include switching B089-2 to four leaves and checking the final score.

## 090–091 and additional feed cuts

430 of 2,906 MP4 paths sampled, including two partial recoveries. One empty file and 2,475 pending. The updated inventory reopens previously sampled folders. 59 numbered folders have all current paths accounted for. 252 presets across 166 of 250 installed templates. Reviewers also collected preliminary observations for 092–095, outside this tally.

Seven new presets finished across seeds 40–51. The shutter initially finished at 9.74 seconds and was moved earlier. Production build, ESLint, Ruff, mypy, 20 focused Vitest tests, 25 Python tests and two focused browser workflows passed. Seven ten-second 270×480 24 fps exports passed QA. I checked frames every second. Studio audio correlations ranged from 0.99698 to 0.99972.

## 092–095 checkpoint

522 sampled files, one empty and 2,383 pending in the updated snapshot. 264 recipes, 170 template IDs used, 250 installed. Original archive review through 095, with feed backfill through A089 and B030. No new template IDs for this checkpoint.

Each of twelve presets finished across seeds 40–51. Twelve 270×480 24 fps exports passed QA. I inspected frames at one-second intervals. Audio correlations ranged from 0.99813 to 0.99998. 28 focused Vitest tests, 25 Python tests, three browser workflows, production builds, type checks and lint passed. The first validation run caught an excessive radius and a palette pin outside the template controls. Both were corrected before export.

## 096–099 checkpoint

The refreshed ledger accounts for all 198 numbered folders through 099. There are 609 visually sampled paths including two partial recoveries, one empty file, and 2,296 pending paths. 276 recipes use 174 of 250 templates. The additional feeds through 089 are now recorded.

The 12 presets reached their endpoints at seeds 40–51. Each CLI export at 270×480, 24 fps completed with no QA warnings. I inspected chronological one-second samples from each export. The B098 export showed New Zealand. Three browser checks, 25 Python tests, 16 focused Vitest checks and the production build passed. A063 was rendered again with stacked geometry.

## Archive through 105

Added Strands, Cloud Fish and Plus Arena. There are now 253 installed templates. 299 archive recipes use 183 of them. The inventory covers 210 of 720 numbered folders. See the [visual review](archive/visual-review.md) for sampling limits. The next four folders have preliminary observations only.

Preflight caught A105 reaching 96 marbles without packing. The retained obstacles prevented coverage in the full chamber. The fixtures now clear during packing and return for the burst when enabled. The existing physical density test still decides whether a burst occurs.

Verification through 105 included 25 passing backend tests, 39 passing tests across six simulation suites and three passing Chromium workflows. The browser tests covered a feed cut, editing rotor geometry and checking the Plus Arena ending. All 23 ten-second 270 × 480 MP4s at 24 fps passed technical QA without warnings. Visual inspection of one frame per second caught the rotor disappearing despite the retained rim. The corrected rendering path has a regression assertion on the post-burst fixtures. All eight archive105 tests passed again after the correction.

Rebuilt the app and runtime, rendered five replacement rotor MP4s and checked the one-second strips again. All five show the mechanism after release and passed QA without warnings. The offline gallery holds 299 clips. All 23 final exports for these folders passed the encoded audio comparison against replayed Studio cues, with minimum waveform correlation 0.99402. This compares generated audio to Studio's own mix. It does not measure similarity to reference music. The separate CLI test passed for reference lists with implicit counts, explicit undersized counts and the 200-output limit.

## Archive through 107

214 numbered folders accounted for, 686 files visually sampled plus one empty container, 2,219 paths pending. The gallery has 307 recipes using 186 of 254 installed templates. All eight new 270 × 480, 24 fps exports passed technical QA without warnings. Inspected one frame per second. The lowest correlation between encoded audio and regenerated cues was 0.99813. Production build passed with a bundle size warning. 26 backend tests, 25 focused simulation tests and the Chromium train-edit workflow passed. The browser test changed seven sections to nine. The ring regression checks that the second racer can win despite trailing 5–4.

## Archive through 110

220 numbered folders accounted for. Of 2,906 indexed files, 716 have chronological visual samples, one has no media payload and 2,189 await review. The gallery has 317 recipes using 189 of 256 installed templates. Five hundred numbered folders remain, plus the unnumbered material. Continue at A111 and B111.

All twelve exports for 108–110 passed technical QA without warnings at 270 × 480, 24 fps. Reviewed one frame per second and checked the last landing frame for the mirrored pluses. The lowest correlation against regenerated audio was 0.99452. The flag seed drew Mauritania. Sorted won the lift race. The rendered plus arena reached 302 at 8.833 seconds and released the pile. Frame zero of A109-1 confirmed two starters. Production build, type checks, lint, 27 backend tests, 40 focused simulation tests and three Chromium workflows passed. The editor workflow changed gear teeth from 14 to 17 and checked the ending. These checks cover the local adaptations and do not establish uninterrupted reference playback.

## Archive through 112

224 of 720 numbered folders accounted for, including feed cuts. Of 2,906 indexed files, 736 have visual samples, one is empty and 2,169 are pending. The 325 reviewed presets use 191 of 257 installed templates. Continue at A113 and B113.

Eight ten-second 270 × 480 exports at 24 fps passed technical QA without warnings. Reviewed one frame per second. The dynamic Ladder export started at A, while the Classic test reproduces B. Visual inspection caught a stale PERFECT caption after the signal lamps resumed. The HUD now uses the live lamp label while retaining the first successful synchronization in the event history. 34 focused simulation tests, 27 backend tests and two browser workflows passed. After the caption fix, all nine tests in archive112 passed again. The browser changed Drop to Joined and verified 83 and 89 tiles respectively.

The corrected A112-2 export showed PERFECT on three greens and CATCH 3 GREENS on both red and mixed states. Final gallery audio correlations against regenerated cues were at least 0.99591 for all eight clips.

## Archive through 113

226 of 720 numbered folders accounted for. Of 2,906 files, 746 have visual samples, one is empty and 2,159 await review. There are 328 presets using 191 of 257 installed templates. The four ten-second 270 × 480 exports at 24 fps passed QA. Reviewed frames at one-second intervals. Lowest encoded audio correlation against regenerated cues was 0.99868. The mosaic resolved 86–84 and the drifting beat was lane three. The editor test changed the answer from 12 to 16 pairs. Four simulation tests and 27 backend tests passed. Production build passed with a chunk size warning.

### Machines and Demolition consolidation

Machines now shows 27 cards for 127 designs, Demolition 6 for 13. The gallery has 150 cards across 257 concrete designs. Batch checkboxes are grouped, favorites remain per design, and archive searches retain individual matches. The underlying rendering systems remain separate where physics differ.

Verified all 123 grouped choices through deterministic API generation and editor configuration switching, CLI generation of planetary-42.json, and focused Chromium checks for gallery selection, undo, paddle controls, archive folders, Planetary Mill and batch preflight. These checks do not constitute a new video render of every design.

### A114 and B114

332 recipes reference 756 cuts. Production build, targeted lint and ten focused Vitest checks passed. Produced four ten-second 270 × 480 MP4s at 24 fps with the command below. Inspected sampled frames and endings. The rotor burst, racer three won with six, twelve petals opened and the puzzle selected C.

`./simstudio produce --folder A114,B114 --width 270 --height 480 --fps 24 --seed 114 --output storage/check114 --json`

### A115 and B115

336 recipes reference 766 cuts. Ten Python and fourteen TypeScript checks passed. Inspected four 270 × 480, 24 fps exports in storage/check115. The results were 96 marbles bursting, 16 aligned lanes, ten exposed wedges and fourteen notes. Re-exported B115 at seed 118 to storage/check115fixed after correcting the missing first cue. The event test checks all fourteen bar IDs and crossing times.

### A116 and B116

340 recipes reference 776 cuts across 232 numbered folders. The registry has 260 concrete designs. The gallery groups them into 153 cards. A116 uses Stepped, Notches and Bottle Flip. B116 adds Stacked to Size Trap. Eighteen focused TypeScript tests and ten Python checks passed, including first-contact continuity, notch timing and radius equality. The production build succeeded. Inspected four 270 × 480, 24 fps renders in storage/check116 and checked the mint alignment frame by frame around the first hold. The stacked preview revealed duplicated headings, so the generic title and objective are suppressed in that layout. Checked the decoded B115 correction separately and measured nonzero audio at all fourteen expected cue windows.
The corrected B116 export in storage/check116final passed QA and shows one heading. Use this file instead of the earlier B116 render.

### A117 and B117

344 recipes reference 786 cuts across 234 numbered folders. The gallery has 154 cards for 261 designs. Added one scene and three configurable variants. Ten focused TypeScript tests, ten Python checks, the production build, lint and the Chromium editor export test passed. Four 270 × 480, 24 fps renders in storage/check117 passed technical QA. Inspected chronological samples of the exports. Two additional exports also passed QA. The updated rocking target timing is in storage/check117final. The standalone seed 117 in storage/check117tile shows B winning 10 to 9, while batch seed 120 shows A winning 10 to 9. Source review used sampled frames, without continuous playback or audio comparison.

### A118 and B118

347 distinct recipes reference 796 file IDs across 236 numbered folders. Three new settings reuse existing designs, and B118 shares the B098 flag recipe. The production build, lint, ten focused Vitest tests and ten Python checks passed. All four ten-second 270 × 480, 24 fps MP4s in storage/check118 passed QA without warnings. Sampled the rendered ramp burst, fan realignment, six-arm crystal and flag reveal. Seed 11513459 showed Italy as A above Germany and France. The fan uses Studio’s default finish sparks. The source review used chronological samples and did not compare audio or continuous playback.

## Archive through 120

816 cut IDs across 240 numbered folders. Chronological visual samples only. Build, 16 focused simulation tests and 10 Python tests passed. Seven 270×480 exports visually sampled. B120 needs a rerun after a mid-batch schema change. Keep worker and runtime versions matched throughout production.

## Archive through 122

362 recipes map 836 file IDs from 244 numbered folders. The eight recipes for folders 121–122 add two scenes and six variants. Reviewed chronological samples across the different cuts. Full uninterrupted playback and source audio comparison remain open. A123-1 and A124-1 have preliminary visual samples only and are outside this total.

The production build, 38 focused Vitest tests and 10 backend tests passed. All 16 representative 270×480, 24 fps exports for 119–122 passed technical QA without warnings, including the B120 retry. Sampled frames showed that the Arrows puzzle inherited a ring prompt, so the renderer now requests a tilted arrow. Export tests here cover one framing per recipe.

## Archive through 124

369 recipes for 856 file IDs across 248 numbered folders. Added one scene and six variations, reusing Rhythm for B123. Built the production bundles, ran 26 focused TypeScript tests and 10 backend tests, and checked eight 270×480 exports at 24 fps. All passed. Sampled frames confirm the two bursts, gold center crossing, white beam, lane reveal, spill, fly catch outcome and slot C. Review is based on chronological frame samples. Full source playback and audio comparisons remain open.

## Archive through 125

373 recipes map 866 distinct cut IDs across 250 numbered folders. B081-3 remains a 48-byte file with no frames. The 125 pass used 16 chronological samples per cut. It added Thermal pins, a pinwheel mode for Spiral Chase, a breathing mesh for Café Wall and a 13-bar Barcode Beats preset. The rotor interprets color separation with a vertical force. The checkerboard omits stretched side padding. No source audio comparison was performed.

18 focused TypeScript tests and 10 backend tests passed, as did the production build, ESLint and Ruff on the changed code. All four 270×480, 24 fps pilot exports passed technical QA. Inspection caught a moving edge behind the floor caption, which was moved to the title position.

Rebuilt and rendered A125-2 and A125-4 again. Sampled frames confirmed the updated titles above the animated surfaces.

## Archive through 127

381 recipes cover 886 cut IDs across 254 numbered folders. The production build, 23 focused simulation tests and 10 backend tests passed. All eight 270×480, 24 fps exports passed technical QA. Sampled frames showed overlapping quiz instructions, so striped and comparison quizzes now use their built-in question alone. Full source playback and audio comparisons remain open.

## Archive through 128

384 recipes map 896 unique cut IDs in 256 numbered folders. The inventory comparison through 128 leaves only the empty B081-3 unmatched. Coverage means chronological visual samples, without full uninterrupted playback or source audio comparison.

Production build, 22 focused TypeScript tests and 10 backend tests passed. Six pilot exports at 270×480 and 24 fps passed technical QA, including the Germany quiz with exact options, the light mixer, the lava summit, pink's 10–8 win and two rechecks of the earlier quiz captions. Seed 249 keeps the same scoring sequence as seed 21 while moving the last ring claim later in the clip.

The additional seed 249 export showed 3–0, 5–5, 5–9 and 8–10 in the sampled frames. Its QA report had no warnings.

## Archive through 130

392 recipes map 916 unique IDs across 260 numbered folders. Production build, 30 focused simulation tests and 10 backend tests passed. All eight 270×480 exports at 24 fps passed QA. Frame inspection confirmed joint and solo car crossings and two lightning flashes. The trefoil uses depth-sorted interpolation. Its flattened strand looked too thin in the pilot, so the minimum final radius was raised for another export. Source reviews used chronological samples without audio comparison.

## Archive through 131

396 recipes for 926 distinct cuts across 262 folders. Production build, 38 focused TypeScript tests and 10 backend tests passed. All four new exports and the repeated knot export passed QA at 270×480 and 24 fps. Sampled frames show the thicker final strand, the penguin reveal in row three, column five, and 63 tiles down. Visual reviews used chronological samples without source audio comparison.

## Archive through 132

400 recipes for 936 distinct cuts across 264 numbered folders. Production build, 27 focused TypeScript tests and 10 backend tests passed. Four 270×480, 24 fps, nine-second pilot videos passed QA. Sampled frames confirmed lattice growth, rolling-circle illusion, both chain tails clearing the platform and C completing 14 edges. The spoke source runs 9.2 seconds. The pilot rounds to whole seconds. No source audio comparison was performed.

### Archive 133–144 integration and review

443 recipes cover 1,056 cut IDs across 288 numbered folders. Five new standalone templates remain after consolidating Midnight and Neon with Windows in Light Sequences. Field Rotor can render seven visual beads per collider. These share a trajectory and do not independently collide. Domino Shortcut compares finish times with a seeded pace variation. Presentation defaults are separate from mechanic parameters.

Production build passed, along with 138 focused Vitest checks and 11 backend tests. Seven initial and five follow-up CLI exports passed QA at 270×480 and 24 fps. Sampled frames showed the rotor filling and bursting, the capsule touching down and opposite domino winners for seeds 1 and 2. Full playback of the original cuts and full-resolution equivalence remain unverified.

### Archive 145

447 recipes map 1,066 distinct cut IDs in 290 numbered folders. Added Melting Clock, two new options for existing mechanics and one Barcode Beats preset. Build, 17 focused simulation tests and 11 backend tests passed. Four CLI MP4s at 270×480 and 24 fps passed QA. Seven sampled frames per output show a continuous clock face, tier changes before rupture, two active targets and a twelve-note scan. Colors and ball density differ from the source.

### Archive 146

450 recipes map 1,076 distinct cuts in 292 numbered folders. Three parameterized variants and one reused preset. Production build, 11 focused simulation tests and 11 backend tests passed. Four CLI renders and one rotor revision passed QA at 270×480, 24 fps. The initial rotor whitened too early. Scaling impact charge by active population restored the violet to pink to cyan progression before the white burst. Always build the runtime after the client because the client build clears dist.

### Archive 147

454 recipes map 1,086 distinct cuts in 294 numbered folders. Four parameterized variants and no new template IDs. Production build, nine simulation tests and eleven backend tests passed. Four CLI MP4s and a storm revision passed QA at 270×480 and 24 fps. The first storm used a clipped viewport and waves obscured the hull. The revised framing and phase separation keep the boat and sun visible in sampled frames.

### Archive 148–149

460 recipes map 1,106 cuts across 298 numbered folders. All eight pilots passed QA and frame inspection at 270×480, 24 fps. Build, 16 simulation tests and 11 backend tests passed. The flag pilot showed Ukraine. The last-ring winner can differ by seed.

### Archive 150

464 recipes map 1,116 cut IDs in 300 folders. Production build and 11 focused simulation tests passed. Four 270×480, 24 fps MP4 pilots passed QA. Inspected sampled frames including the puzzle answer, hub expansion, final chord alignment and departing feather.

A151/B151 adds four recipes, bringing coverage to 468 recipes and 1,126 distinct cut IDs. 15 focused Vitest and 11 selected API tests passed. Four MP4s verified via CLI and frame samples.

A152/B152. Four recipes across ten cuts. All 18 targeted Vitest checks passed and production build succeeded. See archive/A152.md for vent replacement and port closure assumptions.

A153/B153. Production build passed, 11 focused Vitest checks passed. Verified five CLI outputs at 270×480 and 24 fps. B153 seed 7 selects lane 3.

Through A155/B155, 482 recipes cover 1,166 unique cut IDs. 28 focused Vitest checks and 11 selected backend checks passed. The strict build reached the default Node heap limit, then revealed a missing ellipse argument in the mirror renderer. Fixed the argument and raised the compiler heap ceiling to 6144 MiB. Production build and eight reference exports passed.

Folder 156. Production build, ten focused checks and 11 backend checks passed before the landing adjustment. Added a regression assertion for the landing margin.

Through A157/B157, 489 recipes and 1,186 cut IDs. 21 focused simulation and 11 backend checks passed, plus production build. Verified six CLI videos at 270×480 and 24 fps including both corrections from 155–156.

Through A158/B158. 277 templates, 492 recipes and 1,196 distinct cut IDs. Build, eight focused tests and 11 selected backend tests passed. Five MP4s verified at 270×480 and 24 fps. Use ./simstudio produce --reference B158-1 --seed 98 --json for Belgium.

Through A159/B159. 495 recipes cover 1,206 cut IDs across 318 numbered folders. 11 selected backend tests passed. Full Vitest run passed 1,491 of 1,492. Conveyor pickup lacked an early cue. After adding belt roller events, all 300 tests in core and archive 158–159 passed on rerun. Shared typed recipe imports reduced the compiler from a heap failure at 6 GiB to 516,826 KiB reported by tsc. Removed the heap override.

Through A160/B160, 499 recipes cover 1,216 unique cut IDs across 320 folders. Production build, ten focused tests, 11 selected backend checks and four pilot exports passed. The four concepts use existing templates.

Through A161/B161, 503 recipes cover 1,226 unique cut IDs across 322 folders. Nine focused tests and eleven backend checks passed. Four CLI pilots passed QA. Three options added, Vertical Domino reused.

Through A162/B162. 507 recipes, 1,236 unique cut IDs and 324 folders. Production build, thirteen focused tests, eleven backend checks and four exports passed.

Through A163/B163. 510 recipes, 1,246 unique cut IDs and 326 folders. Production build, nine focused tests, eleven backend checks and four exports passed. Reused B103 for three additional cuts.

Through A164/B164. 512 recipes, 1,253 unique cut IDs and 328 folders. Production build, 52 regression tests across eight files, eleven selected backend checks and three pilot exports passed. Only B081-3 lacks a mapping through this range.

Through A165/B165. 516 recipes, 1,263 unique cut IDs and 330 folders. Production build, 54 targeted tests across six files, eleven selected backend checks and four pilot exports passed. Across 161–165 there are 47 newly mapped cuts and 17 additional recipes, using existing template IDs. Source review used chronological frame samples. Full playback and sound matching remain outstanding.

Through A166/B166. 519 recipes cover 1,273 cut IDs across 332 numbered folders. Added Edge Rescue, two template options and a reused gauge mapping. Production build, nine focused tests, eleven backend checks and four CLI pilots passed.

Through A170/B170. The ledger has 532 recipes and 1,310 unique mapped cut IDs in 340 numbered folders. B081-3 remains unmapped. Of the 37 additional cuts, six reused two existing recipes and 31 received thirteen new recipes. Two new templates bring the catalog to 280. Production builds, changed-file lint, 72 Vitest checks in seven files, 11 selected backend checks and 15 pilot exports passed. The build still reports large chunks. No interactive editor pass or full-resolution renders for this batch.

With the API and worker running, reproduce the pilot batch from the project root.

```sh
./simstudio produce --reference A167-1,A167-2,A167-4,B167-1,A168-1,A168-2,A168-4,B168-1,A169-1,A169-2,A169-4,B169-1,A170-1,A170-2,B170-1 --seed 40 --width 270 --height 480 --fps 24 --output storage/check170 --json
```

## A225 and B225 checkpoint

450 of 720 numbered folders have visual sample coverage. The ledger contains 696 recipes, 1,812 distinct cut IDs and no duplicate IDs. B081-3 is still unmapped because the file was empty. Next up are A226 and B226, with 270 numbered folders and separate unnumbered extras remaining. The registry now has 298 templates. This stretch adds 164 recipes and 18 templates. See [visual review](archive/visual-review.md) for methodology.

The focused suite passed 212 tests across the studio, rotor, remake and B archive files. The studio rerun passed 66 including six more country tests. Eleven selected Python tests passed. Vitest discovery now starts in packages to avoid collecting scratch copies in storage. The production build passed with a bundle size warning.

Inspected three runtime frames for each A171–220 studio scene and six samples from each of 21 CLI pilots plus eight follow-ups. All 29 MP4s passed technical QA at 270×480 and 24 fps. Four impact-driven layouts originally ruptured too late at seed 40. The revised CLI batch showed A189-1, A198-1, A199-1 and A220-1 rupturing with 1.525, 1.625, 1.875 and 1.525 seconds remaining respectively. Geometry and outcome can vary by seed. No exhaustive seed sweep or full-resolution export pass.

Two final winner-card exports passed QA and visual inspection, bringing the pilot total to 31 including repeated cuts. Three Playwright tests passed for gallery search, customization and exported JSON with A198-1, A211-2 and A221-4. Changing the path keeps the original project name until renamed. Ruff and changed-file ESLint checks passed.

## A230 and B230 checkpoint

460 numbered folders sampled, 260 remaining. Matched all 50 new IDs to the frozen inventory. There are 1,862 distinct mapped cuts in 708 recipes across the existing 298 templates. No new template IDs. Next folders are A231 and B231. See the [visual review](archive/visual-review.md) for the cut comparisons and limitations.

84 focused Vitest tests, 11 Python tests and two Playwright editor export tests passed. TypeScript, Ruff, frontend and runtime builds passed. Vite warned about large chunks. Twelve CLI exports and three follow-ups passed QA at 270×480 and 24 fps. Checked six frames per output. The revised Game Night match at seed 42 lasted 15.4 seconds of 22 before Darts won. The rerenders also verified lower-bin seating and peg clearance. The local server wrapper returned 143 during teardown after all three follow-up MP4s and their passing QA reports had been saved. No full-resolution or continuous playback checks in this batch.

## A240 and B240 checkpoint

480 numbered folders sampled, 240 remaining. Next up are A241 and B241. The 103 additional cuts bring the total to 1,965 mapped cuts in 733 recipes across 298 templates. Added 25 recipes, ten vessel layouts, ten team sets and arena rotation. See the [visual review](archive/visual-review.md) for per-folder observations and guided motion limitations.

179 focused Vitest tests, 11 Python tests and two Playwright editor round trips passed. TypeScript and both production builds passed with a Vite chunk size warning. All 17 CLI pilots and seven follow-ups passed QA at 270×480 and 24 fps. Inspected six frames per output and eight per source. Continuous playback, audio matching and full-resolution exports remain unverified for this batch.

## A250 and B250 checkpoint

500 numbered folders sampled, 220 remaining. Next are A251 and B251. The 76 additional source files bring the ledger to 2,041 unique cuts in 759 recipes and the catalog to 299 templates. Escape Multiplier adds ten layouts under one ID. Field Rotor gains four wake geometries and ten effects. Six B folders reuse existing recipes. See the [review](archive/visual-review.md) for sample scope and mechanical differences.

408 Vitest cases across 29 files, 11 Python tests and two Playwright editor export checks passed. TypeScript, Ruff, ESLint and both builds passed with a Vite chunk size warning. Two local render sessions exited with status 143. Repeating the same produce command with the existing manifest recovered the batch and exited successfully. All 26 six-second 270×480, 24 fps MP4 pilots passed QA. Inspected six frames per pilot. Full-duration MP4, full-resolution and audio matching checks remain open. After browser checks the square control labels moved to the shared label file and were verified via TypeScript and backend control summary.

## A255 and B255 checkpoint

510 numbered folders sampled, 210 left. Next are A256 and B256. The 35 additional files bring the ledger to 2,076 unique cuts in 771 recipes across 299 templates. Added 12 recipes using existing templates and reused three B recipes unchanged. See the [review](archive/visual-review.md) for source observations and limits.

170 focused Vitest cases, three Python checks and two Playwright control export tests passed. Both builds succeeded with a chunk size warning. The first render session stopped after eight downloads. Repeating the command resumed the manifest and all twelve 270×480, 24 fps, six-second exports passed QA. Inspected six frames from each. Full-length video, full resolution and audio matching remain unchecked in this batch.

## A260 and B260 checkpoint

520 numbered folders inspected, 200 remaining. Continue at A261 and B261. Added 35 playable cuts in 12 new recipes and three reused recipes, for 2,111 mapped cuts, 783 recipes and 299 templates. B260-3 contains no video payload. See the [review](archive/visual-review.md) for details. Fixed invalid opening widths when selecting four drains and added a regression test for payouts across all four openings.

183 focused Vitest cases, three backend checks and two Playwright editor export checks passed. Both builds passed with the Vite chunk warning. Despite interrupted shell sessions all 12 CLI pilots completed and passed QA at 270×480, 24 fps and six seconds. Inspected six frames per pilot. Full-length playback, full resolution and audio equivalence remain unverified.

## A265 and B265 checkpoint

530 numbered folders inspected, 190 left. Continue at A266 and B266. All 40 MP4s in these ten folders were sampled and mapped to 15 additional recipes. The ledger now contains 2,151 distinct playable cuts in 798 recipes across 299 templates. B260-3 remains excluded. See the [visual review](archive/visual-review.md) for details.

177 focused Vitest cases, three Python checks, two Playwright editor export tests, Ruff, ESLint and both production builds passed. Vite warned about chunk size. The CLI session stopped after 11 downloads and resumed with the same manifest. All 15 six-second MP4s passed QA at 270×480 and 24 fps. Inspected six samples per pilot. Full-length playback, full resolution and audio matching were not verified.

## A275 and B275 checkpoint

550 numbered folders inspected, 170 left. Continue at A276 and B276. Eight chronological samples per source across 80 MP4s informed 30 additional recipes using field_rotor, heart_echo, shell_game and fusion. The ledger has 2,231 distinct playable cuts in 828 recipes. B260-3 remains unreadable. See the [visual review](archive/visual-review.md) for individual observations.

69 focused Vitest cases, four Python checks, three Playwright editor export tests, Ruff, ESLint and production builds passed. Vite warned about chunk size. All 30 CLI pilots passed QA at 270×480, 24 fps and six seconds. Inspected six frames per pilot. FFprobe confirmed six-second AAC streams on all five instrument variations. Full playback, full resolution and source audio matching remain unverified.

## A300 and B300 checkpoint

600 of 720 numbered folders accounted for. Continue at A301 and B301. The inventory now excludes both empty 48-byte containers, B081-3 and B260-3, from the pending queue. Two earlier truncated cuts retain partial status. The CLI counts 2,411 sampled files in 903 recipes, 260 templates used out of 299 installed, and 493 pending files including 66 unnumbered extras.

The 180 MP4s across A276–300 and B276–300 received eight chronological samples each. The 75 recipes reuse field_rotor, heart_echo, bead_wave, fusion and gold_star. See the [review notes](archive/visual-review.md) and [agent examples](../AGENTS.md). The new produce --params option accepts validated JSON control overrides. Tested a Wave circuit with 24 participants and margin 3 using the CLI, and six alternate-seed preflights at recipe duration.

146 focused Vitest cases, eight Python tests, six Playwright control/export tests, Ruff, ESLint, TypeScript and Vite builds passed. Vite warns about bundle size. Two terminal interruptions required resuming from the existing queue and manifest. Verified all 75 distinct six-second 270×480 H.264 files at 24 fps, with nonzero audio peaks, 25 chamber bursts, 50 successful finishes and no QA warnings. Inspected six frames per MP4. Adjusted bead size and scatter timing after visual review, then reran 14 bead tests and inspected six Chromium frames for each of the 20 bead recipes. Full-length video playback, full-resolution export and source audio matching remain unverified for this batch.

Two additional exports from the revised production build, A286-2 and A292-2, passed QA. Six samples per export showed the moving loops, central scatter and final alignment.

## 650 numbered folders through A325 and B325

Reviewed chronological frame samples from 177 more MP4 paths across 50 folders, including alternate cuts. Two damaged files only yielded opening footage. See [visual review](archive/visual-review.md) for the evidence and [known issues](known-issues.md) for recovery limits. Resume at A326 and B326.

75 additional recipes bring the ledger to 978. 60 reuse existing mechanisms including 18 new machine layouts. The remaining 15 use Cut to Reveal with configurable subjects and grid refinement. The illustrations are original approximations. All 75 passed Chromium preflight at recipe duration with seed 42 after conveyor and rotor adjustments.

The CLI produced 75 distinct six-second 270×480 H.264 pilots at 24 fps. Two interruptions exercised manifest recovery via `./simstudio resume path/to/manifest.json --json`. One job completed on its second attempt. All passed technical QA with audio, 25 burst outcomes and 50 successful finishes. Inspected six samples per pilot. Decoded audio was present within 30 ms of scheduled cues in ten rhythm pilots. Full-resolution exports, uninterrupted playback and source audio comparison remain unverified for this group.

Ten pilots triggered repeated-frame warnings. Added visible timing indicators, animated blade travel and revised vehicle silhouettes. QA thresholds stayed unchanged.

Re-rendered 20 affected recipes with a seed sequence starting at 72. All passed without warnings. Reviewed six frames per revised export. Some seeds differ from the first run. Passed 136 focused Vitest cases, 11 Python tests, 11 Playwright tests, Ruff, ESLint and production builds. Vite still warns about bundle size.

## 700 numbered folders through A350 and B350

The [review ledger](archive/visual-review.md) now records 1,053 recipes. The team inspected eight chronological samples per MP4 across 177 more paths, including alternate framings. B331-3 and B335-2 only yielded partial footage. Of 2,906 indexed paths, 2,765 have samples, six of those partial, two are empty and 139 await review. Continue with A351 and B351, then the 66 unnumbered files.

All 75 new recipes extend five installed templates. The gallery and CLI now find preset names and parameter values. Checked the Granite rollers lookup and three seeded Clover preflights. The editor now uses the active scene to decide whether to display a body layer. The initial B326 browser test timed out during integration and passed on the rebuilt client.

All 75 recipes passed Chromium preflight at authored duration with seed 42. Increasing A326 to eight starters cleared the late burst warning in the six-second pilot. The CLI exported 75 distinct six-second 270×480 H.264 files at 24 fps with audio, 25 measured bursts and 50 successful finishes. All passed QA without warnings. Inspected six frames from each export. Continuous playback, matching reference audio and full-resolution exports remain unverified for this batch. Ramp blocks clear on first contact because the source damage rule is uncertain.

Passed 170 focused Vitest cases, six Python tests, eight Playwright tests, Ruff, ESLint and production builds. Vite still warns about bundle size.

## 720 numbered folders through A360 and B360

The team visually inspected chronological samples from 73 more MP4 paths. B353-2, B355-1 and B358-2 were recoverable only in part. See [review notes](archive/visual-review.md) for observed rules and limits. The ledger accounts for 2,840 numbered files including 2,838 sampled paths (nine partial) and two empty containers. The 66 unnumbered files still await review.

30 recipes extend Field Rotor, Claim the Ring and Midnight Grand Prix. The catalog remains at 300 installed templates with 1,083 recipes. A353 and A360 initially missed their bursts at seed 42 at recipe duration. Adjusted gravity and pull for Spiral siphon and speed for Field synthesis. All 30 then passed Chromium preflight at authored duration. Verified three seeded damage-rule overrides via CLI. Changing a pinned sequence now clears a misleading recipe title. Month race speed affects race duration while preserving time for standings.

Inspected six frames per CLI export across 30 distinct six-second 270×480 H.264 pilots at 24 fps. All passed technical QA with audio and no warnings. Ten bursts, six swarm wins, three solo wins, one draw and ten month finishes. The wrapper exited with signal 15 during shutdown. Verified all 30 saved IDs, videos and QA sidecars independently. Full playback, reference audio comparison and high-resolution output are unverified for this group.

101 focused Vitest cases, eight Python tests, seven Playwright control and JSON round trips, ESLint, Ruff and production builds passed. Vite still warns about large bundles.

## Unnumbered archive checkpoint

All 2,906 indexed files are accounted for. The team inspected chronological samples from 2,903 paths, including 24 partial recoveries. Three files are empty. The 66 extra paths include 65 with footage, 15 of those partial. See [review notes](archive/visual-review.md) for sampling and adaptation limits. Eight new recipes bring the ledger to 1,091 across 300 installed templates. Seven compilations resolve into ordered scene lists.

Production builds, 84 focused Vitest tests, ten Python tests, six Playwright tests, Ruff and ESLint passed. Both merge ladders initially fell short of their goal. Increased the highest incoming rank from two to three and rechecked their earned final badges. The eight revised presets passed Chromium preflight at authored duration and six seconds. Inspected six samples from each of eight 270×480 H.264 CLI exports at 24 fps. All eight passed technical QA with audio and no warnings. Bext-25 expanded into four scenes and passed CLI preflight. Full-resolution export, continuous viewing and source audio matching remain open.

## Library audit · 31 December 2026 PKT

[Results and reproduction steps](quality-audit.md) cover 300 defaults, 1,091 recipes, a corrected burst timing, six seed fixes and a CLI MP4 export.

## Catalog consolidation · 1 January 2027 PKT

[Design review](template-consolidation.md) covers 300 designs and 1,091 recipe configurations. The gallery now presents 173 entries. Verified the grouped CLI and schema, a real Tower Duel export, five browser switching and undo paths, and 147 targeted simulation comparisons. Use npm test to restrict Vitest discovery to the active packages directory.
