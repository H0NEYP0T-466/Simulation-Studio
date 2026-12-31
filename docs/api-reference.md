# REST quick reference

Base URL http://127.0.0.1:8118/api/v1. Send JSON bodies directly. HTTP 200 is normal success, 201 creates a project, 202 accepts asynchronous jobs. Errors use detail with a short code or Pydantic validation entries. Clients should inspect HTTP status. GET /openapi.json at the server root contains route and input schemas. Some response types remain generic.

| Method | Path | Input or result |
|---|---|---|
| GET | /health | Process status, API version and SHA-256 of the compiled simulation runtime, or null if the bundle is absent |
| GET | /countries | Local codes, names, regions, starter membership and design groups |
| GET | /flags/{code}.svg | Local artwork for a lowercase code, 404 for unknown codes |
| GET | /templates, /templates/{id}, /templates/{id}/schema | Registry, recipe, JSON Schema plus templateDefaults |
| GET, POST | /projects | List, create using a Scene |
| GET, PATCH, DELETE | /projects/{id} | Read, replace with complete Scene, remove |
| POST | /simulations/validate | Scene → normalized Scene |
| POST | /simulations/generate | Generation options → Scene array |
| POST | /simulations/preflight, /simulations/preflight-batch | Scene or array → simulation metrics |
| POST | /simulations/preview | Scene → JPEG at 0.5 seconds |
| GET, POST | /render/jobs | List with optional status, submit Scene → id |
| POST | /render/batch | Array → ids |
| GET | /render/jobs/{id} | Current snapshot with frame, status, elapsed, config, report |
| POST | /render/jobs/{id}/{action} | Empty object for cancel, retry, pause, resume or boost |
| GET | /stats, /events | Dashboard metrics, SSE change digests |
| GET | /content, /content/{id} | Completed jobs |
| PATCH | /content/{id} | Toggle favorite |
| GET | /content/{id}/download, /content/{id}/thumbnail | Video with range support, PNG |
| POST | /content/{id}/quality-check | Inspect stored media again |
| POST | /content/export | Array of 1–100 IDs → ZIP with one directory per ID |
| GET, PATCH | /settings | Preferences, partial update |

Collections use limit (1–500) and offset with newest submissions first. Use Idempotency-Key for job submission. The key is stored as a digest per input position. Never reuse it with a different batch length or order. Queue capacity is 1,000 pending jobs. Status updates via EventSource tell clients to refetch. Rendering FPS equals frame divided by elapsed seconds, including setup and QA for completed jobs.

Example generation request body

```json
{"templates":["escape_circle","peg_race"],"count":10,"seed":40,"ranges":{"count":[8,24],"gravity":[200,500]},"exclude":[44],"overrides":{"duration":8,"fps":30}}
```

Templates cycle in supplied order. Exclusions shorten the list. Seeded settings apply first, then numeric ranges, overrides and flag-specific fields. Use `vary: false` to skip the automatic numeric settings. The generator chooses a seeded palette in both cases. Validate and preflight generated output before submission. Every worker repeats preflight. Warnings are advisory.

To allocate all four flags to two scenes with no repeated answers, send this body to POST /simulations/generate.

```json
{"templates":["flag"],"count":2,"seed":42,"unique":"Questions","avoid_history":false,"flags":{"countries":"IE,DE,PK,JP","rounds":2,"reveal":"Mixed"}}
```

The `flags` object can also set `region`, `difficulty` and `distinct_flags`. It applies only to Flag Decoder. Duplicate modes are `Scenes` (default), `Questions` and `Off`. A 409 with `detail.code` of `question_pool_exhausted` or `no_unique_match` means generation could not fill the request. No partial list is returned. See [variation](variation.md) for filters, history and explicit answer orders. Use a template's complete defaults for new scenes. Direct validation of a partial scene without `variation` uses Classic.

## Template goals

GET /templates returns the viewer prompt in `objective`. Use `defaults.goal` for new projects. Each template accepts its own default and `Continuous`. A missing goal selects Continuous. For the 91 Finish templates, POST /simulations/preflight returns `result` with `label`, `at` in seconds and `success`. The worker stores this under `report.simulation.result`. Inspect warnings for missed or late endings. Puzzle results may reveal answers. See [ending rules](endings.md).

