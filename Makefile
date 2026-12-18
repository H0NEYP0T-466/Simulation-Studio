SHELL := /bin/bash
export PLAYWRIGHT_BROWSERS_PATH := $(CURDIR)/storage/browsers
export PATH := $(CURDIR)/.venv/bin:$(CURDIR)/node_modules/.bin:$(PATH)
.PHONY: install browser build dev frontend backend worker start test integration e2e benchmark
install:
	uv venv --allow-existing --python 3.12 .venv
	uv pip install --python .venv/bin/python -r requirements.txt
	npm ci --no-audit
	$(MAKE) browser build
browser:
	@if [[ -f .env ]]; then source .env; fi; if [[ ! -x "$$STUDIO_CHROME" ]]; then PLAYWRIGHT_BROWSERS_PATH=$(CURDIR)/storage/browsers .venv/bin/playwright install --only-shell chromium; fi
build:
	python -m backend.schema
	npm run build
frontend:
	npm run dev
backend:
	scripts/serve.sh api
worker:
	scripts/serve.sh worker
dev: build
	scripts/serve.sh all
start:
	scripts/serve.sh all
test:
	ruff check backend cli.py tests scripts
	mypy --check-untyped-defs backend cli.py
	python -m pytest tests -q
	npm run lint
	tsc
	npm test
integration:
	python tests/render_batch.py
e2e:
	bash scripts/check-browser.sh
benchmark:
	if [[ -f .env ]]; then set -a; source .env; set +a; fi; python -m scripts.benchmark
.PHONY: audio-check
audio-check:
	if [[ -f .env ]]; then set -a; source .env; set +a; fi; python -m scripts.verify_audio
