import { type Pen, T, text, cos, sin } from "./system";
import { byCode, decks, shuffle, countries } from "../variation";
import { flagImage } from "../flags";
import type { Scene } from "../core";

export function flagChoices(code: string, seed: number, round: number) {
  const answer = byCode.get(code)!;
  const start = 1 + ((seed + round * 131) % 2147483646);
  const candidates = countries.filter(
    (c) => c.design === c.code && c.design !== answer.design,
  );
  const options = shuffle(candidates, start).slice(0, 2);
  options.splice(start % 3, 0, answer);
  return options;
}
export function paintFlag(
  g: Pen,
  c: Scene,
  code: string,
  round: number,
  f: number,
) {
  const flag = flagImage(code);
  if (!flag) {
    text(g, 0, 0, "Loading flag…");
    return;
  }
  const n = c.tiles;
  const rows = c.flag_choices ? Math.round((n * 2) / 3) : n;
  if (c.flag_choices) {
    g.save();
    g.translate(0, -95);
    g.scale(0.9, 0.76);
  }
  const styles = shuffle(
    ["Shutters", "Blinds", "Tiles", "Iris"],
    1 + (c.seed % 2147483646),
  );
  const style = c.flag_choices
    ? "Tiles"
    : c.reveal === "Mixed"
      ? styles[round % styles.length]
      : c.reveal;
  const fade = (u: number) =>
    0.5 - 0.5 * cos(Math.PI * Math.max(0, Math.min(1, u)));
  const ranks = shuffle(
    Array.from({ length: n * rows }, (_, i) => i),
    1 + ((c.seed + round * 113) % 2147483646),
  );
  g.save();
  g.translate(-264, -198);
  g.fillStyle = "#101629";
  g.fillRect(0, 0, 528, 396);
  if (style === "Iris") {
    g.beginPath();
    g.arc(264, 198, 6 + 326 * fade(f / 0.78), 0, T);
    g.clip();
  }
  g.drawImage(flag, 0, 0, 528, 396);
  if (style !== "Iris") {
    for (let i = 0; i < (style === "Tiles" ? n * rows : n); i++) {
      const t = fade((f - (0.55 * ranks[i]) / (n * rows)) / 0.23);
      if (t >= 1) continue;
      const d = 1 - t;
      g.fillStyle = i % 2 ? "#273656" : "#33486e";
      if (style === "Tiles") {
        const x = i % n,
          y = Math.floor(i / n);
        g.fillRect(
          ((x + t * 0.5) * 528) / n,
          ((y + t * 0.5) * 396) / rows,
          (528 / n) * d + 0.55,
          (396 / rows) * d + 0.55,
        );
      } else if (style === "Blinds")
        g.fillRect(i % 2 ? 0 : 528 * t, (i * 396) / n, 528 * d, 396 / n + 0.5);
      else
        g.fillRect((i * 528) / n, i % 2 ? 0 : 396 * t, 528 / n + 0.5, 396 * d);
    }
  }
  g.restore();
  g.strokeStyle = "#ffffff44";
  g.lineWidth = 2;
  g.strokeRect(-264, -198, 528, 396);
  if (c.flag_choices) {
    g.restore();
    text(g, 0, -287, "NAME THE FLAG", "white", 25);
    for (const [i, option] of flagChoices(code, c.seed, round).entries()) {
      const label = "ABC"[i] + "   " + option.name.toUpperCase();
      text(
        g,
        0,
        112 + 54 * i,
        label,
        f < 0.81 ? "white" : option.code === code ? "#86ffac" : "#68738c",
        Math.min(24, Math.floor(920 / label.length)),
      );
    }
    return;
  }
  text(
    g,
    0,
    234,
    f >= 0.81 ? byCode.get(code)!.name.toUpperCase() : "NAME THE FLAG",
    "white",
    29,
  );
}

