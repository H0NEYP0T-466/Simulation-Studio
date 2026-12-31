import review from "../../packages/review";
import { isWorkshop } from "../../packages/collection/workshop";
import { drumLayout } from "../../packages/collection/drumLayouts";
import { families, familyFor, switchDesign } from "../../packages/families";
import fieldNames from "../../packages/control-labels.json";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Scan,
  Maximize,
  Undo2,
  Redo2,
  Download,
  Save,
  Clapperboard,
  Layers,
  Settings2,
  Volume2,
  ChevronDown,
  Dices,
  Activity,
  Palette,
  SlidersHorizontal,
  Film,
  PanelLeft,
  PanelRight,
} from "lucide-react";
import { Root as Label } from "@radix-ui/react-label";
import { useNavigate } from "react-router-dom";
import {
  World,
  catalog,
  type Scene,
  type preflight,
} from "../../packages/core";
import contract from "../../packages/contract.json";
import { draw, colors } from "../../packages/draw";
import { useStudio, api, json, save, client, notify } from "./state";
import { preload } from "../../packages/flags";
import { answers, flagPool, countries, remix } from "../../packages/variation";
import { unlock, sound } from "./audio";
type Key = keyof Scene;
const controlLabels: Record<string, Partial<Record<Key, string>>> = fieldNames;
const fields: Record<
  string,
  {
    minimum?: number;
    maximum?: number;
    description?: string;
    enum?: unknown[];
    type?: string;
    maxLength?: number;
  }
