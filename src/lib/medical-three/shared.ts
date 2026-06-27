import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  type Material,
  WebGLRenderer,
} from 'three';

export const MEDICAL_COLORS = {
  brand: 0x8b5cf6,
  brandBright: 0xa78bfa,
  accent: 0x22d3ee,
  accentBright: 0x67e8f9,
  ink: 0x0a0a0f,
  line: 0x82829a,
} as const;

/** Anatomically inspired palette (NIH / clinical viz conventions). */
export const ANATOMY_COLORS = {
  heart: 0x7a1f35,
  heartWet: 0x9a2f42,
  brain: 0xc4a090,
  brainSulci: 0x8a6a62,
  blood: 0x8b1018,
  bloodMembrane: 0x6b0a10,
  myelin: 0xf2ebe0,
  soma: 0x7a5f9a,
  dendrite: 0x5a8fd4,
  axon: 0xd8ccb8,
  adenine: 0x2e8b57,
  thymine: 0xdc143c,
  guanine: 0xdaa520,
  cytosine: 0x1e6fd9,
  backbone: 0xd4a574,
  phosphate: 0xff8c42,
} as const;

export type MedicalVariant = 'dna' | 'ecg' | 'molecule' | 'heart' | 'neuron' | 'cell' | 'brain';

export interface MedicalSceneController {
  dispose: () => void;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createBaseScene(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  scene.background = null;

  const camera = new PerspectiveCamera(40, 1, 0.01, 200);
  camera.position.set(0, 0, 6);

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = 'srgb';

  scene.add(new HemisphereLight(0xfff4f4, 0x0a0a14, 0.55));

  const key = new DirectionalLight(0xfff0f0, 1.15);
  key.position.set(5, 8, 6);
  scene.add(key);

  const fill = new DirectionalLight(0xb8c8ff, 0.4);
  fill.position.set(-6, 2, 4);
  scene.add(fill);

  const rim = new DirectionalLight(0xffb0b0, 0.28);
  rim.position.set(0, -4, -6);
  scene.add(rim);

  const accent = new PointLight(MEDICAL_COLORS.accent, 4, 18);
  accent.position.set(-3, 1, 5);
  scene.add(accent);

  return { scene, camera, renderer };
}

export function tissueMaterial(color: number, opts: { transmission?: number } = {}) {
  return new MeshPhysicalMaterial({
    color,
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
    transmission: opts.transmission ?? 0.06,
    thickness: 0.6,
    ior: 1.38,
    sheen: 0.15,
    sheenRoughness: 0.5,
    sheenColor: new Color(0xffffff),
  });
}

export function bloodMaterial() {
  return new MeshPhysicalMaterial({
    color: ANATOMY_COLORS.blood,
    roughness: 0.32,
    metalness: 0.02,
    transmission: 0.14,
    thickness: 0.9,
    ior: 1.39,
    attenuationColor: new Color(0x4a0008),
    attenuationDistance: 0.35,
    clearcoat: 0.55,
    clearcoatRoughness: 0.15,
    sheen: 0.25,
    sheenColor: new Color(0xff8888),
  });
}

/** Physiological lub–dub cardiac cycle scale (~72 bpm). */
export function cardiacScale(phase: number): number {
  const t = phase % 1;
  if (t < 0.12) return 1 + (t / 0.12) * 0.09;
  if (t < 0.2) return 1.09 - ((t - 0.12) / 0.08) * 0.06;
  if (t < 0.28) return 1.03 + Math.sin(((t - 0.2) / 0.08) * Math.PI) * 0.025;
  return 1.02 + Math.sin(t * Math.PI * 2) * 0.008;
}

export function fitCanvas(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
  renderer: WebGLRenderer,
  camera: PerspectiveCamera,
) {
  const { width, height } = container.getBoundingClientRect();
  if (width === 0 || height === 0) return;

  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

export function disposeObjectTree(root: { traverse: (cb: (obj: unknown) => void) => void }) {
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m: Material) => m.dispose());
    }
  });
}

export function createSceneLoop(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
  camera: PerspectiveCamera,
  renderer: WebGLRenderer,
  scene: Scene,
  tick: (frame: number) => void,
): MedicalSceneController {
  const reduced = prefersReducedMotion();
  let frame = 0;
  let raf = 0;
  let lastWidth = 0;
  let lastHeight = 0;

  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    if (width === 0 || height === 0) return;

    const w = Math.round(width);
    const h = Math.round(height);
    if (w === lastWidth && h === lastHeight) return;

    lastWidth = w;
    lastHeight = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const render = () => {
    resize();
    if (!reduced) tick(frame++);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(render);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  resize();
  render();

  return {
    dispose: () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      renderer.dispose();
      disposeObjectTree(scene);
    },
  };
}
