// The city at night, the way the console shows it. One scene stands behind all seven areas. Going
// from one to another moves the camera and what stands on the ground, and never cuts.
import { Camera, Geometry, Mesh, Program, Renderer, Texture, Transform, type OGLRenderingContext } from 'ogl';
import type { Page } from '../../../show/live.ts';
import { LAYERS, type AreaId, type LayerId } from '../areas.ts';
import { COMMUNITIES } from '../communities.ts';
import { between, daysOf, type Days } from './days.ts';
import { beside, CITY_DEPTH, CITY_WIDTH, COUNTRY_CORNERS, HEART, placeAt, podAt, type Point } from './geo.ts';
import { ARCS, BEAMS, CITY, COUNTRY, FLOOR, PEOPLE, RIDGES, RINGS } from './shaders.ts';

export type Console = Page<'console'>;
type Week = Console['weeks'][number];
type Colour = readonly [number, number, number];

const GOLD: Colour = [1, 0.7, 0.36];
const BLUE: Colour = [0.3, 0.42, 1];
const SKY: Colour = [0.43, 0.86, 0.97];
const GREEN: Colour = [0.42, 0.88, 0.5];
const VIOLET: Colour = [0.74, 0.5, 0.92];

const MOVE_COLOUR: Record<Week['moves'][number]['kind'], Colour> = {
  time: GOLD,
  goods: GREEN,
  money: VIOLET,
  room: SKY,
};
const LEVEL_COLOUR: readonly Colour[] = [BLUE, VIOLET, GOLD, [1, 0.93, 0.8]];
const LAYER_COLOUR: Record<LayerId, Colour> = { restore: GREEN, train: BLUE, reinvest: VIOLET, power: SKY };

const FLOOR_GAP = 0.98;
const floorAt = (layer: LayerId) => LAYERS.indexOf(layer) * FLOOR_GAP;

/** The steps of the Academy: how far out each stands and how high. */
const STEPS = [
  { r: 2.35, y: 0 },
  { r: 1.8, y: 0.5 },
  { r: 1.22, y: 1.02 },
  { r: 0.42, y: 1.6 },
] as const;

const RIDGE = { width: 6.6, depth: 3.9, height: 1.75 } as const;
const ridgeAt = (pod: number, day: number, high = 0): Point => [
  (day / 90 - 0.5) * RIDGE.width,
  high * RIDGE.height,
  (pod / 11 - 0.5) * RIDGE.depth,
];

interface Shot {
  at: Point;
  far: number;
  /** Degrees above the ground, and round from the south. */
  pitch: number;
  yaw: number;
  /** The pitch when there is more height than width to fill. */
  tall?: number;
}

const middle: Point = [HEART.x, 0, HEART.z];
const SHOTS: Record<AreaId, Shot> = {
  overview: { at: [HEART.x, 0.1, HEART.z + 0.05], far: 6.3, pitch: 43, yaw: -16, tall: 66 },
  layers: { at: [HEART.x, FLOOR_GAP * 1.5, HEART.z], far: 11.4, pitch: 21, yaw: 34, tall: 27 },
  communities: { at: placeAt(38.6, -96), far: 1290, pitch: 68, yaw: 0 },
  economics: { at: middle, far: 7, pitch: 76, yaw: 0 },
  academy: { at: [HEART.x, 0.62, HEART.z], far: 7.6, pitch: 26, yaw: 0, tall: 31 },
  analytics: { at: [0.42, 0.45, 0], far: 11.2, pitch: 30, yaw: -11, tall: 46 },
  settings: { at: middle, far: 9.5, pitch: 60, yaw: 12 },
};

