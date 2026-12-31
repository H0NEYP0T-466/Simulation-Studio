# Visual review and production

A denotes videos/360 and B denotes videos2/360 in the local archive. The three digits are the numbered directory. The one-based suffix identifies the corresponding MP4 in sorted path order within it. The local inventory in storage/footage/list.json freezes this mapping for the working copy. Keep private paths out of Git. The refreshed inventory contains 2,906 MP4 paths, including 2,840 in the 720 numbered folders. Retain all cuts for comparison.

The manually written [cut ledger](../../packages/review.json) records observations and recipes. Treat the older gallery references as discovery hints only. Only add a cut after looking at its footage. Multiple cuts may share one row when the observed rule is the same. A row documents an adaptation of visible behavior. Hidden rules cannot always be determined from pixels. Keep mechanics, seed-dependent settings and outcome checks separate. Never infer coverage from filenames, scripts, notes, or thumbnail similarity.

* A001–005 and B001–005 were examined as reduced chronological frame tiles plus larger samples.
* A006–080 and B006–080 were inspected via full-duration chronological strips at three frames per second, with larger samples for ambiguous details. These are visual samples. Audio and individual intervening frames still need verification. The scripts used to decode frames do not classify scenes.
* Each cut has its own ID. The second B cuts show similar action in a smaller viewport. The recipes focus on gameplay and omit alternate framing. Body counts, simulation duration, palettes, and trails are adapted. For instance the archive sifter reaches 440, while Studio's bounded chamber uses up to 100 growing marbles. The B006 adaptation vents both ways. The B009 blade motion is an interpretation of the intersection.

Through A035 and B035 the suffix -1 identifies final.mp4 and -2 identifies instagram.mp4. The first 160 folders contain 345 cuts. These map to 218 recipes across 157 Studio templates with distinct presets for changes like the number of tips or the direction of the jaws. Assumptions include treating the lines in B012 as a visual field and modeling the three wall linkages in B015–017 with the same reciprocating motion. A020 uses the compact spiral with a floor finish. Marbles in A017 hit narrow bare arms. The hub effects and individual trajectories differ from the source.

In Templates search for an exact cut ID, or select one of the cut buttons on a card. The observation describes the reference. The thumbnail, JSON download and Customize use the selected preset. The normal editor seed remix can change any unlocked numeric setting. For variants that retain the key settings use `produce --reference`.

## Agent recovery

Run `./simstudio templates reviewed --json` for the playable mapping. Add `--search jaw` to filter by mechanic, cut ID or observation. Use `./simstudio produce --reference A003-1,A004-1 --count 2 --seed 42 --json` with the local service and worker active. For several variants set a larger total count up to 200. Unknown references fail before submission. The production command rejects preflight warnings, including missed or late goals. Change seed or increase duration if blocked.

The default output parent is storage/productions. Change it with `--output DIR`. Each ordered batch has a stable key based on the runtime fingerprint, ordered reference IDs and full scenes. Rebuilding a changed runtime creates a new batch. Avoid replacing the runtime during a production. Identical requests reuse those jobs. After submission the manifest lists the runtime fingerprint, job IDs, scenes and preflight results. Timeout defaults to 3,600 seconds and stops waiting only. Increase `--timeout` for long batches. If interrupted, repeat the command with the same inputs and Studio version. For worker failures inspect `./simstudio jobs status ID --json`, fix the reported issue and run `./simstudio jobs retry ID` before repeating. A nonzero exit can leave other queued jobs running. Successful output includes the manifest path, each local MP4 path and QA warnings. Each MP4 has matching scene and QA sidecars. To get a publishing pack use `./simstudio content export ID --output storage/pack.zip --json`.

### Gates and collectors

The counters in B031 and B032 show +3 per exit and +5 per dual exit. The second recipe requires the same body to pass both openings. A one-way first slot and a counter-moving outer lane help bodies reach the second opening. B033 steps through half a port interval and reloads after awarding three. B034 shows +3 near 49° and +2 near 36°. Studio interpolates the observed rule by rounding the full width divided by 17°, with at least one child. The precise original thresholds remain unknown. New bodies stop at the scene capacity, including on a partially filled last award. B035 responds to crossing a moving line, with a recharge time between divisions. Peg rebounds cannot award children.

A031 uses the existing counter-rotor with shorter inner arms. A032 and A033 set the bend and arm count of the propeller. A034 uses the three-planet recipe. A035 uses overlapping chords for the solid oval. Nearby marbles are retained by the oval when the outer boundary breaks. This is an interpretation of the group visible in the final frames.

### Mixed folders 036–040

Each of the five A folders has three cuts. The first shows a machine. The other two show a different activity with two framings. Each B folder has two cuts of the corresponding drum. All 25 were sampled separately. Use the complete ID to select a concept.

| Folder | First A cut | Other A cuts | Both B cuts |
| --- | --- | --- | --- |
| 036 | Four-arm indexed wheel | Lightning bolt bricks | Spring launch through roof, +8 |
| 037 | Hexagonal rotor and core | One ball, twelve gaps | Separate +1, +2 and +5 gates |
| 038 | Single hook | Competitive ring demolition | Segmented spiral and +3 slots |
| 039 | Rounded vanes | Star bricks | Dual outlet rocker, +3 |
| 040 | Crank and rocker | Paddle and 16 stars | Bottom trapdoors, +6 |

Studio's versions are interpretations. The four-arm preset uses an open hub and the shared chamber burst, including release of the full crowd. The hexagonal rotor inserts every third new marble at the core. The spiral uses offset segmented circular tracks. The roof and spring contact, drum bearings, hinges and petal contours are simplified. Aperture reload and the body cap can limit awards. Solo shell runs use steering toward the moving opening. Brick scenes use the existing late homing assist. Star Catch plans arrival spacing and a tracking paddle can still miss. Audio uses Studio cues.

### Review local exports

Run `./simstudio templates review-page --json` after `produce --reference`. Open the returned local HTML file in a browser that can play H.264. No API is needed for playback. The page takes the latest available passing export for each ledger row, ordered by manifest modification time. The two activities in A036 appear separately. It excludes failed, missing and template-only outputs. It links the scene and QA sidecars, lists skipped manifests, and preserves other files. A page can include earlier runtime versions. Use `--output DIR` for a separate production root.

### Mixed folders 041–045

27 MP4s were sampled separately. The five A045 cuts cover three activities. Select by suffix even when the folder number is unambiguous.

| Folder | A cuts and rules | Both B cuts |
| --- | --- | --- |
| 041 | 1 counterturning triangular cams, 2–3 four entrants on twelve rows of pegs | Four grades, three marbles per exit |
| 042 | 1 three linked-looking rotors, 2–3 race for shared rings with double points for gold | Wheel with eight tipping cups, three marbles per spill |
| 043 | 1 two-lobe cams, 2–3 two hits per skull tile | Alignment of nested rotating apertures, five per node |
| 044 | 1 curved vanes in a rounded square, 2–3 free the spiral beads | Flippers launch toward moving ports, two per exit |
| 045 | 1–2 cherry fuse, 3 clover cam, 4–5 hit the sun through shields | Spiral track with multiplier hoops |

The two cam profiles share a drive. The peg race extends the base template's row limit to twelve. The ring contest uses nine rings and three double payouts. A late steering assist targets a nearby opening. The ice and bead games use guided late volleys. Cherry Fuse propagates along adjacent tiles from the first contact. Its starting side varies with the seed. Studio keeps the most recent falling beads when the pool is full.

The grades are implemented as color-matched ports with different marble sizes. Suction assists the grading and flipper exits when discharge falls behind. Wheel pickups use three slots per cup and tip near the crown. The gyro pays on alignment when the inner race is occupied. The chute transfers each exit to the top of a projected track with alternating single and double payouts. These choices interpret the visible motion and counters. Exact payout logic and hidden parameters in the originals are unverified.

For example, run all three A045 activities without editing configuration files.

```sh
./simstudio templates reviewed --search A045 --json
./simstudio produce --reference A045-1,A045-3,A045-4 --count 3 --seed 42 --json
```

The shorter equivalent with the same seed is `./simstudio produce --folder A045 --json`. Comma-separated folder IDs expand in input order. The first matching cut per ledger row is used once. This deliberately keeps distinct presets of a shared template. Unknown folders are rejected before submission. Use `--preflight-only` with any production selector for a machine-readable dry run with the same checks. The production command repeats those checks when actually submitting.

### Folder 046

A046-1 and A046-2 show a race with three lanes, three laps and a central lap board. The existing Orbit Sprint supports three contestants and now displays the lap board for that setting. Its track has undulations. A046-3 shows a central pocket closing inside six curved leaves on a rotating carrier. The load grows and migrates outward before the entire mechanism ruptures. Folding Iris models the leaf motion using pivoting curved contacts.

Both B046 cuts show a fixed outlet in the bottom right of a rotating cam mechanism. The readout shows six escapes and 1,800 points, then 25 escapes and 7,500 points. A closer view of the final counter shows 301 marbles, 153 escapes, 45,900 points and 12 cam trips with an explicit overflow announcement. The score tracks exits. Studio uses the first three-marble payout exceeding capacity to trigger the shock wave. The cap scales down to 96 by default. A latch limits escapes during each opening so the door has time to cycle. The exact latch geometry and original load accounting remain unverified.

### Closing counter checks for B041–045

Larger samples of the first cut in each pair show the grading drum reaching 502 and the Ferris wheel reaching 301 after 87 spills. Gyro Cascade reports 62% packed just before gimbal lock. Pinball reports 432 marbles at 418,000 points and 448 at 434,000. With two marbles per exit that difference implies 2,000 points per exit. The spiral shows 83 completed runs for 124,500 points, then 99 for 148,500 after rupture. Studio credits 1,500 per completed descent, keeps four switch counters and lets existing riders finish. Its smaller basin and bounded body count produce different totals.

### Mixed folders 047–050

I inspected 3 fps sequences from all 20 MP4s, plus larger samples for the playfields and counters. Each A folder contains two framings of a challenge and a separate machine. The two B cuts in each folder show the same rule. These observations cover visible events. The causes inferred from them are approximations.

| Folder | A cuts 1 and 2 | A cut 3 | Both B cuts |
| --- | --- | --- | --- |
| 047 | Six forks take one light to 64, then a wave | A six-spoke wheel with a broad hub | A turbine feeds side returns, each exit marked +4 |
| 048 | Each broken melon tile joins the volley | Slotted four-point rotor inside a breathing square | Two poles draw crowds along a turning bar |
| 049 | Separate stacks of six gates, first team out wins | Three gears turn on fixed centers after rupture | A wandering piston and two moving rim arcs |
| 050 | Opposite corners to a central star along maze corridors | Two crossing bars in a rounded square | A pulsing band divides two lanes, with four lit portals |

B047 shows 12 exits and 98 marbles, later 77 exits and 344 marbles and finally 149 escapes and 626 marbles. The +4 marking is visible at the outlets. These totals do not establish the entire population equation. Studio models a loaded pocket carrying one marble to a return pipe, then adding four to the bed up to capacity. The default starts at 16 and ruptures on reaching 96. The shaft accelerates as the bed fills. This is a guided buoyancy and transport model.

B048 ends with 503 arc splits and 517 marbles. B049 shows 494 splits and 510 marbles, B050 shows 516 splits and 534 marbles. Studio uses the common bounded chamber, beginning with five marbles. The force law, active arc widths and recharge times are design choices. B049 credits rim hits, B050 credits crossings of the illuminated inner band. Peg strikes alone never pay in these three machines.

A047 uses a solid circular hub and opens more clearance at the tips as marbles grow. A048 uses a smaller melon grid so every tile can spawn a projectile with the reviewed settings. A049's independent gates widen following missed shots and when a team falls behind the intended pacing. A050's seeded maze uses shortest paths with changing traversal speeds. The winning color in the references is an observed result, never a required outcome.

To check all twelve variants without submitting them, run the following with the API running. Omit `--preflight-only` with a worker running to produce the files.

```sh
./simstudio produce --folder A047,A048,A049,A050,B047,B048,B049,B050 --preflight-only --json
```

### Mixed folders 051–052

All ten MP4s were sampled at three frames per second. The first two A cuts in each folder and the two B cuts in each folder show the same respective activity in different framings.

| Cuts | Observation | Adaptation |
| --- | --- | --- |
| A051-1, A051-2 | A single marble lands on 13 scrolling bars. The final landing completes the song. | Bass Drop seeds a melody and plays each note at its landing tick. The soundtrack is original synthesis. |
| A051-3 | A rotating cross has a moving pivot on the end of a crank. | Crank Carousel calculates both motions and splits on impact. |
| A052-1, A052-2 | A neutral 15 by 15 grid gradually fills and changes hands. At 2.5 seconds remaining, 89 and 92 painted tiles leave 44 unclaimed. | Paint Flood starts blank. Two brushes overwrite a cross of cells whenever they enter a new cell. At zero, the larger count wins. |
| A052-3 | The jointed divider bends on both sides of a fixed hub. Both the shell and divider disappear. | Flex Shaft uses four links per side. The tips retract as the marbles grow so the two regions can exchange marbles. |
| B051-1, B051-2 | A seesaw tosses the crowd toward side bands. The end reads 507 marbles and 497 anvil splits. | Tumble Anvils pays on the outer half of the beam and at the bright side bands. |
| B052-1, B052-2 | Four colors appear on the spokes and rim. 22 shifts and 52 splits rise to 588 shifts and 464 splits at rupture. | Prism Sorter recolors on paddle contact and splits on a matching sector. This rule is inferred. The central 4× mark does not establish four new marbles per hit. |

