#!/usr/bin/env bash
set -eu
if [[ -f .env ]]; then set -a; source .env; set +a; fi
if [[ -z "${STUDIO_CHROME:-}" ]]; then
  export STUDIO_CHROME="$(.venv/bin/python -c 'import os,pathlib; print(next(pathlib.Path(os.environ["PLAYWRIGHT_BROWSERS_PATH"]).glob("chromium_headless_shell-*/chrome*/chrome-headless-shell")))')"
fi
exec node_modules/.bin/playwright test tests/workflow.spec.ts --workers=1