/** How much of each thing an area shows. */
const LOOKS = {
  city: {
    overview: 1,
    layers: 0.05,
    communities: 1,
    economics: 0.62,
    academy: 0.26,
    analytics: 0.09,
    settings: 0.4,
  },
  floors: { layers: 1 },
  /** What stands on the upper floors. */
  standing: { layers: 1 },
  beams: { overview: 1, economics: 0.18 },
  places: { overview: 1, layers: 1, economics: 0.85, settings: 0.3 },
  arcs: { overview: 0.95, economics: 1.25 },
  people: { overview: 1, layers: 0.9, economics: 0.45, academy: 1, settings: 0.4 },
  steps: { academy: 1 },
  ridges: { analytics: 1 },
  country: { communities: 1 },
} satisfies Record<string, Partial<Record<AreaId, number>>>;
type Thing = keyof typeof LOOKS;

const ORDER: Record<Thing, number> = {
  country: 0,
  city: 1,
  floors: 2,
  standing: 3.5,
  places: 2.5,
  ridges: 7,
  beams: 8,
  steps: 8,
  arcs: 9,
  people: 10,
};
/** Where a floor, and what stands on it, come in that order. */
const orderOf = (layer: LayerId, on = false) => 2 + LAYERS.indexOf(layer) + (on ? 0.5 : 0);

/** What the panels leave free, as parts of the window. The subject is kept in the middle of it. */
export interface Free {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Anchored {
  el: HTMLElement;
  at: Point;
}

const QUAD = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
const COLUMN = new Float32Array([-1, 0, 1, 0, -1, 1, -1, 1, 1, 0, 1, 1]);
const ALONG = Float32Array.from(
  Array.from({ length: 28 }, (_, i) => [i / 28, (i + 1) / 28]).flatMap(([a, b]) => [
    ...[a, -1, a, 1, b, -1],
    ...[b, -1, a, 1, b, 1],
  ]),
);
const FOV = 30;
const MOST_PIXELS = 5_200_000;

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** A flat sheet from one corner to the other, with the part of the picture it carries. */
function sheet(gl: OGLRenderingContext, [x0, z0]: number[], [x1, z1]: number[], uv = [0, 0, 1, 1]) {
  const [u0, v0, u1, v1] = uv;
  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array([x0, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1]) },
    uv: { size: 2, data: new Float32Array([u0, 1 - v0, u1, 1 - v0, u0, 1 - v1, u1, 1 - v1]) },
    side: { size: 2, data: new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]) },
    index: { data: new Uint16Array([0, 2, 1, 1, 2, 3]) },
  });
}

export class Stage {
  #renderer: Renderer;
  #gl: OGLRenderingContext;
  #scene = new Transform();
  #camera: Camera;
  #programs: Program[] = [];
  #meshes = new Map<Thing, Mesh[]>();
  #amount = Object.fromEntries(Object.keys(LOOKS).map((thing) => [thing, 0])) as Record<Thing, number>;
  #floors = new Map<LayerId, { program: Program; lit: number }>();

  #data: Console | null = null;
  #weeks: Week[] = [];
  #days: Days | null = null;
  #people = { at: new Float32Array(0), tint: new Float32Array(0) };
  #home: Point[] = [];
  #peopleMesh: Mesh | null = null;
  #placeMesh: Mesh | null = null;
  #beamMesh: Mesh | null = null;
  #pods: Point[] = [];

  #area: AreaId = 'overview';
  #layer: LayerId | null = null;
  #shot = { ...SHOTS.overview, at: [...SHOTS.overview.at] as [number, number, number] };
  #free: Free = { left: 0, right: 0, top: 0, bottom: 0 };
  #shift = [0, 0];
  /** How much further back this window has to stand than the shots are drawn for. */
  #back = 1;
  #size = { width: 1, height: 1 };
  #anchors = new Map<string, Anchored>();
  #frame = 0;
  #last = 0;
  #clock = 0;
  #day: () => number;
  #still: boolean;
  #gone = false;