Run `./simstudio produce --folder A051,A052,B051,B052 --json` with the service and worker running to produce all six recipes. For just the melody, use `./simstudio produce --reference A051-1 --count 4 --seed 42 --json` to vary the pads and music while keeping 13 notes.

### Mixed folders 053–055

Inspected chronological samples at three frames per second from each of the fifteen MP4s. The first two cuts of each folder share a rule. The third A cuts each have independent mechanics. See the cut ledger for the individual observations.

| Cuts | Distinguishing rule | Studio adaptation |
| --- | --- | --- |
| A053-1, A053-2 | One continuous thread visits pins in a fixed skip order. | Silk Circuit selects a stride coprime to the pin count. The starting pin closes the circuit. |
| A053-3 | Flat tips move radially while the cross spins. | Sliding Cross includes both radial and angular velocity at each head. |
| A054-1, A054-2 | A probe collects orbiting stars one by one. | Solar Retriever seeds the retrieval order and stores each returned star in the inner orbit. |
| A054-3 | A screw feeds a distributor above two zigzag returns. | Screw Cascade uses guided paths, one new marble per pass and a final reservoir release. |
| A055-1, A055-2 | Equal neighbors merge, alternating rows and columns. | Merge Mountain varies the sequence of folds while conserving the sum. |
| A055-3 | Opposing pie wedges pivot at different rates. | Scissor Sectors excludes the solid wedges from space available for marbles. |
| B053-1, B053-2 | Spiral arm contacts feed a singularity. | Spiral Resonator checks angular crossings against curved rotating arms. |
| B054-1, B054-2 | Ring splits fill the disk surrounding a binary. | Binary Resonator checks radial crossings and brings the suns together. |
| B055-1, B055-2 | Twin streams collect in side basins before eruption. | Funnel Eruption splits at the cone lips and sends marbles along parabolic arcs into bounded reservoirs. |

Run `./simstudio produce --folder A053,A054,A055,B053,B054,B055 --json` for the nine recipes. The archive and Studio use different populations, durations and trajectories. The two transport mechanisms use guided paths and assigned storage slots. Orbit tracks are procedural, with splits determined by crossings. The wedge feeding chute is omitted.

### Mixed folders 056–057

All twelve cuts sampled at three frames per second. The paired first two cuts share mechanics in each folder. Each third cut has a separate rule.

| Cuts | Rule in Studio |
| --- | --- |
| A056-1, A056-2 | Each landing keeps the intersection with the previous floor. Offcuts tumble away. |
| A056-3 | Separate three-arm paddles on fixed pins spin around a toothed hub. |
| B056-1, B056-2 | One starter hits moving bumpers and a center post inside a capsule. |
| B056-3 | A driven pair of curved jaws changes radius. Both jaws and rim pads split marbles. |
| A057-1, A057-2 | Each landing increases its own cup count. The result includes every leader. |
| A057-3 | Gold rollers advance around a lobed ring. The ring contracts as it fills. |
| B057-1, B057-2 | Each charged blade strike gives both twins the blade's color. |
| B057-3 | Spiral walls redirect marbles. The hinged mouths and outer pads cause splits. |

Use `./simstudio produce --folder A056,B056,A057,B057 --json` for eight exports. Gate motion, the shrinking divider and the exact split surfaces are interpretations. The tower uses seeded landing offsets. Its spill animation does not collide with other blocks.

### Mixed folders 058

Sampled all three A and five B cuts from beginning to end at three frames per second. A058-1 and -2 sweep four elliptical lanes with 82 pickups. A058-3 has two orbiting three-arm carriers. B058-1 and -2 reverse gravity between lit arcs. B058-3 and -4 fill a pressure vessel and open into the dome. B058-5 has an oscillating jet and two guides. Studio models a breach as entering the stream or crossing its throat. The pressure column starts at seven, uses guided side racks and vents at the configured population. The reference reaches 400. Studio supports up to 100.

Use `./simstudio produce --folder A058,B058 --json` for all five. Ring count, population, rotor arms and gate widths are pinned where they identify the recipe.

### 059–060

Inspected all eleven cuts using the same three samples per second. A059 uses a 159-tile crown ignited at the bottom center and a six-spoke wheel with three bands of rails. B059 has a two-rotor score race and a separate rotating drain with a hatch. The drum guides beads along three tracks into a collector. Its load is capped at 100 versus 500 visible in the reference. The twin counters count actual children, so the winning color can change.

A060 has a four-lane triangular lap race and a cam that drives a striker over a shelf. B060 uses the existing blade system with four straight blades and inherited colors. The exact hidden contact rules and gate forces are interpretations. Use `./simstudio produce --folder A059,B059,A060,B060 --json` for all seven recipes.

### 061–062

Reviewed all twelve cuts in chronological strips at three frames per second with larger samples for shot details and counters. A061-1 and -2 extend Fork Lightning to seven doublings. A062-1 and -2 convert each of 137 double-loop bricks into one new attacker. A061-3 and A062-3 start with four bodies at one well and one body at two wells respectively. Their reference counts at release are 782 and 505. We interpret the hatch as a return feed triggered by well entry. Exact capture forces are unknown.

B061 and B062 differ by frame rotation. The first two cuts in each folder multiply on F2 hits and settle into a pile. Studio uses 380 and 300 as approximate capacities based on late samples. Both third cuts show separate transit and body counters. The last readings are 83 with 84/96 and 97 with 96/96. The presets use these transit counts as explicit release thresholds. They give the same readouts even when the shot paths vary by seed.

Run `./simstudio produce --folder A061,B061,A062,B062 --json` to generate eight scenes. For a rotating transit series use `./simstudio produce --reference B062-3 --count 5 --seed 945 --json`.

### 063–064

Inspected all eleven cuts at three frames per second with additional detail frames. A063 uses seven rings on each side of the race. Its third cut has paired bent paddles on the four hubs of a rotating square. A064 shows a race from opposite corners of a 13×13 maze and a separate three-blade spiral that scatters after packing. Race winners depend on the seed.

B063 has two different prism games. The colored strip fills from the outside in. Its counter passes 863 before rupture, so the adaptation uses 880 as an approximate capacity. The roof cut finishes with 124 strikes and 96 marbles. In B064, the hourglass releases after 127 splits. The interpretation is that curved wall hits make twins while the straight ends reflect them. Run `./simstudio produce --folder A063,B063,A064,B064 --json` for the seven recipes.

### 065–066

All ten cuts were inspected in chronological strips with enlarged frames for the counters and mechanisms. A065 descends a staircase over sixteen notes. The separate mill has alternating long and short fins. A066 paints one square per brush contact on a 17×17 grid. The observed 76, 81, 81 ends in a draw. The adaptation compares the top scores and allows a different outcome for each run. Its third cut puts curved arms on a moving crank.

B065 starts at a cusp. The preset uses 238 wall splits, an upward spray and falling rain. B066 starts with six and adds two at each side tip. Its crowd passes 430 and the preset uses 432 as an approximate capacity. Both use guided flights. Run `./simstudio produce --folder A065,B065,A066,B066 --json` with the API and worker running.

### 067–068

All twelve cuts were inspected at three frames per second with extra frames to read the counters and identify collision surfaces. A067 opens with 101 pins left on a heart. The preset uses 102 pins including the starting notch. The third cut drops two marbles into three moving tiers. B067 groups fifteen rotating gaps in threes. Its third cut has a separate stadium where each hit on a straight or curved wall adds one.

A068 reels sixteen orbiting candies into a necklace. Its third cut shows three linked elbows. B068 tracks the leading racer down rows of staggered pegs with alternating chevrons. The adaptation treats those arrows as horizontal kicks. B068-3 shows four glowing diagonal gates across two ellipses. Both B third cuts pass 403 before rupture and use an estimated 405 marbles.

Run `./simstudio produce --folder A067,B067,A068,B068 --json` for all eight. To vary just the race and portals, run `./simstudio produce --reference B068-1,B068-3 --count 6 --seed 300 --json`.

### 069–070

Inspected all twelve cuts in chronological strips. Used first frames to check the counts, midpoints and late samples to distinguish the two fields and understand the releases. A069 has a ring of 64 twos that combine to make 128. A070 stacks sixteen floors by cutting the overhang. Both third cuts use a bent rotor. A069 shows two poles and a changing vertical force. A070 shows a circular field with four markers. The exact field equations are unknown.

B069 starts with one red and 138 blue marbles. The heart is a reward for complete conversion. A blue survivor changes the result. The third cut pays only at the four corners of a concave diamond. B070 turns a 13×14 wall into 182 new projectiles plus the original white ball. B070-3 has three nested ellipses with gaps on both sides. Counts in late samples reach 363 and 678 in the two B third cuts. Their approximate capacities are 364 and 680.

Run `./simstudio produce --folder A069,B069,A070,B070 --json` for the eight recipes. For a matched pair of field variants use the same seed in separate calls for `--reference A069-3` and `--reference A070-3`.

### Compact folder selection

Use `./simstudio templates reviewed --brief --folder A001-A070,B001-B070 --json` to discover the first 188 recipes without loading every observation. The same folder syntax works for `produce`. Comma-separated selections are processed left to right. Endpoints are inclusive. Multiple files sharing one recipe produce one representative video. Different presets of a shared template remain separate. Invalid ranges and missing folders stop selection before rendering. The CLI limits production batches to 200 recipes.

### 071–076

I inspected all 30 cuts in these twelve folders, including the smaller alternate framings. Each A folder contains two cuts of one challenge and a third machine clip. Each B folder has two cuts of one challenge. The 18 rows in the ledger distinguish changes in rules and layout even when they share a template.

A071 drops nine marbles into seven cups. A072 collects 88 beads from the inner wave outward. A073 lights a 171-tile crystal. A074 uses a five-lobe circuit and three laps. A075 doubles six times. The A076 potion turns 167 tiles into projectiles.

A071-3, A072-3 and A073-3 identify a rotating basin, quadrupole and saddle on screen. The basin has a broad central drain. The model deflects marbles at its edge. A074-3 shows three rotors moving in a figure eight. A075-3 and A076-3 have four moving gold markers and a linked pair respectively. The force laws, hub contact and exact timing are interpretations. The samples do not establish an exact drain or teleport rule.

B071 turns a 155-brick heart into a shower. B072 scores one per ring. B073 starts the two teams on opposite sides of a 15×13 wall. B074 follows one ball through twelve moving slots. B075 rewards a single survivor at the deadline. B076 needs a core strike with three shields, already supported by Solar Flare. Timers scale with the requested video duration. The winner can vary.

Run `./simstudio produce --folder A071-A076,B071-B076 --json` for this group. The full ledger now exceeds 200 recipes. Use separate production commands for the two archives or smaller ranges.

### 077–080

These eight numbered folders have 20 cuts and 12 recipes. I inspected chronological frame sequences and enlarged frames for the counters, objectives, start positions, gates and hub markings. A077 has diagonal stacks with eight rings, B077 has parallel stacks with seven. A078 shows a 15×15 labyrinth and B078 a 113-block diamond that needs two separate hits per block. A079 follows a marble over twelve moons. Its Studio adaptation counts visible landings without composing or copying a song. B079 uses two independently scrolling lanes and declares a winner at eight gates. A080 has two five-cell brushes and a 19×19 grid. B080 has four concentric shields and releases all 144 colored beads.

The third A cuts show a spiral, a red center with a violet zone, a rotating direction indicator and an empty blue central region. Studio interprets these as a whirlpool, pulsing attraction, rotating gravity and a repelling halo. Only the appearance and trajectories were visible. Contact coefficients, exact forces and spawn timing remain estimates.

### 081

The five playable cuts were inspected with three frames per second over their duration and larger detail frames. A081-1 and A081-2 use 114 pins on a butterfly outline. A081-3 shows outward rings around the red hub. The pressure waves are an interpretation of those rings. Both playable B cuts demonstrate one passing ray, seven blocked rays in a fan of eight, then moving-slit trials with 15 and 211 rays.

B081-3 is 48 bytes, containing only an MP4 header and an empty media data box. FFmpeg finds no movie index and decodes zero frames. It has no ledger entry or inferred adaptation. Keep the ID reserved for a replacement.

### 082

Inspected all five cuts as chronological frame samples at three per second plus enlarged frames. Both A082-1 and A082-2 mark a target with a white ring. Eighteen spherical targets move around the center. A successful catch shrinks the ball and adds it to the central necklace. The existing Solar Retriever provides the intercept and return. A082-3 shows two curved bands moving around the field rotor. Studio treats these as repelling ridges. The samples establish the shape and motion but leave the force law uncertain.

In B082-1 and B082-2 the first red ray starts at the upper focus. A mirror at the other focus redirects it into a blue return path. The return via a second point on the boundary is required for a point. I read 281 on the enlarged ending frame of B082-1. Studio accelerates the fan over the requested duration. The mirror angle, ellipse tilt and launch spread can vary.

Use `./simstudio templates coverage --json` for the current totals. It reads only the manual ledger, installed contract and a frozen index of file counts per folder. The command cannot infer the contents of any clip. It lists unreadable files separately and checks for unknown or duplicate references.

### 083

