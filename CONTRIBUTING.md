# Contributing to Simulation Studio

Follow the [Linux setup](README.md#start-on-linux). Branch from an updated master with `git switch -c fix/short-description` and open a pull request against master.

For a scene change, start with a template ID, seed and reproducible settings. Prefer a parameter or recipe when the trigger and goal already exist. Keep fixed-step logic shared between preview and export. See [the agent guide](AGENTS.md) for the registry and commands.

Run `make build` to refresh the shared contract and runtime. Format touched files with Ruff or the repository's Prettier, then run `make test`. For editor changes run `make e2e` and attach an anonymized screenshot. For timing changes compare a real render with the preview and record the seed, duration, frame rate and ending time.

Update affected guides, check relative links and run `git diff --check`. Keep local paths, generated jobs and source footage out of patches. Describe the reason for the change, acknowledge reviewers' concerns and focus feedback on reproducible behavior.

## Check documentation changes

Use `npm run lint` for the TypeScript project and `ruff check backend cli.py tests scripts` for Python. Format only the files you changed, for example `npx prettier --write packages/families.ts` or `ruff format cli.py`.

For documentation, run `git diff --check`, preview the Markdown and follow each changed link. Check that the badge versions match package.json and requirements.txt. For changes to example commands, use a separate test profile and verify the downloaded video and QA report.

Follow the [code of conduct](CODE_OF_CONDUCT.md) and [security reporting policy](SECURITY.md). Contributions should be compatible with the [MIT License](LICENSE).
