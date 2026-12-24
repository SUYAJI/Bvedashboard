// Sound for the show: short soft tones when something is signed or sent, and nothing in between.
// There are no audio files and no background sound. It is off until the member turns it on.
const KEY = 'bluevoice.sound';
let on = false;
try {
  on = localStorage.getItem(KEY) === 'on';
} catch {
  /* storage unavailable */
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let echo: DelayNode | null = null;
const listeners = new Set<() => void>();

const SCALE = [220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.25];

function build() {
  if (ctx || typeof window === 'undefined') return;
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = on ? 1 : 0;
  master.connect(ctx.destination);

  echo = ctx.createDelay(1);
  echo.delayTime.value = 0.36;
  const fb = ctx.createGain();
  fb.gain.value = 0.32;
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  echo.connect(fb).connect(echo);
  echo.connect(wet).connect(master);
}

export const sound = {
  get on() {
    return on;
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  /** Call from a tap, so the browser allows sound. */
  start() {
    build();
    if (ctx?.state === 'suspended') void ctx.resume();
  },
  set(next: boolean) {
    on = next;
    try {
      localStorage.setItem(KEY, next ? 'on' : 'off');
    } catch {
      /* storage unavailable */
    }
    if (next) this.start();
    if (master && ctx) master.gain.linearRampToValueAtTime(next ? 1 : 0, ctx.currentTime + 0.4);
    listeners.forEach((l) => l());
  },
  /** A soft tone. Steps of the scale, so any two sound fine together. */
  tone(step = 0, when = 0, level = 0.07) {
    if (!on || !ctx || !master || !echo) return;
    const t = ctx.currentTime + when;
    const f = SCALE[((step % SCALE.length) + SCALE.length) % SCALE.length];
    for (const [mult, g] of [
      [1, level],
      [2, level * 0.28],
    ]) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * mult;
      og.gain.setValueAtTime(0, t);
      og.gain.linearRampToValueAtTime(g, t + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(og);
      og.connect(master);
      og.connect(echo);
      o.start(t);
      o.stop(t + 1.7);
    }
  },
  chord(steps: number[]) {
    steps.forEach((s, i) => this.tone(s, i * 0.11, 0.055));
  },
};
