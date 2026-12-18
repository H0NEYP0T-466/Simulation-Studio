# REST quick reference

Base URL http://127.0.0.1:8118/api/v1. Send JSON bodies directly. HTTP 200 is normal success, 201 creates a project, 202 accepts asynchronous jobs. Errors use detail with a short code or Pydantic validation entries. Clients should inspect HTTP status. GET /openapi.json at the server root contains route and input schemas. Some response types remain generic.

| Method | Path | Input or result |
|---|---|---|
| GET | /health | Process status |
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

Templates cycle in supplied order. The generator samples numeric ranges uniformly and chooses a seeded palette. Exclusions shorten the list. Overrides are applied last. Validate and preflight generated output before submission. Every worker repeats preflight. Warnings are advisory. To import a different seed into the UI use Import with a single complete JSON file. See AGENTS.md for the equivalent CLI workflow.
