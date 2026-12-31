# Simulation Studio support

Start with the [Linux setup](README.md#start-on-linux) and run `./simstudio health --json` from the checkout while Studio is running.

| Symptom | Likely cause | What to do |
| --- | --- | --- |
| Connection refused | API stopped or CLI pointed at another port | Start Studio with `make start`. Match STUDIO_URL to the API host and port. |
| Health reports a null runtime | Missing worker bundle | Finish active jobs, then run `make build`. A frontend-only Vite build can remove dist/runtime.js. |
| A job stays queued | No worker on the API profile | When using separate terminals, start `make worker` with the same STUDIO_PROFILE as the API. |
| Chromium launch fails | Browser missing or invalid override | Check STUDIO_CHROME, run `make browser` and verify Linux shared libraries. |
| A chamber never bursts | The chosen seed and duration leave too little time | Use **Check ending**, increase duration and run preflight again. |

For a reproducible bug, [open a bug report](https://github.com/H0NEYP0T-466/Simulation-Studio/issues/new?template=bug_report.yml). Include the commit, design or reference ID, seed, duration and steps. Remove personal paths, credentials and unpublished media. For new mechanics, [describe the trigger and goal](https://github.com/H0NEYP0T-466/Simulation-Studio/issues/new?template=feature_request.yml).

See [operations and backup](docs/operations.md) and the [agent guide](AGENTS.md). Report [security concerns](SECURITY.md) and [conduct concerns](CODE_OF_CONDUCT.md#enforcement) privately.