The three A cuts, two complete B cuts and playable portion of B083-3 were sampled at three frames per second, with enlarged frames for the counters and paths. A083-1 and A083-2 start with 32 twos and end at 64. A083-3 shows rotating hyperbolic guides and two lobes of marbles. The rotating saddle force is an interpretation.

The B challenge shows waves leaving the foci of two opposing dishes. Each crossing leaves a point on the center line. Cumulative totals of 1, 7, 31, 103 and 287 imply five groups of 1, 6, 24, 72 and 184 pairs. The reviewed recipe preserves the last group size. The focal length, spread, tilt and timing can vary.

B083-3 is truncated. Its media payload matched the prefix of B083-1 byte for byte. I used the B083-1 index on a separate working copy of the truncated payload. The last complete packet is at 18.90 seconds. I inspected 57 chronological samples of that partial cut. The final count was read from B083-1. No original files were changed.

### 084

I inspected chronological samples at three frames per second from each of the five files, plus enlarged detail frames. A084-1 and A084-2 build eighteen floors with edge trimming. They share the existing Overhang Tower system. A084-3 has two fixed spirals under a moving four-arm rotor with four gold markers. The visual placement of the spirals is clear. Studio interprets them as two counter-rotating currents.

Both B084 cuts show an ellipse with a small receptacle at the bottom. I read Stored 32 at 14.2 seconds and Stored 144 at 19.65 seconds in B084-1. By 20.5 seconds it shows 107, and at 24.3 it reads zero. The reflected paths stay visible as the colors stream back up the center. Rainbow Reservoir simulates those stages, with its own pacing and cues. I removed the old B084 hint from the single parabolic dish template.

Use `./simstudio produce --folder A084,B084 --width 270 --height 480 --fps 24 --json` for the three short checks. The reference pins the group size. Use the inspector to change the release speed, spread or number of rays.

### 085

I checked the six cuts in chronological strips at three frames per second and enlarged details of the counters and field markers. Both A085 peg cuts finish with 0, 3, 1, 1, 3, 2 and 1 in the seven cups. Horizontal shifts are visible between rows. The new sway control affects the velocity of a rebounding marble. Studio lets the tally follow the collisions, so a different seed can yield a different tie or a single winner.

A085-3 shows four alternating blue and red inner nodes rotating under a four-arm bent rotor. Smaller outer markers follow a second orbit. The signs and strengths of the inner forces are an interpretation. The earlier general Four Poles field lacks the rotor and burst, so its old A085 discovery hint was removed.

In B085-1 the Together counter shows denominators 1, 7, 29 and 160 at 2, 8.5, 12.8 and 18.9 seconds. The final display reads 160 of 160 at 22.7 seconds. The blue fan reaches the outer mirror while the pink fan reflects sooner off the inner mirror. B085-2 shows the same sequence in a smaller frame. B085-3 had no usable MP4 index. Its media bytes exactly matched the beginning of B085-1. Using the matching index on a separate working copy yielded 63 visual samples from the truncated stream. Its last complete packet is at 21.116667 seconds. The final outcome comes from the complete cuts.

Run `./simstudio produce --folder A085,B085 --width 270 --height 480 --fps 24 --json` with the API and worker running. For variations of the optical challenge use `./simstudio produce --reference B085-1 --count 5 --seed 40 --json`. The reviewed preset keeps the final group and path ratio fixed. Changing the seed varies the spread, tilt, launch angles and flight timing.

### 086

I inspected all five cuts at three frames per second plus larger samples for the counts and the mirror segments. A086-1 and A086-2 show a single silver bead crossing the center repeatedly as it gathers four orbits from the inside out. The last frame sequence shows 94 of 94 and the coil scatters. Crosscourt alternates halves of each orbit and visits each point once even for odd counts. The four circulating gold satellites, hollow center and burst in A086-3 are already represented by Halo. The preset increases capacity and repulsion. These values are an interpretation of the visible density.

B086-1 and B086-2 show a tilted oval with short white straight segments on the right. On the full-size cut I read 1 of 3 hits at 8.2 seconds, 5 of 25 at 13.3, 5 of 5 at 17.2 and 322 of 322 at 23.8. The earlier Solar Furnace hint for B086 was inaccurate. The new Flat Mirror Focus uses flat tangents at the centers of the mirror segments. Off-center rays strike the same plane as the central ray and miss the lower focus.

Use `./simstudio produce --folder A086,B086 --width 270 --height 480 --fps 24 --json` for all three recipes. For the mirror experiment alone, select `--reference B086-1`. The preset fixes the final count while the seed varies the arc, tilt, panel positions and timing.

### 087

I inspected all five cuts at three frames per second with additional enlarged frames. Both A087 tile cuts show the crescent breaking from below and leaving an isolated cluster of eighteen gold tiles. The 138-tile Moon preset reuses Tile Fuse. A visible spark bridges the gap after the last crescent tile falls. This handoff is an interpretation of the delay. A087-3 shows four elbow arms, a tilted oval at the axle and nested oval contours. Studio interprets them as rotating unequal forces on the two axes. The splitter and burst rules are unchanged.

Both B cuts show four colors leaving one point at right angles, turning gradually with later launches. The full-size counter shows one quartet at 5.5 seconds, seven at 10.4, 27 at 15.6 and 207 at 21.6. Golden Quartets uses the shared ellipse reflection routine. The final launch contains 180 groups by default. Studio compresses the four launches into a configurable duration.

Run `./simstudio produce --folder A087,B087 --width 270 --height 480 --fps 24 --json` to produce three examples.

### 088

I checked the five cuts in chronological strips at three frames per second plus enlarged details. A088-1 and A088-2 use four nested diamond lanes with three lap indicators per runner. Blue wins in the footage. Studio uses the seeded race outcome. A088-3 shows four elbow paddles, a circular hub, moving gold markers and two dense arcs before the chamber fills and bursts. The Vortices setting is an interpretation of the movement.

B088-1 and B088-2 show a single red reflection followed by two failed and two successful fans. In the larger cut the first ray hits at 4.5 seconds. At 9.6 seconds the nine rays meet to the right of the target. At 14.9 seconds 31 rays curve to the same offset point. The next counters show 81 of 81 and 221 of 221 at 19.8 and 24.7 seconds. Studio approximates the bending by adding lateral drift late in the reflected path. The last two fans apply a compensating curve. The cause of the bending cannot be identified from the pictures alone.

All three presets use existing templates. Run `./simstudio produce --folder A088,B088 --width 270 --height 480 --fps 24 --json` with the service and worker active.

## A089 and B089

I inspected chronological samples at three frames per second from each of five files, with additional close views of the counters. A089-1 and A089-2 show seven successive doublings into a wave of 128 marbles. A089-3 has four red bent paddles and gold markers around a blue and gold hub. The mass expands around a central opening before bursting. Elbow Halo with Coral paddles approximates that motion.

B089-1 and B089-2 show three connected elliptical mirrors in different framing. The single pulse passes through each leaf in sequence. B089-1 shows 1/1 at 8.3 seconds, 9/9 at 13 seconds, 33/33 at 16.6 seconds and 121/121 at 24.8 seconds. The Studio version compresses these rounds into ten seconds. The four-leaf option is an original variation.

## Inventory correction and 090–091

The current local inventory contains 2,906 MP4 paths. All 2,094 previously recorded paths remain present. The additional 812 are feed exports. IDs in docs/archive/cut-paths.json append those files after each folder's existing cuts. Preserve these IDs when new files appear. Earlier coverage figures describe the previous inventory. Feed files require individual inspection even if they share a directory with an existing preset.

Three GPT-6.3 Astra reviewers at low effort inspected chronological frame samples. I cross-checked their findings against frames and the implementation. Feed cuts A036-4 through A044-4, A045-6 and A045-7 match the existing bolt, nested escape, ring rivals, star, catcher, race, scoring rings, skull, spiral, cherries and solar shield recipes respectively. B001-3 through B010-3 match the corresponding press and die presets. No new rule was inferred from the export names.

A090-1/2/4 show 134 rocket bricks, a cyan window and cream cabin, released marbles and liftoff. A091-1/2/4 stack two nine-gate courses vertically. A090-3 and A091-3 share a coral elbow rotor. The former starts with one marble among two amber pin rings. The latter starts with two among blue spiral pins. Pin collisions deflect and paddle contacts can split. The precise forces and population limits are Studio interpretations.

B090-1/2/3 show two widening apertures above a parabolic dish. The cumulative counts reach 1, 22, 64, 186 and 508. B091-1/2/5 show a five-row chain with two extra pivots per bend, 63 total. B091-3/4/6 jump each gap directly for 55. The blue marker lights in the second row. Sequential tipping uses a threshold and a stalled tile blocks the remaining chain.

## 092–095 and earlier feed cuts

The reviewers sampled all four A cuts and all three B cuts per folder. I checked the footage, reviewed the matches, and inspected the twelve rendered strips. Each pair of arcade edits and its feed cut share one rule. The separate A drum cuts use the same Field Rotor with four split arms. Their stationary layouts are five red rows, seven spectrum rows, six alternating rails and three pairs of funnels. Studio limits these presets to 96 marbles, below the crowded reference populations. The moving arms can create marbles. The stationary bars only deflect them.

A092 races through the maze. A093 counts twenty platform landings. A094 uses four brushes that steal squares, and A095 closes a seven-lobe loop after 122 visits. B092 offers three possible starts for a fourteen-edge trail. B093 asks which of three squares drifts out of phase. B094 turns a six-cell piece through four quarter turns before insertion. B095 scans twelve bar heights. These are procedural variants. Answers, outcomes and pitches can differ from the reference.

The A046–055 feed cuts show the concentric race, branching tree, watermelon break, diagonal escape race, central maze, bouncing steps, two-brush board, circle chords, orbit collection and grid mergers in order. A056–065 show trimming floors, falling votes, orbit harvesting, crown break, lobed track, doubling tree, infinity bricks, stacked race, maze and scrolling platforms. I rechecked all three arcade cuts of A063 and corrected the earlier diagonal layout to stacked.

B011–020 feed cuts show the concave, coil, shelf-crossing and venting presses, three versions of the opposed vertical walls, funnel, comb and waves. B021–030 show the split bed, hinged jaw, fixed center, diagonal vice, cam, rectangular bellows, splitter, staged jaws, central spine and orbiting well. See feeds-a066-a089.md for the following A feed results.

## 096–099

All A arcade edits and their feed variants agree within each folder. The jewel retrieval, 8×8 grid merger, twenty-floor tower and thirteen-ball cup vote reuse their parent templates. The four separate drum cuts introduce six turning crosses, a cascade ending in a comb, hinged trapdoors and five rows of chutes. Those fixtures deflect. The main split rotor multiplies the marbles. The cap of 96 is a Studio setting.

All three B versions in each folder share a rule. B096 compares identical colors under striped surrounds. B097 compares nine and ten squares with different footprints. B098 reveals Japan among three choices. Studio selects the country by seed and draws two visually distinct distractors from the worldwide catalog. B099 dispatches twelve riders by sorted versus mixed boarding. Three riders per trip and the door dwell time are modeling choices. The same destination list drives both cars.

See feeds-b031.md, feeds-b051.md and feeds-b071.md for the individual feed observations. B083-4 and B085-4 preserve the endings missing from the partial third files. B081-4 is playable and the empty B081-3 remains separately recorded.

## A100–A105 and B100–B105

The original visual observations in [100–101](100-101.md), [102–103](102-103.md) and [104–105](104-105.md) describe gaps at review time. See packages/review.json for current settings. We inspected chronological samples from 57 files. This brings the total to 666 sampled files, including two partial recoveries, plus one unreadable file. 2,239 indexed paths remain, including unnumbered material.

The six Field Rotor variants share the split and burst rules. Choose Shallows, Staggered, Helix, Warped, Levers or Slopes with rotor_pins. retain_rotor keeps the mechanism visible during the finale. Studio caps these recipes at 96 balls. Plus Arena starts with three and adds one per qualifying contact up to 220. These capacities and timing are design choices. Strands resolves into alignment while the reference ends on arches. Smile uses staggered resting heights to suggest a pile. No claim of matching the source audio or exact forces.

## A106–A107 and B106–B107

[106](106.md) and [107](107.md) record observations from chronological frame samples for 20 files. Eight presets reproduce the main rules. The gallery uses ten-second adaptations. Pockets displays the seven values and deflects balls without inventing a points winner. Funnel and Pockets use a 96-ball capacity. Butterfly uses a 17-row mask containing 189 bricks. The train completes when the rear car clears the crossing. The remaining presets show the fixed-distance gauge, a final-gap victory independent of total points, an eclipse receding to 75% and a 28–28 tie. These are procedural interpretations. The original frame timing and audio have not been matched.

## A108–A110 and B108–B110

See [108](108.md), [109](109.md) and [110](110.md) for the chronological visual samples and the comparison before implementation. Thirty files map to ten new presets plus two existing ones. Flag choices and dispatch requests remain seeded. B108 shares the B098 rule and B109 shares B099. The gallery indexes each of these by its earliest reference. The new Field Rotor layouts use 96 marbles. White flashes indicate actual deflections. We did not infer magnetic forces from the footage. Plus Arena uses the last visible count of 302 as the selected capacity. Source timing varies, so these ten-second exports are adaptations.

## A111–A112 and B111–B112

