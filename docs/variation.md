# Creating different videos from one template

## Using the editor

Open a template, then look under **Variation**. New recipes use **Dynamic**. Earlier scenes without a variation field load in **Classic** to preserve their original rules. Switch an older scene to Dynamic to opt in. Changing the seed or clicking the dice changes the scene. **Vary settings with seed** also updates editable parameters within the recipe's ranges. Turn it off to keep hand-tuned values while changing the underlying draw. Undo restores the previous configuration. Export the entire JSON file for replay.

With **Vary settings with seed** on, returning to the template's starting seed restores the authored values for the settings that vary. Undo restores any manual edits. To reproduce a particular batch result, import its JSON including its palette, explicit answers and overrides. A seed alone cannot capture those choices.

**Flag Decoder** has 250 local entries. This includes the 249 entries marked ISO by the installed flag-icons dataset and Kosovo. The default **Distinct flag designs** pool has 236 entries. It groups flags that are shared or hard to distinguish at the normalized 4:3 aspect ratio. Turn that option off for every code. This is an editorial filter, so some visually similar flags remain. The graphics use the package's standardized icon proportions. The gallery and renderer do not fetch artwork from external sites.

With the default settings, seed 42 draws Vietnam and Seychelles. Seed 43 draws Montenegro and Venezuela. With only Ireland and Germany selected for two rounds, each video must show both. Expand the pool to change the countries.

- **Region** uses the bundled continent labels. **Starter** is a curated list of 37 familiar flags. **Challenge** draws from the remaining entries. The difficulty labels are subjective.
- Expand the pool, search for names or codes, and pick countries. Choosing a custom list clears region and difficulty restrictions. The first selection reduces cycles to one. Increase **Cycles** after selecting additional countries to set the number of rounds, up to 18. The editor displays the upcoming answers in round order. A pool must have enough entries for the requested number of flags.
- Choose **Shutters**, **Blinds**, **Tiles**, **Iris** or **Mixed**. Mixed shuffles the four reveal styles. Each answer appears in the last part of its round. Allow sufficient time for reading.

Other question pools include 64 words for Four Letter Lock, 12 fruits for Pixel Orchard, 12 shapes for Missing Piece, and eight paths for One Stroke. They exhaust their pool before recycling within a long video. Flag Decoder requires a distinct selection for every round. The question draw has a separate random stream, so changing particle counts does not change the answers.

## Batches and agents

The generator varies settings declared by each template. For example, a splitter can change blade count and curvature, a course can change its rows and gravity, and a reveal changes its subject. The batch generator leaves the number of rounds alone and keeps twelve lanes in the month race. Explicit ranges and overrides take precedence. The optional body count range applies across selected templates and can override authored counts.

| Duplicate option | Behavior during generation |
|---|---|
| Scenes | Rejects repeated answer sets for the five question pools, even in a different order. Other simulations compare template, variation mode, seed and declared parameters. A collision can cause a new seed to be chosen. |
| Questions | Allocates unused answers directly within each question pool. Other templates use the scene comparison. Returns HTTP 409 if the next scene cannot be filled. |
| Off | Permits reuse across generated recipes. The render batch API still rejects identical configurations with different titles. |

**Check queue and library** includes queued, running, paused and completed jobs in the same local profile. This is a snapshot at generation time. Two parallel requests can both choose the same questions. Files saved to disk and never submitted are invisible to this check. Direct job submission supports deliberate re-renders. Different parameter signatures can still look similar. These checks do not evaluate perceptual originality.

Run these against a running server, using a fresh output directory each time.

```sh
./simstudio generate --template flag --count 100 --seed 1000 --unique Questions --flags-per-video 2 --output storage/quiz-series --json
./simstudio validate storage/quiz-series --json
./simstudio preflight storage/quiz-series --json >storage/quiz-series-qa.json
./simstudio generate --template flag --countries IE,DE,PK,JP --count 2 --flags-per-video 2 --unique Questions --reveal Iris --output storage/four-flags --json
./simstudio generate --template propeller,combination,fit --count 12 --seed 31 --avoid-history --output storage/mixed-series --json
```