const star = Array.from({ length: 6 }, (_, i) => [
  215 * sin((i * T * 2) / 5),
  -215 * cos((i * T * 2) / 5),
]);
export const paths: Record<string, number[][]> = {
  STAR: star,
  KITE: [
    [0, -221],
    [-164, -48],
    [0, 160],
    [164, -48],
    [0, -221],
    [0, 160],
    [-49, 195],
    [24, 228],
  ],
  ENVELOPE: [
    [-204, -137],
    [204, -137],
    [204, 137],
    [-204, 137],
    [-204, -137],
    [0, 0],
    [204, -137],
    [0, -235],
    [-204, -137],
  ],
  CROWN: [
    [-181, 0],
    [-212, -165],
    [-99, -47],
    [0, -203],
    [99, -47],
    [212, -165],
    [181, 0],
    [155, 143],
    [-155, 143],
    [-181, 0],
    [181, 0],
  ],
  BRIDGE: [
    [-240, 114],
    [-120, -60],
    [0, 114],
    [120, -60],
    [240, 114],
    [-240, 114],
    [-240, -60],
    [240, -60],
    [240, 114],
  ],
  BOW: [
    [0, 0],
    [-209, -173],
    [-209, 173],
    [0, 0],
    [209, -173],
    [209, 173],
    [0, 0],
    [0, -100],
    [-84, -100],
    [0, 0],
  ],
  DIAMOND: [
    [-209, -60],
    [-115, -160],
    [115, -160],
    [209, -60],
    [0, 203],
    [-209, -60],
    [209, -60],
    [0, -160],
    [-209, -60],
  ],
};
const shapes = [
  [0, 1, 2, 4],
  [0, 3, 4, 5],
  [0, 1, 4, 5],
  [1, 2, 3, 4],
  [2, 3, 4, 5],
  [0, 1, 3, 4],
  [0, 2, 3, 4, 5],
  [0, 1, 3, 4, 6],
  [1, 2, 3, 4, 7],
  [0, 3, 4, 7, 8],
  [0, 3, 6, 7, 8],
  [1, 3, 4, 5, 7],
];
export function options(key: string, seed: number) {
  const correct = decks.fit.indexOf(key);
  const candidates = shuffle(
    shapes.filter((_, i) => i !== correct),
    1 + (seed % 2147483646),
  ).slice(0, 2);
  const target = (seed + correct) % 3;
  candidates.splice(target, 0, shapes[correct]);
  return { target, candidates };
}

export function fruitColor(key: string, x: number, y: number) {
  const leaf = "#4dd08a",
    shine = "#fff7ca",
    bg = "#22314b",
    red = "#ff485f",
    yellow = "#ffc733";
  const oval = (cx: number, cy: number, w: number, h = w) =>
    ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2 < 1;
  const stem = Math.abs(x) < 18 && y < 0 && y > -180;
  const top = ((x - 66) / 70) ** 2 + ((y + 173 + x * 0.25) / 33) ** 2 < 1;
  const edge = Math.hypot(x, y + 32);
  switch (key) {
    case "LEMON":
      return Math.abs(x) < 201 &&
        Math.abs(y) < 114 * (1 - (x / 201) ** 2) ** 0.64
        ? yellow
        : bg;
    case "CHERRIES":
      return oval(-90, 92, 87) || oval(90, 92, 87)
        ? red
        : top ||
            (Math.abs(Math.abs(x) - (y + 160) * 0.38) < 17 &&
              y < 92 &&
              y > -165)
          ? leaf
          : bg;
    case "WATERMELON":
      return y < -48 || edge > 200
        ? bg
        : edge > 168
          ? leaf
          : edge > 139
            ? shine
            : Math.abs(x) % 60 < 16 && y % 80 < 26
              ? "#13162b"
              : red;
    case "GRAPES": {
      if (top || (stem && y < -64)) return leaf;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4 - i; j++)
          if (oval((j - 1.5 + i * 0.5) * 82, i * 80 - 85, 44))
            return (i + j) % 2 ? "#b18afa" : "#8561ef";
      return bg;
    }
    case "BANANA":
      return oval(0, 0, 201, 156) && !oval(-32, -78, 193, 150) ? yellow : bg;
    case "KIWI":
      return edge > 175
        ? bg
        : edge > 148
          ? "#b9793d"
          : edge < 55
            ? shine
            : edge < 106 && sin(Math.atan2(y + 32, x) * 11) > 0.42
              ? "#182331"
              : "#a5d65e";
    case "STRAWBERRY":
      return y < -80 && y > -147 && Math.abs(x) < 124
        ? leaf
        : oval(0, 13, 146 - y * 0.36, 164)
          ? Math.abs(x) % 63 < 20 && Math.abs(y) % 55 < 21
            ? shine
            : red
          : bg;
    case "PINEAPPLE":
      return oval(0, 63, 128, 147)
        ? cos((x - y) * 0.07) > 0.35
          ? yellow
          : "#fa933c"
        : y < -47 && y > -207 && Math.abs(x) < -y * 0.6
          ? leaf
          : bg;
    case "PEACH":
      return top
        ? leaf
        : oval(48, 19, 124, 157) || oval(-48, 19, 124, 157)
          ? x > 0
            ? "#ff9963"
            : "#ff7266"
          : bg;
    default: {
      const body =
        key === "APPLE"
          ? oval(-52, 30, 127, 159) || oval(52, 30, 127, 159)
          : key === "ORANGE"
            ? oval(0, 25, 172)
            : oval(0, 20, 128 + y * 0.32, 185);
      return top
        ? leaf
        : body
          ? oval(-78, -41, 32, 55)
            ? shine
            : key === "APPLE"
              ? red
              : key === "ORANGE"
                ? "#ffab34"
                : "#bdea6e"
          : bg;
    }
  }
}
