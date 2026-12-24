// Blue's sphere: a glass ball holding sheets of light, drawn by one fragment shader on a
// transparent canvas so it can sit on any surface. Values ease toward their targets, so a change of
// state or colour never jumps.
import { FRAGMENT, VERTEX } from './shader.ts';
import {
  PALETTES,
  STATES,
  type Motion,
  type OrbState,
  type PaletteId,
  type Rgb,
  type Tones,
} from './states.ts';

const MAX_PIXEL_RATIO = 2;
const EASE_PER_SECOND = 3.2;
const UNIFORMS = [
  'uRes',
  'uTime',
  'uClock',
  'uAmp',
  'uSpread',
  'uWobble',
  'uGlow',
  'uBody',
  'uDeep',
  'uMid',
  'uLight',
] as const;
const MOTION_KEYS = ['speed', 'amp', 'spread', 'wobble', 'glow', 'voice', 'body'] as const;
const TONE_KEYS = ['deep', 'mid', 'light'] as const;

type Look = Motion & Tones & { body: number };

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Could not create a shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader failed to compile: ${log}`);
  }
  return shader;
}

/** A stand-in for a voice level: irregular bursts with short rests. */
export function voiceLevel(t: number): number {
  const syllables = Math.max(0, Math.sin(t * 9.1) * 0.6 + Math.sin(t * 5.3 + 1.2) * 0.4);
  const phrase = Math.max(0, Math.sin(t * 1.1) * 0.5 + 0.6);
  return Math.min(1, syllables * phrase * 1.4);
}

const copy = (look: Look): Look => ({
  ...look,
  deep: [...look.deep],
  mid: [...look.mid],
  light: [...look.light],
});

export class BlueOrb {
  readonly #canvas: HTMLCanvasElement;
  readonly #gl: WebGL2RenderingContext;
  readonly #uniforms = new Map<string, WebGLUniformLocation | null>();
  readonly #observers: Array<ResizeObserver | IntersectionObserver> = [];
  readonly #target: Look = { ...STATES.idle, body: 0.16, ...PALETTES.blue };
  #now: Look;
  #frame = 0;
  #last = 0;
  #flow = 0;
  #clock = 0;
  #running = false;
  #visible = true;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.#canvas = canvas;
    this.#gl = gl;

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Program failed to link: ${gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    for (const name of UNIFORMS) this.#uniforms.set(name, gl.getUniformLocation(program, name));

    this.#now = copy(this.#target);
    const resize = new ResizeObserver(() => {
      this.#resize();
      if (!this.#running) this.#draw();
    });
    resize.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      this.#visible = entry.isIntersecting;
    });
    seen.observe(canvas);
    this.#observers.push(resize, seen);
    this.#resize();
  }

  setState(state: OrbState) {
    Object.assign(this.#target, STATES[state]);
  }

  setPalette(palette: PaletteId) {
    Object.assign(this.#target, PALETTES[palette]);
  }

  /** Light grounds want a milkier ball; dark grounds a clearer one. */
  setGround(ground: 'light' | 'dark') {
    this.#target.body = ground === 'dark' ? 0.16 : 0.5;
  }

  start() {
    if (this.#running) return;
    this.#running = true;
    this.#last = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
  }

  stop() {
    this.#running = false;
    cancelAnimationFrame(this.#frame);
  }

  /** Draw one frame at a given time, for people who prefer no motion. */
  drawAt(seconds: number) {
    this.#now = copy(this.#target);
    this.#flow = seconds * this.#target.speed;
    this.#clock = seconds;
    this.#draw();
  }

  destroy() {
    this.stop();
    this.#observers.forEach((o) => o.disconnect());
    this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  #resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const width = Math.max(1, Math.round(this.#canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(this.#canvas.clientHeight * ratio));
    if (this.#canvas.width !== width || this.#canvas.height !== height) {
      this.#canvas.width = width;
      this.#canvas.height = height;
    }
    this.#gl.viewport(0, 0, width, height);
  }

  #tick = (time: number) => {
    if (!this.#running) return;
    const dt = Math.min((time - this.#last) / 1000, 0.1);
    this.#last = time;
    if (this.#visible && !document.hidden) {
      const k = 1 - Math.exp(-EASE_PER_SECOND * dt);
      for (const key of MOTION_KEYS) this.#now[key] += (this.#target[key] - this.#now[key]) * k;
      for (const key of TONE_KEYS) {
        const from = this.#now[key];
        const to = this.#target[key];
        this.#now[key] = from.map((v, i) => v + (to[i] - v) * k) as Rgb;
      }
      this.#flow += dt * this.#now.speed;
      this.#clock += dt;
      this.#draw();
    }
    this.#frame = requestAnimationFrame(this.#tick);
  };

  #draw() {
    const gl = this.#gl;
    const u = (name: (typeof UNIFORMS)[number]) => this.#uniforms.get(name) ?? null;
    const s = this.#now;
    const voice = s.voice * voiceLevel(this.#clock);
    gl.uniform2f(u('uRes'), this.#canvas.width, this.#canvas.height);
    gl.uniform1f(u('uTime'), this.#flow);
    gl.uniform1f(u('uClock'), this.#clock);
    gl.uniform1f(u('uAmp'), s.amp + voice * 0.12);
    gl.uniform1f(u('uSpread'), s.spread);
    gl.uniform1f(u('uWobble'), s.wobble + voice * 0.03);
    gl.uniform1f(u('uGlow'), s.glow + voice * 0.5);
    gl.uniform1f(u('uBody'), s.body);
    gl.uniform3fv(u('uDeep'), s.deep);
    gl.uniform3fv(u('uMid'), s.mid);
    gl.uniform3fv(u('uLight'), s.light);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
