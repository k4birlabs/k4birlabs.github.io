import {
  AdditiveBlending,
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  PointLight,
  Scene,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  createSceneLoop,
  MEDICAL_COLORS,
  type MedicalSceneController,
} from './shared';

/** Helix lattice geometry — same pitch as B-DNA, silicon interpretation. */
const BASES_PER_TURN = 10.5;
const RISE_PER_BP = 0.34;
const HELIX_RADIUS = 1.0;
const RAIL_RADIUS = 0.09;
const BP_COUNT = 28;
const TUBE_SEGMENTS = 28;
const TUBE_RADIAL = 5;

const CYBER = {
  silicon: 0x0c0e16,
  siliconBright: 0x1e2438,
  chrome: 0x8892a8,
  neonCyan: MEDICAL_COLORS.accentBright,
  neonMagenta: 0xff2da3,
  neonViolet: MEDICAL_COLORS.brandBright,
  coreGlow: MEDICAL_COLORS.accent,
} as const;

const BRIDGE_COLORS = [CYBER.neonCyan, CYBER.neonMagenta, CYBER.neonViolet] as const;

interface PulseTarget {
  material: MeshStandardMaterial;
  phase: number;
}

interface HelixCache {
  helix: Group;
  particles: Points;
  scanner: Mesh;
}

let helixCache: HelixCache | null = null;

function bpPosition(index: number, strand: 0 | 1): Vector3 {
  const angle = (index / BASES_PER_TURN) * Math.PI * 2 + strand * Math.PI;
  const y = index * RISE_PER_BP - (BP_COUNT * RISE_PER_BP) / 2;
  const groove = strand === 0 ? 0.1 : -0.03;
  const r = HELIX_RADIUS + groove;
  return new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
}

function helixTangent(index: number, strand: 0 | 1): Vector3 {
  const next = bpPosition(Math.min(index + 1, BP_COUNT - 1), strand);
  const prev = bpPosition(Math.max(index - 1, 0), strand);
  return new Vector3().subVectors(next, prev).normalize();
}

function orientOnRail(mesh: Mesh, index: number, strand: 0 | 1) {
  const pos = bpPosition(index, strand);
  const tangent = helixTangent(index, strand);
  const radial = new Vector3(pos.x, 0, pos.z).normalize();
  const bitangent = new Vector3().crossVectors(tangent, radial).normalize();

  mesh.position.copy(pos);
  mesh.quaternion.setFromRotationMatrix(
    new Matrix4().makeBasis(tangent, radial, bitangent),
  );
}

function railMaterial(color: number, emissive: number, emissiveIntensity: number) {
  return new MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness: 0.22,
    metalness: 0.88,
  });
}

function buildSiliconRail(strand: 0 | 1): Mesh {
  const points: Vector3[] = [];
  for (let i = 0; i < BP_COUNT; i++) points.push(bpPosition(i, strand));
  const curve = new CatmullRomCurve3(points);
  const geo = new TubeGeometry(curve, TUBE_SEGMENTS, RAIL_RADIUS, TUBE_RADIAL, false);

  const mesh = new Mesh(geo, railMaterial(CYBER.silicon, CYBER.siliconBright, 0.06));

  const coreGeo = new TubeGeometry(curve, TUBE_SEGMENTS, RAIL_RADIUS * 0.35, 4, false);
  const coreMat = railMaterial(CYBER.coreGlow, CYBER.coreGlow, 0.35);
  coreMat.transparent = true;
  coreMat.opacity = 0.75;
  const core = new Mesh(coreGeo, coreMat);
  core.userData.pulsePhase = strand * Math.PI;
  mesh.add(core);

  return mesh;
}

function buildChipDie(index: number, strand: 0 | 1): Mesh {
  const chip = new Mesh(
    new BoxGeometry(0.2, 0.05, 0.13),
    railMaterial(CYBER.siliconBright, CYBER.siliconBright, 0.04),
  );
  orientOnRail(chip, index, strand);

  const color = BRIDGE_COLORS[index % BRIDGE_COLORS.length];
  const led = new Mesh(
    new BoxGeometry(0.06, 0.02, 0.06),
    railMaterial(color, color, 0.2),
  );
  led.position.set(0, 0.035, 0);
  led.userData.pulsePhase = index * 0.4 + strand;
  chip.add(led);

  return chip;
}

function buildDataBridge(index: number): Mesh {
  const a = bpPosition(index, 0);
  const b = bpPosition(index, 1);
  const mid = new Vector3().addVectors(a, b).multiplyScalar(0.5);
  const rungDir = new Vector3().subVectors(b, a);
  const rungLen = rungDir.length();
  const color = BRIDGE_COLORS[index % BRIDGE_COLORS.length];

  const bridge = new Mesh(
    new CylinderGeometry(0.028, 0.028, rungLen, 5),
    railMaterial(color, color, 0.18),
  );
  bridge.position.copy(mid);
  bridge.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), rungDir.normalize());
  bridge.userData.pulsePhase = index * 0.55;

  return bridge;
}

function buildHexRing(index: number, strand: 0 | 1): Mesh | null {
  if (index % 6 !== 0) return null;

  const ring = new Mesh(
    new TorusGeometry(RAIL_RADIUS + 0.06, 0.012, 4, 12),
    railMaterial(CYBER.neonCyan, CYBER.neonCyan, 0.45),
  );
  orientOnRail(ring, index, strand);
  ring.rotateX(Math.PI / 2);
  return ring;
}

