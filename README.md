# Simulation Studio

Local physics video production in a browser. Edit a seeded scene, play or scrub it, save a project, and submit a job to a separate Python worker. The studio runs without a model or cloud account.

The gallery includes 249 templates. Enter a reviewed cut ID such as A004-1 to apply its settings, or run `./simstudio produce --reference A004-1 --json` with the service and worker running. See [visual review](docs/archive/visual-review.md) for coverage and CLI production. Filter by category or search the reference field for A101 studio or B305. See [archive coverage](docs/archive/README.md) for the inventory, method and open concepts.

New templates open in **Dynamic** mode. Change the seed to draw new questions or vary motion and settings. For older projects, select **Variation → Dynamic** to opt in. See [creating a series without repeating answers](docs/variation.md) for the editor, CLI and batch controls.

New scenes also include an ending. Use **Check ending** in the inspector to simulate the outcome before export. For older projects, change **Goal** from **Continuous** to **Finish** or **Fill & burst**. See [the rules for each template](docs/endings.md).

## Start on Linux

Use Node 22.12+ with npm, uv, Python 3.12, GNU Make, Bash, and FFmpeg with ffprobe, libx264, AAC, libvpx-vp9 and libopus. Chromium also requires its normal Linux shared libraries. The first installation needs network access or populated package caches. No system changes are made by Make.

```sh
cd /home/honeypot/Projects/FAST_API/Simulation-Studio
make install
make start
```

Open http://127.0.0.1:8118/ and choose Templates → Customize. Use Space to play, Ctrl+Z to undo, Ctrl+S to save when focus is outside the controls. The browser retains the last local draft. Save writes a named project to SQLite. Import a scene JSON to edit it as a new project. Output in the inspector controls frame size, duration, codec family and frame rate. Render saves a snapshot to the queue. Open Library for videos, packs and quality reports.

On the prepared workstation dependencies and production assets are already installed. Use `make start` after stopping any running instance. `make dev` rebuilds and starts both services. For Vite hot reload, run each of the following in a separate terminal after building.

```sh
make backend
make worker
make frontend
```

Use the URL printed by Vite. Run `make build` after editing shared TypeScript or Python template definitions, before rendering. The worker loads dist/runtime.js for each new job. Restart the Python processes after backend changes. Finish active jobs before rebuilding or upgrading.

## Automate

```sh
./simstudio health --json
./simstudio templates list --json
./simstudio generate --template escape_circle,vortex --count 2 --seed 123 --duration 4 --output storage/my-example
./simstudio validate storage/my-example
./simstudio preflight storage/my-example
./simstudio render --input storage/my-example --key my-example-123 --json
./simstudio jobs list --json
```

Use fresh directories for generation. See [AGENTS.md](AGENTS.md) for 100 scenes, schema discovery, recovery and downloads. OpenAPI lives at /openapi.json and interactive REST docs at /docs. The studio itself uses local assets. Swagger UI may require connectivity.

## Verification

```sh
make build
make test
make e2e
make integration
make audio-check
make benchmark
```

The browser and integration suites submit real jobs and retain media on the running server. To isolate them, launch with `STUDIO_PROFILE=verification make start` on a free port. Unit tests use separate test profiles. Benchmark needs Chromium and FFmpeg but no server.

Read [architecture](docs/architecture.md), [decisions and source audit](docs/decisions.md), [release gates](docs/implementation-plan.md), [verification](docs/development-status.md), [limitations](docs/known-issues.md), [operation and security](docs/operations.md), [licensing](docs/licensing.md) and [API notes](docs/api-reference.md). Single-user localhost only.

### Render a reviewed folder

With `make start` running, `./simstudio produce --folder A045 --json` makes three videos from five reviewed cuts. It selects one preset per distinct activity. For a small test use `--width 270 --height 480 --fps 24`. Add `--preflight-only` to inspect the exact settings and goals before spending time on video encoding. See [the cut ledger guide](docs/archive/visual-review.md).
