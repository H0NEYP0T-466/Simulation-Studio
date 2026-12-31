import { families } from "../../packages/families";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  NavLink,
  useNavigate,
} from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  Orbit,
  LayoutDashboard,
  Blocks,
  SlidersHorizontal,
  Layers,
  Clapperboard,
  Film,
  Settings,
  Plus,
  Upload,
  Star,
} from "lucide-react";
import { useForm } from "react-hook-form";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import { type Scene, catalog, parse } from "../../packages/core";
import contract from "../../packages/contract.json";
import extras from "../../packages/extras.json";
import review from "../../packages/review";
import { Editor, Still } from "./editor";
import { answers } from "../../packages/variation";
import {
  api,
  base,
  client,
  json,
  notify,
  pack,
  useRead,
  useStudio,
  type Job,
  type Project,
  type Settings as Prefs,
} from "./state";
const routes: [string, string, typeof Orbit, () => React.JSX.Element][] = [
  ["/", "Overview", LayoutDashboard, Home],
  ["/templates", "Templates", Blocks, Gallery],
  ["/editor", "Editor", SlidersHorizontal, Editor],
  ["/batch", "Batch", Layers, Batch],
  ["/queue", "Queue", Clapperboard, Queue],
  ["/library", "Library", Film, Library],
  ["/settings", "Settings", Settings, Preferences],
];
function App() {
  const message = useStudio((s) => s.message),
    open = useStudio((s) => s.open),
    nav = useNavigate();
  useEffect(() => {
    const stream = new EventSource(base + "events");
    stream.onmessage = () => client.invalidateQueries();
    return () => stream.close();
  }, []);
  return (
    <>
      <header>
        <a href="#/" className="brand">
          <Orbit />
          Simulation Studio
        </a>
        <nav>
          {routes.map(([path, name, Icon]) => (
            <NavLink key={path} to={path}>
              <Icon />
              {name}
            </NavLink>
          ))}
        </nav>
        <label className="button">
          <Upload />
          Import
          <input
            hidden
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file && file.size < 100000) {
                open(parse(JSON.parse(await file.text())));
                nav("/editor");
              } else notify("Select a JSON scene under 100 KB");
            }}
          />
        </label>
      </header>
      <Routes>
        {routes.map(([path, , , Page]) => (
          <Route
            key={path}
            path={path}
            element={
              path === "/editor" ? (
                <Page />
              ) : (
                <main>
                  <Page />
                </main>
              )
            }
          />
        ))}
      </Routes>
      {message && <div role="status">{message}</div>}
    </>
  );
}
function Home() {
  const stats = useRead<{
    projects: number;
    counts: Record<string, number>;
    size: number;
    speed: number;
  }>("stats");
  const projects = useRead<Project[]>("projects"),
    jobs = useRead<Job[]>("content?limit=3");
  const nav = useNavigate(),
    open = useStudio((s) => s.open),
    s = stats.data;
  return (
    <>
      <div className="row">
        <h1 className="grow">Studio overview</h1>
        <button onClick={() => nav("/templates")} className="primary">
          <Plus />
          New project
        </button>
      </div>
      {s ? (
        <div className="metrics">
          {Object.entries({
            Projects: s.projects,
            Templates: families.length,
            Completed: s.counts.completed ?? 0,
            Active: (s.counts.running ?? 0) + (s.counts.queued ?? 0),
            Failed: s.counts.failed ?? 0,
            "Video MB": (s.size / 1e6).toFixed(1),
            "Render fps": s.speed.toFixed(1),
          }).map(([name, v]) => (
            <div key={name}>
              {name}
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      ) : stats.error ? (
        "Studio service unavailable"
      ) : (
        "Loading…"
      )}
      <h2>Recent projects</h2>
      {projects.data?.slice(0, 5).map((p) => (
        <div className="list" key={p.id}>
          <Still c={p.config} />
          <b className="grow">{p.config.name}</b>
          <small>{p.config.template}</small>
          <button
            onClick={() => {
              open(p.config, p.id);
              nav("/editor");
            }}
          >
            Open
          </button>
        </div>
      ))}
      {projects.data?.length === 0 && (
        <p>Save a scene in the editor to keep it here.</p>
      )}
      <h2>Start with a template</h2>
      <Gallery compact />
      <h2>Recent exports</h2>
      {jobs.data?.map((j) => (
        <NavLink key={j.id} to="/library" className="list">
          <img width="38" src={base + "content/" + j.id + "/thumbnail"} />
          {j.config.name}
        </NavLink>
      ))}
      {jobs.data?.length === 0 && <p>Finished videos will appear here.</p>}
    </>
  );
}
const categories = [...new Set(catalog.map((t) => t.category))].sort();
function matches(t: (typeof catalog)[number], search: string) {
  const term = search.trim().toLowerCase();
  if (
    [t.id, t.name, t.category, t.description, t.reference]
      .join(" ")
      .toLowerCase()
      .includes(term)
  )
    return true;
  if (!/^[ab]\d{3}$/.test(term)) return false;
  if (
    review.some(
      (row) =>
        row.template === t.id &&
        row.files.some((id) => id.startsWith(term.toUpperCase() + "-")),
    )
  )
    return true;
  const id = Number(term.slice(1));
  return Array.from(t.reference.matchAll(/([AB])(\d{3})–(\d{3})/g)).some(
    ([, letter, start, end]) =>
      letter.toLowerCase() === term[0] &&
      id >= Number(start) &&
      id <= Number(end),
  );
}
const recipeIndex = review.map((row) => ({
  row,
  text: [
    row.presentation?.name,
    ...Object.keys(row.settings ?? {}),
    ...Object.values(row.settings ?? {}).filter((v) => typeof v === "string"),
  ]
    .join(" ")
    .toLowerCase(),
}));
const reviewedCuts = new Map(
  review.flatMap((row) => row.files.map((id) => [id, row] as const)),
);
function CutChoices({
  template,
  selected,
  onPick,
}: {
  template: string;
  selected: string;
  onPick: (id: string) => void;
}) {
  const cuts = review
    .filter((row) => row.template === template)
    .flatMap((row) => row.files);
  if (!cuts.length) return null;
  const folder = selected.split("-")[0];
  const focus = cuts.filter((id) => id.startsWith(folder + "-"));
  const visible =
    cuts.length <= 12 ? cuts : focus.length ? focus : cuts.slice(0, 6);
  const buttons = (keys: string[]) => (
    <div className="row flex-wrap mt-2">
      {keys.map((id) => (
        <button
          key={id}
          title={reviewedCuts.get(id)?.observation}
          aria-pressed={selected === id}
          onClick={() => onPick(id === selected ? template : id)}
        >
          {id}
        </button>
      ))}
    </div>
  );
  return (
    <>
      {buttons(visible)}
      {visible.length < cuts.length && (
        <details className="mt-2">
          <summary className="cursor-pointer">
            More cuts ({cuts.length - visible.length})
          </summary>
          <div className="max-h-48 overflow-auto">
            {buttons(cuts.filter((id) => !visible.includes(id)))}
          </div>
        </details>
      )}
    </>
  );
}

function Gallery({ compact = false }: { compact?: boolean } = {}) {
  const [search, set] = useState(""),
    [category, group] = useState(""),
    [page, turn] = useState(0),
    [fav, mark] = useState<string[]>(
      JSON.parse(localStorage.favorites || "[]"),
    ),
    [only, filter] = useState(false);
  const prefs = useRead<Prefs>("settings"),
    nav = useNavigate(),
    open = useStudio((s) => s.open);
  const queryId = search.trim().toUpperCase();
  const source = extras.find((row) => row.id.toUpperCase() === queryId);
  const cutId = source?.refs.length === 1 ? source.refs[0] : queryId;
  const cut = reviewedCuts.get(cutId);
  const [selected, choose] = useState<Record<string, string>>({});
  const term = search.trim().toLowerCase();
  const recipeHits =
    !compact && !cut && term.length >= 3 && !/^[ab]\d/.test(term)
      ? recipeIndex.filter(
          ({ row, text }) =>
            text.includes(term) &&
            (!only || fav.includes(row.template)) &&
            (!category ||
              catalog.some(
                (t) => t.id === row.template && t.category === category,
              )),
        )
      : [];
  const filtered = families.flatMap((f) => {
    if (category && category !== f.category) return [];
    const options = f.variants.filter((t) => !only || fav.includes(t.id));
    const hits = options.filter((t) =>
      cut
        ? t.id === cut.template
        : matches(t, search) ||
          f.name.toLowerCase().includes(term) ||
          f.id === term,
    );
    if (!hits.length) return [];
    if (/^[AB][0-9]{3}$/.test(cutId))
      return hits.map((t) => ({ f, options: [t], t }));
    const t =
      (!cut && options.find((v) => v.id === selected[f.id])) ||
      hits.find((v) => [v.id, v.name.toLowerCase()].includes(term)) ||
      hits[0];
    return [
      {
        f,
        options,
        t: cut
          ? {
              ...t,
              defaults: parse({
                ...t.defaults,
                ...cut.settings,
                ...cut.presentation,
              }),
            }
          : t,
      },
    ];
  });
  const pageSize = compact ? 5 : 12;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  function clear() {
    set("");
    group("");
    filter(false);
    turn(0);
  }
  return (
    <>
      {!compact && (
        <>
          <h1>Templates</h1>
          <div className="row flex-wrap">
            <input
              aria-label="Search templates"
              className="grow"
              placeholder="Search names, mechanics or a cut such as A004-1"
              type="search"
              value={search}
              onChange={(e) => {
                choose({});
                set(e.target.value);
                turn(0);
              }}
            />
            <select
              aria-label="Category"
              value={category}
              onChange={(e) => {
                group(e.target.value);
                turn(0);
              }}
            >
              <option value="">All categories</option>
              {categories.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button
              aria-pressed={only}
              onClick={() => {
                filter(!only);
                turn(0);
              }}
            >
              <Star />
              Favorites
            </button>
          </div>
          <div className="row mt-4">
            <small className="grow" aria-live="polite">
              {filtered.length}{" "}
              {recipeHits.length
                ? "templates"
                : filtered.length === 1
                  ? "result"
                  : "results"}
            </small>
            {pages > 1 && (
              <>
                <button disabled={!current} onClick={() => turn(current - 1)}>
                  Previous
                </button>
                <span>
                  {current + 1} / {pages}
                </span>
                <button
                  disabled={current + 1 >= pages}
                  onClick={() => turn(current + 1)}
                >
                  Next
                </button>
              </>
            )}
          </div>
          {source && (
            <section aria-label="Archive source">
              <p>
                {source.id} · {source.note}
              </p>
              {source.refs.length > 1 && (
                <div className="row flex-wrap">
                  {source.refs.map((ref, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        set(ref);
                        turn(0);
                        choose({});
                      }}
                    >
                      {i + 1}.{" "}
                      {reviewedCuts.get(ref)?.presentation?.name ||
                        reviewedCuts.get(ref)?.template}{" "}
                      · {ref}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
          {cut && !source && (
            <p aria-live="polite">
              <b>{cutId}</b> · {cut.observation}
            </p>
          )}
          {recipeHits.length > 0 && (
            <label className="row mt-4">
              Matching presets
              <select
                aria-label="Matching presets"
                value=""
                onChange={(e) => {
                  set(e.target.value);
                  choose({});
                  turn(0);
                }}
              >
                <option value="" disabled>
                  Choose a preset ({recipeHits.length})
                </option>
                {recipeHits.map(({ row }) => (
                  <option key={row.files[0]} value={row.files[0]}>
                    {row.files[0]} · {row.presentation?.name || row.template}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!source && !filtered.length && !recipeHits.length && (
            <div className="list">
              No matching templates.{" "}
              <button onClick={clear}>Clear filters</button>
            </div>
          )}
        </>
      )}
      <div className="cards gallery">
        {filtered
          .slice(current * pageSize, (current + 1) * pageSize)
          .map(({ f, options, t }) => (
            <article key={t.id}>
              <Still c={t.defaults} />
              <div className="pad">
                <small>
                  {t.category} · v{t.defaults.version}
                </small>
                <h2>{f.name}</h2>
                {f.variants.length > 1 &&
                  (cut || compact || options.length === 1 ? (
                    <strong>{t.name}</strong>
                  ) : (
                    <label>
                      {f.label} · {options.length}
                      <select
                        className="w-full"
                        aria-label={f.label}
                        value={t.id}
                        onChange={(e) =>
                          choose({ ...selected, [f.id]: e.target.value })
                        }
                      >
                        {options.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                {!compact && (
                  <>
                    <p>{t.description}</p>
                    <p>
                      {t.parameters.join(" · ")}
                      <br />
                      {t.defaults.duration}s · All ratios
                    </p>
                    {t.reference && <small>Archive · {t.reference}</small>}
                    <CutChoices
                      template={t.id}
                      selected={cutId}
                      onPick={(id) => {
                        set(id);
                        turn(0);
                      }}
                    />
                  </>
                )}
                <div className="row">
                  <button
                    className="primary grow"
                    onClick={() => {
                      const { workers, ...rest } = prefs.data ?? {};
                      open({
                        ...t.defaults,
                        ...rest,
                        ...(cut?.presentation?.duration
                          ? { duration: cut.presentation.duration }
                          : {}),
                      });
                      nav("/editor");
                    }}
                  >
                    Customize
                  </button>
                  {!compact && (
                    <>
                      <button
                        title="Favorite"
                        aria-pressed={fav.includes(t.id)}
                        onClick={() => {
                          const list = fav.includes(t.id)
                            ? fav.filter((k) => k !== t.id)
                            : [...fav, t.id];
                          mark(list);
                          localStorage.favorites = JSON.stringify(list);
                        }}
                      >
                        <Star />
                      </button>
                      <button onClick={() => json(t.defaults)}>JSON</button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
      </div>
    </>
  );
}
function Batch() {
  const revision = useRef(0);
  const [items, set] = useState<Scene[]>([]),
    [query, search] = useState(""),
    nav = useNavigate(),
    [checked, check] = useState(0),
    [checking, setChecking] = useState(false),
    [warnings, setWarnings] = useState<string[]>([]);
  const {
    register,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      templates: [catalog[0].id],
      vary: true,
      unique: "Scenes",
      avoid_history: false,
      bodyRange: false,
      region: "World",
      distinct_flags: true,
      difficulty: "All",
      countries: "",
      rounds: 2,
      reveal: "Mixed",
      count: 5,
      seed: 42,
      min: 5,
      max: 24,
      duration: 10,
      exclude: "",
    },
  });
  return (
    <>
      <h1>Batch generator</h1>
      <input
        type="search"
        placeholder="Filter templates"
        aria-label="Filter templates"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <form
        onChange={() => {
          revision.current++;
          set([]);
          check(0);
          setWarnings([]);
        }}
        onSubmit={handleSubmit(async (v) => {
          revision.current++;
          check(0);
          setWarnings([]);
          const {
            min,
            max,
            duration,
            exclude,
            bodyRange,
            region,
            distinct_flags,
            difficulty,
            countries,
            rounds,
            reveal,
            ...params
          } = v;
          const flags = v.templates.includes("flag")
            ? { region, difficulty, countries, rounds, reveal, distinct_flags }
            : {};
          set([]);
          set(
            await api("simulations/generate", {
              ...params,
              exclude: exclude.split(",").filter(Boolean).map(Number),
              ranges: bodyRange ? { count: [min, max] } : {},
              flags,
              overrides: { duration },
            }),
          );
        })}
      >
        <div className="batch-templates">
          {families.map((f) => {
            const full =
              f.name.toLowerCase().includes(query.trim().toLowerCase()) ||
              f.id === query.trim();
            const children = f.variants.map((t) => (
              <label key={t.id} hidden={!full && !matches(t, query)}>
                <input
                  type="checkbox"
                  value={t.id}
                  {...register("templates")}
                />
                {t.name}
              </label>
            ));
            return f.variants.length === 1 ? (
              children
            ) : (
              <details
                key={f.id}
                hidden={!full && !f.variants.some((t) => matches(t, query))}
                open={!!query}
              >
                <summary>
                  {f.name} (
                  {
                    f.variants.filter((t) => watch("templates").includes(t.id))
                      .length
                  }
                  /{f.variants.length})
                </summary>
                <div className="grid gap-2">{children}</div>
              </details>
            );
          })}
        </div>
        <div className="row flex-wrap">
          <label>
            <input type="checkbox" {...register("vary")} />
            Vary template settings
          </label>
          <label>
            <input type="checkbox" {...register("bodyRange")} />
            Override body counts
          </label>
          <label>
            Duplicates{" "}
            <select {...register("unique")}>
              <option value="Scenes">Avoid repeated scenes</option>
              <option value="Questions">Avoid repeated questions</option>
              <option value="Off">Allow repeats</option>
            </select>
          </label>
          {watch("unique") !== "Off" && (
            <label>
              <input type="checkbox" {...register("avoid_history")} />
              Check queue and library
            </label>
          )}
        </div>
        {watch("templates").includes("flag") && (
          <div className="row flex-wrap">
            <b>Flag Decoder</b>
            <label>
              <input type="checkbox" {...register("distinct_flags")} />
              Distinct flag designs
            </label>
            {(["region", "difficulty", "reveal"] as const).map((k) => (
              <label key={k}>
                {k}{" "}
                <select {...register(k)}>
                  {contract.schema.properties[k].enum.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Flags per video
              <input
                type="number"
                min="1"
                max="18"
                required
                {...register("rounds", { valueAsNumber: true })}
              />
            </label>
            <input
              aria-label="Country codes"
              placeholder="Optional codes, e.g. IE,DE"
              {...register("countries")}
            />
          </div>
        )}
        <div className="row flex-wrap">
          {(["count", "seed", "min", "max", "duration"] as const).map(
            (k, i) => (
              <label
                key={k}
                hidden={(k === "min" || k === "max") && !watch("bodyRange")}
              >
                {
                  [
                    "Variations",
                    "First seed",
                    "Min bodies",
                    "Max bodies",
                    "Seconds",
                  ][i]
                }{" "}
                <input
                  type="number"
                  required
                  {...register(k, { valueAsNumber: true })}
                />
              </label>
            ),
          )}
          <input
            placeholder="Exclude seeds, comma separated"
            {...register("exclude")}
          />
          <button disabled={isSubmitting} className="primary">
            {isSubmitting ? "Generating…" : "Generate"}
          </button>
        </div>
      </form>
      {!!items.length && (
        <>
          <div className="row">
            <h2 className="grow">
              {items.length} scenes ·{" "}
              {items.reduce((n, c) => n + c.duration * c.fps, 0)} frames
            </h2>
            <button
              disabled={checking}
              onClick={async () => {
                setChecking(true);
                const run = revision.current;
                check(0);
                setWarnings([]);
                const problems: string[] = [];
                try {
                  for (let i = 0; i < items.length; i += 8) {
                    const group = items.slice(i, i + 8);
                    const reports = await api<{ warnings: string[] }[]>(
                      "simulations/preflight-batch",
                      group,
                    );
                    if (revision.current !== run) return;
                    reports.forEach((report, j) => {
                      if (report.warnings.length)
                        problems.push(
                          group[j].name + " · " + report.warnings.join(" · "),
                        );
                    });
                    setWarnings([...problems]);
                    check(i + group.length);
                  }
                } finally {
                  setChecking(false);
                }
              }}
            >
              Preflight {checked}/{items.length}
            </button>
            <button
              className="primary"
              onClick={async () => {
                await api("render/batch", items);
                client.invalidateQueries();
                nav("/queue");
              }}
            >
              Queue batch
            </button>
          </div>
          {!!warnings.length && (
            <details open className="answer-list">
              <summary>{warnings.length} scenes with warnings</summary>
              {warnings.map((message) => (
                <div key={message}>{message}</div>
              ))}
            </details>
          )}
          <div className="cards">
            {items.slice(0, 10).map((c) => (
              <article key={c.seed}>
                <Still c={c} />
                <div className="pad">
                  {c.name}
                  <p>
                    {answers(c).join(" · ") ||
                      catalog
                        .find((t) => t.id === c.template)
                        ?.parameters.map((k) => k + " " + c[k as keyof Scene])
                        .join(" · ")}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}
async function action(j: Job, k: string) {
  await api("render/jobs/" + j.id + "/" + k, {});
  client.invalidateQueries();
}
function Queue() {
  const jobs = useRead<Job[]>("render/jobs?limit=500"),
    [filter, set] = useState("");
  const visible = jobs.data?.filter((j) => j.status.includes(filter));
  return (
    <>
      <div className="row">
        <h1 className="grow">Render queue</h1>
        <select aria-label="Status" onChange={(e) => set(e.target.value)}>
          <option value="">All jobs</option>
          {[
            "queued",
            "running",
            "failed",
            "completed",
            "cancelled",
            "paused",
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <button
          onClick={async () => {
            if (confirm("Cancel all visible pending jobs?"))
              for (const j of visible ?? [])
                if (["queued", "paused"].includes(j.status))
                  await action(j, "cancel");
          }}
        >
          Cancel pending
        </button>
      </div>
      {jobs.error
        ? "Unable to load queue"
        : !visible
          ? "Loading…"
          : !visible.length
            ? "No matching jobs. Render a scene from the editor."
            : visible.map((j) => {
                const c = j.config,
                  total = c.duration * c.fps,
                  speed = j.elapsed ? j.frame / j.elapsed : 0;
                return (
                  <article className="job" key={j.id}>
                    <div className="row flex-wrap">
                      <b>{c.name}</b>
                      <small>
                        {c.template} · priority {j.priority}
                      </small>
                      <div className="grow" />
                      <em>{j.status}</em>
                      {j.status === "completed" ? (
                        <NavLink to="/library">View library ↗</NavLink>
                      ) : (
                        (j.status === "queued"
                          ? ["pause", "boost", "cancel"]
                          : j.status === "paused"
                            ? ["resume", "cancel"]
                            : j.status === "running"
                              ? ["cancel"]
                              : ["retry"]
                        ).map((k) => (
                          <button key={k} onClick={() => action(j, k)}>
                            {k}
                          </button>
                        ))
                      )}
                    </div>
                    <progress value={j.frame} max={total} />
                    <code>
                      {j.frame}/{total} frames · {speed.toFixed(1)} fps ·{" "}
                      {j.elapsed.toFixed(1)}s elapsed{" "}
                      {speed > 0 && j.status === "running"
                        ? "· ~" +
                          Math.ceil((total - j.frame) / speed) +
                          "s left"
                        : ""}
                    </code>
                    <p>
                      {j.id} · {j.worker?.slice(0, 8)} {j.file}
                    </p>
                    {j.error && <strong>{j.error}</strong>}
                  </article>
                );
              })}
    </>
  );
}
function Library() {
  const items = useRead<Job[]>("content?limit=500"),
    [search, set] = useState(""),
    [selection, select] = useState<string[]>([]),
    [only, filter] = useState(false);
  return (
    <>
      <h1>Content library</h1>
      <div className="row flex-wrap">
        <input
          placeholder="Search title, seed or tag"
          onChange={(e) => set(e.target.value)}
        />
        <button aria-pressed={only} onClick={() => filter(!only)}>
          <Star />
          Favorites
        </button>
        <button disabled={!selection.length} onClick={() => pack(selection)}>
          Export pack ({selection.length})
        </button>
      </div>
      {items.error
        ? "Library unavailable"
        : !items.data
          ? "Loading…"
          : !items.data.length
            ? "Your completed renders will appear here."
            : null}
      <div className="cards">
        {items.data
          ?.filter(
            (j) =>
              (!only || j.info.favorite) &&
              JSON.stringify([j.info, j.config.name, j.config.seed])
                .toLowerCase()
                .includes(search.toLowerCase()),
          )
          .map((j) => {
            const url = base + "content/" + j.id + "/",
              c = j.config;
            return (
              <article key={j.id}>
                <video
                  controls
                  preload="none"
                  poster={url + "thumbnail"}
                  src={url + "download"}
                />
                <div className="pad">
                  <div className="row">
                    <input
                      type="checkbox"
                      aria-label="Select video"
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...selection, j.id]
                            : selection.filter((k) => k !== j.id),
                        )
                      }
                    />
                    <b className="grow">{c.name}</b>
                    <button
                      aria-pressed={j.info.favorite}
                      onClick={async () => {
                        await api("content/" + j.id, {}, "PATCH");
                        items.refetch();
                      }}
                    >
                      <Star />
                    </button>
                  </div>
                  <p>
                    {c.width}×{c.height} · {c.duration}s · {c.fps} fps ·{" "}
                    {(j.size / 1e6).toFixed(2)} MB
                    <br />
                    {c.template} · #{c.seed} ·{" "}
                    {new Date(j.created * 1000).toLocaleDateString()}
                  </p>
                  <div className="row flex-wrap">
                    <a
                      className="button primary"
                      download={j.file}
                      href={url + "download"}
                    >
                      Download
                    </a>
                    <button onClick={() => json(c)}>JSON</button>
                    <button onClick={() => pack([j.id])}>Pack</button>
                  </div>
                  <details>
                    <summary>Quality report</summary>
                    <pre>{JSON.stringify(j.report, null, 2)}</pre>
                  </details>
                </div>
              </article>
            );
          })}
      </div>
    </>
  );
}
function Preferences() {
  const s = useRead<Prefs>("settings");
  return (
    <>
      <h1>Settings</h1>
      <h2>New projects & worker pool</h2>
      {s.data && (
        <form
          className="job"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            await api(
              "settings",
              Object.fromEntries(
                Object.keys(s.data!).map((k) => [
                  k,
                  k === "audio" ? form.has(k) : Number(form.get(k)),
                ]),
              ),
              "PATCH",
            );
            s.refetch();
            notify("Defaults saved");
          }}
        >
          {Object.entries(s.data).map(([k, v]) => (
            <label key={k} className="field">
              {k}
              {typeof v === "boolean" ? (
                <input type="checkbox" name={k} defaultChecked={v} />
              ) : (
                <input name={k} type="number" defaultValue={v} />
              )}
            </label>
          ))}
          <button className="primary">Save settings</button>
        </form>
      )}
      <p>
        Local storage · storage/$STUDIO_PROFILE
        <br />
        CPU encoding · FFmpeg on PATH
      </p>
      <a href="/docs">API documentation ↗</a>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <HashRouter>
      <App />
    </HashRouter>
  </QueryClientProvider>,
);