function buildParticleField(): Points {
  const count = 40;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 1.8 + (i % 5) * 0.35;
    const y = ((i % 10) - 5) * 0.75;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  return new Points(
    geo,
    new PointsMaterial({
      color: CYBER.neonCyan,
      size: 0.05,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
}

function buildScannerRing(): Mesh {
  return new Mesh(
    new TorusGeometry(2.4, 0.018, 4, 24),
    railMaterial(CYBER.neonViolet, CYBER.neonViolet, 0.6),
  );
}

function buildHelixGroup(): Group {
  const group = new Group();

  group.add(buildSiliconRail(0));
  group.add(buildSiliconRail(1));

  for (let strand = 0; strand < 2; strand++) {
    for (let i = 0; i < BP_COUNT; i++) {
      if (i % 3 === strand) group.add(buildChipDie(i, strand as 0 | 1));
      const ring = buildHexRing(i, strand as 0 | 1);
      if (ring) group.add(ring);
    }
  }

  for (let i = 0; i < BP_COUNT; i++) {
    group.add(buildDataBridge(i));
    if (i % 5 === 0) {
      const packet = new Mesh(
        new SphereGeometry(0.04, 6, 6),
        railMaterial(BRIDGE_COLORS[i % BRIDGE_COLORS.length], BRIDGE_COLORS[i % BRIDGE_COLORS.length], 0.9),
      );
      packet.userData.packetBridgeIndex = i;
      group.add(packet);
    }
  }

  group.rotation.z = 0.1;
  return group;
}

function ensureHelixCache(): HelixCache {
  if (!helixCache) {
    helixCache = {
      helix: buildHelixGroup(),
      particles: buildParticleField(),
      scanner: buildScannerRing(),
    };
  }
  return helixCache;
}

function collectPulses(root: Group): PulseTarget[] {
  const pulses: PulseTarget[] = [];
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh || typeof mesh.userData.pulsePhase !== 'number') return;
    const material = mesh.material as MeshStandardMaterial;
    pulses.push({ material, phase: mesh.userData.pulsePhase });
  });
  return pulses;
}

function collectPackets(root: Group): Mesh[] {
  const packets: Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (mesh.isMesh && typeof mesh.userData.packetBridgeIndex === 'number') {
      packets.push(mesh);
    }
  });
  return packets;
}

function createDnaScene(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.01, 200);
  camera.position.set(0, 0.2, 10);
  camera.lookAt(0, 0, 0);

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  scene.add(new HemisphereLight(0xfff4f4, 0x0a0a14, 0.65));
  const key = new DirectionalLight(0xfff0f0, 1);
  key.position.set(5, 8, 6);
  scene.add(key);

  const cyanLight = new PointLight(CYBER.neonCyan, 3.2, 14);
  cyanLight.position.set(-3, 1, 5);
  scene.add(cyanLight);

  const magentaLight = new PointLight(CYBER.neonMagenta, 2, 12);
  magentaLight.position.set(4, -2, 4);
  scene.add(magentaLight);

  return { scene, camera, renderer, cyanLight, magentaLight };
}

function pulseWave(frame: number, phase: number): number {
  const t = frame * 0.07 - phase;
  return 0.12 + Math.max(0, Math.sin(t)) ** 2 * 0.88;
}

function movePacketAlongBridge(packet: Mesh, index: number, frame: number) {
  const t = (frame * 0.018 + index * 0.17) % 1;
  const a = bpPosition(index, 0);
  const b = bpPosition(index, 1);
  packet.position.lerpVectors(a, b, t);
}

export function preloadDnaHelix() {
  ensureHelixCache();
}

export function initDnaHelix(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
): MedicalSceneController {
  const cached = ensureHelixCache();
  const { scene, camera, renderer, cyanLight, magentaLight } = createDnaScene(canvas);

  const helix = cached.helix.clone(true);
  const particles = cached.particles.clone();
  const scanner = cached.scanner.clone(true);
  const pulses = collectPulses(helix);
  const packets = collectPackets(helix);

  scene.add(particles);
  scene.add(helix);
  scene.add(scanner);

  return createSceneLoop(canvas, container, camera, renderer, scene, (frame) => {
    helix.rotation.y += 0.0035;
    helix.rotation.x = Math.sin(frame * 0.006) * 0.05;

    particles.rotation.y = frame * 0.0012;

    const scanY = Math.sin(frame * 0.025) * 3.8;
    scanner.position.y = scanY;
    scanner.rotation.x = Math.PI / 2;
    scanner.rotation.z = frame * 0.012;

    for (const packet of packets) {
      movePacketAlongBridge(packet, packet.userData.packetBridgeIndex as number, frame);
    }

    for (const { material, phase } of pulses) {
      material.emissiveIntensity = pulseWave(frame, phase);
    }

    const orbit = frame * 0.0025;
    camera.position.x = Math.sin(orbit) * 0.45;
    camera.position.y = 0.2 + Math.cos(orbit * 0.7) * 0.15;
    camera.lookAt(0, 0, 0);

    cyanLight.intensity = 3 + Math.sin(frame * 0.04) * 0.5;
    magentaLight.intensity = 2 + Math.cos(frame * 0.05) * 0.4;
  });
}