  static async open(
    canvas: HTMLCanvasElement,
    pictures: { streets: string; land: string; country: string },
    options: { day: () => number; still: boolean },
  ): Promise<Stage> {
    const [streets, land] = await Promise.all([load(pictures.streets), load(pictures.land)]);
    const stage = new Stage(canvas, streets, land, options);
    // The country is only seen from far up, so it can come after.
    void load(pictures.country).then((image) => stage.#addCountry(image));
    return stage;
  }

  private constructor(
    canvas: HTMLCanvasElement,
    streets: HTMLImageElement,
    land: HTMLImageElement,
    { day, still }: { day: () => number; still: boolean },
  ) {
    this.#day = day;
    this.#still = still;
    this.#renderer = new Renderer({
      canvas,
      alpha: false,
      antialias: true,
      depth: false,
      powerPreference: 'high-performance',
    });
    const gl = (this.#gl = this.#renderer.gl);
    gl.clearColor(0.012, 0.018, 0.055, 1);
    this.#camera = new Camera(gl, { fov: FOV });

    const gl2 = gl as unknown as WebGL2RenderingContext;
    const picture = (image: HTMLImageElement) =>
      new Texture(gl, {
        image,
        format: gl2.RED,
        internalFormat: gl2.R8,
        anisotropy: 8,
        flipY: true,
      });
    const [tStreets, tLand] = [picture(streets), picture(land)];
    const half = [CITY_WIDTH / 2, CITY_DEPTH / 2];

    this.#add('city', sheet(gl, [-half[0], -half[1]], half), CITY, {
      tStreets: { value: tStreets },
      tLand: { value: tLand },
      uPods: { value: Array.from({ length: 12 }, () => [0, 0, 0]) },
      uHeart: { value: [HEART.x, HEART.z] },
    });
    const { x, z, w, d } = HEART;
    const part = [
      (x - w) / CITY_WIDTH + 0.5,
      (z - d) / CITY_DEPTH + 0.5,
      (x + w) / CITY_WIDTH + 0.5,
      (z + d) / CITY_DEPTH + 0.5,
    ];
    const floor = sheet(gl, [x - w, z - d], [x + w, z + d], part);
    for (const layer of LAYERS) {
      const mesh = this.#add(
        'floors',
        floor,
        FLOOR,
        {
          tStreets: { value: tStreets },
          tLand: { value: tLand },
          uTint: { value: [...LAYER_COLOUR[layer]] },
          uSize: { value: [w, d] },
          uY: { value: floorAt(layer) },
          uLit: { value: 0.5 },
        },
        'over',
      );
      this.#settle(mesh, orderOf(layer));
      this.#floors.set(layer, { program: mesh.program, lit: 0.5 });
    }
  }

  #program(
    { vertex, fragment }: { vertex: string; fragment: string },
    uniforms: object,
    blend: 'add' | 'over',
  ) {
    const { gl } = this.#renderer;
    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: { uAlpha: { value: 0 }, uTime: { value: 0 }, ...uniforms },
      transparent: true,
      cullFace: false as unknown as GLenum,
      depthTest: false,
      depthWrite: false,
    });
    program.setBlendFunc(gl.ONE, blend === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    this.#programs.push(program);
    return program;
  }

  /** What is further down is drawn first, so each floor covers what stands on the ones under it. */
  #settle(mesh: Mesh, order: number) {
    mesh.renderOrder = order;
    this.#scene.children.sort((a, b) => (a as Mesh).renderOrder - (b as Mesh).renderOrder);
    return mesh;
  }

  #add(
    thing: Thing,
    geometry: Geometry,
    code: { vertex: string; fragment: string },
    uniforms: object,
    blend: 'add' | 'over' = 'add',
    mode?: GLenum,
  ): Mesh {
    const mesh = new Mesh(this.#gl, {
      geometry,
      program: this.#program(code, uniforms, blend),
      ...(mode === undefined ? {} : { mode }),
    });
    mesh.frustumCulled = false;
    mesh.setParent(this.#scene);
    this.#settle(mesh, ORDER[thing]);
    this.#meshes.set(thing, [...(this.#meshes.get(thing) ?? []), mesh]);
    return mesh;
  }

  /** Everything after the ground is taken down and put up again when the cycle it shows changes. */
  #clear() {
    for (const [thing, meshes] of this.#meshes) {
      if (thing === 'city' || thing === 'floors' || thing === 'country') continue;
      for (const mesh of meshes) {
        mesh.setParent(null);
        mesh.geometry.remove();
        mesh.program.remove();
        this.#programs = this.#programs.filter((program) => program !== mesh.program);
      }
      this.#meshes.delete(thing);
    }
  }

  #addCountry(image: HTMLImageElement) {
    if (this.#gone) return;
    const gl = this.#gl;
    const [[x0, , z0], [x1, , z1]] = COUNTRY_CORNERS;
    this.#add('country', sheet(gl, [x0, z0], [x1, z1]), COUNTRY, {
      tLights: { value: new Texture(gl, { image, flipY: true, anisotropy: 8 }) },
    });
    const portland = placeAt(45.52, -122.66);
    this.#arcs(
      'country',
      COMMUNITIES.filter((c) => c.id !== 'portland').map((c, i) => ({
        a: portland,
        b: placeAt(c.at[0], c.at[1]),
        info: [0, 0.6, (i * 0.37) % 1, 0],
        tint: SKY,
      })),
      { uLoop: 1, uTrail: 14, uWidth: 2.4, uRise: 0.62, uRest: 0.6 },
    );
    this.draw();
  }

  #arcs(
    thing: Thing,
    list: Array<{ a: Point; b: Point; info: number[]; tint: Colour }>,
    settings: Partial<Record<'uTrail' | 'uRise' | 'uWidth' | 'uLoop' | 'uRest', number>>,
  ) {
    if (!list.length) return null;
    const flat = (pick: (arc: (typeof list)[number]) => readonly number[]) =>
      Float32Array.from(list.flatMap((arc) => [...pick(arc)]));
    const geometry = new Geometry(this.#gl, {
      along: { size: 2, data: ALONG },
      a: { instanced: 1, size: 3, data: flat((arc) => arc.a) },
      b: { instanced: 1, size: 3, data: flat((arc) => arc.b) },
      info: { instanced: 1, size: 4, data: flat((arc) => arc.info) },
      tint: { instanced: 1, size: 3, data: flat((arc) => arc.tint) },
    });
    return this.#add(thing, geometry, ARCS, {
      uDay: { value: 0 },
      uScreen: { value: [1, 1] },
      ...Object.fromEntries(
        Object.entries({ uTrail: 8, uRise: 1, uWidth: 1.8, uLoop: 0, uRest: 0.2, ...settings }).map(
          ([k, value]) => [k, { value }],
        ),
      ),
    });
  }

  #rings(thing: Thing, list: Array<{ at: Point; size: number; state: number[]; tint: Colour }>) {
    const flat = (pick: (ring: (typeof list)[number]) => readonly number[]) =>
      Float32Array.from(list.flatMap((ring) => [...pick(ring)]));
    const geometry = new Geometry(this.#gl, {
      corner: { size: 2, data: QUAD },
      at: { instanced: 1, size: 4, data: flat((ring) => [...ring.at, ring.size]) },
      state: { instanced: 1, size: 4, data: flat((ring) => ring.state) },
      tint: { instanced: 1, size: 3, data: flat((ring) => ring.tint) },
    });
    return this.#add(thing, geometry, RINGS, { uLift: { value: 0 } });
  }

  /** The cycle to show. Called again when the world moves on, or when a part of it is taken away. */
  show(data: Console, weeks: Week[]) {
    if (this.#gone || (this.#data === data && this.#weeks === weeks)) return;
    this.#clear();
    this.#data = data;
    this.#weeks = weeks;
    this.#pods = data.pods.map((pod) => podAt(pod.id));
    this.#days = daysOf(weeks, data.pods.length, data.length);
    const gl = this.#gl;
    const nth = new Map<number, number>();
    const near = (pod: number, away: number) => {
      const n = (nth.get(pod) ?? 0) + 1;
      nth.set(pod, n);
      return beside(this.#pods[pod], n + pod * 0.7, away);
    };
    this.#home = data.people.map((person) =>
      near(person.pod, 0.13 + ((nth.get(person.pod) ?? 0) % 3) * 0.045),
    );
    const spots = new Map(
      data.places.map((place, i) => [place.id, beside(this.#pods[place.pod], i * 1.9 + 1, 0.3)]),
    );

    // Ridges first, then light on top of light.
    this.#addRidges(data);
    this.#beamMesh = this.#add(
      'beams',
      new Geometry(gl, {
        corner: { size: 2, data: COLUMN },
        at: { instanced: 1, size: 4, data: Float32Array.from(this.#pods.flatMap((at) => [...at, 0])) },
        tint: { instanced: 1, size: 3, data: Float32Array.from(this.#pods.flatMap(() => [...GOLD])) },
      }),
      BEAMS,
      { uWide: { value: 0.11 } },
    );
    this.#placeMesh = this.#rings(
      'places',
      data.places.map((place, i) => ({
        at: spots.get(place.id)!,
        size: 0.115,
        state: [0, 0, 0.03, i * 0.17],
        tint: GREEN,
      })),
    );
    this.#rings(
      'steps',
      STEPS.map(({ r, y }, i) => ({
        at: [HEART.x, y, HEART.z] as Point,
        size: r / 0.8,
        state: [1, 0.05, 0.002, i / 4],
        tint: LEVEL_COLOUR[i],
      })),
    );

    const moves = weeks.flatMap((week) => week.moves).filter((move) => move.from !== move.to);
    const seed = (i: number) => (i * 0.618) % 1;
    this.#arcs(
      'arcs',
      moves.map((move, i) => ({
        a: this.#pods[move.from],
        b: this.#pods[move.to],
        info: [move.day + seed(i), Math.min(1, move.worth / 160), seed(i * 7), 0],
        tint: MOVE_COLOUR[move.kind],
      })),
      {},
    );
    // On the floors: the pods' stewards, what the fund sent out, and who is in touch with whom.
    const on = (layer: LayerId, [x, , z]: Point): Point => [x, floorAt(layer), z];
    this.#rings(
      'standing',
      this.#pods.map((at, i) => ({
        at: on('train', at),
        size: 0.24,
        state: [1, 0.9, 0.03, i / 12],
        tint: [0.55, 0.65, 1] as Colour,
      })),
    );
    const grants = this.#arcs(
      'standing',
      weeks
        .flatMap((week) => week.granted)
        .flatMap(({ to }, i) => {
          const at = spots.get(to);
          return at
            ? [{ a: on('reinvest', middle), b: on('reinvest', at), info: [0, 0.8, seed(i), 0], tint: VIOLET }]
            : [];
        }),
      { uLoop: 1, uTrail: 12, uRise: 0.8, uWidth: 2, uRest: 0.4 },
    );
    const pairs = new Map(moves.map((move) => [[move.from, move.to].sort((a, b) => a - b).join(' '), move]));
    const web = this.#arcs(
      'standing',
      [...pairs.values()].map((move, i) => ({
        a: on('power', this.#pods[move.from]),
        b: on('power', this.#pods[move.to]),
        info: [0, 0.2, seed(i), 0],
        tint: SKY,
      })),
      { uLoop: 1, uTrail: 16, uRise: 0.12, uWidth: 1.2, uRest: 0.3 },
    );
    if (grants) this.#settle(grants, orderOf('reinvest', true));
    if (web) this.#settle(web, orderOf('power', true));

    const kept = this.#people.at.length === data.people.length * 3 ? this.#people.at : null;
    this.#people = {
      at: kept ?? Float32Array.from(this.#home.flat()),
      tint: new Float32Array(data.people.length * 4),
    };
    this.#peopleMesh = this.#add(
      'people',
      new Geometry(gl, {
        position: { size: 3, data: this.#people.at, usage: gl.DYNAMIC_DRAW },
        tint: { size: 4, data: this.#people.tint, usage: gl.DYNAMIC_DRAW },
      }),
      PEOPLE,
      { uSize: { value: 1 }, uDpr: { value: 1 } },
      'add',
      gl.POINTS,
    );
    this.draw();
  }

  #addRidges({ length, today }: Console) {
    const { ridges } = this.#days!;
    const position: number[] = [];
    const info: number[] = [];
    const index: number[] = [];
    ridges.forEach((ridge, pod) => {
      const first = position.length / 3;
      ridge.forEach((high, day) => {
        const [x, y, z] = ridgeAt(pod, day, high);
        for (const top of [0, 1]) {
          position.push(x, y, z);
          info.push(top, high, day);
        }
      });
      for (let day = 0; day < length; day++) {
        const at = first + day * 2;
        index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
      }
    });
    this.#add(
      'ridges',
      new Geometry(this.#gl, {
        position: { size: 3, data: new Float32Array(position) },
        info: { size: 3, data: new Float32Array(info) },
        index: { data: new Uint16Array(index) },
      }),
      RIDGES,
      { uDay: { value: 0 }, uToday: { value: today } },
      'over',
    );
  }

  visit(area: AreaId) {
    if (area === this.#area) return;
    this.#area = area;
    this.draw();
  }

  /** The layer being read about, or none, which lights all four alike. */
  light(layer: LayerId | null) {
    this.#layer = layer;
    this.draw();
  }

  leave(free: Free) {
    this.#free = free;
    this.draw();
  }

  resize(width: number, height: number) {
    this.#size = { width, height };
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (width * height)));
    this.#renderer.dpr = dpr;
    this.#renderer.setSize(width, height);
    this.draw();
  }

  /** Keep an element over a point of the stage, by its name. */
  hold(name: string, el: HTMLElement | null, at?: Point) {
    if (el && at) this.#anchors.set(name, { el, at });
    else this.#anchors.delete(name);
    this.draw();
  }

  setStill(still: boolean) {
    this.#still = still;
    if (still) {
      cancelAnimationFrame(this.#frame);
      this.#frame = 0;
      this.draw();
    } else this.start();
  }

  start() {
    if (this.#frame || this.#still || this.#gone) return;
    this.#last = performance.now();
    const tick = (now: number) => {
      this.#frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.#last) / 1000);
      this.#last = now;
      this.#clock += dt;
      this.#paint(1 - Math.exp(-dt * 2.7), dt);
    };
    this.#frame = requestAnimationFrame(tick);
  }

  /** One frame as it will be once everything has settled. Only for a stage that is standing still. */
  draw() {
    if (this.#still && !this.#gone) this.#paint(1, 0);
  }

  destroy() {
    this.#gone = true;
    cancelAnimationFrame(this.#frame);
    this.#anchors.clear();
    this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  #placeCamera(ease: number, dt: number) {
    const goal = SHOTS[this.#area];
    const shot = this.#shot;
    const { width, height } = this.#size;
    const open = { w: 1 - this.#free.left - this.#free.right, h: 1 - this.#free.top - this.#free.bottom };
    const shape = (width * open.w) / (height * open.h);
    this.#back = Math.max(1, 1.32 / shape) / open.h;
    const wanted = goal.far * this.#back;
    const tilt = shape < 1.1 ? (goal.tall ?? goal.pitch) : goal.pitch;
    // Between the city and the country the aim goes with the height, so the camera climbs straight out
    // of Portland and comes down onto it.
    const climb = Math.log(wanted / shot.far);
    const far = shot.far * Math.exp(climb * ease);
    const along = Math.abs(climb) > 0.7 ? (far - shot.far) / (wanted - shot.far) : ease;
    for (let i = 0; i < 3; i++) shot.at[i] += (goal.at[i] - shot.at[i]) * along;
    shot.far = far;
    shot.pitch += (tilt - shot.pitch) * ease;
    shot.yaw += (goal.yaw - shot.yaw) * ease;
    const [pitch, yaw] = [
      (shot.pitch * Math.PI) / 180,
      ((shot.yaw + (dt ? Math.sin(this.#clock * 0.11) * 1.6 : 0)) * Math.PI) / 180,
    ];
    const camera = this.#camera;
    camera.perspective({ fov: FOV, aspect: width / height, near: shot.far * 0.02, far: shot.far * 6 });
    camera.position.set(
      shot.at[0] + Math.sin(yaw) * Math.cos(pitch) * shot.far,
      shot.at[1] + Math.sin(pitch) * shot.far,
      shot.at[2] + Math.cos(yaw) * Math.cos(pitch) * shot.far,
    );
    camera.lookAt([...shot.at]);
    this.#shift[0] += (this.#free.left - this.#free.right - this.#shift[0]) * ease;
    this.#shift[1] += (this.#free.bottom - this.#free.top - this.#shift[1]) * ease;
    camera.projectionMatrix[8] = -this.#shift[0];
    camera.projectionMatrix[9] = -this.#shift[1];
    camera.updateMatrixWorld();
  }

  /** Where each person belongs in this area in this week, and how they are lit. */
  #movePeople(ease: number, week: Week) {
    const data = this.#data!;
    const { at, tint } = this.#people;
    const area = this.#area;
    const count = STEPS.map((_, level) => week.levels.filter((l) => l === level).length);
    const taken = STEPS.map(() => 0);
    data.people.forEach((person, i) => {
      let [x, y, z] = this.#home[i];
      const level = week.levels[i] ?? 0;
      if (area === 'academy') {
        const { r, y: high } = STEPS[level];
        const turn =
          (taken[level]++ / Math.max(1, count[level])) * Math.PI * 2 +
          level * 0.4 +
          this.#clock * 0.02 * (1 + level);
        [x, y, z] = [HEART.x + Math.cos(turn) * r, high + 0.03, HEART.z + Math.sin(turn) * r];
      } else if (area === 'layers') y = floorAt('power') + 0.02;
      const goal = [x, y, z];
      for (let k = 0; k < 3; k++) at[i * 3 + k] += (goal[k] - at[i * 3 + k]) * ease;
      const busy = (week.hours[i] ?? 0) > 0;
      const colour = person.isYou
        ? SKY
        : area === 'academy'
          ? LEVEL_COLOUR[level]
          : area === 'layers'
            ? SKY
            : busy
              ? GOLD
              : BLUE;
      const bright = person.isYou ? 1.5 : area === 'academy' ? 0.55 + level * 0.18 : busy ? 0.62 : 0.3;
      const k = ease < 1 ? ease * 1.4 : 1;
      for (let c = 0; c < 3; c++) tint[i * 4 + c] += (colour[c] * (0.5 + bright * 0.6) - tint[i * 4 + c]) * k;
      tint[i * 4 + 3] += (bright - tint[i * 4 + 3]) * k;
    });
    const geometry = this.#peopleMesh!.geometry;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.tint.needsUpdate = true;
  }

  #paint(ease: number, dt: number) {
    if (this.#gone) return;
    this.#placeCamera(ease, dt);
    const data = this.#data;
    const day = this.#day();
    const { width, height } = this.#size;

    for (const thing of Object.keys(LOOKS) as Thing[]) {
      const goal = (LOOKS[thing] as Partial<Record<AreaId, number>>)[this.#area] ?? 0;
      // What belongs to another area goes quicker than what belongs here comes.
      this.#amount[thing] += (goal - this.#amount[thing]) * (goal ? ease : Math.min(1, ease * 2.2));
    }
    // The city is lost to sight as the camera climbs, and the country comes up from under it.
    const up = Math.log(this.#shot.far / this.#back);
    const part = (from: number, to: number) =>
      Math.max(0, Math.min(1, (up - Math.log(from)) / (Math.log(to) - Math.log(from))));
    const near = 1 - part(17, 78);
    const high = part(21, 115);

    for (const [thing, meshes] of this.#meshes)
      for (const mesh of meshes) {
        const amount = thing === 'country' ? high : this.#amount[thing] * near;
        mesh.visible = amount > 0.004;
        const { uniforms } = mesh.program;
        uniforms.uAlpha.value = amount;
        uniforms.uTime.value = this.#clock;
        if (uniforms.uScreen) uniforms.uScreen.value = [width, height];
        if (uniforms.uDay) uniforms.uDay.value = day;
      }
    for (const [layer, floor] of this.#floors) {
      const goal = this.#layer ? (this.#layer === layer ? 1 : 0) : 0.5;
      floor.lit += (goal - floor.lit) * ease;
      floor.program.uniforms.uLit.value = floor.lit;
    }

    if (data && this.#days) {
      const week = this.#weeks[Math.min(this.#weeks.length - 1, Math.floor((day - 1) / 7))];
      const [city] = this.#meshes.get('city')!;
      city.program.uniforms.uPods.value = this.#pods.map(([x, , z], pod) => [
        x,
        z,
        between(this.#days!.wake, day, pod),
      ]);
      const beams = this.#beamMesh!.geometry.attributes.at;
      this.#pods.forEach(
        (_, pod) => (beams.data![pod * 4 + 3] = 0.06 + between(this.#days!.given, day, pod) * 1.7),
      );
      beams.needsUpdate = true;

      const rings = this.#placeMesh!.geometry.attributes;
      const lift = this.#placeMesh!.program.uniforms.uLift;
      lift.value = floorAt('restore') + 0.01;
      data.places.forEach((place, i) => {
        const now = week.places.find((p) => p.id === place.id);
        const built = now?.built ?? 0;
        rings.state.data![i * 4] += (built - rings.state.data![i * 4]) * ease;
        rings.state.data![i * 4 + 1] += ((now?.running ? 1 : 0) - rings.state.data![i * 4 + 1]) * ease;
        // Green while it is being built, and gold once its doors are open.
        const colour = now?.running ? GOLD : GREEN;
        for (let c = 0; c < 3; c++)
          rings.tint.data![i * 3 + c] += (colour[c] - rings.tint.data![i * 3 + c]) * ease;
        rings.at.data![i * 4 + 3] = now ? 0.115 : 0;
      });
      for (const key of ['state', 'tint', 'at']) rings[key].needsUpdate = true;
      this.#movePeople(ease, week);
      const people = this.#peopleMesh!.program.uniforms;
      people.uSize.value = height * (this.#area === 'academy' ? 0.13 : 0.085);
      people.uDpr.value = this.#renderer.dpr;
    }
    this.#renderer.render({ scene: this.#scene, camera: this.#camera, sort: false, frustumCull: false });
    this.#layAnchors();
  }

  #layAnchors() {
    const { width, height } = this.#size;
    const m = this.#camera.projectionViewMatrix;
    for (const { el, at } of this.#anchors.values()) {
      const [x, y, z] = at;
      const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      const px = (((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2) * width;
      const py = ((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2) * height;
      el.style.setProperty('--x', `${px.toFixed(1)}px`);
      el.style.setProperty('--y', `${py.toFixed(1)}px`);
    }
  }
}

/** Where a named thing stands: `pod:`, `place:`, `layer:`, `step:`, `ridge:` or `community:` and its id. */
export function whereIs(data: Console, name: string): Point | null {
  const [kind, id] = name.split(/:(.*)/s);
  if (kind === 'pod') return podAt(id);
  if (kind === 'layer') return [HEART.x + HEART.w, floorAt(id as LayerId), HEART.z - HEART.d];
  if (kind === 'step') return [HEART.x + STEPS[Number(id)].r, STEPS[Number(id)].y, HEART.z];
  if (kind === 'ridge')
    return ridgeAt(
      data.pods.findIndex((pod) => pod.id === id),
      90,
    );
  if (kind === 'community') {
    const community = COMMUNITIES.find((c) => c.id === id);
    return community ? placeAt(community.at[0], community.at[1]) : null;
  }
  if (kind === 'place') {
    const i = data.places.findIndex((place) => place.id === id);
    return i < 0 ? null : beside(podAt(data.pods[data.places[i].pod].id), i * 1.9 + 1, 0.3);
  }
  return null;
}
