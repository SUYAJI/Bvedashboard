// Blue's orb, rendered with three.js: a fluid core seen through a real refracting glass shell,
// with a hairline ribbed layer on the surface. This module is loaded only when an orb is on screen.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { CORE_FRAGMENT, RIB_FRAGMENT, VERTEX } from './shaders.ts';

export interface OrbOptions {
  /** Draw a single still frame and never animate. */
  still: boolean;
  onReady: () => void;
}

/**
 * What the glass reflects: a dark room with four lights, like a product shot. A white softbox
 * gives the highlight, cyan and cobalt strips give the rim, and a low amber panel puts a trace of the
 * human, voice colour on the edge of Blue.
 */
function studio(): Scene {
  const room = new Scene();
  const key = new Mesh(
    new CircleGeometry(1.5, 48),
    new MeshBasicMaterial({ color: new Color('#ffffff').multiplyScalar(18), side: DoubleSide }),
  );
  key.position.set(-4, 5, 4);
  key.lookAt(0, 0, 0);
  room.add(key);
  const panels: Array<[color: string, power: number, w: number, h: number, at: [number, number, number]]> = [
    ['#7be0ff', 6, 1, 5, [6, 0.5, 1]],
    ['#2f5bff', 3, 6, 2, [0, -6, 2]],
    ['#ffb774', 3, 1.2, 3, [-6, -1.5, -2]],
  ];
  for (const [color, power, w, h, at] of panels) {
    const panel = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }),
    );
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  return room;
}

function disposeScene(scene: Scene) {
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });
}

export class OrbScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 0.1, 20);
  private group = new Group();
  private uniforms = { uTime: { value: 0 }, uEnergy: { value: 0.3 }, uWarmth: { value: 0 } };
  private target = { energy: 0.3, warmth: 0, tiltX: 0, tiltY: 0 };
  private frame = 0;
  private last = 0;
  private visible = true;
  private ready = false;
  private resizer: ResizeObserver;
  private watcher: IntersectionObserver;
  private disposables: Array<{ dispose(): void }> = [];
  private onVisibility = () => {
    if (!document.hidden && this.visible) this.start();
  };

  constructor(
    private canvas: HTMLCanvasElement,
    private options: OrbOptions,
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = SRGBColorSpace;

    const pmrem = new PMREMGenerator(this.renderer);
    const room = studio();
    const environment = pmrem.fromScene(room, 0.08);
    this.scene.environment = environment.texture;
    pmrem.dispose();
    disposeScene(room);
    this.disposables.push(environment);

    const core = new Mesh(
      new SphereGeometry(0.86, 96, 96),
      new ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: CORE_FRAGMENT }),
    );
    const glass = new Mesh(
      new SphereGeometry(1, 96, 96),
      new MeshPhysicalMaterial({
        color: new Color('#ffffff'),
        transmission: 1,
        thickness: 1.15,
        ior: 1.42,
        roughness: 0,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        attenuationColor: new Color('#5f8dff'),
        attenuationDistance: 4,
        envMapIntensity: 1,
      }),
    );
    const ribs = new Mesh(
      new SphereGeometry(1.004, 96, 96),
      new ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: VERTEX,
        fragmentShader: RIB_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    ribs.rotation.set(0.35, 0, 0.5);
    this.group.add(core, glass, ribs);
    this.scene.add(this.group);
    this.camera.position.set(0, 0, 4.5);
    for (const mesh of [core, glass, ribs]) this.disposables.push(mesh.geometry, mesh.material);

    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(canvas);
    this.watcher = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.start();
    });
    this.watcher.observe(canvas);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize();
    this.start();
  }

  /** How active Blue looks, 0 to 1. Faster flow and a brighter core. */
  setEnergy(energy: number) {
    this.target.energy = energy;
    if (this.options.still) this.draw(0);
  }

  /** How much of the human, amber tone enters the core, 0 to 1. */
  setWarmth(warmth: number) {
    this.target.warmth = warmth;
    if (this.options.still) this.draw(0);
  }

  /** Lean toward the pointer. Both values run from -1 to 1. */
  setTilt(x: number, y: number) {
    this.target.tiltX = x;
    this.target.tiltY = y;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resizer.disconnect();
    this.watcher.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.options.still) this.draw(0);
  }

  private start() {
    cancelAnimationFrame(this.frame);
    if (this.options.still) {
      this.draw(0);
      return;
    }
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.visible || document.hidden) return;
      this.draw(Math.min(0.1, (now - this.last) / 1000));
      this.last = now;
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  private draw(dt: number) {
    const u = this.uniforms;
    const ease = this.options.still ? 1 : Math.min(1, dt * 3);
    u.uTime.value = this.options.still ? 14 : u.uTime.value + dt;
    u.uEnergy.value += (this.target.energy - u.uEnergy.value) * ease;
    u.uWarmth.value += (this.target.warmth - u.uWarmth.value) * ease;
    this.group.rotation.y += (this.target.tiltX * 0.35 - this.group.rotation.y) * ease * 0.6;
    this.group.rotation.x += (this.target.tiltY * 0.25 - this.group.rotation.x) * ease * 0.6;
    this.renderer.render(this.scene, this.camera);
    if (!this.ready) {
      this.ready = true;
      this.options.onReady();
    }
  }
}
