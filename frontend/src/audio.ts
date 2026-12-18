import type { Cue, Scene } from "../../packages/core";
let ctx: AudioContext | undefined;
export function unlock() {
  ctx ??= new AudioContext();
  void ctx.resume();
}
export function sound(c: Scene, e: Cue) {
  if (!ctx || !c.audio) return;
  const t = ctx.currentTime;
  for (const n of [1, 4.01]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = e.hz * n;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(
      c.volume * (n === 1 ? 0.28 : 0.073),
      t + 0.002,
    );
    g.gain.exponentialRampToValueAtTime(0.0001, t + (n === 1 ? 0.33 : 0.1));
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(t + 0.34);
  }
}