Use `--no-distinct-flags` for all codes, `--region Europe` for a regional pool, `--difficulty Starter` for easier questions and `--no-vary` to retain numeric defaults. Use `--unique Scenes` if you want to reuse individual questions in different combinations. Inspect the reports before rendering. A queue submission example is in AGENTS.md.

## Extending the system

1. The registry in backend/schema.py builds the editable numeric axes from each template's defaults. backend/variation.py bounds them using schema limits and template exceptions. The browser and server use the same ordered ranges and integer arithmetic. For each axis the tuple contains the field name, scaled minimum, scaled maximum and scale.
2. Add named content pools to packages/decks.json. Provide renderable art or logic for every key. The System base class exposes the selected keys in `cards`. Use a round index derived from simulation time. Add replay tests in packages/variation.test.ts and API tests in tests/test_studio.py.
3. Strict allocation writes the explicit comma-separated keys into `question_order`. Imports validate membership, count and uniqueness. The editor clears that assignment on a seed, mode, filter or round-count change. API clients making similar changes should clear the field. Classic inputs use the previous scene behavior.
4. Keep packages/variation.ts and backend/variation.py in sync. Run `make build test`. With the environment in .env loaded, run `python -m scripts.check_variations` to decode every flag in Chromium and compare short frame sequences for two seeds. The image sheet is written to storage/flags-review.jpg. Run browser and real render tests on a separate profile.
5. The installed flag-icons version is pinned in package-lock.json. Keep the distribution in node_modules available to both server and worker. On a dependency update regenerate the index with `python -m scripts.flag_catalog`, inspect artwork and review aliases. Changing the pool order changes future draws, so preserve or version old catalogs before incompatible changes.

## Start small and build to a burst

Choose **Planetary Mill** from Templates. Under **Physics**, select **Fill & burst** if you opened an older file. Click **Check ending** to run the current scene without encoding a video. The result shows the simulated break time and split count. Try seed 42 with 96 marbles and ten seconds. Check each configuration before committing to a long render. Preflight in the batch generator lists unfinished scenes.

The first marble splits when it hits a gear. Both descendants recharge before they can split again. **Marble capacity** caps the number in play. The collision radius grows from **Starting radius** as the population rises. The wall checks crowding throughout the arena before breaking. Very short clips or small pools can end with the wall intact. Increase the duration, restore the default capacity or try another seed. **Continuous** keeps the original loop.

This goal is also available in S-Curve Splitter, Indexed Star, Scissor Storm, Twin Pistons, Stamping Bed, Cross Vice, Iris Lock and Wrecking Pendulum. These start with up to five marbles.

## Paddle shapes

Choose **S-Curve Splitter** for plain collision multiplication and a burst. Set Arms / repeats to 2 for opposite spokes, 3 for a triple or 4 for a cross. Choose Paddle shape independently. Straight and two arms form one straight line across the hub. Elbow bends once, Whirl curves throughout, Hook bends near the tip, Ripple reverses curvature, and Fork ends in two prongs. Curvature adjusts nonstraight profiles. Original retains the authored geometry, including straight vanes at zero curvature in S-Curve Splitter. In Spiral Bloom a zero curvature setting also preserves family colors on contact.

The shared picker is available in S-Curve Splitter (`propeller`), Spiral Bloom (`blade_bloom`) and Field Rotor (`field_rotor`). Seeded uses the remainder upon dividing the seed by six to choose Straight, Elbow, Whirl, Hook, Ripple or Fork in that order. Six consecutive seeds cover all six. Other simulation parameters can vary too. For a controlled comparison keep the same seed and explicitly change the shape. Use Check ending since extreme settings can delay a burst.

For example, A003-1 and A004-1 already share one template and differ in arm count and bend. A087-3 combines four elbow arms with an oval field. Keep these reference IDs to load their original presets. An explicit CLI choice takes precedence over the preset.
