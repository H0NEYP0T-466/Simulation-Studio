import { polygon } from "./inkScene";
import { type Pen, disk, ring, line, text, cos, sin, T } from "./system";

export const cards: Record<string, [string, string]> = {
  Giza: ["Landmarks", "Egypt"],
  Lahore: ["Landmarks", "Pakistan"],
  Agra: ["Landmarks", "India"],
  Paris: ["Landmarks", "France"],
  Honshu: ["Landmarks", "Japan"],
  "Rio de Janeiro": ["Landmarks", "Brazil"],
  Sydney: ["Landmarks", "Australia"],
  Aventador: ["Cars", "Lamborghini"],
  F40: ["Cars", "Ferrari"],
  "911": ["Cars", "Porsche"],
  Chiron: ["Cars", "Bugatti"],
  Supra: ["Cars", "Toyota"],
  "Red Panda": ["Animals", "Himalayan forests"],
  Tiger: ["Animals", "Striped hunter"],
  Macaw: ["Animals", "Scarlet wings"],
  Giraffe: ["Animals", "African savanna"],
  "Dragon Fruit": ["Fruit", "Pitaya"],
  Kiwi: ["Fruit", "Green center"],
  Pineapple: ["Fruit", "Tropical crown"],
  Strawberry: ["Fruit", "Red and sweet"],
  PUBG: ["Games", "Battlegrounds"],
  "Call of Duty": ["Games", "COD"],
  "Rocket League": ["Games", "Car soccer"],
  Minecraft: ["Games", "Block world"],
  Valorant: ["Games", "Five versus five"],
  "Babar Azam": ["Cricket", "Pakistan #56"],
  "Virat Kohli": ["Cricket", "India #18"],
  "MS Dhoni": ["Cricket", "India #7"],
  "Lionel Messi": ["Football", "Argentina #10"],
  "C. Ronaldo": ["Football", "Portugal #7"],
  "Neymar Jr": ["Football", "Brazil #10"],
};
const dark = "#172536",
  cream = "#ffefcb";