The [A111](A111.md), [B111](B111.md), [A112](A112.md) and [B112](B112.md) notes cover 20 files. The two Field Rotor layouts use 96 marbles. The Ripple Clock preset links adjacent points on fixed spokes. Signals cycles three lamps and reports their first simultaneous green state. Ladder uses an 18-edge route. Classic uses B and the source orientation. Dynamic can reflect the path and vary its starting letter. The glider follows a seeded curved flight path and finishes on its return. Source audio and uninterrupted source playback remain unverified.

## A113 and B113

[Seven A cuts](A113.md) and [three B cuts](B113.md) give three new presets and one reuse of the square drifting beat. The offline gallery includes the complete list of covered cuts in each reference rule, so searching B103 and B113 finds the same entry.

## A114 and B114

[Seven A files](A114.md) and [three B files](B114.md) map to four recipes. The source folder names do not identify the depicted mechanics.

## A115 and B115

[Seven A cuts](A115.md) and [three B cuts](B115.md) add four recipes. The first needle cue now waits for the bar center to avoid the startup sound limiter.

## A116 and B116

[Seven A files](A116.md) and [three B files](B116.md) add four recipes. The two alignment challenges at A115 and A116 share Dead Center. Only Bottle Flip adds a new gallery card in this pair.

## A117 and B117

[Seven A cuts](A117.md) and [three B cuts](B117.md) give four recipes. Twin plinko, the rocking plus arrangement and Wide left reuse existing templates. The Tide Took My Name adds an independent scene.

## A118 and B118

[Seven A cuts](A118.md) and [three B cuts](B118.md) add three presets to existing templates and reuse one earlier flag quiz. All ten cut IDs are available directly.

## Folders 119–120

[A119](A119.md), [B119](B119.md), [A120](A120.md) and [B120](B120.md) cover 20 cuts. B119 reuses the dispatch race.

## Folders 121–122

[A121](A121.md), [B121](B121.md), [A122](A122.md) and [B122](B122.md) add eight recipes for 20 cuts. Field Rotor uses pink pin impacts to advance size tiers. Each new marble starts small. Ink pins combine cyan, magenta and yellow on contact, and splits inherit the mixture. These rules interpret visible changes in the reference clips.

## Folders 123–124

[A123](A123.md), [B123](B123.md), [A124](A124.md) and [B124](B124.md) cover 20 cuts. B123 reuses the square rhythm challenge. Six new variations and one new scene bring the archive to 369 recipes.

## Folders 125

[A125](A125.md) and [B125](B125.md) add ten cut IDs and four recipes. Through these folders the cut-path inventory has one unmatched ID, the empty B081-3. No mechanics were inferred for that file.

## Folders 126–127

[A126](A126.md), [B126](B126.md), [A127](A127.md) and [B127](B127.md) add eight recipes across twenty cuts. Shell pins and Pair pins share Field Rotor's chamber, capacity and burst rules.

## Folders 128

[A128](A128.md) and [B128](B128.md) cover ten more cuts. The flag reveal reuses the earlier nine-column quiz. The other recipes add a seven-band light mixer, triple scoring in Gold Ring Rally and a new lava climb scene.

## Folders 129–130

[A129](A129.md), [B129](B129.md), [A130](A130.md) and [B130](B130.md) add eight recipes for twenty cuts. Two new scenes cover the knot and the record. The remaining six use Field Rotor, Alignment, Lift Race and Odd One Out.

## Folders 131

[A131](A131.md) and [B131](B131.md) add ten cuts across four existing templates. The cut inventory through 131 has one unmatched file, the previously documented B081-3.

## Folders 132

[A132](A132.md) and [B132](B132.md) add ten cuts across four recipes. Three extend Field Rotor, Alignment and One Line. The new scene simulates chains rising from a platform.

## Folders 133

[A133](A133.md), [A133 remake](A133-remake.md), [A133 studio](A133-studio.md), and [B133](B133.md) cover ten individually visually sampled cuts. Reuse Off Beat for three cuts, extend Field Rotor and Alignment, and add the parameterized Midnight Spark countdown. TypeScript checking and 13 focused tests passed. Four representative 270x480/24fps CLI renders passed QA and their chronological frame sheets were individually visually inspected; behavior matches the observed main mechanics, with a smaller rotor body pool and seeded Rhythm lane variation. Ledger: 403 recipes, 946 mapped cut IDs. Through 133, B081-3 remains the known unreadable exception.

## Folders 134

[A134](A134.md) and [B134](B134.md) cover ten individually sampled cuts with four new reusable parameter variations, not duplicate templates. Production build passed; 23 focused and existing completion tests passed. Four CLI renders passed QA and were visually inspected. The final review notes differences from the original outcomes and pool sizes.

## Folders 135

[A135](A135.md) and [B135](B135.md) cover ten individually visually sampled cuts. Extend Field Rotor with heat-cycle pins, reuse Gold Ring Rally and Barcode Beats, and add the reusable wind-driven Kite Rescue scene. The current 34-test regression subset and production build passed. Four new representative CLI outputs and two refined A134 outputs passed QA and were visually inspected. Colors, seed-selected outcomes, body pools, and procedural notes differ from source recordings. Ledger now has 411 recipes, 966 distinct mapped cut IDs (no duplicates) and 272 templates. B081-3 remains the unreadable exception through folder 135. Next: A136 and B136.

## Folders 136

[A136](A136.md) and [B136](B136.md) cover ten individually visually sampled cuts. Add a Dipole pins variation, Twisted ladder alignment, and parameterized elevator countdown puzzle; reuse B106's radial gauge recipe. Forty-two focused and completion tests passed. Production build passed; four representative CLI renders passed QA and were individually visually inspected. Ledger: 414 recipes, 976 distinct mapped IDs, 273 templates. Next: A137/B137.

## Folders 137

[A137](A137.md) and [B137](B137.md) cover ten individually visually sampled cuts. Reuse Tier pins, add Square frame alignment, refine the existing Dancing Combs with a wave-comb mode, and add Equal squares to Tile Count. All ten focused tests passed after correcting archive duration values to the schema's integer seconds; the previous 42 tests also passed. Production build passed. Four representative renders and the refined comb-wave render passed QA and were individually inspected. Ledger through 137: 418 recipes, 986 distinct mapped IDs, 273 templates. Next: A138/B138.

## Folders 138

[A138](A138.md) and [B138](B138.md) cover ten individually visually sampled cuts. Add Compound pins to Field Rotor and a rotating line-target mode to Plus Arena, plus the reusable Tea Whale vignette. B138 reuses the seeded nine-column flag quiz. Twenty focused tests passed across folders 137–138, production build passed, and four representative CLI renders passed QA and visual inspection. Ledger through 138: 421 recipes, 996 distinct mapped IDs and 274 templates. Next: A139/B139.

The initial full regression run reported 1,233 passed and six failures. B073-1 timed out under concurrent load: its individual longer-timeout run passed. Four older vignettes and the elevator had no qualifying cue by the five-second deterministic replay checkpoint, despite matching positions and event streams. Meaningful early cues were added without changing their motion. The six replay checks (including the new whale) and 31 affected-scene tests passed, alongside 22 folder 136/138 tests. A full rerun is still required for the latest revision.

## Folders 139

[A139](A139.md) and [B139](B139.md) cover ten individually visually sampled cuts. Reuse Field Rotor with Implosion core, Strands with Ribbon loop, add Arch Builder, and reuse the earlier sorted/mixed lift Dispatch recipe. Eleven focused and replay tests passed. Production build passed; the four representative renders and two revised elevator/whale renders passed QA and were individually visually inspected. Ledger: 424 recipes, 1,006 distinct mapped cut IDs, 275 templates. All referenced IDs exist in the 2,906-cut inventory; B081-3 remains the only unmapped cut through folder 139. Next: A140/B140.

## Folder 140 preliminary visual inspection (not mapped yet)

Sixteen chronological frames of each of the ten cuts were independently inspected. A140-1 shows two turquoise spokes and four pins; initially large mint beads, then blue and smaller gold/red beads sort into zones before the burst. A140-2/3/6 show two red and cyan comets on a shared circular path, coinciding in green at repeated brief perfect moments. A140-4/5/7 show a yellow stick figure performing poses with a dark shadow repeating those poses slightly later on a peach/pink gradient. B140-1/2/3 show a nine-by-nine grid of cyan rings, one rotated gap, and a pink highlight at row 2 column 5. Existing density/size rotor modes, Alignment and Odd One Out are likely reuse candidates; the shadow scene needs a distinct adjustable delay/pose mechanism. No ledger or source implementation has been changed for this folder yet.

The complete regression rerun at the verified folder 139 checkpoint passed all 1,263 tests across 87 files, including the deterministic scene replay fixes and the previously timing-out conservation test. Zero failures.

## Folders 140

[A140](A140.md) and [B140](B140.md) are now mapped and verified, superseding the earlier preliminary inspection. Add Osmosis pins, Comets alignment, Turned odd-ring mode and the reusable Shadow Dance scene. Eleven focused/replay tests passed; ten main folder tests passed after adjusting Shadow Dance's end hold to pass preflight. Production build and all four representative QA and frame inspection checks passed. Ledger through 140: 428 recipes, 1,016 distinct mapped cuts, 276 templates. Next: A141/B141.

## Folders 141

[A141](A141.md) and [B141](B141.md) cover ten individually visually sampled cuts. Add Pollination pins and Hexagon brick shape to existing templates and add a parameterized Neon Sign vignette; reuse Reverse drop domino. Ten main focused tests and the new scene replay passed; production build and four representative render QA and visual inspections passed. The pollination rendering was more purple than the source, so subsequent work refines its hybrid color propagation. Ledger through 141: 432 recipes, 1,026 distinct mapped cuts, 277 templates. Next: A142/B142.

## Folders 142

[A142](A142.md) and [B142](B142.md) cover ten individually visually sampled cuts, all as reusable parameter variations: Mercury pins, reversing nested rings, paper-fold Glider and Stepped one-stroke layout. Eighteen 141/142 tests passed and the build passed; four representative renders and a refined A141 pollination output passed QA and were visually inspected. The revised pollination variant now retains red/cyan beads alongside purple. A142 ring colors are refined in a later run. Ledger through 142: 436 recipes, 1,036 unique mapped cuts, 277 templates. Next: A143/B143.

## Folders 143

[A143](A143.md) and [B143](B143.md) cover ten individually visually sampled cuts. Add Tree core to Field Rotor, Follow gold to Alignment and Shortcut to Domino; reuse existing square rhythm-drift recipe. Eighteen 142/143 tests passed, production build succeeded and four representative renders plus revised colored reversing-ring render passed QA and individual visual inspection. Ledger: 439 recipes, 1,046 distinct mapped cut IDs, 277 templates. Next: A144/B144.

## Folder 144

All ten cuts were sampled at sixteen points each during review. A144-1 uses mass-dependent attraction with Pair pins and a two-arm gold paddle. A144-2/3/6 use Capsule landing in Alignment. A144-4/5/7 use Web with spokes first and inward weaving. B144-1/2/3 use Fit with an eleven-cell rotating piece. All four recipes passed CLI video QA at 270×480 and 24 fps. These checks cover representative renders and visual samples only.

## Folder 145

Ten cuts sampled chronologically. See [A145](A145.md), [the remake](A145-remake.md), [the clock](A145-studio.md) and [B145](B145.md). Reproduce the pilot batch with `./simstudio produce --reference A145-1,A145-2,A145-4,B145-1 --seed 40 --width 270 --height 480 --fps 24 --json`.

## Folder 146

Ten cuts sampled chronologically. See [A146](A146.md), [the bloom](A146-remake.md), [the seed](A146-studio.md) and [B146](B146.md). Replay with `./simstudio produce --reference A146-1,A146-2,A146-4,B146-1 --seed 40 --width 270 --height 480 --fps 24 --json`.

## Folder 147

Ten cuts sampled chronologically. See [the shell rotor, ports and storm](A147.md) and [the tile comparison](B147.md). Replay with `./simstudio produce --reference A147-1,A147-2,A147-4,B147-1 --seed 40 --width 270 --height 480 --fps 24 --json`.

## Folders 148–149

See A148, A149 and their studio and remake notes, plus B148 and B149. Twenty cuts sampled visually. Reproduce the eight pilots with `./simstudio produce --reference A148-1,A148-2,A148-4,B148-1,A149-1,A149-2,A149-4,B149-1 --seed 124 --width 270 --height 480 --fps 24 --json`.

## Folder 150

Ten visually sampled cuts. See [A150](A150.md), [Circle Wave](A150-remake.md), [the sneeze](A150-studio.md) and [B150](B150.md). CLI batch starting at seed 26 confirmed the fourth output uses seed 29 and reveals row two, column two.

A151/B151. Ten cuts sampled individually, four existing templates extended. CLI seed 40 batch at 270×480 and 24 fps passed four QA reports. Output samples show early pink dominance, readable HELLO, swinging petals and a completed domino path. The takeover is faster than the source.

A152/B152. Ten cuts sampled separately. Four CLI exports passed QA at 270×480, 24 fps. The output shows the vented rotor shedding marbles, paired targets filling the arena, steaming bread and a complete B-start trace. Seed 40 used a pale palette for the rotor.

A153/B153. Ten cuts inspected through chronological samples. Three extensions and one reused rhythm recipe. Four exports plus the A152 vented rotor color revision passed QA. Output samples show the gold pearl leading the rails, a rebound from the net, outward packing and the right beat reveal.

