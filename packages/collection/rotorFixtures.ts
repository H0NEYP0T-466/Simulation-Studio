import type { Segment } from "./drives";
import type { Machine } from "./machines";
import { PI, cos, sin } from "./system";

// Index 2 fixtures deflect marbles without multiplying them.
export function rotorFixtures(m: Machine, bar: Segment) {
  const { a, c } = m;
  const pin = (x: number, y: number) => bar(x, y, x, y, 4, 2);
  switch (c.rotor_pins) {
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
