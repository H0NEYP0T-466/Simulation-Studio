<h1 align="center"><img src="docs/assets/banner.svg" width="100%" alt="Simulation Studio — seeded physics videos"></h1>

<p align="center"><a href="packages/contract.json"><img src="docs/assets/studio-0.svg" alt="300 designs"></a> <a href="packages/review.json"><img src="docs/assets/studio-1.svg" alt="1091 recipes"></a> <a href="AGENTS.md"><img src="docs/assets/studio-2.svg" alt="Local CLI"></a> <a href="LICENSE"><img src="docs/assets/studio-3.svg" alt="MIT License"></a> </p>

Turn a seeded physics scene into a vertical video from the browser editor or CLI, with local rendering and no model or cloud account.

[Requirements](#requirements) · [Start on Linux](#start-on-linux) · [Dependencies](#dependencies) · [API](docs/api-reference.md) · [Quality audit](docs/quality-audit.md)

[![Marbles multiply, burst out of the chamber and settle](docs/assets/burst.jpg)](docs/assets/burst.mp4)

**[Download the 12-second demo](docs/assets/burst.mp4)** · Four paddles split the marbles until the chamber bursts. This preview is a silent, reduced-size copy of a Studio export.

![Tower Duel in the editor with a two-lane preview, timeline and physics controls](docs/assets/editor.png)

The gallery has [173 entries](docs/template-consolidation.md) covering 300 designs. The reference library includes 1,091 reviewed recipes. Enter a reviewed cut ID such as A004-1 to apply its settings, or run `./simstudio produce --reference A004-1 --json` with the service and worker running. See [visual review](docs/archive/visual-review.md) for coverage and CLI production. Filter by category or search the reference field for A101 studio or B305. See [archive coverage](docs/archive/README.md) for the inventory, method and open concepts.

New templates open in **Dynamic** mode. Change the seed to draw new questions or vary motion and settings. For older projects, select **Variation → Dynamic** to opt in. See [creating a series without repeating answers](docs/variation.md) for the editor, CLI and batch controls.

New scenes also include an ending. Use **Check ending** in the inspector to simulate the outcome before export. For older projects, change **Goal** from **Continuous** to **Finish** or **Fill & burst**. See [the rules for each template](docs/endings.md).

## Requirements

<p align="center"><a href="Makefile"><img src="docs/assets/tools-0.svg" alt="Linux"></a> <a href="package.json"><img src="docs/assets/tools-1.svg" alt="Node 22.12+"></a> <a href="requirements.txt"><img src="docs/assets/tools-2.svg" alt="Python 3.12"></a> <a href="backend/media.py"><img src="docs/assets/tools-3.svg" alt="FFmpeg"></a> </p>


Clone with Git. Use Node 22.12+ with npm, uv, Python 3.12, GNU Make, Bash, and FFmpeg with ffprobe, libx264, AAC, libvpx-vp9 and libopus. Chromium also requires its normal Linux shared libraries. The first installation needs network access or populated package caches. No system changes are made by Make.

## Start on Linux

```sh
git clone https://github.com/H0NEYP0T-466/Simulation-Studio.git
cd Simulation-Studio
make install
make start
```

Open http://127.0.0.1:8118/ and choose Templates → Customize. Use Space to play, Ctrl+Z to undo, Ctrl+S to save when focus is outside the controls. The browser retains the last local draft. Save writes a named project to SQLite. Import a scene JSON to edit it as a new project. Output in the inspector controls frame size, duration, codec family and frame rate. Render saves a snapshot to the queue. Open Library for videos, packs and quality reports.

For subsequent sessions use `make start` after stopping any running instance. `make dev` rebuilds and starts both services. For Vite hot reload, run each of the following in a separate terminal after building.

```sh
make backend
make worker
make frontend
```

Use the URL printed by Vite. Run `make build` after editing shared TypeScript or Python template definitions, before rendering. The worker loads dist/runtime.js for each new job. Restart the Python processes after backend changes. Finish active jobs before rebuilding or upgrading.

### Reproduce the demo

From a second terminal in the checkout, run the command below. It waits for the worker and reports the MP4 path. Look for the burst around 9.3 seconds. Repeat the command to resume an interrupted download.

```sh
./simstudio produce --reference B060-1 --seed 42 --output storage/demo --json
```

For a smaller test, add `--width 270 --height 480 --fps 24`. The CLI writes the video, scene JSON, QA report and a manifest under the chosen output directory. Open the MP4 and check the QA file for `"passed": true`.

Jobs, settings and exports live under `storage/local` by default. Keep the API on localhost. See [support](SUPPORT.md) if the worker stalls or Chromium fails to start.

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

## Project layout

| Path | What lives here |
| --- | --- |
| [frontend/src](frontend/src) | Gallery, editor, preview, timeline and queue |
| [packages](packages) | Shared TypeScript runtime, simulation mechanics and recipe registry |
| [backend](backend) | Scene validation, FastAPI routes, SQLite jobs, encoding and QA |
| [cli.py](cli.py) | Commands used by creators and agents |
| [tests](tests) | API, production and browser workflows |
| [docs](docs) | Architecture, operational guides and audit evidence |

## Dependencies

<p align="center"><a href="https://www.npmjs.com/package/react"><img src="docs/assets/deps-0.svg" alt="React ^19"></a> <a href="https://pypi.org/project/fastapi/"><img src="docs/assets/deps-1.svg" alt="FastAPI 0.168.1"></a> <a href="https://pypi.org/project/playwright/"><img src="docs/assets/deps-2.svg" alt="Playwright 1.64.1"></a> </p>

<p align="center"><a href="https://www.npmjs.com/package/vitest"><img src="docs/assets/deps-3.svg" alt="Vitest 4.1.10"></a> <a href="https://www.npmjs.com/package/vite"><img src="docs/assets/deps-4.svg" alt="Vite 8.2.2"></a> <a href="https://pypi.org/project/pytest/"><img src="docs/assets/deps-5.svg" alt="pytest 9.2.0"></a></p>

The first row covers runtime packages and the second covers build and test tools. Chromium and FFmpeg run separately. No optional AI provider is required. See the [npm lockfile](package-lock.json) and [Python pins](requirements.txt) for resolved versions.

| Direct dependency | Version | Use |
|---|---|---|
| [@fontsource-variable/inter](https://www.npmjs.com/package/@fontsource-variable/inter) | `^5` | Editor and playback |
| [@radix-ui/react-label](https://www.npmjs.com/package/@radix-ui/react-label) | `2.1.13` | Editor and playback |
| [@tanstack/react-query](https://www.npmjs.com/package/@tanstack/react-query) | `5.101.2` | Editor and playback |
| [ajv](https://www.npmjs.com/package/ajv) | `8.20.0` | Editor and playback |
| [flag-icons](https://www.npmjs.com/package/flag-icons) | `7.9.0` | Editor and playback |
| [lucide-react](https://www.npmjs.com/package/lucide-react) | `1.29.0` | Editor and playback |
| [pixi.js](https://www.npmjs.com/package/pixi.js) | `8.12.0` | Editor and playback |
| [react](https://www.npmjs.com/package/react) | `^19` | Editor and playback |
| [react-dom](https://www.npmjs.com/package/react-dom) | `^19` | Editor and playback |
| [react-hook-form](https://www.npmjs.com/package/react-hook-form) | `^7` | Editor and playback |
| [react-router-dom](https://www.npmjs.com/package/react-router-dom) | `^7` | Editor and playback |
| [zod](https://www.npmjs.com/package/zod) | `^4` | Editor and playback |
| [zustand](https://www.npmjs.com/package/zustand) | `^5` | Editor and playback |
| [@playwright/test](https://www.npmjs.com/package/@playwright/test) | `1.62.1` | Build and tests |
| [@tailwindcss/vite](https://www.npmjs.com/package/@tailwindcss/vite) | `4.3.3` | Build and tests |
| [@types/node](https://www.npmjs.com/package/@types/node) | `^22` | Build and tests |
| [@types/react](https://www.npmjs.com/package/@types/react) | `^19` | Build and tests |
| [@types/react-dom](https://www.npmjs.com/package/@types/react-dom) | `^19` | Build and tests |
| [@vitejs/plugin-react](https://www.npmjs.com/package/@vitejs/plugin-react) | `^6` | Build and tests |
| [eslint](https://www.npmjs.com/package/eslint) | `9.39.4` | Build and tests |
| [prettier](https://www.npmjs.com/package/prettier) | `^3` | Build and tests |
| [tailwindcss](https://www.npmjs.com/package/tailwindcss) | `4.3.3` | Build and tests |
| [typescript](https://www.npmjs.com/package/typescript) | `5.9.3` | Build and tests |
| [typescript-eslint](https://www.npmjs.com/package/typescript-eslint) | `8.64.0` | Build and tests |
| [vite](https://www.npmjs.com/package/vite) | `8.2.2` | Build and tests |
| [vitest](https://www.npmjs.com/package/vitest) | `4.1.10` | Build and tests |
| [fastapi](https://pypi.org/project/fastapi/) | 0.168.1 | API, worker and CLI |
| [uvicorn](https://pypi.org/project/uvicorn/) | 0.58.0 | API, worker and CLI |
| [pydantic](https://pypi.org/project/pydantic/) | 2.14.4 | API, worker and CLI |
| [sqlalchemy](https://pypi.org/project/sqlalchemy/) | 2.0.49 | API, worker and CLI |
| [alembic](https://pypi.org/project/alembic/) | 1.20.1 | API, worker and CLI |
| [playwright](https://pypi.org/project/playwright/) | 1.64.1 | API, worker and CLI |
| [numpy](https://pypi.org/project/numpy/) | 2.5.5 | API, worker and CLI |
| [pillow](https://pypi.org/project/pillow/) | 13.0.0 | API, worker and CLI |
| [typer](https://pypi.org/project/typer/) | 0.29.4 | API, worker and CLI |
| [httpx](https://pypi.org/project/httpx/) | 0.29.0 | API, worker and CLI |
| [pytest](https://pypi.org/project/pytest/) | 9.2.0 | Development |
| [ruff](https://pypi.org/project/ruff/) | 0.17.8 | Development |
| [mypy](https://pypi.org/project/mypy/) | 2.5.0 | Development |

See the [dependency inventory](docs/dependency-inventory.json) and [third-party notices](docs/licensing.md). Simulation Studio uses the [MIT License](LICENSE).

[Contributing](CONTRIBUTING.md) · [Support](SUPPORT.md) · [Security](SECURITY.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Citation](CITATION.cff) · [License](LICENSE)

<p align="center">Made with 💜 by <a href="https://github.com/H0NEYP0T-466">H0NEYP0T-466</a></p>