> = contract.schema.properties;
export function Control({
  field: k,
  vary = false,
}: {
  field: Key;
  vary?: boolean;
}) {
  const { c, edit } = useStudio(),
    v = c[k],
    splitCups =
      c.template === "shell_game" &&
      ["Split cups", "Orbs"].includes(c.shell_style),
    p =
      k === "count"
        ? {
            ...fields[k],
            minimum:
              c.template === "rps" && c.rps_arena !== "Classic"
                ? 3
                : c.template === "fusion" && c.fusion_vessel === "Circuit"
                  ? 3
                  : c.template === "gold_star" && c.star_pattern !== "Classic"
                    ? 6
                    : splitCups
                      ? 2
                      : c.template === "thread" &&
                          (c.flag_teams || c.team_set !== "Classic")
                        ? 2
                        : c.template === "magnet_lift"
                          ? 8
                          : c.template === "paint_flood" &&
                              c.paint_mode === "Quartet"
                            ? 4
                            : c.template === "paint_flood" &&
                                c.paint_mode === "Trio"
                              ? 3
                              : fields[k].minimum,
            maximum: splitCups
              ? 6
              : c.template === "thread" &&
                  (c.flag_teams || c.team_set !== "Classic")
                ? c.team_set === "Classic"
                  ? Math.min(6, flagPool(c).length)
                  : 6
                : catalog.find((t) => t.id === c.template)!.body_limit,
          }
        : k === "rounds" && c.template === "fibonacci_light"
          ? { ...fields[k], maximum: 14 }
          : fields[k];
  const change = (val: unknown) => {
    if (
      k === "damage_rule" &&
      val !== c.damage_rule &&
      review.some(
        (row) =>
          row.template === "tile_rivals" &&
          row.settings?.damage_rule === c.damage_rule &&
          row.presentation?.name === c.name,
      )
    ) {
      edit({ damage_rule: String(val), name: "Swarm vs Solo" });
      return;
    }
    if (k === "rps_arena" && val !== "Classic") {
      edit({ rps_arena: String(val), count: Math.max(3, c.count) });
      return;
    }
    if (k === "fusion_vessel" && val === "Circuit") {
      edit({ fusion_vessel: val, count: Math.max(3, c.count) });
      return;
    }
    if (k === "star_pattern" && val !== "Classic") {
      edit({ star_pattern: String(val), count: Math.max(6, c.count) });
      return;
    }
    if (k === "shell_style" && (val === "Split cups" || val === "Orbs")) {
      edit({ shell_style: val, count: Math.min(6, Math.max(2, c.count)) });
      return;
    }
    if (k === "team_set" && val !== "Classic") {
      edit({ team_set: String(val), count: Math.max(2, Math.min(6, c.count)) });
      return;
    }
    if (k === "flag_teams" && val === true) {
      edit({ flag_teams: true, count: Math.max(2, Math.min(6, c.count)) });
      return;
    }
    if (k === "paint_mode") {
      edit({
        paint_mode: String(val),
        count: val === "Quartet" ? 4 : val === "Trio" ? 3 : 2,
      });
      return;
    }
    if (k === "seed" && typeof val === "number" && vary && val !== c.seed) {
      edit({
        ...remix(
          val,
          catalog.find((t) => t.id === c.template)!,
        ),
        seed: val,
      });
    } else edit({ [k]: val });
  };
  const labels: Partial<Record<Key, string>> =
    c.template === "tile_count" && c.count_mode === "Eyes"
      ? { tiles: "Eye pairs", rounds: "Blink rate" }
      : c.template === "mirror_home" && c.mirror_layout !== "Single"
        ? {
            count: "Final laps",
            spread: "Fan spread",
            spin: "Mirror turn rate",
          }
        : c.template === "flat_focus" && c.mirror_mode === "Bent"
          ? { count: "Final rays", spread: "Fan spread" }
          : (controlLabels[c.template] ?? controlLabels[c.goal] ?? {});
  const title =
    (c.template === "tile_rivals" &&
      c.claim_shape === "Damage race" &&
      k === "count" &&
      "Swarm size") ||
    (c.template === "rhythm" &&
      c.rhythm_task !== "Classic" &&
      k === "spread" &&
      "Difficulty") ||
    (c.template === "bead_wave" && k === "spread" && "Wave height (0.2 off)") ||
    (splitCups &&
      k === "count" &&
      (c.shell_style === "Orbs" ? "Orbs" : "Cups per row")) ||
    (k === "gate_count" &&
      (
        {
          "Spill shelves": "Shelf count",
          Baffles: "Baffle count",
          Terraces: "Tray count",
          "Spiral chute": "Extra quarter turns",
          "Peg bin": "Peg rows",
        } as Record<string, string>
      )[c.rotor_pins]) ||
    (c.template === "field_rotor" &&
      drumLayout(c.rotor_pins) &&
      (
        {
          gate_count: "Layout repeats",
          bowl_pins: "Secondary elements",
          pin_distance: "Layout radius (0 for automatic)",
        } as Partial<Record<Key, string>>
      )[k]) ||
    labels[k] ||
    p.description ||
    k[0].toUpperCase() + k.slice(1);
  const numeric = typeof v === "number";
  const step = ["width", "height"].includes(k)
    ? 2
    : p.type === "integer"
      ? 1
      : 0.01;
  return (
    <Label className="field">
      <span>{title}</span>
      {p.enum ? (
        <select
          value={String(v)}
          onChange={(e) => change(numeric ? +e.target.value : e.target.value)}
        >
          {p.enum
            .filter(
              (a) =>
                k !== "goal" ||
                a === "Continuous" ||
                a === catalog.find((t) => t.id === c.template)?.defaults.goal,
            )
            .map((a) => (
              <option key={String(a)}>{String(a)}</option>
            ))}
        </select>
      ) : k === "countries" && c.template === "thread" ? (
        <input
          key={String(v)}
          defaultValue={String(v)}
          placeholder="All countries or pk,in,au…"
          maxLength={p.maxLength}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={(e) => {
            if (e.target.value !== v)
              change(e.target.value.trim().toLowerCase());
            e.target.value = useStudio.getState().c.countries;
          }}
        />
      ) : typeof v === "boolean" ? (
        <input type="checkbox" checked={v} onChange={() => change(!v)} />
      ) : numeric ? (
        <div className="flex items-center gap-2">
          {k === "seed" ? (
            <button
              aria-label="Randomize seed"
              onClick={() =>
                change(crypto.getRandomValues(new Uint32Array(1))[0] >>> 1)
              }
            >
              <Dices />
            </button>
          ) : (
            <input
              aria-label={title + " slider"}
              type="range"
              value={v}
              min={p.minimum}
              max={p.maximum}
              step={step}
              onChange={(e) => change(+e.target.value)}
            />
          )}
          <input
            aria-label={title}
            key={v}
            type="number"
            min={p.minimum}
            max={p.maximum}
            step={step}
            defaultValue={v}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={(e) => {
              change(+e.target.value);
              e.target.value = String(useStudio.getState().c[k]);
            }}
          />
        </div>
      ) : (
        <input
          type={k === "background" ? "color" : "text"}
          maxLength={p.maxLength}
          value={v}
          onChange={(e) => change(e.target.value)}
        />
      )}
    </Label>
  );
}
export function Still({ c }: { c: Scene }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const w = new World(c);
    w.advance(
      c.goal === "Fill & burst"
        ? Math.min(c.duration * 0.58, 6)
        : Math.min(c.duration * 0.26, w.system ? 2.6 : 0.64),
    );
    let alive = true;
    preload(c)
      .then(() => {
        if (alive && ref.current) draw(ref.current, w);
      })
      .catch(() => notify("Flag preview unavailable"));
    return () => {
      alive = false;
    };
  }, [c]);
  return <canvas ref={ref} width={500} height={500} />;
}
function Monitor() {
  const c = useStudio((s) => s.c);
  const [playing, play] = useState(false),
    [speed, rate] = useState(1),
    [zoom, scale] = useState(1),
    [safe, guides] = useState(false),
    [debug, toggle] = useState(false);
  const [initialWorld] = useState(() => new World(c));
  const ref = useRef<HTMLCanvasElement>(null),
    stage = useRef<HTMLDivElement>(null),
    world = useRef(initialWorld),
    clock = useRef(0);
  const [time, display] = useState(0),
    [fps, meter] = useState(0);
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!debug || !overlayRef.current) return;
    const host = overlayRef.current;
    let gone = false,
      dispose: (() => void) | undefined;
    import("./diagnostics")
      .then((m) => m.overlay(host, () => world.current))
      .then((clean) => {
        if (gone) clean();
        else dispose = clean;
      })
      .catch(() => {
        host.textContent = "WebGL unavailable";
      });
    return () => {
      gone = true;
      dispose?.();
    };
  }, [debug]);
  function seek(t: number) {
    if (t < world.current.time || world.current.c !== c)
      world.current = new World(c);
    clock.current = t;
    world.current.advance(t);
    draw(ref.current!, world.current);
    display(t);
  }
  function start() {
    unlock();
    if (!playing && (time === 0 || time >= c.duration))
      sound(c, world.current.events[0]);
    if (time >= c.duration) seek(0);
    play((v) => !v);
  }
  useEffect(() => {
    seek(0);
    let alive = true;
    if (c.template === "flag")
      preload(c)
        .then(() => {
          if (alive) seek(clock.current);
        })
        .catch(() =>
          notify("Flag artwork unavailable. Check the local installation."),
        );
    return () => {
      alive = false;
    };
  }, [c]);
  useEffect(() => {
    let handle = 0,
      last = performance.now(),
      since = last,
      frames = 0;
    function run(now: number) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const w = world.current,
        prev = w.events.length;
      seek(Math.min(c.duration, clock.current + dt * speed));
      if (w.events.length > prev) {
        if (c.template === "rhythm" && c.rhythm_task !== "Classic") {
          // A slow display frame may span several scheduled notes.
          const first = w.events[prev].time;
          for (const e of w.events.slice(prev))
            sound(c, e, (e.time - first) / speed);
        } else sound(c, w.events.at(-1)!);
      }
      frames++;
      if (now - since > 500) {
        meter(Math.round((frames * 1000) / (now - since)));
        since = now;
        frames = 0;
      }
      if (clock.current >= c.duration) play(false);
      else handle = requestAnimationFrame(run);
    }
    if (playing) handle = requestAnimationFrame(run);
    return () => cancelAnimationFrame(handle);
  }, [playing, c, speed]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.target as HTMLElement).closest("input,select,textarea,button"))
        return;
      if (e.code === "Space") {
        e.preventDefault();
        start();
      }
      if (e.ctrlKey && e.key === "z") {
        e.preventDefault();
        useStudio.getState().undo(e.shiftKey);
      }
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        void save();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <section className="monitor">
      <div className="tools">
        <span className="status">
          <i />
          Preview
        </span>
        <small>
          {c.width} × {c.height}
        </small>
        <div className="grow" />
        <select
          aria-label="Preview zoom"
          value={zoom}
          onChange={(e) => scale(+e.target.value)}
        >
          <option value={1}>Fit</option>
          <option value={0.75}>75%</option>
          <option value={1.5}>150%</option>
        </select>
        <button
          title="Safe area"
          aria-pressed={safe}
          onClick={() => guides(!safe)}
        >
          <Scan />
        </button>
        <button
          title="Diagnostics"
          aria-pressed={debug}
          onClick={() => toggle(!debug)}
        >
          <Activity />
        </button>
        <button
          title="Fullscreen"
          onClick={() => stage.current?.requestFullscreen()}
        >
          <Maximize />
        </button>
      </div>
      <div className="stage" ref={stage}>
        <div
          style={{
            aspectRatio: c.width / c.height,
            transform: "scale(" + zoom + ")",
            width: "min(92cqw, " + (94 * c.width) / c.height + "cqh)",
          }}
        >
          <canvas ref={ref} width={c.width} height={c.height} />
          {safe && <div className="guide" />}
          {debug && <div className="overlay" ref={overlayRef} />}
          {debug && (
            <code>
              {world.current.tick} ticks · {world.current.events.length} events
            </code>
          )}
        </div>
      </div>
      <div className="tools transport">
        <button title="Restart" onClick={() => seek(0)}>
          <RotateCcw />
        </button>
        <button
          className="primary"
          title={playing ? "Pause" : "Play"}
          onClick={start}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          title="Step"
          onClick={() => {
            play(false);
            seek(Math.min(c.duration, clock.current + 1 / c.fps));
          }}
        >
          <StepForward />
        </button>
        <select
          aria-label="Speed"
          value={speed}
          onChange={(e) => rate(+e.target.value)}
        >
          {[0.25, 0.5, 1, 2].map((x) => (
            <option key={x} value={x}>
              {x}×
            </option>
          ))}
        </select>
        <div className="grow" />
        <code>
          {time.toFixed(2)} / {c.duration}s
        </code>
        <small>
          F {Math.floor(time * c.fps)} · {fps} fps
        </small>
      </div>
      <div className="track">
        <div className="flex justify-between">
          {Array.from({ length: 6 }, (_, i) => (
            <small key={i}>{+((i * c.duration) / 5).toFixed(1)}s</small>
          ))}
        </div>
        <div>
          {world.current.events.slice(-500).map((e, i) => (
            <b
              key={i}
              title={e.kind}
              style={{
                left: (e.time / c.duration) * 100 + "%",
                background: e.kind === "impact" ? "#8474db" : "#6be7bd",
              }}
            />
          ))}
          <input
            aria-label="Seek"
            type="range"
            value={time}
            max={c.duration}
            step={1 / c.fps}
            onChange={(e) => seek(+e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}
function FlagPool() {
  const { c, edit } = useStudio();
  const [search, setSearch] = useState("");
  const selected = c.countries
    .toLowerCase()
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const members = countries.filter((row) =>
    (row.name + " " + row.code)
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const choose = (code: string) => {
    const next = selected.includes(code)
      ? selected.filter((k) => k !== code)
      : [...selected, code];
    edit({
      countries: next.join(","),
      difficulty: "All",
      region: "World",
      rounds: Math.min(c.rounds, next.length || countries.length),
    });
  };
  return (
    <>
      <Control field="region" />
      <Control field="difficulty" />
      <Control field="reveal" />
      <Control field="distinct_flags" />
      <details className="country-picker">
        <summary>{flagPool(c).length} flags in pool</summary>
        <input
          type="search"
          aria-label="Find country"
          placeholder="Search country or code"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <small>
          Picking countries resets region and difficulty. Increase cycles after
          building a small pool.
        </small>
        <div className="country-list">
          {members.map((row) => (
            <label key={row.code}>
              <input
                type="checkbox"
                checked={selected.includes(row.code)}
                onChange={() => choose(row.code)}
              />
              {row.name}
            </label>
          ))}
        </div>
        <button
          disabled={!selected.length}
          onClick={() => edit({ countries: "" })}
        >
          Clear selection ({selected.length})
        </button>
      </details>
    </>
  );
}
function EndingCheck({ c }: { c: Scene }) {
  const [result, setResult] = useState<{ scene: Scene; message: string }>();
  const [pending, setPending] = useState(false);
  async function inspect() {
    setPending(true);
    try {
      const {
        chamber,
        warnings,
        result: ending,
      } = await api<ReturnType<typeof preflight>>("simulations/preflight", c);
      if (c.goal === "Finish") {
        setResult({
          scene: c,
          message:
            [
              ending?.success
                ? ending.label + " · " + ending.at.toFixed(2) + "s"
                : "",
              ...warnings,
            ]
              .filter(Boolean)
              .join(" · ") || "No result. Rebuild the renderer.",
        });
        return;
      }
      if (!chamber)
        throw Error("Rebuild and restart the renderer to check this goal.");
      const { burstAt, splits } = chamber;
      setResult({
        scene: c,
        message: [
          burstAt === null
            ? ""
            : `Burst at ${burstAt.toFixed(2)}s · ${splits} splits`,
          ...warnings,
        ]
          .filter(Boolean)
          .join(" · "),
      });
    } catch (error) {
      notify(String(error));
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="ending-check">
      <button onClick={inspect} disabled={pending}>
        {pending ? "Simulating…" : "Check ending"}
      </button>
      <div aria-live="polite">
        {result?.scene === c
          ? result.message
          : c.goal === "Finish"
            ? "Simulate the outcome before rendering."
            : "Check when the chamber breaks before rendering."}
      </div>
    </div>
  );
}
export function Editor() {
  const { c, edit, past, future, undo, dirty, open } = useStudio(),
    nav = useNavigate(),
    [left, L] = useState(true),
    [vary, auto] = useState(true),
    [right, R] = useState(true);
  const t = catalog.find((t) => t.id === c.template)!;
  const family = familyFor(c.template);
  const cards = answers(c);
  const bodyLayer = useMemo(() => !new World(c).system?.hideBodies, [c]);
  const usesRadius =
    bodyLayer ||
    (c.template === "tile_rivals" && c.claim_shape === "Damage race") ||
    (c.template === "sprint" && c.sprint_style !== "Classic") ||
    (c.template === "multiplier" && c.gate_route !== "Classic") ||
    (c.template === "blink" && c.blink_face !== "Classic");
  const groups: [string, typeof Film, Key[]][] = [
    [
      bodyLayer ? "Physics" : "Animation",
      SlidersHorizontal,
      [
        ...(t.parameters as Key[]).filter(
          (k) =>
            (k !== "count" ||
              c.template !== "alignment" ||
              c.alignment_mode !== "Ports") &&
            (k !== "count" || c.template !== "tide" || c.storm_crossing) &&
            (k !== "inscription" ||
              c.template !== "combination" ||
              c.pixel_reveal) &&
            (!["bridge_row", "bridge_position"].includes(k) ||
              ["Drop", "Reverse drop", "Vertical", "Vertical gate"].includes(
                c.chain_mode,
              )) &&
            (c.template === "square_escape"
              ? (!["arms", "pin_distance"].includes(k) ||
                  c.drain_layout === "Pin ring") &&
                (k !== "arena_turn" ||
                  ["Pin ring", "Spiral"].includes(c.drain_layout)) &&
                (k !== "peg_radius" ||
                  ["Pin ring", "Staggered", "Spiral", "Side pockets"].includes(
                    c.drain_layout,
                  ))
              : k !== "arena_turn" ||
                (c.template === "heart_echo"
                  ? !c.plug_charge &&
                    [
                      "Ellipse",
                      "Polygon",
                      "Petals",
                      "Ripple",
                      "Sunburst",
                      "Crystal pair",
                      "Pinwheel",
                      "Solar system",
                    ].includes(c.contour_shape)
                  : c.arena_sides >= 3)) &&
            (![
              "feed_pattern",
              "bumper_count",
              "min_rank",
              "max_rank",
              "tilt_force",
            ].includes(k) ||
              c.fusion_vessel === "Beaker") &&
            (!["circuit_path", "circuit_teams", "team_margin"].includes(k) ||
              c.fusion_vessel === "Circuit") &&
            (c.template !== "fusion" ||
              c.fusion_vessel !== "Circuit" ||
              !["bounce", "gravity"].includes(k)) &&
            (c.template !== "bead_wave" ||
              !["arms", "spread"].includes(k) ||
              !["Classic", "Cyclone", "Reunion"].includes(c.bead_layout)) &&
            (c.template !== "landscape" ||
              c.scene_subject !== "Classic" ||
              !["ink_style", "radius"].includes(k)) &&
            (k !== "spread" ||
              c.template !== "rhythm" ||
              [
                "Classic",
                "Pitch",
                "Softest",
                "Echo",
                "Bend",
                "Freeze",
                "Bells",
              ].includes(c.rhythm_task)) &&
            (c.rotor_pins !== "Twin vent" ||
              !["arena_sides", "arena_turn"].includes(k)) &&
            (k !== "split_speed" || c.rotor_pins === "Speed filter") &&
            (c.template !== "tile_rivals" ||
              (c.claim_shape === "Damage race"
                ? k !== "tiles"
                : ![
                    "damage_rule",
                    "swarm_damage",
                    "first_hp",
                    "second_hp",
                    "third_hp",
                  ].includes(k))) &&
            (c.template !== "sprint" ||
              (c.sprint_style === "Classic"
                ? !["sprint_boosts", "sprint_hazards"].includes(k)
                : k !== "count")) &&
            (c.template !== "blink" ||
              (!c.feather_sneeze &&
                (c.blink_face !== "Classic" ||
                  !["blink_pattern", "blink_beats"].includes(k))) ||
              !["blink_face", "blink_pattern", "blink_beats"].includes(k)) &&
            (c.template !== "multiplier" ||
              (c.gate_route === "Classic"
                ? !["gate_factors", "gate_reverse", "gate_turns"].includes(k)
                : !["count", "rows", "gravity"].includes(k) &&
                  (k !== "gate_turns" || c.gate_route !== "Ramps"))) &&
            (k !== "lone_team" || c.rps_arena !== "Classic") &&
            (k !== "attention_size" ||
              !["Classic", "Tunnel", "Peripheral"].includes(c.memory_mode)) &&
            (c.template !== "memory" ||
              k !== "tiles" ||
              c.memory_mode === "Classic") &&
            (c.template !== "rhythm" ||
              (c.rhythm_task === "Classic"
                ? k !== "rounds"
                : !["count", "beat_shape", "speed", "radius"].includes(k))) &&
            (k !== "merge_ladder" || c.fusion_vessel === "Beaker") &&
            (k !== "merge_goal" ||
              (c.fusion_vessel === "Beaker" && c.merge_ladder !== "Numbers")) &&
            (k !== "star_swaps" || c.star_pattern !== "Classic") &&
            (k !== "rounds" ||
              c.template !== "gold_star" ||
              c.star_pattern === "Classic" ||
              !c.star_swaps) &&
            (k !== "star_lanes" || c.star_pattern !== "Classic") &&
            (k !== "shuffle_pattern" || c.shell_style === "Split cups") &&
            (c.template !== "heart_echo" ||
              ((k !== "contour_shape" || !c.plug_charge) &&
                (k !== "arms" ||
                  (!c.plug_charge &&
                    [
                      "Bloom",
                      "Polygon",
                      "Petals",
                      "Ripple",
                      "Sunburst",
                      "Crystal pair",
                      "Pinwheel",
                      "Solar system",
                    ].includes(c.contour_shape))) &&
                (k !== "layer_count" ||
                  (!c.plug_charge && c.contour_shape !== "Classic")) &&
                (k !== "rings" ||
                  c.plug_charge ||
                  c.contour_shape === "Classic"))) &&
            (k !== "flag_teams" || c.team_set === "Classic") &&
            (k !== "countries" ||
              c.template !== "thread" ||
              (c.flag_teams && c.team_set === "Classic")) &&
            (k !== "count" || c.template !== "fibonacci_light") &&
            (k !== "pin_distance" ||
              c.template === "square_escape" ||
              c.rotor_pins.startsWith("Wake ") ||
              isWorkshop(c.rotor_pins) ||
              [
                "Bowl pins",
                "Spike gears",
                "Breach",
                "Armor",
                "Dipole shield",
                "Keys",
                "Shutters",
                "Satellites",
              ].includes(c.rotor_pins)) &&
            (k !== "rings" || c.template !== "gasket" || !c.cut_levels) &&
            (k !== "bowl_pins" ||
              c.rotor_pins === "Laser fan" ||
              [
                "Bowl pins",
                "Orbit bumpers",
                "Peg racks",
                "Bowling",
                "Armor",
                "Shutters",
                "Beam",
                "Bricks",
              ].includes(c.rotor_pins)) &&
            (k !== "gate_count" ||
              (c.template === "square_escape" &&
                c.drain_layout === "Staggered") ||
              [
                "Checkpoint pins",
                "Rooms",
                "Lanes",
                "Spill shelves",
                "Baffles",
                "Terraces",
                "Spiral chute",
                "Peg bin",
              ].includes(c.rotor_pins) ||
              (drumLayout(c.rotor_pins) &&
                ![
                  "Duet",
                  "Jet fans",
                  "Press jaws",
                  "Beam",
                  "Dipole shield",
                ].includes(c.rotor_pins))) &&
            (k !== "ring_gaps" ||
              c.template !== "field_rotor" ||
              ["Vented pins", "Twin vent"].includes(c.rotor_pins)) &&
            (k !== "growing_hub" ||
              (c.rotor_pins === "Tier pins" && c.field_mode === "Halo")) &&
            (k !== "center_dots" || c.odd_mode === "Subtle") &&
            (k !== "pair_style" || c.rotor_pins === "Pair pins") &&
            (k !== "layered_shells" || c.rotor_pins === "Shell pins") &&
            (k !== "reversible_pairs" ||
              ["Pair pins", "Mercury pins"].includes(c.rotor_pins)) &&
            (c.template !== "tower_lights" ||
              [
                "goal",
                "light_scene",
                ...(c.light_scene === "Neon"
                  ? ["arms", "inscription", "speed"]
                  : c.light_scene === "Midnight"
                    ? ["count", "rounds", "radius"]
                    : ["count", "tiles", "tower_symbol", "speed"]),
              ].includes(k)) &&
            ((k !== "pink_speed" && k !== "path_ratio") ||
              c.chain_mode === "Shortcut") &&
            (k !== "petals" || (c.radial_clock && !c.ribbon_loop)) &&
            (k !== "spread" ||
              c.template !== "boot_garden" ||
              c.drifting_seed) &&
            (k !== "rounds" || c.template !== "strands" || c.ribbon_loop) &&
            (k !== "arms" ||
              c.template !== "orbit_race" ||
              c.race_track !== "Diamond") &&
            (k !== "rows" ||
              c.template !== "odd" ||
              c.ring_rows ||
              ["Arrows", "Swing", "Penguins"].includes(c.odd_mode)) &&
            (k !== "tiles" ||
              c.template !== "odd" ||
              c.odd_mode === "Original") &&
            (k !== "tile_layout" ||
              (c.count_mode === "Compare" && !c.equal_groups)) &&
            (k !== "tiles" ||
              c.template !== "cherry_fuse" ||
              c.fuse_shape !== "Moon") &&
            (k !== "bend" ||
              ["Mill twins", "Shears", "Swing blades"].includes(c.rotor_pins) ||
              c.paddle !== "Straight" ||
              !t.parameters.includes("paddle") ||
              c.template === "blade_bloom") &&
            (k !== "transit_goal" || c.focus_mode === "Transit") &&
            (k !== "strike_goal" || c.prism_exit === "Roof"),
        ),
        ...(usesRadius ? ["radius" as const] : []),
      ],
    ],
    [
      "Appearance",
      Palette,
      [
        "palette",
        "background",
        ...(bodyLayer ? (["trails", "glow"] as const) : []),
        "sparks",
        "zoom",
        "hud",
        "caption",
      ],
    ],
    [
      "Sound",
      Volume2,
      ["audio", ...(c.audio ? (["volume", "pitch"] as Key[]) : [])],
    ],
    [
      "Output",
      Film,
      ["width", "height", "fps", "duration", "quality", "format"],
    ],
  ];
  async function render() {
    await api("render/jobs", c);
    client.invalidateQueries();
    nav("/queue");
  }
  return (
    <div className="editor">
      <div className="tools top">
        <button title="Scene panel" onClick={() => L(!left)}>
          <PanelLeft />
        </button>
        <input
          aria-label="Project name"
          value={c.name}
          maxLength={64}
          onChange={(e) => edit({ name: e.target.value })}
        />
        <small>{dirty ? "Local draft" : "Saved"}</small>
        <div className="grow" />
        <button disabled={!past.length} title="Undo" onClick={() => undo()}>
          <Undo2 />
        </button>
        <button
          disabled={!future.length}
          title="Redo"
          onClick={() => undo(true)}
        >
          <Redo2 />
        </button>
        <button title="Export JSON" onClick={() => json(c)}>
          <Download />
        </button>
        <button onClick={save}>
          <Save />
          Save
        </button>
        <button className="primary" onClick={render}>
          <Clapperboard />
          Render
        </button>
        <button title="Inspector" onClick={() => R(!right)}>
          <PanelRight />
        </button>
      </div>
      <div className="workspace">
        {left && (
          <aside>
            <h3>
              <Layers />
              Scene
            </h3>
            <div className="pad">
              <Still c={c} />
              <select
                aria-label="Template"
                value={family.id}
                onChange={(e) =>
                  open(
                    families.find((t) => t.id === e.target.value)!.variants[0]
                      .defaults,
                  )
                }
              >
                {[...new Set(catalog.map((x) => x.category))]
                  .sort()
                  .map((category) => (
                    <optgroup key={category} label={category}>
                      {families
                        .filter((x) => x.category === category)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
              </select>
              {family.variants.length > 1 && (
                <label className="block mt-2">
                  {family.label}
                  <select
                    aria-label={family.label}
                    value={c.template}
                    onChange={(e) => edit(switchDesign(c, e.target.value))}
                  >
                    {family.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <p>
                {t.defaults.goal === "Fill & burst" && c.goal === "Continuous"
                  ? "Continuous motion. Choose Fill & burst under Physics to add a collision-driven ending."
                  : c.goal === "Finish"
                    ? t.objective
                    : t.description}
              </p>
              <h4>Layers</h4>
              <button onClick={() => edit({ hud: !c.hud })}>
                {c.hud ? "●" : "○"} Score & timer
              </button>
              {bodyLayer && (
                <>
                  <div className="row">
                    <i />
                    {c.goal === "Fill & burst"
                      ? "Up to " + c.count + " marbles"
                      : c.count + " bodies"}
                  </div>
                  <button onClick={() => edit({ trails: !c.trails })}>
                    {c.trails ? "●" : "○"} Motion trails
                  </button>
                </>
              )}
              <div className="row">
                <span
                  style={{
                    background: c.background,
                    width: 14,
                    height: 14,
                    border: "1px solid gray",
                  }}
                />
                Backdrop
              </div>
              <h4>Color presets</h4>
              {Object.entries(colors).map(([name, list]) => (
                <button
                  className="swatch"
                  key={name}
                  aria-pressed={c.palette === name}
                  onClick={() => edit({ palette: name })}
                >
                  {name}
                  <div className="grow" />
                  {list.map((v) => (
                    <i key={v} style={{ background: v }} />
                  ))}
                </button>
              ))}
            </div>
          </aside>
        )}
        <Monitor />
        {right && (
          <aside className="right">
            <h3>
              <Settings2 />
              Inspector
            </h3>
            <div className="pad">
              <div className="flex gap-1">
                {[
                  [1080, 1920, "9:16"],
                  [1920, 1080, "16:9"],
                  [1080, 1080, "1:1"],
                  [1080, 1350, "4:5"],
                ].map(([a, b, n]) => (
                  <button
                    className="grow"
                    key={n}
                    aria-pressed={c.width / c.height === +a / +b}
                    onClick={() => edit({ width: +a, height: +b })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <details open>
              <summary>
                <Dices />
                Variation
                <ChevronDown className="ml-auto" />
              </summary>
              <div className="pad">
                <Control field="variation" />
                <Control
                  field="seed"
                  vary={vary && c.variation === "Dynamic"}
                />
                {c.variation === "Dynamic" && (
                  <>
                    {!!t.axes.length && (
                      <label className="field">
                        Vary settings with seed
                        <input
                          type="checkbox"
                          checked={vary}
                          onChange={(e) => auto(e.target.checked)}
                        />
                      </label>
                    )}
                    {c.template === "flag" && <FlagPool />}
                    {!!cards.length && (
                      <div className="answer-list" aria-live="polite">
                        <small>Round order</small>
                        <div>{cards.join(" · ")}</div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </details>
            {groups.map(([title, Icon, keys]) => (
              <details open key={title}>
                <summary>
                  <Icon />
                  {title}
                  <ChevronDown className="ml-auto" />
                </summary>
                <div className="pad">
                  {[...new Set(keys)].map((k) => (
                    <Control key={k} field={k} />
                  ))}
                  {(title === "Physics" || title === "Animation") &&
                    c.goal !== "Continuous" && <EndingCheck c={c} />}
                </div>
              </details>
            ))}
          </aside>
        )}
      </div>
    </div>
  );
}
