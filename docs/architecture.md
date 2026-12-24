# Architecture

A scene is a value. The project, local draft, queue snapshot and pack each retain a copy. Pydantic v2 validates the REST boundary. The build exports JSON Schema and resolved template recipes to packages/contract.json. Browser import checks the version and template using Zod, applies Ajv validation and defaults, and enforces the pixel budget. Prefer complete recipes from /templates. The API also accepts partial input using Scene defaults.

React Router hash routes keep SPA deep links independent of API routing. Zustand manages draft, project identity and bounded undo. TanStack Query refetches on job change signals from an SSE endpoint. React Hook Form collects batch options. Native and Radix controls share Tailwind and custom styling. Canvas handles final art, PixiJS draws the optional inspection overlay in a separate pass.

World advances at 240 steps per simulated second. Preview wall time controls the target tick only. Frame i uses i/fps and floor-independent integer ticks for 24, 30 or 60 fps. Seeking backward recreates the world. Snapshots replay from the scene and tick. Determinism covers state on matching engine builds and compatible JS math implementations. Fonts, rasterization, audio and encoders may differ between hosts. Original tracers interact with constraints, tiles or pegs. Collection systems add pooled splitting, contact impulses between discs in swarm scenes, and seeded timed sequences. These are specialized simulations. The engine has no general rigid-body stack.

* Orbit Break projects against an analytic circle and tests angular clearance at the rotating gap.
* Plinko Rush resolves pinned circular obstacles, tracks the first crossing and recycles entrants.
* Phase Choir integrates gravitational angular acceleration on graded lengths.
* Tidal Core integrates radial drift and angular speed, recycling tracers at the core.
* Chromatic Clash flips opposing cells and reflects the invading tracer along the crossing axis.

World dispatches lifecycle and impact notifications separately from rate-limited presentation cues. The browser plays short synthesized notes after user interaction. Offline, the worker schedules the same cue frequencies on a 48 kHz sample grid with decaying overtones, normalizes the mix, and muxes it separately. Live preview is approximate under load.

## Seeded variation

The registry publishes ordered parameter ranges with each recipe. The editor and Python generator derive numeric values from the seed using matching integer arithmetic. The resolved values travel with the scene. The simulation computes its answer sequence independently of physics using the scene seed, filters and shared JSON catalogs, or validates an explicit order supplied by the generator. See [variation](variation.md) for the allocation rules.

Flag artwork is local. The API serves only indexed SVGs from the pinned flag-icons dependency. Playwright intercepts the private flag URL and fulfills it from the same directory. Other network requests remain blocked. The runtime waits for the selected assets to decode before rendering.

## Durable execution

SQLAlchemy Core and Alembic manage SQLite WAL tables under storage/PROFILE. A filesystem lock serializes startup migrations. Jobs hold the full scene and double as content records after successful publication. Files and thumbnails live outside SQLite. Claims select the highest priority and oldest queued row in an atomic UPDATE RETURNING transaction. Progress writes compare worker, status and attempt. A supervisor checks children every half-second, kills cancelled or stalled process groups and drains on TERM. A lost lease is requeued after 90 seconds up to three claims. Ordinary failures wait for explicit retry. Recovery starts at frame zero.

A worker loads only the built JS bundle into a blank Chromium page with network routing disabled. Preflight runs the same world without drawing. Each frame crosses Playwright as quality .965 JPEG and goes directly into a blocking FFmpeg pipe. Backpressure bounds the in-flight frame count. There is one temporary encoded video and optional WAV. FFprobe checks dimensions, frame rate, duration and streams. FFmpeg decodes with errors fatal. NumPy measures sampled luminance variation, motion and peak PCM. Pillow writes the thumbnail. Completed jobs are registered after moving both files. Warnings require human review.

## Collection systems

backend/collection.py declares template metadata, reference IDs and defaults. The registry in backend/schema.py supplies both the API and generated TypeScript contract. World selects an installed system in packages/collection/index.ts. Each system can initialize a pool, advance per tick, emit cues and draw at any preview or export frame. Shared primitives live in system.ts. Challenges, puzzles and vignettes may paint their own elements and suppress the standard marble pass. Their duration-relative beats adapt to the length of the clip. The editor groups the template selector by category and caps gallery pages at twelve previews.

## Machine goals

Nine recipes select `goal: "Fill & burst"`. The Machine system delegates chamber state to packages/collection/chamber.ts. Planetary Mill starts with one active marble. Other chamber machines start with up to five. An approaching obstacle contact above the impact threshold can split one ready marble into two. The two discs inherit the next generation's color and receive diverging velocities. A seeded recharge period scales with the duration, expected doubling count and actual progress. Wall and marble contacts confine and redistribute the balls. They do not multiply them.

