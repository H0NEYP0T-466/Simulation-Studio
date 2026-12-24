# Operation and security

## Configuration

On Arch, check `node -v`, `uv --version`, `ffmpeg -encoders` and `ffprobe -version`. Install dependencies with `make install` from the root. The install uses .venv and node_modules, and downloads the Chromium headless shell under storage/browsers unless STUDIO_CHROME points at an existing executable. Native support libraries and ffmpeg must already be on the host. Local setup used an existing shell at revision 1243. If browser versions diverge, unset the override and run `make browser` before disconnecting.

Optional .env is trusted shell configuration read by scripts/serve.sh. Set STUDIO_PROFILE to a simple directory name under storage. STUDIO_HOST defaults to 127.0.0.1, STUDIO_PORT to 8118. For custom ports export STUDIO_PORT and STUDIO_URL in the terminal running Vite or CLI commands. Each profile has its own jobs, media and settings. Browser drafts and favorites are per origin. Settings persist the worker count (1–4), fps, width, height, sound default and duration. Start with one worker. Run a single supervisor per profile. Close with Ctrl+C, letting active jobs finish.

## Backup and restore

Stop workers and the API, close browser editors after saving projects, then copy the complete profile including SQLite sidecars. For example, from the root, use `cp -a storage/local storage/backup-01` with a new destination. Restore to a separate directory with `cp -a storage/backup-01 storage/restored-01`, run `STUDIO_PROFILE=restored-01 make start`, and verify the library, projects and queue. Pending jobs resume. Keep the old profile until checks pass. Local browser drafts are excluded. Save or export them separately. Do not open untrusted profile backups.

## Troubleshooting

* A queued job with no updates usually needs `make worker` in the same profile. Check /api/v1/health and the worker terminal. Inspect `./simstudio jobs status ID --json`. A paused job needs Resume. After an unclean stop allow 90 seconds for lease expiry. Check free space before retrying. A running job cannot be paused mid-encode.
* Missing runtime.js means run `make build`. Missing Chromium means check STUDIO_CHROME, execute permissions, shared libraries and the configured browser directory. Missing encoders require a compatible FFmpeg build. Worker stderr receives the underlying FFmpeg diagnostics.
* On playback problems verify the browser codec. Use WebM if local H.264 decoding is unavailable. The downloaded file can also be inspected with ffprobe. High-resolution preview and long seeks may stutter. Reduce duration or count and render at 720 × 1280 first.
* A 422 response indicates invalid input. Use the full defaults from /templates. Check even dimensions, supported rates, schema version, generation ranges and pixel budget. A 409 on submission indicates duplicate scenes or a reused key. Never automatically retry a rejected config unchanged.
* Stop all Studio processes before inspecting leftover tmp- directories. A normally cancelled job cleans up its working directory. A machine crash may leave temporary directories or unregistered media. Compare filenames with the DB and back up first. There is no automated purge.

## Trust boundary

Designed for a trusted local account. No login, cross-user isolation or public endpoint. No CORS opt-in. Host filtering and same-origin checks apply. The API rejects chunked mutation requests and bodies declaring over 1 MB. Imported JSON goes through strict models and never supplies file paths or code. Only built-in mechanics run. No upload route. FFmpeg uses argument arrays. Playwright loads a bundled script in a fresh page, blocks external page requests and never navigates to user URLs. The worker runs as your Unix account. Process groups provide cleanup, not containment.

Never bind this version to a public interface or proxy it to other users. Authentication, per-user access control, CSRF protection for authenticated clients, quotas, secure worker isolation, rate limiting, disk reservations, dependency review, TLS and an independent security assessment remain public release gates. No provider keys are needed. Keep .env and profile data private.

### Planning large reviewed selections

Use `./simstudio templates batches --folder A001-A080,B001-B080 --size 20 --json` offline. This plans one export per distinct reviewed recipe in groups of at most 20. The size can range from 1 to 200. The output contains ready-to-run argument arrays for `produce`. Groups containing whole folders use ranges. A partial folder uses explicit cut IDs and an exact count to avoid duplicating the rest. Production still requires the local API and worker, disk space and passing preflight. The command does not submit jobs, guarantee successful renders or verify source footage.

Run `./simstudio templates coverage --json` to see what has been reviewed and which files are still outstanding. This is an offline report against the original inventory. It neither scans for new files nor submits jobs. Each reviewed recipe is counted once, including recipes shared by multiple cuts.
