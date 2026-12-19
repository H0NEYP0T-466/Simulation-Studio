import type { Marble } from "./collection/system";
import { World, tau } from "./core";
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
    P = colors[c.palette];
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
  g.scale(c.zoom, c.zoom);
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
      circle(pin.x, pin.y, 5, "#e2f3ff");
    }
    label = w.winner === undefined ? "RACING" : "FIRST   #" + (w.winner + 1);
  } else if (c.template === "pendulum") {
    for (const b of w.bodies) {
      g.strokeStyle = P[b.id % P.length] + "60";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, -255);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    circle(0, -255, 10, "white");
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
    ring(292, w.angle, w.hole, 0);
  }
  if (!w.system?.hideBodies)
    for (const b of w.bodies as Marble[]) {
      if (b.hidden) continue;
      const color =
          c.template === "gold_star" && b.tint === 4
            ? "#ffd358"
            : c.template === "infection"
              ? b.tint === 3
                ? "#ff485e"
                : "#62afff"
              : b.tint !== undefined
                ? P[b.tint % P.length]
                : P[
                    c.template === "territory"
                      ? (b.id % 2) * 2
                      : b.id % P.length
                  ],
        r = b.size ?? c.radius;
      b.trail.forEach(({ x, y }, i) => {
        g.globalAlpha = (i + 1) * 0.022;
        circle(x, y, (r * (i + 1)) / 21, color);
      });
      g.globalAlpha = 1;
      g.shadowColor = color;
      g.shadowBlur = c.glow ? 12 * s : 0;
      circle(b.x, b.y, r, color);
      g.shadowBlur = 0;
      circle(b.x - r * 0.3, b.y - r * 0.3, r * 0.32, "#ffffffbb");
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
  g.restore();
  const edge = H / s / 2;
  g.fillStyle = "white";
  g.textAlign = "center";
  // Protect the title and counter as debris crosses the safe area.
  const lettering = (value: string, y: number, limit: number) => {
    if (c.goal === "Fill & burst") {
      g.strokeStyle = "#060912e6";
      g.lineWidth = edge > 425 ? 6 : 3;
      g.lineJoin = "round";
      g.strokeText(value, 0, y, limit);
    }
    g.fillText(value, 0, y, limit);
  };
  if (edge > 425) {
    g.font = "bold 34px sans-serif";
    lettering(c.caption || c.name, -edge * 0.72, 640);
    if (c.hud) {
      g.font = "bold 25px monospace";
      lettering(
        label + "     " + (c.duration - w.time).toFixed(1) + "s",
        edge * 0.73,
        665,
      );
    }
  } else {
    if (c.caption) {
      g.font = "bold 19px sans-serif";
      lettering(c.caption, -edge + 23, 540);
    }
    if (c.hud) {
      g.font = "bold 15px monospace";
      lettering(
        label + "    " + (c.duration - w.time).toFixed(1) + "s",
        edge - 17,
        540,
      );
    }
  }
  if (c.hud) {
    g.fillStyle = P[0];
    g.fillRect(-W / s / 2, edge - 6, ((W / s) * w.time) / c.duration, 6);
  }
  g.restore();
}