The engine grows the collision radius as the chamber fills, estimates usable area from the obstacle shapes and separates disc pairs every tick. At capacity, it measures occupied samples on a 20-unit grid every six ticks. Samples inside obstacle capsules are excluded. At least 60% of free-area samples must be covered, each quadrant needs at least 14% of the covered samples, and at most 1% of the free-area samples can admit another full disc. Six consecutive passing samples release the wall. This is a geometric approximation. The final impact emits one burst cue. The 48 rim fragments and expanding wave use the time remaining in the clip. A failed fill leaves the wall in place and produces a preflight warning.

The browser and worker synthesize a falling bass tone and metallic partials at the burst timestamp. Normal impact audio is rate limited. The burst takes precedence even when the last impact was under 40 ms earlier.

## Finite scenes

For the other 91 templates, the registry supplies a viewer prompt from backend/objectives.py and defaults to Finish. Both validators accept Continuous or that template's own goal. The renderer reads the result from World. Systems resolve it during fixed simulation steps so a worker can evaluate it without painting. World.finish records the first result only, timestamps it in simulation seconds and emits a finish tone for success. A missed goal receives a timeout or a specific failure and a preflight warning. The preflight result is saved with the job's simulation report. See [ending rules](endings.md).

## Archive drives

The machine system asks packages/collection/drives.ts for moving capsule geometry and velocities at each physics tick. Rendering and the contact solver share these segments. Chamber handles spawn cooldowns, pair separation, measured usable area and rupture. Pressure excludes the side compartments of the sifter. The die uses a moving circular contact boundary inside a separate sacrificial shell. The manually reviewed cut ledger resolves CLI presets without access to the archive at runtime.

Linkages in packages/collection/linkages.ts cover articulated and spring-driven surfaces. A spring contact contributes velocity to the deck and the next tick integrates its damped response. The bed and hopper expose their moving bounds for confinement and packing measurement. The feeder and rectangular press mechanisms live in packages/collection/feed.ts. A rectangular machine supplies its current half extents to the collision and pressure systems. Opening the floor switches the chamber to gravity-driven drainage. A fixed body pool limits cost. The pressure test samples geometry and leaves room for discretization error.

The gate controller in packages/collection/gates.ts tracks body lanes across rotating gaps. The gate geometry drives the visual arcs and the angular collision test. A tray holds the outer exits and pressure is measured inside the drum. Capacity seals the outer opening while the chamber tests packing. Internal gates allow return passes. Each awarded body has a spawn event and increments the split count. An exit can award several splits. Laser Drum tests the signed distance to the beam before and after each fixed step.

## Mixed activity folders

The cut ID identifies a file and the ledger row identifies a playable rule. Neither path prefixes nor folder numbers uniquely identify a rule. The offline review page joins downloaded outputs to exact ledger entries and verifies that the saved scene matches the manifest.

The four-bar coupler uses the intersection of two constant-length rods. The segmented rotor, single hook and lobed disk share the capsule collision path. Gates track each marble's current radial lane. Internal rings remain passable when the pool fills so the load can spread before the pressure test. The rotating laser checks the sign of distance in the beam's rotating frame. The two-team demolition system credits bricks to the hitting marble and passes its tint to children. The star collector integrates constant gravity analytically with a chosen launch velocity, advances a speed-limited paddle and awards catches only inside its span.

## Shared tracks and pressure

The rounded square uses a single edge calculation for collision response, drawing and coverage sampling. Cam lobes overlap at their bearings, so the solver samples their combined area once to estimate marble growth. It still measures free space around the rotating lobes before releasing the shell. Chute riders follow a track on a separate plane. While riding they are excluded from contact and packing and each switch can pay once. The Ferris wheel uses a different transport rule. A falling marble enters an unoccupied slot near the bottom, travels with its cup and spills at the crown.

A shared ring stores a per-marble score and a single index for the next claimable opening. The cherry fuse advances along adjacent tile edges with deterministic propagation delays. All timing comes from simulation ticks. The ledger associates a complete cut ID with the registered template and any parameters that should stay fixed during CLI variation.

The folding shutter sums carrier rotation and local hinge rotation for contact velocities. Each curved leaf consists of eight attached segments. Cam Discharge keeps separate drum and tray contact groups until release. Only an outward crossing of the unlatched outlet changes group and earns points.

Spiral Jackpot maintains separate crossing counts for each of the four hoops. The count of completed trips plus the number of current riders equals the number of exits. The final score depends on completed trips. Rupture leaves the chute intact and removes the drum collider.

### Paths, rotor contacts and turbine transport

`packages/collection/paths.ts` handles the binary tree and two races. The tree divides a contiguous range of leaves at each fork, so even an odd requested capacity uses every body exactly once. The maze generates a connected graph, adds shortcuts and traverses legal edges from each start to a common target. The ring race keeps separate gate angles, counters and miss histories per team.