A154–B155. Twenty cuts reviewed through chronological frames. Seven recipes added and B154 linked to B094. Eight 270×480 CLI MP4s passed QA and were visually sampled. The sliding diamond locked, mirror led, gates opened, both rotors burst and Team B won 64–33. The generated slot was B. Changed the barbell title after inspection.

A156/B156. Ten cuts sampled separately. Reused the B096 illusion. Added three variations. Four CLI MP4s passed technical QA. The sock toe clipped the right edge in the initial export. Moved the landing left by 60 scene units for a second check.

A157/B157. Individually sampled all ten cuts. Six QA-passing exports showed the team burst, rail alignment, mountain, correct 15–14 puzzle result, revised brick title and full sock toe. Adjusted the sky height afterwards for title contrast.

A158/B158. Ten cuts sampled. Added one template for the conveyor claw and extended two mechanics. B158 shares the B098 recipe. Five CLI outputs passed QA. Last frames confirm the raised parcel, mint bars, Belgium reveal, rotor release and restored mountain title contrast.

A159/B159. Ten cuts sampled, three variations added, sorted lift reused. Four CLI MP4s at 270×480 and 24 fps passed QA. Output samples show both ruptures, six levels of recursive cuts and the sorted elevator winning.

A160/B160. Ten cuts sampled. Four CLI exports passed QA at 270×480 and 24 fps. Inspected the flash, chamber burst, bouncing droplets, five-stage heart charge and seeded arrow answer.

A161/B161. Ten files sampled across four recipes. The CLI produced four 270×480 MP4s at 24 fps. All passed QA. Output samples showed amber sectors, rail motion, surfacing and 95 tiles down. The submarine inherited a lava prompt, corrected in the renderer.

A162/B162. Ten files sampled, four shared options. All four 270×480 CLI exports at 24 fps passed QA. Viewed spiral rupture, castle clearance, eye reveal and nineteen-edge trail. Castle seed 41 initially stalled with ten bricks. The launch is now centered on the gate and steering starts earlier.

A163/B163. Ten files sampled. Four CLI pilots passed QA at 270×480, 24 fps. Verified paired ramps and burst, early five-point victory, butter after landing and seeded lane one reveal. The reference drifts in lane three.

A164/B164. Seven cuts sampled. Three CLI MP4s passed QA at 270×480 and 24 fps. Visually verified the hub and burst, fifteen-bead alignment and green piece entering slot A.

A165/B165. Ten files sampled. Four CLI MP4s passed QA at 270×480 and 24 fps. Confirmed four mint arcs and rupture, seventeen-pair convergence, the final pink pixel and eleven activated bars.

A166/B166. Ten cuts sampled. Four 270×480, 24 fps CLI exports passed QA. Inspected crossed rails and rupture, hands meeting at twelve, the mug rescue and heart, and the fixed-distance gauge.

A167–A170 and B167–B170. Inspected sixteen chronological samples each from 37 files plus selected larger frames. Checked six frames per generated pilot. All fifteen 270×480, 24 fps CLI MP4s passed technical QA. Confirmed four rotor ruptures, the six-target burst, signal reveal, 35–35 tie, square alignment, sail deployment, Nicaragua at seed 47, gate match, shrinking candles, sorted lift victory, zero and the odd arrow at row three column five. Reference prompts and differences are recorded in the individual folder notes. The field forces are interpretations. No audio comparison or continuous playback in this pass.

## A171–A225 and B171–B225

The team inspected chronological frame samples from 325 A cuts and 177 B cuts, including alternate edits and aspect ratios. The per-cut lookup and observations are in packages/review.json. See [studio scenes](studio171.md), the individual B171 through B185 notes and [B186 through B225](B186-225.md). This pass covers visual mechanics. It does not verify continuous playback, exact timing, or reference audio.

All 55 A first cuts use field_rotor. Layout, gate count, reach, color, number of starters and speed select the mechanism. Breakable rails disappear on impact. Cells and Breach recharge more quickly to allow for the lost contact surfaces. Lanes, Rooms, Crank, Piston and Hopper use guided stacking slots and trigger release once the reservoir is full. This approximates granular flow. The remaining A171–200 remakes use existing families including timing puzzles, bead waves and multiplying targets. A201–220 share Fibonacci Light. A221–225 share Thread with different country pools and boundaries.

The 502 new cut IDs include 391 assigned to pre-existing templates and 111 assigned to 18 new templates. Related B cuts can share an earlier recipe. A seed varies the simulation within the selected controls. It cannot guarantee a novel outcome.

Final flag checks used A221-4 and A225-4 at seed 40 in one CLI batch. Both 270×480, 24 fps MP4s passed technical QA. Pakistan and Australia were visible on the respective winner cards even with the HUD disabled. All six versions within each A221–225 folder share the rounded studio duration. Override duration to reproduce the shorter or longer alternate edit. The thread contest removes the first intersected live strand on entry into the fan. The last survivor wins, or the highest remaining thread count at closing, with ties allowed.

## A226–230 and B226–230

Inspected ten chronological samples per cut across 50 files, plus larger roster, arena and answer frames. These are visual samples without continuous playback or audio comparison.

| Folder | First A cut | A cuts 2 through 7 | All three B cuts |
| --- | --- | --- | --- |
| 226 | Five trays fill downward and release | Garage vehicles in a heptagon, Formula and Patrol win separate edits | Radial spokes fade and a gauge checks the two parallel lines |
| 227 | A rising plug drains an upper chamber into a lower bin | Square game arena, Puzzle and Darts win separate edits | Two arrangements regroup to reveal 18 against 18 |
| 228 | A stream travels beneath a divider and rises in both arms | Circular ocean contest, Whale and Octopus take different finals | Tiles uncover Hungary with three choices |
| 229 | Marbles accumulate along a coil and burst | Hexagonal animal contest, Lion faces Elephant or Leopard | Sorted passengers beat mixed dispatch with twelve riders |
| 230 | Five staggered peg rows above a growing pile | Decagonal street food contest, Pizza faces Wrap or Taco | The turned opening is at row five column five in an eight by eight grid |

Thread presets use the rounded duration of cut 4. Cuts 2, 3 and 6 share the same mechanism but can have different timing. Theme badges use the local emoji font. Use a mixed pool or fewer than six teams for changing membership. The same six participants change positions when reseeded. Flag answers, odd cells and winners are seeded. The reservoir uses guided paths and assigned slots, so individual trajectories, packing and release times differ from the references. Release requires every marble to arrive.

## A231–240 and B231–240

Visually inspected eight chronological samples for each of 103 MP4s, with larger views for rosters, puzzles and selected chamber details. Checked all 70 A and 33 B paths against the local inventory. Each A folder has a vessel in cut 1 and two thread contests in cuts 2/3/6 and 4/5/7. The contests share one preset per folder with the rounded duration of cut 4. The observations in the table describe the references. Winners, puzzle answers, artwork and colors can differ on replay.

| Number | A chamber | A contest | B cuts |
|---|---|---|---|
| 231 | Two necks above paired bottles | Pentagon, Hoops and Rugby | Yellow tile drops into row six, 83 fall |
| 232 | Three alternating spill shelves | Octagon, Satellite and Chute | A starts a 13-edge path through three diagonal squares |
| 233 | Top layer thickens downwards | Circle, Earth and Volt | Left square slips out of time |
| 234 | A lower crescent grows around the hollow core | Nine sides, Cupcake and Cone | Eight-cell piece turns into slot C |
| 235 | Funnel gate opens into the tank | Hexagon, Dragon survives | A needle reads 15 bars |
| 236 | A porous divider feeds the second chamber | Ten sides, Sax and Guitar | Two pink discs match after their neighbors disappear |
| 237 | Bottle fills from its narrow neck | Diamond, Scorpion and Spider | Cuts 1/2/5 show 14 vs 15. Cuts 3/4/6 show 15 vs 16 |
| 238 | Two angled inlets feed a collector | Transit, Rescue and Tractor | India emerges under a tile mask |
| 239 | Alternating middle and side openings | Octagon, Kiwi and Berry | Sorted lift wins with twelve riders |
| 240 | Cross turns in an octagonal shell | Circle, Skull and Alien | Turned arrow at row eight, column five of nine by nine |

The vessels use guided trajectories and bounded seating slots. They approximate packing, leakage and deflection. In particular the bottle bases fill independently, the collector omits piston actuation, and the moving cross uses a local clearance projection. The burst waits for every marble. B234 reuses the eight-cell puzzle family, without matching the exact silhouette. Frame samples do not establish full playback or audio equivalence.

## A241–250 and B241–250

Inspected eight chronological frames per MP4 plus enlarged detail views. Checked all 40 A and 36 B cuts against the source directories, including six each in B246 and B247. Each A cut 1 shows a circular chamber building to release. Cuts 2, 3 and 4 show the same square game in different framing. The number in the square column is the quantity entering for one exit, so the net gain is one less. The last drop stops at capacity.

| Folder | A round chamber | A square exits | B puzzle |
| --- | --- | --- | --- |
| 241 | Six moving points, tapered trails | Sliding bottom opening, 3 | Starts at top right. Bridge rises into row two, 95 down |
| 242 | Two bright poles with electrical arcs | Twin openings and center disc, 3 | C starts a 17-edge route over two arches |
| 243 | Three spokes and vapor rings | Eleven staggered pins, 4 | A drifts out of rhythm |
| 244 | Shrinking triangle with spectrum trails | Two discs over three openings, 3 | Nine squares rotate into A |
| 245 | Intersecting ripples from moving lights | Five pins, 4 | Needle scans 15 notes |
| 246 | Five arms throw orange sparks | Sides pinch inward, 3 | Coral squares separate in 1/2/5 and merge in 3/4/6 |
| 247 | Three bright nodes among star specks | Six pins around a central disc, 3 | Cuts 1/2/5 compare 15 and 14. Cuts 3/4/6 compare 21 and 20 |
| 248 | Two-tone rotating bar with aligned dashes | Two diagonal obstacles, 4 | Tile mask reveals Pakistan |
| 249 | Bent three-arm rotor and aqua glow | Five staggered pins, 5 | Sorted elevator finishes first with twelve riders |
| 250 | Four bright tips with blue trails | Eight pins divide two lanes, 3 | Five by five, arrow at row five column one |

Six B folders reuse recipes unchanged. The seed can change answers, countries, timings and winners. The nine-cell fit reuses a family of silhouettes. The new square game measures actual floor crossings, adjusts tempo to population, and resolves walls and obstacles without ball-to-ball contact. A245 uses a slowly rotating array as a variation. The round chambers use 96 marbles with contact cooldowns. They approximate the original packing density and luminous effects. Frame samples do not establish exact timing or audio equivalence.

## A251–255 and B251–255

Inspected eight chronological frames per MP4 and enlarged views of cuts A1, A2 and B1 in each folder. The ledger matches all 20 A and 15 B files. Each A family has a round fill in cut 1 and three framings of a square escape multiplier in cuts 2–4.

| Folder | A round chamber | A square chamber | B puzzle |
| --- | --- | --- | --- |
| 251 | Three points and pixel streaks | Two sloping runs of five pins funnel escapes for four drops | Top-left start, bridge in column four, 63 tiles fall |
| 252 | A hot bar scatters sparks | Four corner discs, one exit pays three | A starts the 16-edge route through the raised loop |
| 253 | Crossing beams between rim contacts | Nine pins in an S, three drains pay four | The middle square drifts off beat |
| 254 | Pink and green curtains around two poles | Two diagonal discs over two exits paying three | A ten-cell piece rotates into C |
| 255 | Three nodes and expanding ripples | Four discs in a diamond, one opening pays five | A needle scans twelve notes |

B253–255 reuse earlier recipes. The three radial square layouts share Pin ring. The source framing, particle density, laser paths and puzzle artwork are approximate. Reflected rays are visual and do not collide with balls. The sampled sources do not establish audio or frame-level parity.

## A256–260 and B256–260

The ten directories contain 36 MP4 paths. Reviewed eight chronological frames for each of the 35 playable cuts and enlarged selected frames. B260-3 (original-16/work-2.mp4) is a 48-byte container with an empty mdat and no moov atom. It is excluded from the recipe ledger. Keep the original untouched and review a replacement if one becomes available.

| Folder | A cut 1 | A cuts 2–4 | B cuts |
| --- | --- | --- | --- |
| 256 | Three rotating lights and orange arches | Two staggered rows, three exits, three drops | Rays fade and a sliding gauge measures parallel lines |
| 257 | Pale particle tracks on a dotted rim | Spiral pins, one exit, four drops | Three by six versus six by three, tied at 18 |
| 258 | Blue plumes behind two poles | Four side pockets and one central disc, two exits, three drops | Tile mask reveals Sweden |
| 259 | Three arms with flashes around marbles | Five alternating rows, three exits, four drops | Sorted elevator wins with twelve riders |
| 260 | Hot bar with rising sparks | Two openings without pegs, five drops | Cuts 1, 2 and 4 show a turned gap at row two column four among 36 rings |

B256, B258 and B259 reuse earlier recipes. The seed can change answers and palette. Wake effects are stylized. Cosmic flashes use animation phase, not impact sensing. The square games retain adaptive tempo and independent ball paths. Sampling does not verify continuous playback or audio equivalence.

## A261–265 and B261–265

Compared eight chronological frames for each of 40 MP4s with enlarged samples for detail. Checked all 25 A and 15 B paths against the directories. A cuts 2–5 share the same outline sequence per folder. All three B edits in each folder share a two-row shuffle. The last column records the original answer in top and bottom order.