function oval(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  angle = 0,
) {
  g.beginPath();
  g.ellipse(x, y, w, h, angle, 0, T);
  g.fillStyle = color;
  g.fill();
}
function rect(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function landmark(g: Pen, s: string) {
  if (s === "Giza") {
    disk(g, 387, 93, 51, "#fff5b1");
    rect(g, 0, 320, 512, 192, "#e9af58");
    for (const [x, y, r] of [
      [90, 325, 122],
      [420, 334, 136],
      [247, 408, 226],
    ]) {
      const tip = y - r * 1.31;
      polygon(g, "#e6ae5a", x - r, y, x, tip, x + 0.38 * r, y);
      polygon(g, "#82442e", x + 0.38 * r, y, x, tip, x + r, y - 13);
      for (let j = 1; j <= 18; j++) {
        const f = j / 19;
        line(
          g,
          x - r * f,
          tip + (y - tip) * f,
          x + r * 0.38 * f,
          tip + (y - tip) * f,
          "#67352355",
          2,
        );
      }
    }
    polygon(g, "#ffc86b", 0, 450, 147, 429, 512, 470, 512, 512, 0, 512);
    return;
  }
  const taj = s === "Agra";
  if (s === "Lahore" || taj) {
    const stone = taj ? "#fff7de" : "#bb6245",
      trim = taj ? "#c9b992" : "#f8d096";
    rect(g, 0, 380, 512, 132, taj ? "#478851" : "#e4b994");
    if (taj) polygon(g, "#87cdd9", 130, 512, 243, 374, 269, 374, 382, 512);
    for (const x of [35, 95, 417, 477]) {
      polygon(g, stone, x - 16, 400, x - 9, 106, x + 9, 106, x + 16, 400);
      for (let i = 0; i < 4; i++) rect(g, x - 16, 108 + i * 71, 32, 7, trim);
      disk(g, x, 101, 14, stone);
      line(g, x, 96, x, 69, trim, 3);
    }
    rect(g, 30, 270, 452, 125, stone);
    for (let i = 0; i < 13; i++) {
      const x = 53 + i * 34;
      disk(g, x, 333, 13, dark);
      rect(g, x - 13, 333, 26, 59, dark);
    }
    for (const x of [142, 370, 256]) {
      const r = x === 256 ? 84 : 46,
        y = 260 - r * 0.94;
      line(g, x, y - r, x, y - r - 42, "#765435", 4);
      disk(g, x, y, r, cream);
      polygon(
        g,
        cream,
        x - r * 0.67,
        y - r * 0.74,
        x,
        y - r - 25,
        x + r * 0.67,
        y - r * 0.74,
      );
      oval(g, x - r * 0.4, y, r * 0.18, r * 0.67, "#fff8e7");
      rect(g, x - r, y + r * 0.27, 2 * r, 1.4 * r, stone);
      rect(g, x - r, y + r * 0.27, 2 * r, 7, trim);
    }
    rect(g, 172, 226, 168, 168, stone);
    rect(g, 187, 229, 138, 158, trim);
    rect(g, 195, 237, 122, 154, stone);
    disk(g, 256, 314, 47, dark);
    rect(g, 209, 314, 94, 81, dark);
    polygon(g, dark, 212, 300, 256, 251, 300, 300);
  } else if (s === "Paris") {
    rect(g, 0, 424, 512, 88, "#7c8897");
    rect(g, 81, 90, 350, 113, cream);
    for (const x of [81, 317]) {
      rect(g, x, 182, 114, 252, cream);
      rect(g, x + 12, 249, 89, 119, "#d3b988");
      for (let i = 0; i < 4; i++)
        oval(
          g,
          x + 28 + 18 * i,
          306 + 12 * cos(i),
          10,
          41,
          "#9c8b72",
          0.2 * sin(i),
        );
      for (const y of [230, 368, 415]) rect(g, x - 4, y, 122, 10, "#aa9472");
    }
    ring(g, 256, 271, 86, cream, 51, Math.PI, T);
    for (let i = 0; i < 4; i++) rect(g, 68, 95 + i * 19, 376, 6, "#98876f");
    for (let i = 0; i < 12; i++) disk(g, 96 + i * 29, 167, 9, "#bfab84");
  } else if (s === "Honshu") {
    rect(g, 0, 358, 512, 154, "#47698a");
    polygon(g, "#38517c", -30, 360, 221, 135, 284, 135, 540, 360);
    polygon(
      g,
      "#fff",
      134,
      214,
      221,
      135,
      284,
      135,
      375,
      214,
      310,
      194,
      277,
      241,
      251,
      184,
      223,
      224,
      206,
      196,
    );
    for (let i = 0; i < 20; i++)
      line(g, 91 + i * 6, 370 + 6 * i, 405 - i * 6, 370 + 6 * i, "#718dae", 3);
  } else if (s === "Rio de Janeiro") {
    for (let i = 0; i < 11; i++)
      disk(g, i * 53, 406 + 64 * sin(i), 119, i % 2 ? "#346258" : "#224342");
    rect(g, 171, 405, 170, 92, "#83756a");
    disk(g, 256, 95, 26, cream);
    polygon(
      g,
      cream,
      34,
      127,
      221,
      118,
      256,
      128,
      293,
      118,
      478,
      127,
      468,
      155,
      317,
      190,
      303,
      407,
      198,
      407,
      191,
      190,
      43,
      155,
    );
    for (let i = 0; i < 5; i++)
      line(g, 229 + i * 14, 163, 212 + i * 20, 399, "#e0cfb1", 5);
  } else {
    rect(g, 0, 345, 512, 167, "#236794");
    rect(g, 0, 318, 512, 39, "#b58854");
    for (const [x, y, w] of [
      [330, 163, 146],
      [125, 79, 222],
      [26, 173, 186],
      [214, 208, 153],
    ]) {
      g.beginPath();
      g.moveTo(x + 49, 317);
      g.lineTo(x, y);
      g.quadraticCurveTo(x + w, 174, x + w, 317);
      g.fillStyle = cream;
      g.fill();
      polygon(g, "#dfc39e", x, y, x + 49, 317, x + w * 0.73, 317);
    }
    for (let i = 0; i < 36; i++)
      line(
        g,
        188 + 111 * cos(i),
        363 + i * 4,
        260 + 111 * cos(i),
        363 + i * 4,
        "#edc99d99",
        3,
      );
  }
}
function car(g: Pen, s: string) {
  const red = s === "Aventador" || s === "F40",
    blue = s === "Chiron",
    round = s === "911";
  const body = red ? "#fa3739" : blue ? "#26a2ed" : "#f1f3fc";
  rect(g, 0, 225, 512, 295, "#75808b");
  rect(g, 0, 192, 512, 47, "#405442");
  for (let i = 0; i < 6; i++) rect(g, 105 * i, 376, 60, 7, "#e3d5c0");
  if (s === "Supra") {
    g.translate(512, 0);
    g.scale(-1, 1);
  }
  oval(g, 253, 342, 239, 25, "#12172188");
  if (s === "F40") {
    rect(g, 41, 152, 18, 111, body);
    rect(g, 19, 139, 114, 16, body);
  }
  const roof = round ? 144 : blue ? 155 : 179;
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(26, 249);
  g.lineTo(102, 211);
  if (s === "Aventador") {
    g.lineTo(196, 169);
    g.lineTo(267, 169);
    g.lineTo(375, 222);
    g.lineTo(474, 260);
  } else if (round) {
    g.bezierCurveTo(164, 188, 152, 132, 245, 132);
    g.bezierCurveTo(316, 132, 314, 214, 390, 218);
    g.quadraticCurveTo(457, 210, 471, 278);
  } else {
    g.quadraticCurveTo(174, roof - 54, 290, roof);
    g.lineTo(367, 217);
    g.lineTo(459, 245);
  }
  g.lineTo(494, 315);
  g.lineTo(429, 325);
  g.lineTo(29, 312);
  g.fill();
  polygon(g, dark, 134, 208, 191, roof + 6, 277, roof + 7, 292, 211);
  polygon(g, dark, 288, roof + 9, 315, roof + 19, 367, 216, 304, 211);
  polygon(g, "#fff8", 300, 226, 390, 230, 461, 255, 421, 254);
  if (blue) {
    ring(g, 242, 237, 80, "#e1e6fa", 9, 1.6, 4.5);
    oval(g, 460, 289, 16, 26, dark);
  } else if (s === "Aventador") polygon(g, dark, 153, 238, 231, 258, 192, 298);
  else if (s === "F40") disk(g, 235, 264, 31, "#fff");
  else line(g, 181, 284, 307, 273, "#8390a2", 4);
  if (s === "F40") {
    line(g, 30, 260, 197, 260, dark, 6);
    line(g, 270, 260, 426, 260, dark, 6);
    for (let i = 0; i < 4; i++)
      line(g, 72 + i * 12, 218, 65 + i * 12, 242, dark, 5);
  } else if (s === "Supra") {
    rect(g, 34, 161, 17, 100, body);
    rect(g, 22, 150, 105, 14, body);
    polygon(g, dark, 388, 292, 472, 279, 488, 307, 404, 310);
  } else if (s === "Aventador") {
    polygon(g, dark, 387, 288, 476, 277, 453, 311, 414, 311);
    polygon(g, "#a01627", 30, 250, 90, 242, 38, 296);
  }
  if (round) oval(g, 425, 244, 23, 19, "#f7eeae");
  else polygon(g, "#fffcef", 393, 238, 460, 257, 428, 267);
  for (const x of [106, 355]) {
    disk(g, x, 309, 54, dark);
    ring(g, x, 309, 37, "#d7d8d7", 6);
    for (let j = 0; j < 7; j++)
      line(
        g,
        x,
        309,
        x + 33 * cos((j * T) / 7),
        309 + 33 * sin((j * T) / 7),
        "#a0aebc",
        5,
      );
    disk(g, x, 309, 9, "#f49057");
  }
}
function animal(g: Pen, s: string) {
  for (let i = 0; i < 90; i++)
    disk(
      g,
      256 + 267 * cos(17 * i),
      247 + 251 * sin(27 * i),
      24 + 18 * cos(i),
      ["#273e2b", "#779456", "#c3bb6a", "#296752"][i % 4],
    );
  line(g, -40, 455, 541, 305, "#543320", 40);
  if (s === "Macaw") {
    polygon(g, "#c72a34", 185, 274, 492, 441, 286, 243);
    oval(g, 228, 214, 76, 146, "#e63727", -0.67);
    disk(g, 148, 129, 68, "#ff4128");
    oval(g, 125, 125, 42, 38, cream);
    disk(g, 130, 117, 9, dark);
    polygon(g, dark, 98, 127, 51, 165, 99, 177);
    for (let i = 0; i < 3; i++)
      oval(
        g,
        306 - i * 42,
        279 - i * 40,
        115 - i * 17,
        38,
        ["#173c91", "#4280cd", "#fed641"][i],
        0.61,
      );
  } else if (s === "Giraffe") {
    rect(g, 0, 403, 512, 109, "#d99c53");
    oval(g, 213, 346, 125, 69, "#efb055");
    for (const x of [110, 163, 234, 293])
      line(g, x, 345, x - 17, 499, "#efb055", 20);
    line(g, 268, 331, 363, 88, "#efb055", 68);
    oval(g, 372, 85, 68, 34, "#efb055", 0.25);
    for (let j = 0; j < 9; j++)
      disk(g, 270 + 10 * j, 319 - 26 * j, 13, "#87422a");
    for (let j = 0; j < 18; j++)
      disk(g, 134 + 30 * (j % 6), 315 + 28 * Math.floor(j / 6), 11, "#87422a");
    for (const x of [343, 373]) line(g, x, 65, x - 6, 20, "#754731", 11);
    disk(g, 378, 79, 7, dark);
  } else {
    const tiger = s === "Tiger",
      fur = tiger ? "#f5a239" : "#ab3727";
    oval(g, 198, 298, 153, 90, fur, -0.17);
    for (const x of [269, 415]) {
      disk(g, x, 132, 53, cream);
      disk(g, x, 132, 35, dark);
    }
    disk(g, 342, 213, 119, fur);
    if (tiger)
      for (let j = 0; j < 7; j++)
        polygon(
          g,
          dark,
          62 + j * 30,
          245 - j * 6,
          84 + j * 30,
          243 - j * 6,
          108 + j * 30,
          323 - j * 6,
        );
    else oval(g, 162, 348, 91, 43, dark);
    for (const d of [-1, 1]) {
      oval(g, 342 + d * 60, 219, 38, 63, cream, 0.52 * d);
      oval(g, 342 + d * 48, 214, 27, 26, dark);
      disk(g, 334 + d * 48, 207, 6, "#fff");
      if (tiger)
        for (let i = 0; i < 3; i++)
          polygon(
            g,
            dark,
            342 + 28 * d * i,
            104 + i * 9,
            342 + 28 * d * i + 17,
            106 + i * 9,
            347 + 22 * d * i,
            168,
          );
      oval(g, 342 + d * 23, 265, 34, 33, cream);
    }
    oval(g, 342, 249, 22, 15, dark);
  }
}
function fruit(g: Pen, s: string) {
  rect(g, 0, 0, 512, 512, "#fff6de");
  if (s === "Dragon Fruit") {
    for (const x of [142, 368]) {
      for (let i = -1; i <= 1; i++)
        polygon(
          g,
          "#7e9932",
          x - 56,
          162,
          x + 61 * i,
          22 + 52 * Math.abs(i),
          x + 48,
          178,
        );
      oval(g, x, 275, 111, 164, "#d11c59");
      if (x === 142) {
        for (let j = 0; j < 4; j++)
          for (let i = -1; i <= 1; i++) {
            const u = x + i * 64,
              y = 198 + j * 55;
            polygon(g, "#f55072", u - 25, y, u + 25, y, u + 16 * i, y + 60);
            polygon(g, "#9db744", u - 17, y, u + 17, y, u + 31 * i, y - 35);
          }
      } else {
        oval(g, x, 275, 90, 143, "#fff");
        for (let i = 0; i < 132; i++)
          oval(
            g,
            x + 84 * Math.sqrt(i / 132) * cos(2.4 * i),
            275 + 137 * Math.sqrt(i / 132) * sin(2.4 * i),
            2,
            4,
            dark,
            i,
          );
      }
    }
  } else if (s === "Kiwi") {
    rect(g, 0, 245, 512, 267, "#151426");
    for (let i = 0; i < 9; i++) {
      const x = 96 + 154 * (i % 3) + 17 * sin(i),
        y = 60 + 77 * Math.floor(i / 3);
      oval(g, x, y, 72, 41, "#957036", 0.2 * cos(i));
      oval(g, x - 12, y - 8, 44, 19, "#b79359", 0.2 * cos(i));
      if (i < 5) {
        const u = 90 + i * 83,
          v = 382 + 50 * sin(i * 2);
        disk(g, u, v, 78, "#9c7045");
        disk(g, u, v, 71, "#b6d94a");
        disk(g, u, v, 25, cream);
        for (let j = 0; j < 27; j++) {
          const a = (j * T) / 27;
          line(
            g,
            u + 21 * cos(a),
            v + 21 * sin(a),
            u + 66 * cos(a),
            v + 66 * sin(a),
            "#dfe894",
            3,
          );
          oval(g, u + 38 * cos(a), v + 38 * sin(a), 5, 2, dark, a);
        }
      }
    }
  } else if (s === "Pineapple") {
    rect(g, 0, 0, 512, 512, "#294b2b");
    for (let i = 0; i < 24; i++)
      polygon(
        g,
        i % 2 ? "#6c9442" : "#426e3e",
        256,
        512,
        256 + 530 * cos(i),
        510 - 480 * Math.abs(sin(i)),
        310,
        512,
      );
    for (let i = -3; i <= 3; i++)
      polygon(
        g,
        i % 2 ? "#61934b" : "#9bbe46",
        198,
        203,
        256 + 50 * i,
        6 + 20 * Math.abs(i),
        315,
        208,
      );
    oval(g, 256, 324, 126, 163, "#9f522f");
    for (let j = -4; j <= 4; j++)
      for (let i = -3; i <= 3; i++) {
        const x = 256 + 33 * i + 16 * (j % 2),
          y = 324 + 34 * j;
        if (((x - 256) / 114) ** 2 + ((y - 324) / 154) ** 2 > 1) continue;
        polygon(g, "#ffc757", x, y - 24, x + 22, y, x, y + 24, x - 22, y);
        polygon(g, "#d88b31", x - 14, y - 3, x + 14, y - 3, x, y + 16);
      }
  } else {
    rect(g, 0, 0, 512, 512, "#212839");
    oval(g, 230, 260, 177, 154, "#b9172f");
    oval(g, 322, 260, 144, 120, "#e5233d");
    oval(g, 226, 258, 148, 130, "#e5233d");
    oval(g, 225, 178, 91, 35, "#ff6f69", -0.21);
    for (let i = 0; i < 105; i++) {
      const x = 272 + 180 * Math.sqrt(i / 105) * cos(i * 2.4),
        y = 260 + 126 * Math.sqrt(i / 105) * sin(i * 2.4);
      oval(g, x, y, 6, 3, "#ffdb80", 0.4);
    }
    for (let i = -2; i <= 2; i++)
      polygon(
        g,
        i % 2 ? "#8dc942" : "#498048",
        47,
        223,
        149 - 26 * Math.abs(i),
        253 + 69 * i,
        47,
        294,
      );
  }
}
function quiz(g: Pen, s: string) {
  const [group, clue] = cards[s];
  rect(g, 0, 0, 512, 512, "#10182b");
  disk(g, 256, 256, 246, "#1f2c4b");
  if (group === "Games") {
    const [top, bottom, accent] = (
      {
        PUBG: ["PUBG", "Battlegrounds", "#ffd466"],
        "Call of Duty": ["Call of", "Duty", "#d5ef8a"],
        "Rocket League": ["Rocket", "League", "#84c6ff"],
        Minecraft: ["Mine", "Craft", "#96df8a"],
        Valorant: ["Valorant", "5 vs 5", "#ff7981"],
      } as Record<string, string[]>
    )[s];
    for (let i = 0; i < 12; i++)
      disk(
        g,
        256 + 216 * cos((T * i) / 12),
        256 + 216 * sin((T * i) / 12),
        5,
        accent,
      );
    rect(g, 23, 139, 466, 230, "#10182b");
    line(g, 55, 251, 457, 251, accent, 4);
    text(
      g,
      256,
      200,
      top.toUpperCase(),
      accent,
      Math.min(97, 660 / top.length),
    );
    text(
      g,
      256,
      307,
      bottom.toUpperCase(),
      "#fff",
      Math.min(92, 670 / bottom.length),
    );
  } else {
    const [country, num] = clue.split(" #");
    const [body, trim, ink] = (
      {
        Pakistan: ["#23bd7f", "#b6f271", "#fff"],
        India: ["#176cbc", "#ffad46", "#fff"],
        Argentina: ["#fff", "#96d4f1", dark],
        Portugal: ["#d51f41", "#29865b", "#fff"],
        Brazil: ["#ffe352", "#177844", dark],
      } as Record<string, string[]>
    )[country];
    polygon(
      g,
      body,
      15,
      185,
      86,
      78,
      177,
      50,
      335,
      50,
      426,
      78,
      497,
      185,
      419,
      245,
      391,
      205,
      391,
      468,
      121,
      468,
      121,
      205,
      93,
      245,
    );
    if (country === "Argentina")
      for (let i = 0; i < 3; i++) rect(g, 136 + 94 * i, 68, 49, 400, trim);
    for (const d of [-1, 1])
      line(g, 256 + 224 * d, 161, 256 + 149 * d, 219, trim, 13);
    oval(g, 256, 50, 73, 47, trim);
    oval(g, 256, 43, 68, 42, "#10182b");
    text(g, 256, 153, country.toUpperCase(), ink, 37);
    text(g, 256, 299, num, ink, 186);
    text(g, 256, 423, group.toUpperCase(), ink, 23);
  }
}
export function cutPicture(s: string, seed: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 410);
  sky.addColorStop(0, s === "Lahore" ? "#a6b5cd" : "#498eda");
  sky.addColorStop(1, "#ffe0ad");
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14; i++)
    oval(
      g,
      252 + 281 * cos(i + seed),
      92 + 58 * sin(i * 8 + seed),
      64,
      12,
      "#fff3",
    );
  const group = cards[s][0];
  if (group === "Landmarks") landmark(g, s);
  else if (group === "Cars") car(g, s);
  else if (group === "Animals") animal(g, s);
  else if (group === "Fruit") fruit(g, s);
  else quiz(g, s);
  return c;
}