`rotors.ts` supplies contact geometry to Machine and shares the chamber's pool and free-space tests. The polarity force follows body ID. Wobble Churn tests angular position at wall impact. Pulse Portals compares signed radial distances before and after a step, using the ring radius at each instant. `hydro.ts` separates free marbles from riders moving with the shaft and marbles returning through pipes. Rupture returns everyone to one collision group.

`arcade.ts` schedules deterministic pitched landings and maintains the separate neutral-grid paint mode. A brush updates each cell's old and new owner atomically within the step. The two totals exclude unclaimed cells. `sifters.ts` shares a radial contour between rendering, collision response and packing. Flex Shaft accumulates the position and velocity of every link in order. Prism Sorter keeps color changes separate from split events.

Collection systems in folds.ts own the ordered pin, star and grid sequences. The engine tick determines path position and scoring. Resonator tracks angle and radial phase in a bounded pool. ReturnFlow separates the feed, descent and reservoir stages of a marble. Sifters shares chamber collision and packing logic for translating hammers and pivoting sectors. The review ledger maps cut IDs to these registry entries and locks identifying settings before preflight.

The carousel systems use the chamber collision solver and provide moving capsule velocities at each contact. Capsule arenas use the same signed distance for containment and packing. Lucky Seven and Peg Race share a fixed-step peg collision routine. The CLI launcher accepts SIMSTUDIO_PYTHON to select an installed interpreter for automation. Its default remains the project interpreter.

Harvest removes pickups in lane order. The pressure column and drain each separate the load state from release. The drain checks relative phase against the two rotor mouths and counts discharged marbles individually. Spoke Maze, Fire vs Ice and Rhythm Striker share moving obstacle contacts and chamber packing. A successful birth updates the corresponding rotor's score. The fuse accepts a shape in the shared schema, defaulting older scenes to Cherry.

In orbits.ts, Focal Relay uses two segments per reflection in the rotating local frame. Their total length is twice the semi-major axis. The path continues back to F1, and a later F2 transit can score after the body pool fills. Gravity Reactor uses guided angular motion around moving centers and returns a pair to the feed on capture. The shared release step switches to ballistic motion. Infinity Break supplies a double-loop mask to the demolition system.

The conic systems reflect velocity along the local normal of a parabolic bowl or hyperbolic wall. The prism ceiling records every strike separately from successful splits. The hourglass floor opens when the load reaches capacity. Orbital Square uses rotating capsules with a shared frame for the connecting rods and local angular velocity for each blade.

The two cusp systems in `packages/collection/cusps.ts` share the cascade release contract. Caustic Bloom computes the path and draws the shell from the same polar function. Twin Cusp checks distance to either tip before issuing one split event for two children. The first 48 bodies fly and later children occupy a seeded rack until release. Larger pools use per-template limits in the generated contract.

The stadium and portal templates share seeded flights in `packages/collection/fanout.ts`. One checks capsule distance and the other intersects the current step with finite diagonal segments in four local coordinate frames. During filling, at most 64 moving bodies feed the rack. `boostRace.ts` stores vertical travel in course coordinates so the scrolling camera cannot affect the winner. A crossing within one tick is ranked by its interpolated time.

The 139-body infection preset groups marbles into spatial cells to limit pair checks. Candidate IDs are processed in a stable order and the original smaller simulations retain their traversal. Diamond Cascade uses the shared flight reservoir with a concave boundary and four colored corner zones. Ripple Gates has its own signed travel direction and lane index per flyer. Only the two adjacent lanes can exchange a marble through a gate. At most 48 bodies move between gates until release.

### Moving fields and gate traversal

Field Rotor uses the shared chamber for contact splits, capacity and release. Vortices and Binary use the same node positions for forces, moving colliders and markers. The figure-eight mechanism adds each axle's translational velocity to the local spin of the blades. The center of the track is a crossing, so the axles use one-third phase offsets.

Gate Drop tracks the depth separately from the projected screen position. Only an actual crossing with clearance for the marble and both tips advances the counter. A proportional controller follows the gap and increases gain when behind schedule. The camera follows depth with a lag and stops at the last gate.

## Parallel races

Gate Drop tracks the world position, next uncleared slot and camera height per lane. Only a downward crossing inside the moving opening awards clearance. Each lane advances during the same simulation tick before the winner is chosen. The camera is a drawing transform and has no effect on scoring. Ring Duel also resolves the two stacks independently. Choosing a side-by-side layout changes the composition and progress dots while preserving the ring collision rules.

## Elliptical optics

Chasing the Light and Mirror Homecoming share a ray intersection calculation. Each leg starts at an ellipse focus. Solve for the positive intersection distance and reflect the incident unit vector about the surface normal. The ellipse gives a constant total distance of twice the major semiaxis per leg. At the second focus, Mirror Homecoming reflects again about a rotating mirror. A return counts only when the endpoint lies within the tolerance of the starting focus. The timing of each launch and the analytical position of the mirror at contact are independent of output frame rate.