| Folder | A cut 1 | A cuts 2–5 | B cups |
| --- | --- | --- | --- |
| 261 | Three tips cast rainbow fans | 18 circular layers | Independent rows of three, 2 and 3 |
| 262 | Four arms with long streaks | 19 heart outlines | Long crossings, 2 and 1 |
| 263 | Flashes and bubbles at two poles | 20 rounded square layers | Mirrored exchanges, 2 and 1 |
| 264 | Two-ended bar behind a bright grid | 21 layers in two offset wells | Alternating lanes, 2 and 2 |
| 265 | Fading green arcs and radial release | 22 five-lobed layers | Four cups per row, 4 and 4 |

The contour engine guides each moving outline into a timed lock. It approximates the bouncing motion. Cup answers follow seeded swaps and can differ from the source. The rotor simulations retain the 96-marble budget and stylized effects. Sampling does not establish continuous playback or audio equivalence.

## A266–275 and B266–275

Inspected eight chronological frames from every one of the 80 MP4s. Compared larger details and checked the 50 A and 30 B paths against the source directories. Each A cut 1 fills a rotating chamber and releases the marbles. Cuts 2–5 show the same outline game at different scales. Each B folder has three framings. The B column gives the source answers in top and bottom order or the largest visible value.

| Folder | A cut 1 | A cuts 2–5 | B puzzle |
| --- | --- | --- | --- |
| 266 | Elliptical smoke rings | Hexagon, 18 layers | Four cups, bluff, 1 and 2 |
| 267 | Green luminous leakage | Infinity pair, 19 | Four cups, relay, 2 and 3 |
| 268 | Hot moving balls cool toward blue | Diamond, 20 | Four cups, reversal, 2 and 1 |
| 269 | Radial starburst | Four diagonal petals, 21 | Five cups, 3 and 5 |
| 270 | Ice branches | Three vertically stacked wells, 22 | Fast five-cup shuffle, 3 and 3 |
| 271 | Five bright bell tips | Nine petals, 18 | Twos and fours combine to 32 |
| 272 | Six wooden keys | Four oval wings, 19 | Sideways drift, 64 |
| 273 | Three glowing points and circular waves | Tilted ellipse, 20 | Alternating feeds, two 32s |
| 274 | Four luminous rims | Seven ripples, 21 | Lateral tilt and larger drops, 128 |
| 275 | Nine radial tines | Three circular wells in a triangle, 22 | Fours rain down, 64 |

Outline motion uses guided paths and timed locks. The beaker uses discrete contact resolution and a finite drop budget. The seed and contacts determine the result. Cup paths approximate the observed swaps. Instrument effects are original synthesized impact tones. The review did not compare source audio or establish continuous playback parity.

## A276–300 and B276–300

Compared the inventory against both directories. All 105 A files and 75 B files were inspected with eight chronological samples each. Alternate framings remain selectable by exact cut ID. The 180 cuts map to 75 recipes on five existing templates. These observations describe visible motion. Timing, material properties and instrument timbres are interpretations.

### First cuts in A276–300

Each row uses field_rotor. Twenty-five instrument profiles share the contact-driven fill and burst. Arms, pin distance, spin rate, starting count and seed remain adjustable. Select Wake rim or Wake spokes with a straight paddle for the instrument mounts. A custom paddle on Wake spokes takes precedence over the instrument geometry.

| Cut | Instrument | Visual observation |
|---|---|---|
| A276-1 | Steelpan | Six bright nodes joined as a hexagon flash inside a ring of twelve recessed petals. A packed pan opens radially. |
| A277-1 | Chime tubes | Seven small brass rings spiral out from a common hub. Struck rings flare as the red and gold chamber fills. |
| A278-1 | Glockenspiel | Eight pale blue and violet bars rotate tangentially around the hub before the bright circular release. |
| A279-1 | Vibraphone | Six warm and purple plates alternate around a moving frame. White blooms accompany hits before the rim fills. |
| A280-1 | Ceramic | Five square tiles form a rotating linked pentagon. Small colored balls collect below the tiles, then fill the disk. |
| A281-1 | Bamboo | Long green hollow ends and shorter grey ends form a turning cross that lights under impact and disperses the crowd. |
| A282-1 | Laser harp | A turning square crosses a bank of vertical strings. Individual strings flash as marbles pass through them. |
| A283-1 | Carillon | Four jewel tips rotate around a large central bell that flashes bright white as the chamber fills. |
| A284-1 | Granite | Grey inset squares form a rotating five-sided rack that lights at struck nodes before a radial release. |
| A285-1 | Guitar | Six horizontal strings brighten at changing heights over a six-point circular fret assembly. |
| A286-1 | Handpan | Eight elliptical pads orbit a large central boss. Both the boss and pads flash before an outward spray. |
| A287-1 | Celesta | A ring of six outer crystals and four inner hammers sweep in opposing directions as the chamber packs and releases. |
| A288-1 | Tuning fork | Six paired prongs turn around a hub and flare on impact. The packed marbles radiate past two concentric ripples. |
| A289-1 | Tongue drum | Eight pointed metal petals orbit a small hub, flashing white wherever struck. Green and pink marbles pack the drum. |
| A290-1 | Forge | Six iron hammers circle a larger anvil that lights at the center before a dense orange release. |
| A291-1 | Crotales | Seven graduated cymbals curve outward on an open spiral. The largest sits closest to the center. |
| A292-1 | Wind chimes | A six-arm rack of hollow rectangular chimes turns around a central disk while cool marbles fill the chamber. |
| A293-1 | Xylophone | Seven horizontal keys bob in a wave above vertical resonators. Falling balls strike the keys, fill the lower half and spread upward. |
| A294-1 | Rainstick | Twelve small triangular baffles alternate between two radii. Individual triangles flash as falling beads collide and spread. |
| A295-1 | Pipe organ | A moving seven-point rotor lights graduated vertical pipes. The full disk throws the marbles outward in a radial spray. |
| A296-1 | Lithophone | Six flat grey slabs point away from the hub. A direct hit makes the struck slab glow. |
| A297-1 | Goblets | Seven upright stemmed glasses at graduated water levels ride a turning rack. Each flashes when struck. |
| A298-1 | Bass marimba | Five wide bars rock above small resonator tubes. Marbles collect across the top row, pass through the gaps and pack the lower half. |
| A299-1 | Music box | A gold barrel spins short pins inside a separate halo of glowing comb tines. |
| A300-1 | Symphony | Blue, teal and amber segmented rings light on contact. Marbles pack the outer annulus before the radial release. |

Examined eight chronological samples and one larger early view for each cut. Impact sounds use original synthetic partials. No source audio comparison. Chamber capacity, layouts, tuning and release timing are adaptations. The instrument models use simplified colliders. Harp and guitar strings are crossing sensors, while the organ lights on rotor contact.

### A276–300 alternate cuts

Cuts 2–5 through A280 and cuts 2–4 thereafter show the same actions at varying sizes. Five nesting puzzles use heart_echo. The next twenty synchronize projected bead paths in bead_wave. The locks and phases are guided, with the seed changing placement or oscillation.

| Folder | Motion |
|---|---|
| 276 | A sixteen-ray outline nests in successively smaller bursts through eighteen locks. |
| 277 | A wandering three-lobe outline seats itself inside a rounded knot, leaving a shrinking opening. |
| 278 | Two flattened octagons lock colored outlines in sync, each with a separate traveler. |
| 279 | Six petals shift their angle between layers to build a pinwheel inward. |
| 280 | Nine small circular wells surround a larger ring. All ten apertures shrink together. |
| 281 | Nested horizontal rings leave the top disk, dip toward the floor at different rates and reunite. |
| 282 | Dense circular tiers move between the ceiling and the floor, then align into one disk. |
| 283 | Concentric beaded hearts separate vertically and return to one filled heart. |
| 284 | Stacked rings tilt at different angles in flight before leveling together. |
| 285 | Projected squares rise and fall in staggered tiers, then recombine into a tiled square. |
| 286 | Two neighboring disks ripple into intertwined waves, scatter down and split back into disks. |
| 287 | A single disk breaks into wavy bands and then a shower of beads before returning. |
| 288 | Four rounded lobes move vertically as intact tiers and settle back together. |
| 289 | Five-pointed rounded stars form a staircase of nested contours and synchronize. |
| 290 | A figure eight loosens into crossed loops and falling beads, then reforms. |
| 291 | A rippled crown separates into corrugated rings and bead rain before realigning. |
| 292 | Thin loops cross at different angles, flutter into falling strands and recover the woven disk. |
| 293 | Two offset columns of horizontal rings bounce to a common floor and return to different heights. |
| 294 | A six-lobed flower dissolves into a vertical cloud and regains its petals. |
| 295 | Ten-sided nested rings split vertically into crystalline tiers and return to one plane. |
| 296 | A compact disk opens into wider floating hoops, then contracts back into the ceiling disk. |
| 297 | Twin lobes shear into interlaced swinging paths before meeting again at the center. |
| 298 | A many-pointed star scatters into a dense shower before all twelve rays reappear. |
| 299 | Tight rings expand into falling ripples and a cloud, then recover their compact disk. |
| 300 | A broad disk unravels into large traveling waves and scattered beads before the final alignment. |


### B276–300

B276–300. Inspected eight chronological frames on each of 75 MP4s, with closer samples for transitions and round counts. The smaller presentations show the same actions and use the same recipes.

| Folder | Recipe | Visual observations |
|---|---|---|
| B276 | Pinball Flask | A pair of fixed blue pegs deflects incoming twos and fours. Three sixteens remain along the bottom. |
| B277 | Sidewinder | Lateral drift sweeps the falling numbers toward each wall. A 64 settles at the base. |
| B278 | Pulse Well | Closely spaced drops include sixteens and a late 32. A pair of 64s fuse to 128. |
| B279 | Double Bounce | Repeated fours rebound high and combine to make a central 64 flanked by sixteens. |
| B280 | Last Drop | Mixed ranks fall through the neck and leave a crowded base of two 64s and a 32. |
| B281 | Binary Star | The top inner light hides among two six-point rings. The outer ring reveals number 8. |
| B282 | Pinwheel | A lower-right outer light travels between two seven-dot rings. Numbered positions appear before the inner reveal. |
| B283 | Tidal Bloom | The gold point begins high on the inner octagon and ends at the upper left of the outer octagon. |
| B284 | Sun Compass | An upper inner light crosses the two rotating nine-spoke arrays and finishes near the bottom of the outer circle. |
| B285 | Spiral Lock | A left-hand middle light weaves through three ten-point rings and ends at the very top. |
| B286 | Petal Storm | A high outer light blends with expanding and contracting petal rows. Its answer appears on the middle ring. |
| B287 | Polar Shift | An upper-left beacon hides among three rotating dials. The high outer position is gold at reveal. |
| B288 | Halo Switch | The lit lower-right point swaps between rows of thirteen before the upper-left reveal. |
| B289 | Nova Crown | Four dense layers stretch into radial spokes and bunch again. Gold finishes at lower right. |
| B290 | Eclipse | A right-hand light disappears among sixty shifting points. The bottom outer light shines at reveal. |
| B291 | Solar Braid | Adjacent pairs fold inward. Fractional arcs combine to reveal mint over pink, 9 to 7. |
| B292 | Binary Orbit | A circulating chain halves repeatedly. Peach wins over sky, 10 to 6. |
| B293 | Comet Rush | A three-lobed ring of pairs closes into a single sky majority, 9 to 7. |
| B294 | Spin Cycle | Paired corners gather into four arcs, then two. Lime beats lilac 11 to 5. |
| B295 | Ion Bridge | Linked pairs converge in a ring and fraction disks join. Mint wins 9 to 7 against violet. |
| B296 | Gravity Knot | Opposite sides flatten inward before each pair folds together. Gold wins 10 to 6. |
| B297 | Twin Vortex | Thirty-two lights form a three-lobed outline. Five reductions leave rose ahead of cyan, 19 to 13. |
| B298 | Pulse Drive | A rotating four-point wave carries thirty-two dots into successive merges. Pink leads cyan 18 to 14. |
| B299 | Star Forge | A round train shrinks around the center in five stages. Aqua wins a narrow 17 to 15. |
| B300 | Aurora Core | An oval wave bends the initial ring of thirty-two. The reveal shows peach ahead of ice 17 to 15. |

The flask uses fixed bumpers and optional grouped releases. The constellation uses seeded ring shifts and paired transfers before a numbered reveal. Color circuits tally the initial colors in successive pairs, with an unpaired remainder advancing for odd counts. Team margins specify the lead above half. The winning color, light position, simulated paths and merge results can differ from the source. No audio comparison or continuous playback verification.

## A301–325 and B301–325

100 A files and 77 B files were checked against the source directories. The alternate A framings in cuts 2–4 share one rule per folder. Each file received eight chronological samples. Two truncated B files have partial coverage only.

### A301–325 first cuts

Inspected eight chronological samples plus enlarged early frames for every cut. The drum uses an adjustable body budget, hit cooldowns and measured packing. The shrinking enclosure and vented drum use outward steering, while the vent shows an escape trail and recycles twins into the inner feeder. Gear teeth, ram and belt motion are capsule approximations. The speed filter measures incoming center speed. No comparison of audio or continuous playback.

