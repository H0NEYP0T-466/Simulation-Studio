# Dependencies and asset provenance

The repository is private. No open-source license has been selected for the studio itself. The copyright holder should decide product licensing before external distribution. Dependency licenses remain their own.

The inventory in dependency-inventory.json comes from the npm lock and installed Python distribution metadata. Regenerate with `.venv/bin/python -m scripts.licenses`. The review covers metadata, including optional native build packages. It does not clear redistribution of third-party binaries.

* React, Vite, PixiJS, Tailwind, Zustand, TanStack Query, FastAPI, Pydantic, SQLAlchemy and Alembic report MIT. TypeScript and Playwright report Apache-2.0. Inter reports OFL-1.1. Preserve its bundled license when distributing fonts. Lucide includes its own icon attribution terms. Check the package LICENSE files when packaging.
* [flag-icons](https://github.com/lipis/flag-icons) 7.9.0 supplies the country index and 4×3 flag SVGs. Its MIT notice is in assets/flags/LICENSE. Keep that notice and the pinned assets available to both the API and worker.
* Lightning CSS and some tooling report MPL-2.0. Python distributions include BSD variants and multi-license packages. Preserve required notices and review source obligations before shipping a bundle.
* Chromium, FFmpeg and codecs are external runtime tools. Record the exact build configuration, license notices, enabled codecs and applicable distribution obligations before redistributing them. No proprietary music, existing rendered clips or external service assets are bundled.
* Audio is generated procedurally. The original archive informed the PRNG, wall response and harmonic envelope. See decisions.md. No publishing permission or rights to unrelated archived material are assumed.
