// Ground seen from above, asleep under mist until someone does something on it. Each spot is a
// place that can come to life. Everything eases toward where it was told to go, so a change on the
// ground is always something to watch and never a cut.
import { GROUND, MAP, MAX_SPOTS, VERTEX } from './shader.ts';

export interface Spot {
  /** Where on the stage, from 0 to 1 across and down. */
  x: number;
  y: number;
  /** How far its life reaches, as a share of the stage's height. */
  reach: number;
  /** From 0, asleep, to 1. */
  life: number;
}

export interface Look {
  /** The point of the photograph to keep in view when the stage is a different shape. */
  focus: readonly [number, number];
  /** Light added to red, green and blue, for a photograph taken dark or cold. */
  gain: readonly [number, number, number];
  /** How much of its colour the photograph keeps once it is awake. 1 is as it was taken. */
  rich: number;
}

const MAP_WIDTH = 320;
const MAX_WIDTH = 2560;
/** The mist moves slowly enough that more frames would not be seen. */
const FRAME_MS = 1000 / 30;
const EASE_PER_SECOND = 1.5;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Could not create a shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw new Error(`Shader failed to compile: ${gl.getShaderInfoLog(shader)}`);
  return shader;
}

function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.bindAttribLocation(program, 0, 'aPos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(`Program failed to link: ${gl.getProgramInfoLog(program)}`);
  return program;
}

/** The part of a photograph that fills a stage of another shape, as an offset and a size from 0 to 1. */
export function coverOf(
  photo: number,
  stage: number,
  [fx, fy]: readonly [number, number],
): [x: number, y: number, width: number, height: number] {
  const width = Math.min(1, stage / photo);
  const height = Math.min(1, photo / stage);
  const place = (at: number, size: number) => Math.min(1 - size, Math.max(0, at - size / 2));
  return [place(fx, width), place(fy, height), width, height];
}

export class LivingGround {
  readonly #canvas: HTMLCanvasElement;
  readonly #gl: WebGL2RenderingContext;
  readonly #mapping: WebGLProgram;
  readonly #painting: WebGLProgram;
  readonly #map: WebGLTexture;
  readonly #frameBuffer: WebGLFramebuffer;
  readonly #photo: HTMLImageElement;
  readonly #look: Look;
  readonly #resize: ResizeObserver;
  #spots: Spot[] = [];
  #wanted: Spot[] = [];
  #mist = 1;
  #wantedMist = 1;
  #clock = 0;
  #last = 0;
  #frame = 0;
  #running = false;

  constructor(canvas: HTMLCanvasElement, photo: HTMLImageElement, look: Look) {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.#canvas = canvas;
    this.#gl = gl;
    this.#photo = photo;
    this.#look = look;
    this.#mapping = link(gl, MAP);
    this.#painting = link(gl, GROUND);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    this.#texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

    gl.activeTexture(gl.TEXTURE1);
    this.#map = this.#texture();
    this.#frameBuffer = gl.createFramebuffer();

    this.#resize = new ResizeObserver(() => {
      this.#fit();
      if (!this.#running) this.#draw();
    });
    this.#resize.observe(canvas);
    this.#fit();
  }

  #texture(): WebGLTexture {
    const gl = this.#gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  }

  /** How the ground should be. It eases there while running, and goes straight there otherwise. */
  set(spots: readonly Spot[], mist: number) {
    this.#wanted = spots.slice(0, MAX_SPOTS).map((spot) => ({ ...spot }));
    this.#wantedMist = mist;
    // A spot that has just been added starts asleep where it stands.
    while (this.#spots.length < this.#wanted.length)
      this.#spots.push({ ...this.#wanted[this.#spots.length], life: 0 });
    this.#spots.length = this.#wanted.length;
    if (!this.#running) this.settle();
  }

  /** Go straight to how the ground should be, for people who prefer no motion. */
  settle() {
    this.#spots = this.#wanted.map((spot) => ({ ...spot }));
    this.#mist = this.#wantedMist;
    this.#draw();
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

  destroy() {
    this.stop();
    this.#resize.disconnect();
    this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  #fit() {
    const { clientWidth, clientHeight } = this.#canvas;
    const wide = Math.max(1, clientWidth);
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_WIDTH / wide);
    const [width, height] = [wide, Math.max(1, clientHeight)].map((side) => Math.round(side * ratio));
    if (this.#canvas.width === width && this.#canvas.height === height) return;
    this.#canvas.width = width;
    this.#canvas.height = height;
    const gl = this.#gl;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.#map);
    const down = Math.max(1, Math.round((MAP_WIDTH * height) / width));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, MAP_WIDTH, down, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#frameBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#map, 0);
  }

  #tick = (time: number) => {
    if (!this.#running) return;
    this.#frame = requestAnimationFrame(this.#tick);
    if (document.hidden || time - this.#last < FRAME_MS - 2) return;
    const dt = Math.min((time - this.#last) / 1000, 0.1);
    this.#last = time;
    this.#clock += dt;
    const k = 1 - Math.exp(-EASE_PER_SECOND * dt);
    this.#mist += (this.#wantedMist - this.#mist) * k;
    this.#spots.forEach((spot, i) => {
      const to = this.#wanted[i];
      for (const key of ['x', 'y', 'reach', 'life'] as const) spot[key] += (to[key] - spot[key]) * k;
    });
    this.#draw();
  };

  #draw() {
    const gl = this.#gl;
    const { width, height } = this.#canvas;
    const at = (program: WebGLProgram, name: string) => gl.getUniformLocation(program, name);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#frameBuffer);
    gl.viewport(0, 0, MAP_WIDTH, Math.max(1, Math.round((MAP_WIDTH * height) / width)));
    gl.useProgram(this.#mapping);
    gl.uniform1f(at(this.#mapping, 'uAspect'), width / height);
    gl.uniform1f(at(this.#mapping, 'uTime'), this.#clock);
    gl.uniform1i(at(this.#mapping, 'uCount'), this.#spots.length);
    if (this.#spots.length > 0)
      gl.uniform4fv(
        at(this.#mapping, 'uSpots'),
        // The stage counts down from the top, the shader up from the bottom.
        this.#spots.flatMap(({ x, y, reach, life }) => [x, 1 - y, reach, life]),
      );
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.#painting);
    gl.uniform1i(at(this.#painting, 'uPhoto'), 0);
    gl.uniform1i(at(this.#painting, 'uMap'), 1);
    const { naturalWidth, naturalHeight } = this.#photo;
    gl.uniform4fv(
      at(this.#painting, 'uCover'),
      coverOf(naturalWidth / naturalHeight, width / height, this.#look.focus),
    );
    gl.uniform1f(at(this.#painting, 'uMist'), this.#mist);
    gl.uniform3fv(at(this.#painting, 'uGain'), [...this.#look.gain]);
    gl.uniform1f(at(this.#painting, 'uRich'), this.#look.rich);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