## Chamber goals

Use the defaults from GET /templates/planetary and adjust seed or duration. The nine chamber recipes use `Fill & burst` by default. In a chamber recipe, count is capacity and radius is the initial radius. A preflight report includes `chamber.active`, `chamber.splits`, `chamber.coverage` (sampled fraction) and `chamber.burstAt` (seconds or null). A completed job stores these under `report.simulation.chamber`. Check warnings before rendering a batch. A valid video may finish before the wall breaks.

Templates expose `body_limit` for the maximum allowed `count`. A configuration for a specific template must also satisfy the conditional rules under `allOf` in the scene schema. The global maximum alone is insufficient. The per-template schema endpoint returns the full scene schema and `templateDefaults`. In Focal Relay, choose `focus_mode` of `Transit` for a separate `transit_goal`, or `Cascade` to release at capacity.

## Compact template controls

`GET /api/v1/templates/flat_focus/schema?brief=true` returns the template ID, name, objective and a controls object keyed by parameter name. Each control includes its label, type, authored default and any static bounds or options. For example, count means Final mirrors and ranges from 1 to 400 with a default of 322. The compact response omits unrelated scene fields and conditional rules. Use the full schema for validation and run preflight on the generated scene.

## Controls for A276–300 and B276–300

Use `GET /api/v1/templates/{id}/schema?brief=true` for enum values, bounds and defaults. Apply the selected fields to a complete scene before calling preflight. The CLI accepts these fields as a JSON object via `produce --params` and rejects keys outside the selected template's controls.

| Template | Mode | Related settings |
| --- | --- | --- |
| field_rotor | Wake spokes or Wake rim in rotor_pins | wake_style selects a synthesized instrument. Use Straight for the instrument geometry on spokes. |
| heart_echo | plug_charge false and a nonclassic contour_shape | layer_count, arms and arena_turn. Sunburst has twice as many rays as arms. |
| bead_wave | Disk, Heart, Silk and other synchronized bead_layout values | rings, speed, arms and spread. Use 0.2 for intact layers. |
| fusion | Beaker | bumper_count, feed_pattern, min_rank, max_rank and tilt_force |
| fusion | Circuit | At least three participants. Choose circuit_path, circuit_teams and team_margin. |
| gold_star | Nonclassic star_pattern | Use at least six lights. star_lanes fits up to five rings with at least three lights per ring. rounds controls the shuffle length. |

The seed can change the winner, the landing slot or the timing. Record the returned scene for replay. A new seed alone does not establish originality.

## Controls for A301–325 and B301–325

The schema endpoint and editor use the same named controls. Choose an exact cut through the CLI or the gallery to load its full settings. The gallery preserves the authored duration when opening a reviewed cut.

| Existing template | Controls |
| --- | --- |
| field_rotor | rotor_pins selects the device. Speed filter checks incoming center speed against split_speed. Twin vent uses ring_gaps on a circular boundary. |
| breath | breath_mode selects Meter, Ocean or Release. rounds sets repetitions. |
| memory | memory_mode chooses the task. attention_size sets grid size where applicable. |
| shell_game | Orbs uses two to six participants and a tracked gold identity. |
| rhythm | rhythm_task selects a listening or movement challenge. Short clips cap the number of questions to keep cues apart. |
| rps | rps_arena selects the obstacles. lone_team selects the initial distribution. Nonclassic modes require 3–108 competitors. |
| landscape | scene_subject selects a scene or Seeded. ink_style changes how the mask opens. |

The new `pixel_cuts` template exposes cut_subject, cut_pattern, cut_grid and rounds. The four grid widths are strings. The pool has six landmarks, five car models and four animals. Each step adds one row or column. The final frame shows the original illustration. To vary a reviewed cut automatically, override the subject with a group or Seeded.

The CLI command `simstudio resume PATH/manifest.json --json` polls existing IDs and downloads verified files. It requires the runtime fingerprint recorded by produce and does not resubmit a batch. A failed job still requires an explicit retry.

## Compact gallery

GET `/api/v1/templates?grouped=true` returns gallery entries in display order. For a family, read the selector label and choices, then send the family ID in templates and one design ID in variant to the generation endpoint. For a standalone ID omit variant. GET `/api/v1/templates` retains the full concrete list for existing clients.
