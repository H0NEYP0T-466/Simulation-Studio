import { checkpoints } from "./checkpoints";
import type { Segment } from "./drives";
import type { Machine } from "./machines";
import { PI, cos, sin } from "./system";

const bands = [
  "#ff4251",
  "#ff8f22",
  "#ffd93a",
  "#2fea85",
  "#2be6f4",
  "#3382ff",
  "#b567ff",
];
export function lightBand(x: number, y: number) {
  return (Math.round(((Math.atan2(y, x) + PI / 2) * 7) / (2 * PI)) + 7) % 7;
}
function mixLight(mask: number) {
  if (!mask) return "#ffffff";
  const index = Math.log2(mask);
  if (Number.isInteger(index)) return bands[index];
  const colors = bands.filter((_, i) => mask & (1 << i));
  const channel = (shift: number) =>
    Math.min(
      255,
      Math.round(
        colors.reduce(
          (total, c) => total + ((parseInt(c.slice(1), 16) >> shift) & 255),
          0,
        ) / Math.sqrt(colors.length),
      ),
    );
  return "rgb(" + [16, 8, 0].map(channel).join(",") + ")";
}
// Seven bands give just 128 possible mixtures. Cache both hot paths.
const lightColors = Array.from({ length: 128 }, (_, mask) => mixLight(mask));
export const lightColor = (mask: number) => lightColors[mask];
export const lightScale = Array.from(
  { length: 128 },
  (_, mask) => 0.65 + 0.34 * mask.toString(2).split("1").length,
);
export const shellColors = [
  "#d1dcea",
  "#20d8f3",
  "#bc7df8",
  "#30dead",
  "#ffc038",
];
export const pairColors = [
  "#37b7ff",
  "#a674ff",
  "#ff5078",
  "#ffae19",
  "#fff191",
];
export const shellAt = (x: number, y: number) =>
  1 + (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0);
export const densityColors = ["#21d9aa", "#39bfff", "#ff5684", "#ffb529"];
export const evolutionColors = [
  "#25b5ff",
  "#28d3a6",
  "#a0ed33",
  "#ffcc25",
  "#ff8239",
  "#ff4688",
  "#ae60ff",
  "#ead6ff",
];
export const growthColors = ["#21d8ef", "#aa70ff", "#ff63ac", "#ffc53a"];
// Bit masks for cyan (1), magenta (2), yellow (4) and their mixtures.
export const inkColors = [
  "#ffffff",
  "#00dfef",
  "#ff2099",
  "#6144f5",
  "#ffe626",
  "#24d67b",
  "#ff5438",
  "#604475",
];
export const inkAt = (x: number, y: number) => (y > 0 ? 4 : x < 0 ? 1 : 2);
export const growthScale = (stage: number) => [1, 1.28, 1.58, 1.95][stage];