| Cut | Layout | Observed motion |
|---|---|---|
| A301-1 | Shears | A bright long knife and a shorter counterweight sweep out twins. The red rim fills and opens into streaks. |
| A302-1 | Laser fan | Three evenly spaced red rays divide the load into moving sectors. Blue and lilac marbles multiply until the drum vanishes. |
| A303-1 | Mill twins | Two offset toothed wheels flash independently on hits and fill the surrounding space before release. |
| A304-1 | Closing cell | A twelve-sided enclosure contracts around an increasingly dense violet load and disappears. |
| A305-1 | Drop hammer | A hanging ram drops against the horizontal anvil in a repeating four-second cycle. The lower bed fills first. |
| A306-1 | Mill twins | Two close toothed rollers counterrotate on fixed, almost touching shafts. Strikes flare in the narrow nip. |
| A307-1 | Swing blades | Two bare scythes swing inward from separate ceiling pivots. The V closes, crosses and reopens. |
| A308-1 | Petal iris | Eight moving pink radial blades slide toward the hub while the assembly turns. |
| A309-1 | Radial rams | Four diagonal wall pistons punch inward in alternating opposite pairs. |
| A310-1 | Mill twins | Two meshing disks orbit a common axle. Their alternating impacts light up the wheels. |
| A311-1 | Acid bath | A bright green pool covers the lower arc. Falling marbles return from its surface as twins. |
| A312-1 | Laser fan | Three pale arc beams sweep at different rates past six fixed perimeter contacts. |
| A313-1 | Speed filter | An amber chord slides from side to side. Slow marbles split on crossing while fast ones pass through. |
| A314-1 | Swing blades | A pair of weighted chains sweep across the disk at offset phases, lighting their heavy ends. |
| A315-1 | Drop gates | Three ceiling blades fall and retract in sequence before a dense red and silver burst. |
| A316-1 | Screw press | An offset three-hook rotor presses marbles toward slits in the right-hand metal wall. |
| A317-1 | Twin vent | A single right opening feeds twins outside a contracting circle. The outer stream thickens as the inner ring contracts. |
| A318-1 | Conveyor | A moving lower grate catches incoming marbles. Yellow and white stripes pass under the growing pile. |
| A319-1 | Mill twins | Separated saws rotate around one another, alternating between horizontal and vertical positions. |
| A320-1 | Laser fan | Three red laser spokes begin almost together, diverge and cross beside six yellow rim contacts. |
| A321-1 | Steel jaws | Two serrated jaws pivot inward on bottom hinges. Each bite throws twins above and below the teeth. |
| A322-1 | Needle bed | Nine steel points rise from the lower arc as a traveling wave. A multicolor load fills above them. |
| A323-1 | Shears | A straight luminous green bar whirls around its midpoint and builds a bright ring of marbles from the outside in. |
| A324-1 | Rim flails | Six short chains swing weighted tips from moving points near the rim. A dense outer band grows inward. |
| A325-1 | Laser sieve | Two parallel bars in each of two opposing colors cut a moving diamond lattice. Marbles fall through the grid before bursting. |


### A301–325 alternate cuts

| Folder | Recipe | Observed motion |
|---|---|---|
| A301 | Breathe With Me | A luminous ring and a sliding marker rise and fall together through two eight-count breaths. |
| A302 | Ocean Breathing | A yellow sun follows a blue wave through two rising and falling tides. |
| A303 | Drop the Tension | A rippling pink ring relaxes to a circle for the jaw, shoulders and hands in sequence. |
| A304 | Chase the Red Dot | Red hops among sixteen squares. The reveal tallies each corner and the total, six in the source. |
| A305 | Lost in the Tunnel | A yellow ball passes behind a central screen. Predict its exit from three lanes before it reappears. |
| A306 | Keep Your Eye on It | Three purple orbs hide one gold center, shuffle in arcs, then return to labeled slots. The source reveals B. |
| A307 | Side Vision | Fixate on the white center while pairs of mint shapes flash at the edges. Each pair reveals match or different. |
| A308 | Find the Gap | Each of four five-by-five grids hides one reversed opening. A circle marks the answer. |
| A309 | Blink Grid | Memorize a four-by-four arrangement before blackout. The row with most illuminated tiles turns yellow. |
| A310 | Spot the Switch | A curtain covers nine outlined icons. One changes while hidden and a ring reveals its position. |
| A311 | Higher or Lower | Two numbered lights pulse in sequence and move apart vertically to reveal whether note two rose or fell. |
| A312 | Softest Sound | Three numbered circles pulse one by one. The reveal singles out the quietest note. |
| A313 | Echo Check | A and B pulse above an animated waveform before a same or different verdict. |
| A314 | Count the Bells | Concentric rings invite a count of high bells among low beats. The source reveals nine. |
| A315 | Pitch Bend | A question disc pulses. A traced slope reveals whether the tone rose, fell or turned. |
| A316 | Thumb Dance | Two panels light independently or together to cue left, right or both thumbs. |
| A317 | Go or Freeze | A gold circle signals tap, a red cross signals skip. The source reveals eleven taps. |
| A318 | Missing Beat | A ball travels between two targets, disappears for the middle beats and returns on the same tempo. |
| A319 | Reverse Reflex | Each mint arrow asks for the opposite direction, then a gold arrow demonstrates the answer. |
| A320 | Eyes vs Ears | Count simultaneous flashes and beeps, ignoring single cues. The source reveals six matches. |
| A321 | Lone Scissors | One scissors starts between two swarms in a narrow waist. The walls close before scissors takes all. |
| A322 | Last Rock | A lone rock enters the passage around a central island. Two groups convert on contact and rock survives. |
| A323 | Paper Uprising | A lone paper starts at a break in a vertical fence. The opposing clusters stream through before paper wins. |
| A324 | Three Kingdoms | Three even clusters of 36 scatter into an open square. The enclosure contracts before paper takes over. |
| A325 | Corner Siege | Diagonal corner clusters face a central crowd among four pillars. Scissors overtakes the arena. |


The rhythm challenges use original synthesized cues. Source audio was not compared. The competition adapts the enclosure geometry and declares a leader or draw at the time limit if no team converts every opponent.

### B301–325

Inspected eight chronological samples per file. Each alternate framing showed the same action. B322-3 and B325-2 were missing container indexes. Verified that every payload byte matched the beginning of the indexed first cut, attached only the matching header in temporary copies and sampled through the last whole video packet (32 frames and 129 frames respectively). The two fragments cover only the opening cuts.

| Folder | Observation |
| --- | --- |
| B301 | A splash left of center opens onto a teal moon, peaked mountains and a dark pine line. |
| B302 | An orange sky and low sun appear between two branching cacti. |
| B303 | A large pink planet is crossed diagonally by a narrow ring above dark peaks. |
| B304 | Splatters expose lit high rises and an orange reflection broken into ripples. |
| B305 | Blue mountains with white triangular caps emerge above a dense tree line. |
| B306 | A central orange sun and scattered glowing lanterns appear over a dusky ridge. |
| B307 | A red-striped lighthouse rises beside a yellow sun with its reflection below. |
| B308 | Leafy bamboo stalks frame the pink moon on both sides. |
| B309 | A purple ringed planet appears before a row of lights on a saucer. |
| B310 | A palm tree silhouette stands against a golden sunset and vertical sea reflection. |
| B311 | Horizontal first cut. Rose arches and pale domes resolve into Lahore, Pakistan. |
| B312 | Vertical first cut. White domes and garden paths resolve into Agra, India. |
| B313 | Horizontal first cut. A pale triumphal arch against blue sky reveals Paris, France. |
| B314 | Vertical first cut. Snow-capped Mount Fuji above water reveals Honshu, Japan. |
| B315 | Horizontal first cut. An outstretched stone figure emerges above Rio de Janeiro, Brazil. |
| B316 | Vertical first cut. Sail-like white roofs at the waterfront identify Sydney, Australia. |
| B317 | Horizontal first cut. A low red wedge resolves into a Lamborghini Aventador. |
| B318 | Vertical first cut. Red racing coupe with a raised wing reveals Ferrari F40. |
| B319 | Horizontal first cut. A pale rounded coupe reveals Porsche 911. |
| B320 | Vertical first cut. A blue sports car with a tall grille reveals Bugatti Chiron. |
| B321 | Horizontal first cut. A white coupe faces left and reveals Toyota Supra. |
| B322 | Vertical first cut. An orange face over a tree branch reveals a red panda. |
| B323 | Horizontal first cut. Black stripes appear across the orange body of a tiger. |
| B324 | Vertical first cut. Scarlet, yellow and blue plumage resolves into a macaw. |
| B325 | Horizontal first cut. A long neck and spotted coat reveal a giraffe. |

In the first ten puzzles the ink expands until the remaining paper clears, then the answer appears. In the last fifteen the accelerating blade passes refine one sample to 128 by 128 pixels in 254 cuts. Original vector illustrations replace reference photography. Grid refinement and sound cues are approximations. No source audio or uninterrupted playback comparison.

## A326–350 and B326–350

The refreshed path list matched all 100 A files and 77 B files in these folders. Video review used eight chronological samples per file. Two partial B files are described below. The 75 recipes reuse five templates.

### A326–350 first cuts

Inspected eight chronological samples plus enlarged early frames for every cut. The drum uses an adjustable body budget, hit cooldowns and measured packing. Stepping walls use moving chords. The hypercube projects four coordinates, while geodesics, fluid resistance, magnetic cage, hyperbolic shrink and acoustic patterns are stylized forces. Color sectors use equally spaced rotating sites. The hex map approximates crowd density. No comparison of audio or continuous playback.

| Cut | Layout | Observed motion |
|---|---|---|
| A326-1 | Granite rollers | Two opposing rollers orbit on a common axis. Bright twin flashes precede a bottom-up fill. |
| A327-1 | Shredder belt | A tilted conveyor feeds the right-hand spinning spiked wheel. The pile fills from beneath the belt. |
| A328-1 | Cross shears | Gold and red bars cross at a central pivot. Their angle changes as both spin until the disk ruptures. |
| A329-1 | Stepping walls | A cyan cross keeps spinning while polygon sides intrude successively and compress the load. |
| A330-1 | Citadel | A long red laser sweeps past a smaller blue cross inside a closing polygon. A dense ring releases radially. |
| A331-1 | Hyperbolic rim | Three cyan arms sweep a web of circular arcs. Small slow rim marbles surround a larger central load. |
| A332-1 | Star chords | Gold and lilac triangles pass through each other, closing to a triangle then reopening into a six-point star. |
| A333-1 | Quasicrystal | Five offset blue elbows turn amid gold pins. A star-shaped space remains in the packed center. |
| A334-1 | Twist ribbon | Pink and blue open loops rotate around a crossing, filling both lobes and the outer band. |
| A335-1 | Hypercube | A nested wireframe skews and flattens as bright links sweep through the growing pile. |
| A336-1 | Fractal pegs | A turning open triangle carries three smaller pin clusters around its corners. The packed drum bursts. |
| A337-1 | Standing waves | A yellow cross stirs marbles along a glowing symmetric nodal pattern. A dense bed fills upward. |
| A338-1 | Territories | Six colored centers move around a white cross. Marbles take the color of the surrounding region. |
| A339-1 | Constant width | Three curved vanes rotate within four open gold corners. The inner chamber fills after the outside. |
| A340-1 | Golden vanes | Two yellow spirals sweep in opposite lobes. The packed center stays visible through the curved arms. |
| A341-1 | Hex births | Cells brighten in a honeycomb around passing marbles. Occupied patches merge as the swarm expands. |
| A342-1 | Inverted rim | A magenta cross stirs an infinity-shaped field. Rim crossings invert before a purple radial burst. |
| A343-1 | Mirror sectors | Six vanes separate mirrored wedges. A bright edge forms as marbles accumulate from the floor. |
| A344-1 | Portal rim | A cyan cross spins over looping guides. Marbles wrap across the boundary and pack into a broad ring. |
| A345-1 | Magnetic cage | A slow polygonal cage turns around a five-bladed rotor. Colored marbles cluster on the edges before release. |
| A346-1 | Geodesics | Pale arcs bend across a dark drum. A three-spoke rotor scatters the load along the curved background. |
| A347-1 | Harmonics | A glowing yellow cross spins against a woven three-to-four oscillator path as a multicolor bed grows. |
| A348-1 | Shear fluid | Wavy concentric contours surround a gold rotor. Quick hits rebound while slower marbles drift across the bands. |
| A349-1 | Gimbal | Widely spaced marbles fall inward from the upper arc, floating around a three-arm rotor inside rotating latitude lines. |
| A350-1 | Tunneling | A lilac cross spins over a violet grid. The caption specifies a six percent chance of passing through on impact. |

### A326–350 second cuts and alternate framings

The third and fourth cuts were inspected separately. Their visible mechanics matched the second cuts in these folders. The A330 adaptation uses 100 participants instead of the 150 shown.

