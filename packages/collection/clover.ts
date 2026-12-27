// Distances from the center of the sampled 13-column wall, from the waist out.
const outer = [2, 5, 6, 6, 6, 6, 5];
const inner = [0, 0, 0, 1, 1, 1, 2];

export function cloverBlocks(tiles: number) {
  const blocks = [];
  for (let j = 0; j < tiles; j++) {
    const y = (j + 0.5) / tiles - 0.5;
    const row = Math.round(13 * Math.abs(y));
    for (let i = 0; i < tiles; i++) {
      const x = (i + 0.5) / tiles - 0.5;
      const col = Math.round(13 * Math.abs(x));
      if (col < inner[row] || col > outer[row]) continue;
      blocks.push({ x: 433 * x, y: 390 * y, hp: 1, tone: 410 + 185 * y });
    }
  }
  return blocks;
}
