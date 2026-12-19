import type { Cue, Scene } from "../../packages/core";
let ctx: AudioContext | undefined;
export function unlock() {
  ctx ??= new AudioContext();
  void ctx.resume();
}
export function sound(c: Scene, e: Cue) {
  if (!ctx || !c.audio) return;
  const t = ctx.currentTime;
  const burst = e.kind === "burst";
  for (const n of burst ? [145, 1200, 1800] : [1, 4.01]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = burst ? n : e.hz * n;
    if (burst && n === 145) {
      o.frequency.setValueAtTime(n, t);
      o.frequency.linearRampToValueAtTime(35, t + 1 / 3);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(
      c.volume * (burst ? (n === 145 ? 0.55 : 0.11) : n === 1 ? 0.28 : 0.073),
      t + 0.002,
    );
    g.gain.exponentialRampToValueAtTime(
      0.0001,
      t + (n === 1 || n === 145 ? 0.33 : 0.1),
    );
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(t + 0.34);
  }
}