| Folder | Recipe | Observed motion |
|---|---|---|
| A326 | Double Trouble | Two paper pieces start between vertical fences with rock and scissors on opposing sides. Rock ultimately claims the shrinking field. |
| A327 | The Whirlpool | Three even clusters flow around five round islands. Paper is almost gone before taking the whole shrinking arena. |
| A328 | Rock Avalanche | A large group of rocks descends through three boulders toward two tiny teams. Scissors eventually takes all. |
| A329 | Mirror Maze | Two diagonal fences break at the center. Four clusters of three teams mix through the gap and paper wins. |
| A330 | One Against the Crowd | One scissors starts between 149 opponents above and below the waist and ends up converting them all. |
| A331 | Spiral Rush | Circle coil. The train passes 2x2x2x2x3 gates and all 48 reach the core. |
| A332 | Square Root | Square coil. The train passes 3x2x3x3 gates and all 54 reach the core. |
| A333 | Honey Spiral | Hexagon coil. The train passes 2x3x2x2x2 gates and all 48 reach the core. |
| A334 | Heart Chamber | Heart coil. The train passes 2x2x5x2 gates and all 40 reach the core. |
| A335 | Star Tunnel | Star coil. The train passes 3x3x2x2x2 gates and all 72 reach the core. |
| A336 | Clover Coil | Clover coil. The train passes 2x4x2x3 gates and all 48 reach the core. |
| A337 | Diamond Mine | Diamond coil. The train passes 5x2x3x2 gates and all 60 reach the core. |
| A338 | Solar Ripple | Ripple coil. The train passes 2x2x2x2x2x2 gates and all 64 reach the core. |
| A339 | Soft Corners | Rounded coil. The train passes 3x2x2x5 gates and all 60 reach the core. |
| A340 | Whirlpool | Whirlpool coil. The train passes 2x3x3x2x2 gates and all 72 reach the core. |
| A341 | Thousand Drop | Left start. Numbered blocks clear along alternating ramps. Gates 2x5x2x5x2x5 deliver 1000 to the jar. |
| A342 | Triple Stack | Right start. Numbered blocks clear along alternating ramps. Gates 3x3x3x3x3x3 deliver 729 to the jar. |
| A343 | Split Decision | Left start. Numbered blocks clear along alternating ramps. Gates 2x4x2x4x2 deliver 128 to the jar. |
| A344 | Lucky Sevens | Right start. Numbered blocks clear along alternating ramps. Gates 7x2x7x2x7 deliver 1372 to the jar. |
| A345 | Power of Two | Left start. Numbered blocks clear along alternating ramps. Gates 2x2x2x2x2x2x2x2x2x2 deliver 1024 to the jar. |
| A346 | Golden Rush | Right start. Numbered blocks clear along alternating ramps. Gates 5x2x5x3x2 deliver 300 to the jar. |
| A347 | Prime Time | Left start. Numbered blocks clear along alternating ramps. Gates 2x3x5x7x3 deliver 630 to the jar. |
| A348 | Full House | Right start. Numbered blocks clear along alternating ramps. Gates 4x3x4x3x4 deliver 576 to the jar. |
| A349 | Last Multiplier | Left start. Numbered blocks clear along alternating ramps. Gates 2x2x2x3x10 deliver 240 to the jar. |
| A350 | Jackpot Run | Right start. Numbered blocks clear along alternating ramps. Gates 5x4x3x2x2x5 deliver 1200 to the jar. |

RPS uses smaller team budgets where necessary and reports the actual winner or leader at time. The multiplier uses scheduled trains along guide paths. Numbered blocks break on contact in this adaptation. Their original damage rules were not established. No source audio comparison.

### B326–350

Inspected eight chronological samples per MP4, including alternate framings, and enlarged the counters for all ten wink challenges. Of 77 cuts, two had missing indexes. Their complete payloads matched the corresponding first-cut prefixes. Temporary copies with the matching index yielded 330 frames (13.75 s) for B331-3 and 311 frames (12.958 s) for B335-2. The final answer was outside both fragments.

| Folder | Observation |
| --- | --- |
| B326 | Vertical first cut. White seeded flesh beside a pink scaly fruit resolves as dragon fruit. |
| B327 | Horizontal first cut. Two rows of scattered pieces and green circular slices resolve as kiwi. |
| B328 | Vertical first cut. A diamond-textured fruit under a spiked green crown reveals pineapple. |
| B329 | Horizontal first cut. A sideways red fruit with a leafy end and yellow seeds reveals strawberry. |
| B330 | Vertical first cut. A gold title over Battlegrounds appears on a dark square. |
| B331 | Horizontal first cut. Lime and white type resolves into Call of Duty with COD as the subtitle. |
| B332 | Vertical first cut. A pale blue title and white second line reveal Rocket League. |
| B333 | Horizontal first cut. Green and white halves join to spell Minecraft. |
| B334 | Vertical first cut. Pink letters and a white V resolve into Valorant. |
| B335 | Horizontal first cut. A green Pakistan shirt with number 56 leads to Babar Azam. |
| B336 | Vertical first cut. A blue India shirt with number 18 leads to Virat Kohli. |
| B337 | Horizontal first cut. The blue India shirt now carries number 7 for MS Dhoni. |
| B338 | Vertical first cut. Argentina stripes frame a black 10 for Lionel Messi. |
| B339 | Horizontal first cut. Portugal red and a white 7 reveal C. Ronaldo. |
| B340 | Vertical first cut. Yellow Brazil shirt and a dark 10 reveal Neymar Jr. |
| B341 | Turquoise and pink notes reach a smiling face with headphones. 15 beats. |
| B342 | A linked blue and orange pair shuts both panda eyes. 16 beats. |
| B343 | Coral and blue hits light opposite sides of a rectangular visor. 16 beats. |
| B344 | Green and purple cues descend on a green face with raised eyes. 16 beats. |
| B345 | Pointed ears frame fast alternating violet and mint winks. 20 beats. |
| B346 | Unevenly spaced gold and blue notes fall toward the owl. 15 beats. |
| B347 | Close cyan and coral notes queue up between pointed ears. 22 beats. |
| B348 | Pink and icy blue pairs and singles land on a lavender headphone face. 19 beats. |
| B349 | Staggered mint and pink beats pass the raised brown ears. 20 beats. |
| B350 | Stacked runs and joined hits accelerate into double time. 26 beats. |

B326–340 retain the 254-cut refinement and answer hold with original fruit illustrations, typeset game clues and unbranded jerseys. B341–350 use two falling lanes. Joined cues close both eyes. The Studio counts paired hits at the finish. Seeded patterns approximate the timing and order. No source audio or uninterrupted playback comparison.

## A351–360 and B351–360

The last 20 numbered folders contain 40 A files and 33 B files. Every alternate framing had separate visual samples. Three partial files are described below. All 30 recipes use existing templates. The first A cut uses Field Rotor, the other A cuts use the Damage race layout in Claim the Ring, and the B cuts use month styles in Midnight Grand Prix.

### A351–360 first cuts

Inspected eight chronological samples from each film, plus the opening image and enlarged caption. Each starts with six marbles, grows to fill the ring, then ejects debris radially. Studio uses fewer bodies and interprets the captioned fields with bounded forces. These effects approximate the visible motion. The final composite blends field effects. The original twelve-way interaction and audio have not been verified.

| Cut | Equipment | Observation |
|---|---|---|
| A351-1 | Fractal boundary | A pink three-spoke rotor turns across a dark Mandelbrot silhouette. Marbles fill the bottom before climbing both sides. |
| A352-1 | Rolling petals | Overlapping lobed curves turn behind a rose cross. Marbles tumble across the petals and settle into a dense bed. |
| A353-1 | Spiral siphon | A continuous inward spiral leads to the turquoise three-arm turbine. Orange and cyan marbles accumulate at the rim. |
| A354-1 | Vibrating pivot | A gold cross spins over amber interference bands. The caption describes a rapidly driven pivot. |
| A355-1 | Butterfly orbit | A fine line sweeps twin wings behind a lavender three-blade turbine. The upper cloud gives way to a rising bed. |
| A356-1 | Cell fracture | The field is divided into irregular polygon cells. Cyan cross impacts flash as the cell outlines recede. |
| A357-1 | Precession | Tilted elliptical rings overlap behind an icy three-arm rotor. The caption links the tilt to swarm torque. |
| A358-1 | Ferrofluid | Blue spiked contours undulate around a cyan cross. Blue and gold particles form a dense circular shell. |
| A359-1 | Center rift | Two colored groups start on opposite sides of a vertical seam. The three-arm rotor mixes pink and cyan across the divide. |
| A360-1 | Field synthesis | Rippling gold-edged peaks overlap faint orbital lines behind a gold cross. A multicolored packing bursts into a broad halo. |

### A351–360 second cuts and alternate framings

Eight chronological samples per cut, plus enlarged start, middle and end counters for each second cut. Extra samples from A359 show the combo 12, 24, 36, 480, 60 and later 2,400. A352 and A357 both use doubling. The same hit rule serves both. Two lanes race through three equal sets of HP bars. Marbles bounce independently and each hit removes damage from the nearest remaining wall without carrying over excess. Exact launch angles and speeds are approximated. Timing scales with duration. The solo launch pace accounts for growth at standard wall strengths. Faster sequences get fewer opportunities to hit. Seeded launches and collisions determine the winner. At timeout the side with less HP remaining leads. Winners vary with the seed. No reference audio matching or continuous playback.

| Folder | Match | Swarm size × damage | Observation |
|---|---|---|---|
| A351 | Swarm vs Fibonacci | 90 × 4 | The solo marble clears the last green bar with Fibonacci damage 4,181 while the upper pack still needs 197. |
| A352 | Rush vs Doubling | 55 × 31 | The orange swarm breaks through before the doubling ball can deliver its next 16,384 hit. |
| A353 | Rain vs Squares | 24 × 4 | The square sequence reaches 324. Blue clears the third wall with only 49 remaining on the yellow side. |
| A354 | Flock vs Triples | 38 × 1104 | Triple damage scales against a heavy final wall. The flock finishes first with 106,288 left below. |
| A355 | Speed vs Cubes | 44 × 28 | A thinner middle wall accelerates both lanes. The cubed sequence reaches 5,832 and wins the race. |
| A356 | Squad vs Factorial | 60 × 3542 | The team clears three large barriers just before the factorial marble can deal 3,628,800. |
| A357 | Wave vs Powers | 30 × 172 | The lower powers of two grow to 32,768. The yellow marble wins with 10,622 still above. |
| A358 | Dash vs Primes | 48 × 18 | Solo damage progresses through prime squares including 289 and 2,809. The swarm breaks through first. |
| A359 | Storm vs Combo | 18 × 19 | Damage grows by twelve with tenfold strikes every fourth hit. The combo marble wins on 2,400. |
| A360 | Final Showdown | 100 × 24 | A hundred marbles rush a thinner middle bar. The swarm wins with 10,946 displayed per hit below. |

### B351–360

Eight chronological samples per cut across all 33 paths. Additional enlarged race frames for each style. Three incomplete MP4s had no index. Their payloads matched intact sibling prefixes byte for byte, so temporary copies used the corresponding sibling headers. B353-2 yielded 332 frames through 13.833334 seconds, B355-1 yielded 153 through 6.375 and B358-2 yielded 238 through 9.916667. Their results screens were unavailable.

| Folder | Style | Observation |
|---|---|---|
| B351 | Grand Prix | Cars spread down the blue dashed lanes. October leads early and wins. |
| B352 | Stadium | Twelve runners pump their arms on a rust track. May wins ahead of June. |
| B353 | Drill | Pointed drills carve dark shafts through rock. July pulls clear and tops the results. |
| B354 | Ocean | Boat wakes cross deep blue water. February leads before April takes the race. |
| B355 | Rocket | Rocket exhaust lengthens during bursts. December drops far below the pack to win. |
| B356 | Downhill | Sled runners fan out over a snow field. September takes first place. |
| B357 | Buggy | Buggies race over ochre sand. August passes the early leaders. |
| B358 | Penguin | Penguins slide on colored rails across icy lanes. March wins after January leads. |
| B359 | Bike | Bikes surge on dark asphalt. January finishes ahead of May. |
| B360 | Meteor | Flaming meteors fall through violet sky into a warm lower layer. February wins. |

All show twelve birth months, a lead and boost strip and a two-column standings reveal. The simulation integrates lane speeds with seeded boosts and ranks by finish crossing. The reference winners above are observations only. Timing and scenery are approximate. No continuous playback or source audio comparison.

## Unnumbered archive pass

The [extra inventory](../../packages/extras.json) holds a separate observation and ordered list of recipe references for each of the 66 MP4s. The archive index records the 15 incomplete recoveries and the empty Aext-38. A source with an empty reference list cannot be rendered. Multiple references describe consecutive scenes. They do not multiply the file count.

* Aext-1 was inspected about every three seconds through the final bat and burst. It contains 30 machine scenes. Bext-23 through Bext-25 were inspected at half-second intervals plus their final frames. They contain five, seven and four scenes.
* Aext-2 through Aext-23 and Bext-1 through Bext-22 received nine chronological samples each, including shortened streams. Aext-24 through Aext-41 received individual samples including the three compilations. Seven of these streams were partially recovered with reconstructed decoder headers. The empty container had no pictures.
* Of 65 sources with footage, 50 use an existing single recipe, seven combine existing scenes and eight have new presets. Review was visual. Missing frames, original audio, full playback and exact timing remain unverified. A match represents the main visible rules and can have different artwork, body limits and results.

Overflow Reset replaces a burst with a fresh starting drop at the end of a full chamber. It uses a bounded 280 marbles. Six Nations Survival fixes the roster and simulates the thread cuts. The two beaker challenges use text ranks and a visible goal. A run can end below that goal. Drone Mandala counts light exchanges. Pendulum Paint uses a driven arm and a seeded scene with a 100-splash budget. Sands of Giza uses original illustration. Core Expedition adds stalls to the twelve-month race.
