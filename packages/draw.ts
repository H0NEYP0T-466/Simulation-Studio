import { drawWake } from "./collection/wakes";
import {
  lightColor,
  shellColors,
  pairColors,
  densityColors,
  evolutionColors,
  growthColors,
  inkColors,
} from "./collection/rotorFixtures";
import { bloomColors } from "./collection/transport";
import { prismColors } from "./collection/conics";
import { prism } from "./collection/sifters";
import { melon } from "./collection/courses";
import type { Marble } from "./collection/system";
import { World, tau, catalog } from "./core";
export const colors: Record<string, string[]> = {
  Aurora: ["#60fcea", "#6db0ff", "#b389ff", "#ff81cf", "#fff7a6"],
  Solar: ["#fff6bb", "#ffb242", "#ff6953", "#f64281"],
  Sorbet: ["#ffc1db", "#fff3ae", "#a8ffcb", "#acf0ff"],
  Chrome: ["#fafaff", "#9ca4cf", "#bcdcff"],
};
export function draw(canvas: HTMLCanvasElement, w: World) {
  const g = canvas.getContext("2d")!,
    { width: W, height: H } = canvas,
    c = w.c,
    s = Math.min(W, H) / 720,
    P =
      c.template === "paint_flood" && c.palette === "Chrome"
        ? c.paint_mode === "Quartet"
          ? ["#41dbff", "#ff4c65", "#9bff6c", "#ffcd48"]
          : ["#41dbff", "#9ca4cf", "#ff4c65"]
        : colors[c.palette];
  g.save();
  g.fillStyle = c.background;
  g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2);
  g.scale(s, s);
  const haze = g.createRadialGradient(0, 0, 0, 0, 0, 530);
  haze.addColorStop(0, P[1] + "23");
  haze.addColorStop(1, P[1] + "00");
  g.fillStyle = haze;
  g.fillRect(-530, -530, 1060, 1060);
  g.save();
  const zoom =
    c.zoom * (c.template === "hydro_loop" ? (H > W * 1.5 ? 0.87 : 0.76) : 1);
  g.scale(zoom, zoom);
  const fan = c.template === "pendulum" && c.falling_fan;
  if (fan) {
    const scale = H / W > 1.5 ? 1.16 : 1;
    g.scale(scale, scale);
    g.translate(0, -30);
  }
  g.lineCap = "round";
  function circle(x: number, y: number, r: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
  }
  function arc(
    r: number,
    start: number,
    end: number,
    color: string,
    size: number,
  ) {
    g.strokeStyle = color;
    g.lineWidth = size;
    g.beginPath();
    g.arc(0, 0, r, start, end);
    g.stroke();
  }
  function ring(r: number, a: number, h: number, i: number) {
    arc(r, 0, tau, "#ffffff14", 1);
    const col = P[i % P.length];
    g.shadowColor = col;
    g.shadowBlur = c.glow ? 14 * s : 0;
    arc(r, a + h, a + tau - h, col, 6);
    g.shadowBlur = 0;
    for (const j of [-1, 1])
      circle(r * Math.cos(a + j * h), r * Math.sin(a + j * h), 5, "white");
  }
  let label = "SCORE  " + String(w.score).padStart(3, "0");
  if (w.system) {
    w.system.paint(g, P);
    label = w.system.label || c.name;
  } else if (c.template === "territory") {
    const cell = 600 / c.tiles;
    w.grid.forEach((v, i) => {
      g.fillStyle = P[v * 2] + "56";
      g.fillRect(
        (i % c.tiles) * cell - 299,
        Math.floor(i / c.tiles) * cell - 299,
        cell - 2,
        cell - 2,
      );
    });
    label = w.score + "   VS   " + (w.grid.length - w.score);
  } else if (c.template === "peg_race") {
    g.fillStyle = P[0] + "99";
    g.fillRect(-305, -312, 3, 600);
    g.fillRect(302, -312, 3, 600);
    for (let i = 0; i < 40; i++)
      g.fillRect(i * 15 - 300, 282 + (i % 2) * 12, 15, 12);
    for (const pin of w.pegs) {
      circle(pin.x, pin.y, 10, "#c6d2e466");
      circle(
        pin.x,
        pin.y,
        5,
        c.rows > 10
          ? P[Math.round(((pin.y + 210) * (c.rows - 1)) / 420) % P.length]
          : "#e2f3ff",
      );
    }
    label = w.winner === undefined ? "RACING" : "FIRST   #" + (w.winner + 1);
  } else if (c.template === "pendulum") {
    for (const b of w.bodies) {
      g.strokeStyle = fan ? "#6576a666" : P[b.id % P.length] + "60";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, -255);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    circle(0, -255, fan ? 14 : 10, "white");
    label = c.count + "   VOICES";
  } else if (c.template === "vortex") {
    for (let j = 0; j < 6; j++) arc(34 + 48 * j, 0, tau, "#ffffff13", 1);
    for (let j = 0; j < 3; j++)
      arc(
        25 + 3 * Math.sin(w.time * 6),
        w.angle + (j * tau) / 3,
        w.angle + ((j + 0.8) * tau) / 3,
        P[j],
        4,
      );
    circle(0, 0, 17, "#ffffff");
    label = "ABSORBED  " + w.score;
  } else {
    for (let j = 0; j < 120; j++)
      arc(
        325,
        (j * tau) / 120,
        (j * tau) / 120 + 0.004,
        "#ffffff38",
        j % 10 ? 2 : 6,
      );
    if (w.result) arc(292, 0, tau, P[0], 5);
    else ring(292, w.angle, w.hole, 0);
  }
  if (w.finite && c.template === "escape_circle")
    label = w.score + " / " + c.count + " ESCAPED";
  if (!w.system?.hideBodies)
    for (const b of w.bodies as Marble[]) {
      if (b.hidden) continue;
      if (c.template === "field_rotor" && c.wake_style !== "Classic") {
        drawWake(g, b, c, P, w.time);
        continue;
      }
      if (
        c.template === "field_rotor" &&
        (c.rotor_pins === "Center rift" ||
          c.rotor_pins === "Territories" ||
          c.rotor_pins === "Mirror sectors")
      ) {
        circle(
          b.x,
          b.y,
          b.size ?? c.radius,
          "hsl(" + (b.tint ?? 0) * 360 + " 85% 63%)",
        );
        continue;
      }
      if (fan) {
        const hue = 480 - (215 * b.id) / Math.max(1, c.count - 1);
        const r = Math.min(c.radius, 202 / Math.max(1, c.count - 1));
        const shine = g.createRadialGradient(
          b.x - r * 0.35,
          b.y - r * 0.45,
          0,
          b.x,
          b.y,
          r,
        );
        shine.addColorStop(0, "white");
        shine.addColorStop(0.32, "hsl(" + hue + " 95% 60%)");
        shine.addColorStop(1, "hsl(" + hue + " 95% 24%)");
        g.fillStyle = shine;
        g.beginPath();
        g.arc(b.x, b.y, r, 0, tau);
        g.fill();
        continue;
      }
      const color =
          c.template === "field_rotor" && c.rotor_pins === "Charge pins"
            ? [
                "#46218f",
                "#8836be",
                "#ea65c8",
                "#68e7ff",
                "#ccfbff",
                "#fffdf5",
              ][Math.floor((b.tint ?? 0) * 5.99)]
            : c.template === "field_rotor" && c.rotor_pins === "Heat cycle pins"
              ? "hsl(" +
                ((b.tint ?? 0) < 0.16 ? 220 : 8 + 48 * (b.tint ?? 0)) +
                " 87% 58%)"
              : c.template === "field_rotor" && c.rotor_pins === "Dipole pins"
                ? b.tint
                  ? "#ff4876"
                  : "#26d7ed"
                : c.template === "field_rotor" && c.rotor_pins === "Tree core"
                  ? ["#2cbbe8", "#34dabe", "#e85cb4", "#ffbe48"][
                      Math.min(3, Math.floor((b.level ?? 0) / 2))
                    ]
                  : c.template === "field_rotor" &&
                      c.rotor_pins === "Pollination pins"
                    ? ["#ff4b62", "#29c9e7", "#b583f5"][b.tint ?? 0]
                    : c.template === "field_rotor" &&
                        c.rotor_pins === "Implosion core"
                      ? ["#b45bf6", "#ec62bf", "#ffbd3d", "#fff1ac", "#f7ffff"][
                          Math.min(4, Math.floor((b.level ?? 0) / 2))
                        ]
                      : c.template === "field_rotor" &&
                          c.rotor_pins === "Giant core"
                        ? P[(b.id + c.seed) % P.length]
                        : c.template === "field_rotor" &&
                            c.rotor_pins === "Molten pins"
                          ? "hsl(" +
                            (13 + 32 * (b.tint ?? 0)) +
                            " 100% " +
                            (37 + 31 * (b.tint ?? 0)) +
                            "%)"
                          : c.template === "field_rotor" &&
                              c.rotor_pins === "Lattice pins"
                            ? ["#fa557b", "#ba77ed", "#ed5781", "#7c70ff"][
                                b.id % 4
                              ]
                            : c.template === "field_rotor" &&
                                c.rotor_pins === "Droplet pins"
                              ? [
                                  "#16bfff",
                                  "#ff3268",
                                  "#a767ef",
                                  "#ffb723",
                                  "#17da93",
                                ][b.tint ?? 0]
                              : c.template === "field_rotor" &&
                                  c.rotor_pins === "Tier pins"
                                ? ["#269ee3", "#ff5273", "#ffd32b"][b.tint ?? 0]
                                : c.template === "field_rotor" &&
                                    c.rotor_pins === "Cluster pins"
                                  ? [
                                      "#9aea30",
                                      "#ffa924",
                                      "#f54599",
                                      "#1cdaee",
                                    ][b.tint ?? 0]
                                  : c.template === "field_rotor" &&
                                      (c.rotor_pins === "Light pins" ||
                                        c.rotor_pins === "Compound pins")
                                    ? lightColor(b.tint ?? 0)
                                    : c.template === "ring_points" &&
                                        c.gold_duel
                                      ? b.id === 0
                                        ? "#ffc638"
                                        : "#33dcff"
                                      : c.template === "ring_points" &&
                                          c.count === 2 &&
                                          c.ring_value === "Triple"
                                        ? b.id === 0
                                          ? "#38dfff"
                                          : "#ff375b"
                                        : c.template === "field_rotor" &&
                                            c.rotor_pins === "Shell pins"
                                          ? shellColors[b.tint ?? 0]
                                          : c.template === "field_rotor" &&
                                              (c.rotor_pins === "Pair pins" ||
                                                c.rotor_pins === "Mercury pins")
                                            ? (c.rotor_pins === "Mercury pins"
                                                ? [
                                                    "#dce6eb",
                                                    "#90d9f8",
                                                    "#ebfaff",
                                                    "#a9cfe1",
                                                    "#ffffff",
                                                  ]
                                                : c.reversible_pairs
                                                  ? [
                                                      "#22c8ee",
                                                      "#16ce9d",
                                                      "#ffad23",
                                                      "#ff487a",
                                                      "#fff191",
                                                    ]
                                                  : pairColors)[b.tint ?? 0]
                                            : c.template === "field_rotor" &&
                                                c.rotor_pins === "Thermal pins"
                                              ? [
                                                  "#36ceff",
                                                  "#f3496d",
                                                  "#ffa735",
                                                ][b.tint ?? 1]
                                              : c.template === "field_rotor" &&
                                                  (c.rotor_pins ===
                                                    "Density pins" ||
                                                    c.rotor_pins ===
                                                      "Osmosis pins")
                                                ? (c.rotor_pins ===
                                                  "Osmosis pins"
                                                    ? [
                                                        "#2addab",
                                                        "#39bfff",
                                                        "#ffb529",
                                                        "#ff5684",
                                                      ]
                                                    : densityColors)[
                                                    b.tint ?? 0
                                                  ]
                                                : c.template ===
                                                      "field_rotor" &&
                                                    c.rotor_pins ===
                                                      "Evolution pins"
                                                  ? evolutionColors[b.tint ?? 0]
                                                  : c.template ===
                                                        "field_rotor" &&
                                                      c.rotor_pins ===
                                                        "Growth pins"
                                                    ? growthColors[b.tint ?? 0]
                                                    : c.template ===
                                                          "field_rotor" &&
                                                        c.rotor_pins ===
                                                          "Ink pins"
                                                      ? inkColors[b.tint ?? 0]
                                                      : c.template ===
                                                            "nested_escape" &&
                                                          [
                                                            "Opposed",
                                                            "Reversals",
                                                          ].includes(
                                                            c.shell_layout,
                                                          )
                                                        ? "#ffcf42"
                                                        : c.template ===
                                                              "bass_drop" &&
                                                            c.step_path ===
                                                              "Moons"
                                                          ? "#ffbf34"
                                                          : c.template ===
                                                                "ring_duel" &&
                                                              c.duel_layout !==
                                                                "Diagonal"
                                                            ? b.id % 2
                                                              ? "#ff375b"
                                                              : "#38dfff"
                                                            : c.template ===
                                                                "gate_drop"
                                                              ? c.count === 1
                                                                ? "#ffcb46"
                                                                : b.id
                                                                  ? "#ff355f"
                                                                  : "#31dfff"
                                                              : c.template ===
                                                                    "tile_rivals" &&
                                                                  c.claim_shape !==
                                                                    "Ring"
                                                                ? b.tint
                                                                  ? "#ff335e"
                                                                  : "#41dfff"
                                                                : c.template ===
                                                                      "ring_points" &&
                                                                    c.ring_value ===
                                                                      "Single"
                                                                  ? [
                                                                      "#ff3558",
                                                                      "#31ceff",
                                                                      "#ffd23c",
                                                                    ][b.id % 3]
                                                                  : c.template ===
                                                                        "sun_reel" &&
                                                                      c.target_shape ===
                                                                        "Meteor"
                                                                    ? "hsl(" +
                                                                      (360 *
                                                                        b.id) /
                                                                        c.count +
                                                                      " 94% 65%)"
                                                                    : c.template ===
                                                                        "prism_rain"
                                                                      ? prismColors[
                                                                          b.tint ??
                                                                            0
                                                                        ]
                                                                      : c.template ===
                                                                            "infinity_break" ||
                                                                          (c.template ===
                                                                            "brick" &&
                                                                            c.brick_shape !==
                                                                              "Wall") ||
                                                                          ([
                                                                            "brick",
                                                                            "heart",
                                                                            "diamond",
                                                                            "brick_orbit",
                                                                          ].includes(
                                                                            c.template,
                                                                          ) &&
                                                                            c.wall_mode ===
                                                                              "Convert")
                                                                        ? c.template ===
                                                                            "brick" &&
                                                                          c.brick_shape ===
                                                                            "Rocket" &&
                                                                          b.tint ===
                                                                            50
                                                                          ? "#fff9df"
                                                                          : b.tint ===
                                                                              undefined
                                                                            ? "#fffcef"
                                                                            : "hsl(" +
                                                                              b.tint +
                                                                              " 94% 65%)"
                                                                        : c.template ===
                                                                            "rotor_duel"
                                                                          ? b.tint ===
                                                                            1
                                                                            ? "#ff693b"
                                                                            : "#54e4ff"
                                                                          : c.template ===
                                                                              "chroma_shift"
                                                                            ? prism[
                                                                                b.tint ??
                                                                                  0
                                                                              ]
                                                                            : c.template ===
                                                                                "melon_break"
                                                                              ? melon[
                                                                                  b.tint ??
                                                                                    2
                                                                                ]
                                                                              : c.template ===
                                                                                  "grade_drum"
                                                                                ? (P[
                                                                                    b.id %
                                                                                      4
                                                                                  ] ??
                                                                                  "#ffad4c")
                                                                                : c.template ===
                                                                                    "cherry_fuse"
                                                                                  ? c.fuse_shape ===
                                                                                    "Bloom"
                                                                                    ? bloomColors[
                                                                                        b.tint ??
                                                                                          0
                                                                                      ]
                                                                                    : c.fuse_shape ===
                                                                                        "Crown"
                                                                                      ? "#ffd051"
                                                                                      : [
                                                                                          "#ff315c",
                                                                                          "#b0f055",
                                                                                          "#fffdde",
                                                                                        ][
                                                                                          b.tint ??
                                                                                            0
                                                                                        ]
                                                                                  : c.template ===
                                                                                        "gold_star" &&
                                                                                      b.tint ===
                                                                                        4
                                                                                    ? "#ffd358"
                                                                                    : c.template ===
                                                                                        "infection"
                                                                                      ? b.tint ===
                                                                                        3
                                                                                        ? "#ff485e"
                                                                                        : "#62afff"
                                                                                      : b.tint !==
                                                                                          undefined
                                                                                        ? P[
                                                                                            b.tint %
                                                                                              P.length
                                                                                          ]
                                                                                        : P[
                                                                                            c.template ===
                                                                                            "territory"
                                                                                              ? (b.id %
                                                                                                  2) *
                                                                                                2
                                                                                              : b.id %
                                                                                                P.length
                                                                                          ],
        r = b.size ?? c.radius;
      if (
        c.template === "field_rotor" &&
        [
          "Bowl pins",
          "Vented pins",
          "Orbit bumpers",
          "Flash pins",
          "Checkpoint pins",
        ].includes(c.rotor_pins)
      ) {
        const hue = (b.id * 137 + c.seed * 13) % 360;
        circle(b.x, b.y, r, "hsl(" + hue + " 76% 39%)");
        circle(
          b.x - r * 0.09,
          b.y - r * 0.12,
          r * 0.84,
          "hsl(" + hue + " 83% 57%)",
        );
        circle(b.x - r * 0.31, b.y - r * 0.32, r * 0.24, "#ffffffaa");
        continue;
      }
      if (c.template === "field_rotor" && c.rotor_pins === "Team pins") {
        circle(
          b.x,
          b.y,
          r,
          ["#ffc040", "#30da99", "#31bef8", "#ff5878"][b.id % 4],
        );
        circle(b.x - 0.3 * r, b.y - 0.3 * r, 0.23 * r, "#ffffffaa");
        continue;
      }
      if (c.template === "field_rotor" && c.rotor_pins === "Takeover pins") {
        circle(b.x, b.y, r, "hsl(" + 45 * (b.tint ?? 0) + " 78% 52%)");
        circle(b.x - r * 0.3, b.y - r * 0.3, r * 0.23, "#ffffff88");
        continue;
      }
      if (
        c.template === "field_rotor" &&
        c.rotor_pins === "Pair pins" &&
        c.pair_style !== "Classic"
      ) {
        const tier = b.tint ?? 0;
        const shade =
          c.pair_style === "Bonded"
            ? ["#98cf22", "#11cbb7", "#a44cff", "#ff378a", "#ff68ab"][tier]
            : ["#4ed4ee", "#fa6ba6", "#ffb651", "#8bfbaf", "#e18aff"][tier];
        const fill = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        if (c.pair_style === "Bubbles") {
          fill.addColorStop(0, shade + "08");
          fill.addColorStop(0.74, shade + "22");
          fill.addColorStop(0.94, shade + "c8");
          fill.addColorStop(1, "#fff9");
        } else {
          fill.addColorStop(0, shade);
          fill.addColorStop(1, shade + "bb");
        }
        g.fillStyle = fill;
        g.beginPath();
        g.arc(b.x, b.y, r, 0, tau);
        g.fill();
        circle(b.x - r * 0.38, b.y - r * 0.43, r * 0.14, "#ffffffaa");
        continue;
      }
      if (
        c.template === "field_rotor" &&
        c.layered_shells &&
        c.rotor_pins === "Shell pins"
      ) {
        circle(b.x, b.y, r * 0.58, "#29bff4");
        for (let j = 0; j < (b.tint ?? 0); j++) {
          g.strokeStyle = b.tint === 2 ? "#ffbc27" : "#ff698c";
          g.lineWidth = 2;
          g.beginPath();
          g.arc(b.x, b.y, r * (0.75 + j * 0.22), 0, tau);
          g.stroke();
        }
        continue;
      }
      b.trail.forEach(({ x, y }, i) => {
        // Large swarms keep four fading points per trajectory.
        if (c.count > 150 && i % 5 !== 4) return;
        g.globalAlpha = (i + 1) * 0.022;
        circle(x, y, (r * (i + 1)) / 21, color);
      });
      g.globalAlpha = 1;
      g.shadowColor = color;
      g.shadowBlur = c.glow ? 12 * s : 0;
      const droplet =
        c.template === "field_rotor" && c.rotor_pins === "Droplet pins";
      if (droplet) {
        // Preserve projected area while stretching along the velocity.
        const stretch = 1 + Math.min(0.35, Math.hypot(b.vx, b.vy) / 1650);
        g.save();
        g.translate(b.x, b.y);
        g.rotate(Math.atan2(b.vy, b.vx));
        g.scale(stretch, 1 / stretch);
        g.translate(-b.x, -b.y);
      }
      if (c.template === "field_rotor" && c.bead_clusters) {
        // One collider bounds seven beads. Rotate the cluster with its velocity.
        const angle = Math.atan2(b.vy, b.vx) + b.id;
        g.shadowBlur = 0;
        circle(b.x, b.y, r * 0.31, color);
        for (let j = 0; j < 6; j++) {
          const a = angle + (tau * j) / 6;
          circle(
            b.x + r * 0.665 * Math.cos(a),
            b.y + r * 0.665 * Math.sin(a),
            r * 0.3,
            color,
          );
        }
      } else circle(b.x, b.y, r, color);
      g.shadowBlur = 0;
      if (!(c.template === "field_rotor" && c.bead_clusters))
        circle(b.x - r * 0.3, b.y - r * 0.3, r * 0.32, "#ffffffbb");
      if (droplet) {
        g.restore();
        g.shadowBlur = 0;
      }
      if (w.finite && w.winner === b.id) {
        g.beginPath();
        g.arc(b.x, b.y, r + 6 + 2 * Math.sin(w.time * 7), 0, tau);
        g.strokeStyle = "#fff39b";
        g.lineWidth = 3;
        g.stroke();
      }
      if (b.mark || (c.template === "peg_race" && c.count <= 24)) {
        g.fillStyle = "#090d1b";
        g.textAlign = "center";
        g.font = "bold " + Math.round(r * 1.2) + "px monospace";
        g.fillText(b.mark ?? String(b.id + 1), b.x, b.y + r * 0.4, r * 1.55);
      }
    }
  if (c.sparks)
    for (const e of w.events.slice(-16)) {
      const age = (w.time - e.time) * 3;
      if (age >= 1 || e.kind === "start") continue;
      for (let i = 0; i < 9; i++)
        circle(
          e.x + 40 * age * Math.sin(i * 7),
          e.y + 40 * age * Math.cos(i * 7),
          3 * (1 - age),
          "#ffffff",
        );
    }
  if (w.finite && ["escape_circle", "sieve", "shutter"].includes(c.template)) {
    // Leave a bead in the outer orbit for each marble that made it out.
    let j = 0;
    for (const b of w.bodies)
      if (b.lane && b.hidden) {
        const a = (tau * j++) / c.count + w.time * 0.48;
        const r = w.result ? 319 + 7 * Math.sin(w.time * 2 + 5 * a) : 320;
        circle(r * Math.cos(a), r * Math.sin(a), c.radius, P[b.id % P.length]);
      }
  }
  if (w.result) {
    const age = w.time - w.result.at;
    if (c.sparks && !w.system?.hideBodies && w.result.success && age < 1.4) {
      g.globalAlpha = 1 - age / 1.4;
      for (let i = 0; i < 72; i++) {
        const r = (1 - Math.exp(-age * 3)) * (212 + 110 * Math.sin(i * 71)),
          a = (i * tau) / 72;
        circle(
          r * Math.cos(a),
          r * Math.sin(a) + age * age * 42,
          3 + (i % 4),
          P[i % P.length],
        );
      }
      g.globalAlpha = 1;
    }
  }
  g.restore();
  const edge = H / s / 2;
  g.fillStyle = "white";
  g.textAlign = "center";
  // Protect the title and counter as debris crosses the safe area.
  const lettering = (value: string, y: number, limit: number) => {
    if (c.goal !== "Continuous") {
      g.strokeStyle = "#060912e6";
      g.lineWidth = edge > 425 ? 6 : 3;
      g.lineJoin = "round";
      g.strokeText(value, 0, y, limit);
    }
    g.fillText(value, 0, y, limit);
  };
  const counter =
    c.template === "alignment" &&
    c.alignment_mode === "Signals" &&
    w.result?.success
      ? label
      : (w.result?.label ??
        (c.template === "paint_flood" && w.finite
          ? label
          : label + "    " + (c.duration - w.time).toFixed(1) + "s"));
  const resultColor = w.result
    ? w.result.success
      ? "#fff4b4"
      : "#ffbaa4"
    : "white";
  const stacked = c.template === "size_trick" && c.size_layout === "Stacked";
  let prompt =
    w.finite && c.hud && !stacked
      ? c.template === "magnet_lift" ||
        (c.template === "contrast" && c.contrast_mode !== "Panels") ||
        (c.template === "tile_count" && c.count_mode === "Compare") ||
        (c.template === "parallel" && c.breathing_floor)
        ? undefined
        : c.template === "spiral" && c.pinwheel
          ? c.arms + " ARMS"
          : c.template === "prism" && c.prism_mode === "Reverse"
            ? "Colors become one beam"
            : c.template === "plus_arena" && (c.wave_targets || c.twin_orbits)
              ? "EACH PLUS HIT ADDS ONE"
              : c.template === "odd" && c.odd_mode === "Penguins"
                ? "Find the penguin facing left"
                : c.template === "odd" && c.odd_mode === "Swing"
                  ? "Find the arrow out of sync"
                  : c.template === "odd" && c.odd_mode === "Arrows"
                    ? "Find the tilted arrow"
                    : c.template === "tile_count" && c.count_mode === "Eyes"
                      ? "HOW MANY PAIRS?"
                      : c.template === "ring_points" && c.last_ring
                        ? "FIRST OUT WINS"
                        : c.template === "alignment" &&
                            c.alignment_mode === "Signals"
                          ? "CATCH " + c.count + " GREENS"
                          : c.template === "strands" && c.radial_clock
                            ? "Watch the ripple return"
                            : catalog.find((t) => t.id === c.template)
                                ?.objective
      : undefined;
  if (prompt && c.template === "lava_climb" && c.ink_race)
    prompt = "Reach the surface before the ink";
  if (prompt && c.template === "ring_points" && c.first_to && !c.last_ring)
    prompt = "First to " + c.first_to + " wins";
  if (prompt && c.template === "bottle_flip" && c.pancake)
    prompt = "Catch it in the pan";
  if (prompt && c.template === "repair" && c.repair_shape !== "Gear")
    prompt = "Find the missing pixel";
  if (
    prompt &&
    c.template === "alignment" &&
    c.alignment_mode === "Clock hands"
  )
    prompt = "Stop both hands at twelve";
  if (
    prompt &&
    c.template === "alignment" &&
    c.alignment_mode === "Moving gates"
  )
    prompt = "Keep the marble between the moving gates";
  if (prompt && c.template === "tide" && c.leaf_boat)
    prompt = "Where will the leaf land?";
  if (prompt && c.template === "strands" && c.square_tracks)
    prompt = "Watch the corners";
  if (
    prompt &&
    c.template === "alignment" &&
    c.alignment_mode === "Chain links"
  )
    prompt = "Close the gap in the chain";
  if (prompt && c.template === "alignment" && c.alignment_mode === "Star reels")
    prompt = "Line up the stars";
  if (prompt && c.template === "ring_points" && c.gold_duel)
    prompt = "Gold vs blue • each ring scores";
  if (prompt && c.template === "ring_points" && !c.gold_duel) {
    if (c.ring_value === "Repeat") prompt = "Consecutive rings score double";
    if (c.ring_value === "Final five") prompt = "Last ring scores five";
  }
  if (prompt && c.template === "alignment") {
    const instructions: Record<string, string> = {
      "Melon cut": "Split it exactly in half",
      "Slot brick": "Fill the gap",
      "Phase match": "Match the two waves",
      "Compass arms": "Touch the center together",
      "Total eclipse": "Cover the sun",
      Balance: "Balance both pans",
      "Tilt wave": "Wait for a straight line",
      "Two cycles": "Find both alignments",
    };
    prompt = instructions[c.alignment_mode] ?? prompt;
  }
  const opposed =
    c.template === "nested_escape" && c.shell_layout === "Opposed";
  const currents =
    c.template === "alignment" &&
    ["Two currents", "Diamond wave"].includes(c.alignment_mode);
  if (
    c.hud &&
    c.template === "ring_points" &&
    c.ring_value === "Triple" &&
    c.count === 2 &&
    w.system &&
    "points" in w.system
  ) {
    const tall = edge > 425;
    const scores = w.system.points as number[];
    g.font = tall ? "bold 48px sans-serif" : "bold 20px sans-serif";
    for (let i = 0; i < 2; i++) {
      g.save();
      g.translate(i ? 82 : -82, 0);
      g.fillStyle = i ? "#ff375b" : "#38dfff";
      lettering(String(scores[i]), tall ? -edge * 0.68 : -edge + 24, 145);
      g.restore();
    }
    g.fillStyle = resultColor;
    g.font = tall ? "bold 30px sans-serif" : "bold 17px sans-serif";
    lettering(w.result?.label ?? label, tall ? edge * 0.61 : edge - 32, 620);
    g.fillStyle = "#ffda73";
    g.font = tall ? "bold 23px sans-serif" : "bold 14px sans-serif";
    lettering(
      c.caption || "GOLD RINGS SCORE THREE",
      tall ? edge * 0.72 : edge - 12,
      620,
    );
  } else if (
    c.hud &&
    (opposed ||
      currents ||
      (c.template === "brick" && ["Pyramid", "Clover"].includes(c.brick_shape)))
  ) {
    const tall = edge > 425;
    g.font = tall ? "bold 36px sans-serif" : "bold 20px sans-serif";
    g.fillStyle = w.result ? "#ffda73" : "white";
    lettering(
      w.result?.label ??
        (currents
          ? c.alignment_mode === "Diamond wave"
            ? "DIAMOND WAVE"
            : "TWO CURRENTS"
          : label),
      tall ? -edge * 0.72 : -edge + 23,
      620,
    );
    if (!w.result) {
      g.fillStyle = "#83ddff";
      g.font = tall ? "bold 24px sans-serif" : "bold 16px sans-serif";
      lettering(
        c.caption ||
          (opposed
            ? "BREAK ALL " + c.rings + " RINGS"
            : currents
              ? "WAIT FOR THE ALIGNMENT"
              : c.brick_shape === "Clover"
                ? "ONE BRICK = ONE NEW BALL"
                : "TWO HITS TO BREAK"),
        tall ? edge * 0.72 : edge - 17,
        620,
      );
    }
  } else if (c.hud && fan) {
    const tall = edge > 425;
    g.font = tall ? "bold 40px sans-serif" : "bold 20px sans-serif";
    lettering(
      c.caption || "THE FALLING FAN",
      tall ? -edge * 0.7 : -edge + 23,
      640,
    );
    g.font = tall ? "bold 23px sans-serif" : "bold 16px sans-serif";
    g.fillStyle = "#83ddff";
    lettering(
      "ONE PIVOT   " + c.count + " WEIGHTS",
      tall ? edge * 0.72 : edge - 17,
      620,
    );
  } else if (
    c.hud &&
    c.template === "alignment" &&
    [
      "Notches",
      "Counter",
      "Figure eight",
      "Corner",
      "Racers",
      "Spokes",
      "Pocket",
    ].includes(c.alignment_mode)
  ) {
    const tall = edge > 425;
    g.font = tall ? "bold 40px sans-serif" : "bold 20px sans-serif";
    g.fillStyle = label === "PERFECT" ? "#67ffd6" : "white";
    lettering(label, tall ? -edge * 0.72 : -edge + 23, 600);
    g.fillStyle = "#83ddff";
    g.font = tall ? "bold 22px sans-serif" : "bold 16px sans-serif";
    lettering(
      c.caption ||
        (c.alignment_mode === "Pocket"
          ? "CENTER THE BALL OVER THE POCKET"
          : c.alignment_mode === "Spokes"
            ? "STRAIGHT LINES ONLY"
            : c.alignment_mode === "Racers"
              ? "PUT BOTH RACERS ON THE FINISH LINE"
              : c.alignment_mode === "Corner"
                ? "COMPLETE THE LAST CORNER"
                : c.alignment_mode === "Figure eight"
                  ? "CATCH THE GOLD MARBLE IN THE GREEN CENTER"
                  : c.alignment_mode === "Counter"
                    ? "FREEZE THE COUNTER AT 100"
                    : "ALIGN " + c.count + " NOTCHES AT THE TOP"),
      tall ? edge * 0.72 : edge - 17,
      620,
    );
  } else if (edge > 425) {
    g.font = "bold 34px sans-serif";
    if (!stacked || c.caption)
      lettering(
        c.caption ||
          (c.template === "parallel" && c.breathing_floor
            ? "THE FLOOR IS BREATHING"
            : c.template === "spiral" && c.pinwheel
              ? "PINWHEEL PULSE"
              : c.name),
        -edge * 0.72,
        640,
      );
    if (c.hud) {
      if (prompt && !w.result) {
        g.font = "bold 23px sans-serif";
        g.fillStyle = P[0];
        lettering(prompt, edge * 0.61, 645);
      }
      g.fillStyle = resultColor;
      g.font = w.result ? "bold 32px monospace" : "bold 25px monospace";
      lettering(counter, edge * 0.73, 665);
    }
  } else {
    if (c.caption) {
      g.font = "bold 19px sans-serif";
      lettering(c.caption, -edge + 23, 540);
    }
    if (c.hud) {
      if (prompt && !c.caption && !w.result) {
        g.font = "bold 18px sans-serif";
        g.fillStyle = P[0];
        lettering(prompt, -edge + 23, 615);
      }
      g.fillStyle = resultColor;
      g.font = w.result ? "bold 21px monospace" : "bold 15px monospace";
      lettering(counter, edge - 17, 540);
    }
  }
  if (c.hud) {
    g.fillStyle = P[0];
    g.fillRect(-W / s / 2, edge - 6, ((W / s) * w.time) / c.duration, 6);
  }
  g.restore();
}
