// Soft sound cues, synthesized in the browser and off by default. Nothing plays
// until the visitor turns sound on, and the preference is remembered.
import { useEffect, useState } from 'react';

const KEY = 'bluevoice.sound';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let listeners: Array<(on: boolean) => void> = [];
let on = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

function ensure() {
  if (ctx) return ctx;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
  return ctx;
}

export function setSound(v: boolean) {
  on = v;
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* ignore */
  }
  if (v) {
    const c = ensure();
    c?.resume();
  }
  listeners.forEach((l) => l(v));
}
export function soundOn() {
  return on;
}

export function useSound(): [boolean, (v: boolean) => void] {
  const [s, set] = useState(on);
  useEffect(() => {
    const l = (v: boolean) => set(v);
    listeners.push(l);
    return () => {
      listeners = listeners.filter((x) => x !== l);
    };
  }, []);
  return [s, setSound];
}

type Cue = 'week' | 'open' | 'round' | 'pause' | 'note' | 'tap' | 'pour' | 'run';

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, slide?: number) {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Play a cue if sound is on. Quiet, short, wooden rather than electronic. */
export function cue(kind: Cue) {
  if (!on) return;
  const c = ensure();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  switch (kind) {
    case 'week':
      tone(220, 0.09, 'triangle', 0.5);
      break;
    case 'tap':
      tone(660, 0.05, 'sine', 0.35);
      break;
    case 'pour':
      tone(880 + Math.random() * 120, 0.05, 'sine', 0.25);
      break;
    case 'note':
      tone(392, 0.16, 'triangle', 0.45);
      break;
    case 'open':
      tone(392, 0.22, 'triangle', 0.5);
      tone(587, 0.3, 'triangle', 0.45, 0.12);
      tone(784, 0.4, 'sine', 0.3, 0.24);
      break;
    case 'round':
      tone(262, 0.5, 'triangle', 0.4);
      tone(330, 0.5, 'triangle', 0.3, 0.02);
      tone(392, 0.6, 'sine', 0.3, 0.04);
      break;
    case 'pause':
      tone(196, 0.3, 'triangle', 0.4, 0, 150);
      break;
    case 'run':
      tone(330, 0.12, 'triangle', 0.4);
      tone(440, 0.12, 'triangle', 0.4, 0.1);
      tone(554, 0.2, 'triangle', 0.4, 0.2);
      break;
  }
}