// Index 2 fixtures deflect marbles without multiplying them.
export function rotorFixtures(m: Machine, bar: Segment) {
  const { a, c } = m;
  const pin = (x: number, y: number) => bar(x, y, x, y, 4, 2);
  switch (c.rotor_pins) {
    case "Giant core":
      for (let i = 0; i < 6; i++) {
        const q = (i * PI) / 3 - PI / 2,
          x = 190 * cos(q),
          y = 190 * sin(q);
        bar(x, y, x, y, 11, 2);
      }
      break;
    case "Heat cycle pins":
    case "Molten pins":
      for (let i = 0; i < 6; i++) {
        const angle = (i * PI) / 3,
          x = 164 * cos(angle),
          y = 164 * sin(angle);
        bar(x, y, x, y, 11, 2);
      }
      break;
    case "Takeover pins": {
      const n = m.chamber?.faces.length || 8;
      for (let i = 0; i < n; i++) {
        const a = (2 * PI * i) / n - PI / 2;
        const x = 164 * cos(a),
          y = 164 * sin(a);
        bar(x, y, x, y, 11, 2);
      }
      break;
    }
    case "Lattice pins":
    case "Charge pins":
    case "Droplet pins":
      for (let i = 0; i < 6; i++) {
        const angle = (i * PI) / 3 - PI / 2,
          x = 164 * cos(angle),
          y = 164 * sin(angle);
        bar(x, y, x, y, 11, 2);
      }
      break;
    case "Flash pins":
      for (let i = 0; i < 8; i++) {
        const q = (PI * i) / 4,
          d = i % 2 ? 132 : 226,
          x = d * cos(q),
          y = d * sin(q);
        bar(x, y, x, y, 15, 2);
      }
      break;
    case "Spiral rails":
      for (let arm = 0; arm < 2; arm++) {
        for (let i = 0; i < 23; i++) {
          if (i % 6 === 4) continue;
          const angle = arm * PI + i * 0.31,
            r = 79 + i * 6.8;
          bar(
            r * cos(angle),
            r * sin(angle),
            (r + 6.8) * cos(angle + 0.31),
            (r + 6.8) * sin(angle + 0.31),
            4,
            2,
          );
        }
      }
      for (const x of [-115, 115])
        for (const y of [-115, 115]) bar(x, y, x, y, 13, 2);
      break;
    case "Paired ramps":
      for (const side of [-1, 1]) {
        for (const row of [-1, 1]) {
          const x = side * 72,
            y = row * 112;
          bar(x, y, side * 230, y - 39, 4, 2);
          bar(x, y, x, y, 12, 2);
        }
      }
      break;
    case "Pulse ring":
      for (const x of [-120, 120])
        for (const y of [-120, 120]) bar(x, y, x, y, 13, 2);
      break;
    case "Flared ramps":
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          bar(i * 82, j * 36, i * 169, j * 94, 5, 2);
          bar(i * 82, j * 36, i * 82, j * 36, 12, 2);
        }
      break;
    case "Pulse wells":
      for (const [x, y] of [
        [0, 99],
        [-108, -157],
        [108, -157],
      ])
        bar(x, y, x, y, 13, 2);
      break;
    case "Swing gates":
      for (const i of [-1, 1]) {
        for (const j of [-1, 1]) {
          const x = i * 157,
            y = j * 90,
            phase = a * 1.2 + i + j * 0.4,
            q = 0.66 * sin(phase),
            omega = 0.792 * c.speed * cos(phase);
          bar(
            x,
            y,
            x - i * 83 * cos(q),
            y - i * 83 * sin(q),
            6,
            2,
            omega * y,
            -omega * x,
            omega,
          );
        }
        bar(0, i * 197, 0, i * 197, 13, 2);
        bar(i * 197, 0, i * 197, 0, 13, 2);
      }
      break;
    case "Crossed rails":
      for (const s of [-1, 1]) {
        for (const [x, y, u, v] of [
          [-220, -56, -155, -110],
          [-155, -110, -78, -120],
          [-78, -120, -6, -114],
          [36, -108, 122, -106],
          [122, -106, 192, -72],
          [192, -72, 228, -8],
        ])
          bar(s * x, s * y, s * u, s * v, 4, 2);
        for (const [x, y, u, v] of [
          [60, -190, 130, -180],
          [130, -180, 186, -134],
          [186, -134, 200, -70],
          [200, -70, 172, -5],
          [-126, -40, -64, -88],
          [-64, -88, -4, -160],
        ])
          bar(s * x, s * y, s * u, s * v, 5, 2);
        for (const x of [-120, 120]) bar(x, s * 112, x, s * 112, 13, 2);
      }
      break;
    case "Broken halo":
      for (const x of [-154, 154])
        for (const y of [-154, 154]) bar(x, y, x, y, 13, 2);
      for (let arm = 0; arm < 4; arm++) {
        for (let j = 0; j < 6; j++) {
          const q = (arm * PI) / 2 - 0.18 + j * 0.15;
          bar(
            137 * cos(q),
            137 * sin(q),
            137 * cos(q + 0.15),
            137 * sin(q + 0.15),
            4,
            2,
          );
        }
      }
      break;
    case "Corner pins":
    case "Pulse sectors":
    case "Team pins":
      for (let i = 0; i < 4; i++) {
        const x = i % 2 ? 125 : -125,
          y = i < 2 ? -125 : 125;
        bar(x, y, x, y, 13, 2);
      }
      break;
    case "Checkpoint pins":
      checkpoints(m, bar);
      for (const x of [-124, 124])
        for (const y of [-124, 124]) bar(x, y, x, y, 11, 2);
      break;
    case "Orbit bumpers": {
      const spin = -0.27 * c.speed;
      for (let i = 0; i < c.bowl_pins; i++) {
        const q = spin * m.t + (2 * PI * i) / c.bowl_pins,
          x = 230 * cos(q),
          y = 230 * sin(q);
        bar(x, y, x, y, 17, 2, -spin * y, spin * x);
      }
      break;
    }
    case "Bowl pins":
      if (c.bowl_pins !== 4 || c.pin_distance) {
        for (let i = 0; i < c.bowl_pins; i++) {
          const angle =
            (2 * PI * (i + (c.bowl_pins === 4 ? 0.5 : 0.25))) / c.bowl_pins;
          const x = (c.pin_distance || 174) * cos(angle),
            y = (c.pin_distance || 174) * sin(angle);
          bar(x, y, x, y, 12, 2);
        }
        break;
      }
    // falls through
    case "Vented pins":
      for (const x of [-108, 108])
        for (const y of [-108, 108]) bar(x, y, x, y, 12, 2);
      break;
    case "Tier pins":
      if (c.growing_hub && c.field_mode === "Halo") {
        for (const x of [-124, 124])
          for (const y of [-124, 124]) bar(x, y, x, y, 12, 2);
        break;
      }
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * PI) / 5 - PI / 2,
          x = 155 * cos(angle),
          y = 155 * sin(angle);
        bar(x, y, x, y, 12, 2);
      }
      break;
    case "Tree core":
      for (let i = 0; i < 5; i++) {
        const a = (2 * PI * i) / 5 - PI / 2;
        bar(218 * cos(a), 218 * sin(a), 218 * cos(a), 218 * sin(a), 8, 2);
      }
      break;
    case "Pollination pins":
      for (const x of [-136, 136])
        for (const y of [-125, 125]) bar(x, y, x, y, 10, 2);
      break;
    case "Compound pins":
      for (const x of [-136, 136])
        for (const y of [-136, 136]) bar(x, y, x, y, 10, 2);
      break;
    case "Dipole pins":
      for (const x of [-136, 136])
        for (const y of [-136, 136]) bar(x, y, x, y, 9, 2);
      break;
    case "Cluster pins":
      for (const x of [-125, 125])
        for (const y of [-125, 125]) bar(x, y, x, y, 12, 2);
      break;
    case "Light pins":
      for (let i = 0; i < 7; i++) {
        const a = (2 * PI * i) / 7 - PI / 2,
          x = 150 * cos(a),
          y = 150 * sin(a);
        bar(x, y, x, y, 10, 2);
      }
      break;
    case "Mercury pins":
      for (let i = 0; i < 3; i++) {
        const q = (2 * PI * i) / 3 - PI / 2;
        bar(168 * cos(q), 168 * sin(q), 168 * cos(q), 168 * sin(q), 11, 2);
      }
      break;
    case "Shell pins":
    case "Pair pins":
      for (const x of [-129, 129])
        for (const y of [-129, 129])
          bar(x, y, x, y, c.rotor_pins === "Shell pins" ? 13 : 11, 2);
      break;
    case "Thermal pins":
      for (const x of [-132, 132])
        for (const y of [-132, 132]) bar(x, y, x, y, 13, 2);
      break;
    case "Osmosis pins":
      for (const x of [-130, 130])
        for (const y of [-130, 130]) bar(x, y, x, y, 10, 2);
      break;
    case "Density pins":
      for (let i = 0; i < 6; i++) {
        const angle = (i * PI) / 3 - PI / 2,
          x = 160 * cos(angle),
          y = 160 * sin(angle);
        bar(x, y, x, y, 9, 2);
      }
      break;
    case "Evolution pins":
      for (const x of [-120, 120])
        for (const y of [-120, 120]) bar(x, y, x, y, 14, 2);
      break;
    case "Growth pins":
      for (const x of [-141, 141])
        for (const y of [-141, 141]) bar(x, y, x, y, 12, 2);
      break;
    case "Ink pins":
      for (let i = 0; i < 3; i++) {
        const angle = -PI / 6 + (i * 2 * PI) / 3;
        const x = 176 * cos(angle),
          y = 176 * sin(angle);
        bar(x, y, x, y, 16, 2);
      }
      break;
    case "Stepped":
      for (const [x, y, outer] of [
        [-60, -184, -168],
        [-86, -74, -195],
        [-96, 60, -209],
        [-57, 182, -141],
        [62, -129, 171],
        [94, -13, 209],
        [96, 117, 190],
        [62, 209, 148],
      ]) {
        bar(outer, y - 31, x, y, 4, 2);
        bar(x, y, x - Math.sign(x) * 18, y - 9, 5, 2);
      }
      for (const [x, y] of [
        [-122, -237],
        [-5, -134],
        [14, -67],
        [-95, 121],
        [77, 153],
        [0, 229],
      ])
        bar(x, y, x, y, 8, 2);
      break;
    case "Needles":
      for (const side of [-1, 1]) {
        // Four paired funnels. The short inner guides point in opposite directions.
        for (const [x, y, u, v] of [
          [32, -133, 137, -178],
          [20, -61, 155, -102],
          [102, 46, 180, 4],
          [15, 155, 125, 112],
        ]) {
          bar(side * x, y, side * u, v, 4, 2);
        }
        bar(side * 42, 9, side * 72, 50, 4, 2);
        for (const [x, y] of [
          [38, -219],
          [69, -193],
          [25, -172],
          [50, -108],
          [104, -56],
          [67, 72],
          [65, 166],
          [34, 191],
        ])
          bar(side * x, y, side * x, y, 7, 2);
      }
      break;
    case "Chimes":
      // Side guides leave room for the four markers orbiting the hub.
      for (const side of [-1, 1]) {
        for (const [x, y, u, v] of [
          [42, -218, 101, -255],
          [125, -111, 203, -124],
          [79, 20, 143, 0],
          [85, 149, 153, 128],
        ])
          bar(side * x, y, side * u, v, 3, 2);
      }
      for (const [y, n, step] of [
        [-182, 4, 74],
        [-82, 5, 74],
        [65, 6, 65],
        [178, 7, 56],
      ])
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * step;
          bar(x, y, x, y, y === 178 ? 11 : 14, 2);
        }
      break;
    case "Triangles":
      for (const side of [-1, 1]) {
        for (const j of [-1, 0, 1]) {
          const x = side * (j === 0 ? 156 : 116),
            y = 132 * j;
          const angle = side * (j * 0.68) + (side > 0 ? PI : 0);
          const corners = Array.from({ length: 3 }, (_, i) => [
            x + 38 * cos(angle + (i * 2 * PI) / 3),
            y + 38 * sin(angle + (i * 2 * PI) / 3),
          ]);
          for (let i = 0; i < 3; i++) {
            const [u, v] = corners[i],
              [r, s] = corners[(i + 1) % 3];
            bar(u, v, r, s, 3, 2);
          }
        }
        for (const [x, y] of [
          [110, -209],
          [215, -83],
          [215, 78],
          [156, 164],
          [66, 227],
        ])
          pin(side * x, y);
        for (const j of [-1, 1])
          bar(84 * side, 95 * j, 84 * side, 95 * j, 17, 2);
      }
      pin(0, 252);
      break;
    case "Flippers":
    case "Honeycomb": {
      bar(-77, -274, -32, -232, 3, 2);
      bar(14, -274, -9, -232, 3, 2);
      if (c.rotor_pins === "Honeycomb") {
        for (let j = -5; j <= 5; j++) {
          const y = 48 * j;
          for (let x = -248 + (Math.abs(j) % 2) * 27.5; x <= 250; x += 55) {
            const d = Math.hypot(x, y);
            if (d > 65 && d < 259 && !(j === -5 && x < 20)) pin(x, y);
          }
        }
        for (const side of [-1, 1]) {
          for (const sign of [-1, 1])
            bar(162 * side, 64 * sign, 214 * side, 116 * sign, 4, 2);
          bar(39 * side, 247, 131 * side, 207, 4, 2);
        }
      } else {
        for (const side of [-1, 1]) {
          for (let j = -2; j <= 2; j++) {
            const y = j * 84;
            bar(
              (j === -1 ? (side < 0 ? -25 : 103) : j === 0 ? 109 : 40) * side,
              y - 6 * Math.sign(j),
              (j === 0 ? 222 : 202 - 10 * (j % 2)) * side,
              y + 7 * Math.sign(j),
              4,
              2,
            );
            pin(
              [116, 176, 228, 176, 116][j + 2] * side,
              y + (j < 0 ? -38 : 44),
            );
          }
          pin(39 * side, 251);
        }
        for (let j = 0; j < 4; j++) {
          const x = (j % 2 ? 1 : -1) * 84,
            y = -129 + j * 86;
          const angle = 0.86 * sin(a + j),
            omega = 0.86 * c.speed * cos(a + j);
          const dx = 25 * cos(angle),
            dy = 25 * sin(angle);
          bar(
            x - dx,
            y - dy,
            x + dx,
            y + dy,
            3,
            2,
            omega * y,
            -omega * x,
            omega,
          );
          pin(x, y);
        }
      }
      break;
    }
    case "Halos":
      for (const side of [-1, 1]) {
        bar(38 * side, -265, 16 * side, -228, 3, 2);
        for (const [y, xs] of [
          [206, [-75, 0, 75]],
          [150, [-125, -44, 44, 125]],
          [94, [-174, -87, 0, 87, 174]],
          [37, [-137, -69, 69, 137]],
        ] as const)
          for (const x of xs) pin(x, side * y);
      }
      break;
    case "Shelves":
    case "Wheels":
      bar(-135, -267, -107, -235, 3, 2);
      bar(-73, -267, -94, -235, 3, 2);
      if (c.rotor_pins === "Shelves") {
        for (const [x, y, u, v] of [
          [-200, -222, 88, -200],
          [-88, -131, 200, -153],
          [-187, -84, 56, -66],
          [-56, 84, 187, 66],
          [-174, 135, 88, 153],
          [-75, 222, 163, 203],
        ])
          bar(x, y, u, v, 3, 2);
        for (const [x, y] of [
          [0, -232],
          [50, -238],
          [125, -194],
          [163, -175],
          [-44, -175],
          [-125, -125],
          [-162, -106],
          [44, -106],
          [100, -56],
          [144, -37],
          [-100, 87],
          [-144, 106],
          [125, 156],
          [156, 175],
          [-112, 219],
          [-144, 237],
          [0, 244],
          [50, 237],
        ])
          pin(x, y);
      } else {
        for (const [x, y, u, v] of [
          [-139, -95, 45, -63],
          [-43, 60, 132, 20],
          [-127, 152, 76, 194],
        ])
          bar(x, y, u, v, 3, 2);
        for (const [x, y] of [
          [0, -239],
          [95, -212],
          [146, -201],
          [-161, -181],
          [0, -175],
          [159, -112],
          [183, -70],
          [-161, -36],
          [-112, -12],
          [-152, 52],
          [114, 110],
          [151, 86],
          [-161, 193],
          [-87, 240],
          [-39, 231],
          [0, 255],
          [46, 231],
          [87, 240],
        ])
          pin(x, y);
        // Three diameters per wheel. Cancel the solver's rotation about the
        // drum center so each wheel turns around its own stationary axle.
        for (const [x, y, rate] of [
          [-94, -144, 1.5],
          [88, -32, -1.5],
          [-82, 108, 1.5],
        ]) {
          const omega = rate * c.speed;
          for (let i = 0; i < 3; i++) {
            const theta = rate * a + (i * PI) / 3;
            const dx = 40 * cos(theta),
              dy = 40 * sin(theta);
            bar(
              x - dx,
              y - dy,
              x + dx,
              y + dy,
              3,
              2,
              omega * y,
              -omega * x,
              omega,
            );
          }
        }
      }
      break;
    case "Pockets":
      for (const side of [-1, 1]) {
        for (const offset of [-1, 1])
          bar(
            side * 70 + offset * 46,
            -264,
            side * 70 + offset * 20,
            -190,
            3,
            2,
          );
        for (const [x, y] of [
          [154, -151],
          [198, -92],
          [114, -80],
          [62, -21],
          [222, 12],
          [147, 27],
          [95, 88],
          [182, 125],
          [38, 147],
        ])
          pin(side * x, y);
        for (const x of [32, 96, 160])
          bar(side * x, 177, side * x, Math.sqrt(289 ** 2 - x * x), 3, 2);
      }
      for (const y of [-146, 82, 172]) pin(0, y);
      break;
    case "Funnel":
      for (const side of [-1, 1]) {
        bar(83 * side, -268, 20 * side, -186, 4, 2);
        bar(178 * side, 57, 96 * side, 117, 3, 2);
        bar(39 * side, 161, 119 * side, 238, 4, 2);
        for (const [x, y] of [
          [201, 5],
          [222, 101],
          [155, 175],
          [42, 118],
        ])
          pin(side * x, y);
      }
      for (let j = 0; j < 5; j++)
        for (let i = 0; i <= j; i++) pin(71 * (i - j / 2), -164 + 32 * j);
      break;
    case "Levers":
    case "Slopes":
      for (const side of [-1, 1]) {
        const long = c.rotor_pins === "Slopes";
        const ys = long ? [-156, 0, 156] : [-190, -87, 39, 160];
        for (const y of ys) {
          const x = long ? 28 : y < 0 ? 25 : 72,
            span = long ? 180 : 90;
          bar(x * side, y + 34, (x + span) * side, y - 28, 4, 2);
          for (const dx of [0, span / 2, span]) pin((x + dx) * side, y + 56);
        }
      }
      break;
    case "Shallows":
      // The two halves of each shallow V slide together.
      for (let i = 0; i < 4; i++) {
        const y = [-160, -65, 65, 160][i];
        const span = [178, 198, 185, 168][i];
        const phase = (1 + 0.2 * i) * a;
        const dx = 18 * sin(phase);
        const vx = 18 * (1 + 0.2 * i) * c.speed * cos(phase);
        for (const side of [-1, 1]) {
          bar(dx, y, dx + side * span, y - 16, 3, 2, vx);
          pin(side * (span + 4), y - 6);
        }
      }
      for (const side of [-1, 1]) {
        pin(side * 78, -202);
        pin(side * 104, -117);
        pin(side * 98, -6);
        pin(side * 104, 111);
        pin(side * 59, 216);
      }
      for (const y of [-247, -117, 111]) pin(0, y);
      break;
    case "Staggered":
      for (const side of [-1, 1]) {
        for (const x of [123, 208]) pin(x * side, 0);
        for (const sign of [-1, 1]) {
          for (const x of [39, 117]) pin(x * side, 215 * sign);
          for (const x of [78, 156]) pin(x * side, 150 * sign);
          for (const x of [97, 189]) pin(x * side, 85 * sign);
        }
        pin(0, 150 * side);
      }
      break;
    case "Helix":
      // Five intervals per half turn. The strands share each crossing.
      for (let i = 0; i <= 15; i++) {
        const y = (i - 7.5) * 30.4;
        if (i % 5 === 0) pin(0, y);
        else {
          const x = 150 * sin((PI * i) / 5);
          pin(x, y);
          pin(-x, y);
        }
      }
      for (const side of [-1, 1]) {
        pin(side * 98, -156);
        pin(side * 98, 156);
      }
      break;
    case "Warped":
      // Ripple both coordinates and pass their derivatives to the solver.
      for (const side of [-1, 1]) {
        const point = (x: number, y: number) => {
          const ax = 1.4 * a + y / 52;
          const ay = 1.7 * a + x / 65;
          const u = x + 18 * sin(ax),
            v = y + 12 * cos(ay);
          bar(
            u,
            v,
            u,
            v,
            4,
            2,
            25.2 * c.speed * cos(ax),
            -20.4 * c.speed * sin(ay),
          );
        };
        for (let i = -2; i <= 2; i++) point(65 * i, side * 205);
        for (let i = 0; i < 6; i++) point(65 * (i - 2.5), side * 116);
        for (const sign of [-1, 1]) {
          point(104 * sign, side * 39);
          point(182 * sign, side * 39);
          point(226 * sign, side * 85);
        }
      }
      break;
    case "Pinwheels":
      for (const side of [-1, 1]) {
        for (const j of [-1, 0, 1]) {
          const x = side * (j ? 100 : 142),
            y = 155 * j;
          const rate = side * (j ? 1.7 : 2.1);
          const omega = rate * c.speed;
          // The collision engine takes angular velocity about the origin.
          // Offset the linear velocity so each axle stays fixed.
          for (const offset of [0, PI / 2]) {
            const angle = rate * a + offset;
            const dx = 34 * cos(angle),
              dy = 34 * sin(angle);
            bar(
              x - dx,
              y - dy,
              x + dx,
              y + dy,
              3,
              2,
              omega * y,
              -omega * x,
              omega,
            );
          }
        }
        for (const j of [-1, 1]) {
          pin(side * 58, j * 252);
          for (const x of [52, 155]) pin(side * x, j * 213);
          for (const x of [84, 195]) pin(side * x, j * 53);
          pin(side * 214, j * 155);
        }
        pin(0, side * 104);
      }
      break;
    case "Cascade":
      for (let row = 0; row < 5; row++) {
        const count = 2 ** row;
        const pitch = [0, 84, 68, 47, 30][row];
        for (let i = 0; i < count; i++)
          pin((i - (count - 1) / 2) * pitch, -220 + 92 * row);
      }
      for (let i = -8; i <= 8; i++) bar(14 * i, 178, 14 * i, 269, 2, 2);
      break;
    case "Trapdoors":
      for (let row = 0; row < 4; row++) {
        const count = row + 2,
          pitch = [170, 155, 116, 97][row];
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * pitch,
            y = -169 + 108 * row;
          const side = x <= 0 ? 1 : -1;
          const rate = 1.2 + 0.13 * row + 0.07 * i;
          const phase = rate * a;
          const angle = 0.53 * (1 - cos(phase));
          const omega = side * 0.53 * sin(phase) * rate * c.speed;
          const length = 62 - 6 * row;
          bar(
            x,
            y,
            x + side * length * cos(angle),
            y + length * sin(angle),
            3,
            2,
            omega * y,
            -omega * x,
            omega,
          );
          pin(x, y);
        }
      }
      for (const side of [-1, 1]) {
        pin(side * 130, -214);
        pin(side * 202, -116);
        pin(side * 96, -12);
        pin(side * 212, 104);
        pin(side * 144, 205);
        pin(side * 52, 205);
      }
      break;
    case "Chutes":
      for (const side of [-1, 1]) {
        for (let row = 0; row < 5; row++) {
          const y = -250 + 104 * row;
          const width = [121, 149, 168, 155, 130][row];
          const lip = side * (row === 2 ? 24 : 17);
          bar(side * width, y, lip, y + 77, 3, 2);
          bar(lip, y + 77, lip, y + 89, 3, 2);
          if (row < 4) {
            pin(side * (width - 45), y + 26);
            if (row !== 2) pin(side * 36, y + 62);
          }
        }
        pin(side * 48, 263);
      }
      break;
  }
}
