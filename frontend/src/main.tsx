import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  NavLink,
  useNavigate,
} from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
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
import { Editor, Still } from "./editor";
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
            Templates: catalog.length,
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
function Gallery({ compact = false }: { compact?: boolean } = {}) {
  const [search, set] = useState(""),
    [fav, mark] = useState<string[]>(
      JSON.parse(localStorage.favorites || "[]"),
    ),
    [only, filter] = useState(false);
  const prefs = useRead<Prefs>("settings"),
    nav = useNavigate(),
    open = useStudio((s) => s.open);
  return (
    <>
      {!compact && (
        <>
          <h1>Templates</h1>
          <div className="row">
            <input
              placeholder="Search name or category"
              onChange={(e) => set(e.target.value)}
            />
            <button aria-pressed={only} onClick={() => filter(!only)}>
              <Star />
              Favorites
            </button>
          </div>
        </>
      )}
      <div className="cards">
        {catalog
          .filter(
            (t) =>
              (t.name + t.category)
                .toLowerCase()
                .includes(search.toLowerCase()) &&
              (!only || fav.includes(t.id)),
          )
          .map((t) => (
            <article key={t.id}>
              <Still c={t.defaults} />
              <div className="pad">
                <small>
                  {t.category} · v{t.defaults.version}
                </small>
                <h2>{t.name}</h2>
                {!compact && (
                  <>
                    <p>{t.description}</p>
                    <p>
                      {t.parameters.join(" · ")}
                      <br />
                      {t.defaults.duration}s · All ratios · {t.defaults.count}{" "}
                      bodies
                    </p>
                  </>
                )}
                <div className="row">
                  <button
                    className="primary grow"
                    onClick={() => {
                      const { workers, ...rest } = prefs.data ?? {};
                      open({ ...t.defaults, ...rest });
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
  const [items, set] = useState<Scene[]>([]),
    nav = useNavigate(),
    [checked, check] = useState(0);
  const { register, handleSubmit } = useForm({
    defaultValues: {
      templates: [catalog[0].id],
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
      <form
        onChange={() => {
          set([]);
          check(0);
        }}
        onSubmit={handleSubmit(async (v) => {
          const { min, max, duration, exclude, ...params } = v;
          set(
            await api("simulations/generate", {
              ...params,
              exclude: exclude.split(",").filter(Boolean).map(Number),
              ranges: { count: [min, max] },
              overrides: { duration },
            }),
          );
        })}
      >
        <div className="row flex-wrap">
          {catalog.map((t) => (
            <label key={t.id}>
              <input type="checkbox" value={t.id} {...register("templates")} />
              {t.name}
            </label>
          ))}
        </div>
        <div className="row flex-wrap">
          {(["count", "seed", "min", "max", "duration"] as const).map(
            (k, i) => (
              <label key={k}>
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
          <button className="primary">Generate</button>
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
              onClick={async () => {
                let n = 0;
                for (const c of items) {
                  await api("simulations/preflight", c);
                  check(++n);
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
          <div className="cards">
            {items.slice(0, 10).map((c) => (
              <article key={c.seed}>
                <Still c={c} />
                <div className="pad">
                  {c.name} · {c.count} bodies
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
