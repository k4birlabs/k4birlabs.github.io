import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  createBaseScene,
  fitCanvas,
  MEDICAL_COLORS,
  prefersReducedMotion,
  type MedicalSceneController,
} from './shared';

type AtomSpec = {
  position: [number, number, number];
  color: number;
  radius: number;
};

type BondSpec = {
  from: [number, number, number];
  to: [number, number, number];
};

/** Simplified paracetamol-like structure (ring + functional groups). */
const ATOMS: AtomSpec[] = [
  { position: [0, 0.9, 0], color: MEDICAL_COLORS.brandBright, radius: 0.22 },
  { position: [0.78, 0.45, 0], color: MEDICAL_COLORS.line, radius: 0.18 },
  { position: [0.78, -0.45, 0], color: MEDICAL_COLORS.line, radius: 0.18 },
  { position: [0, -0.9, 0], color: MEDICAL_COLORS.line, radius: 0.18 },
  { position: [-0.78, -0.45, 0], color: MEDICAL_COLORS.line, radius: 0.18 },
  { position: [-0.78, 0.45, 0], color: MEDICAL_COLORS.line, radius: 0.18 },
  { position: [1.45, 0.75, 0.15], color: MEDICAL_COLORS.accent, radius: 0.2 },
  { position: [-1.35, 0.95, -0.1], color: MEDICAL_COLORS.accentBright, radius: 0.16 },
  { position: [0.1, -1.55, 0.1], color: MEDICAL_COLORS.brand, radius: 0.14 },
];

const BONDS: BondSpec[] = [
  { from: [0, 0.9, 0], to: [0.78, 0.45, 0] },
  { from: [0.78, 0.45, 0], to: [0.78, -0.45, 0] },
  { from: [0.78, -0.45, 0], to: [0, -0.9, 0] },
  { from: [0, -0.9, 0], to: [-0.78, -0.45, 0] },
  { from: [-0.78, -0.45, 0], to: [-0.78, 0.45, 0] },
  { from: [-0.78, 0.45, 0], to: [0, 0.9, 0] },
  { from: [0.78, 0.45, 0], to: [1.45, 0.75, 0.15] },
  { from: [-0.78, 0.45, 0], to: [-1.35, 0.95, -0.1] },
  { from: [0, -0.9, 0], to: [0.1, -1.55, 0.1] },
];

function addBond(group: Group, from: Vector3, to: Vector3) {
  const dir = new Vector3().subVectors(to, from);
  const length = dir.length();
  const geo = new CylinderGeometry(0.045, 0.045, length, 10);
  const mat = new MeshStandardMaterial({
    color: MEDICAL_COLORS.line,
    metalness: 0.35,
    roughness: 0.55,
    transparent: true,
    opacity: 0.75,
  });
  const bond = new Mesh(geo, mat);
  bond.position.copy(from).add(to).multiplyScalar(0.5);
  bond.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
  group.add(bond);
}

function buildMolecule(): Group {
  const group = new Group();

  for (const { from, to } of BONDS) {
    addBond(group, new Vector3(...from), new Vector3(...to));
  }

  for (const atom of ATOMS) {
    const mesh = new Mesh(
      new SphereGeometry(atom.radius, 20, 20),
      new MeshStandardMaterial({
        color: atom.color,
        emissive: atom.color,
        emissiveIntensity: 0.22,
        metalness: 0.25,
        roughness: 0.35,
      }),
    );
    mesh.position.set(...atom.position);
    group.add(mesh);
  }

  group.rotation.x = 0.35;
  group.rotation.y = 0.55;
  return group;
}

export function initMolecule(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
): MedicalSceneController {
  const { scene, camera, renderer } = createBaseScene(canvas);
  const molecule = buildMolecule();
  scene.add(molecule);

  camera.position.set(0, 0.3, 5.5);
  camera.lookAt(0, 0, 0);

  const reduced = prefersReducedMotion();
  let frame = 0;
  let raf = 0;

  const render = () => {
    fitCanvas(canvas, container, renderer, camera);
    if (!reduced) {
      molecule.rotation.y += 0.008;
      molecule.rotation.x = 0.35 + Math.sin(frame * 0.01) * 0.06;
      frame++;
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(render);
  };

  const resizeObserver = new ResizeObserver(() => {
    fitCanvas(canvas, container, renderer, camera);
  });
  resizeObserver.observe(container);

  fitCanvas(canvas, container, renderer, camera);
  render();

  return {
    dispose: () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      renderer.dispose();
      scene.traverse((obj) => {
        if ('geometry' in obj && obj.geometry) obj.geometry.dispose();
        if ('material' in obj && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
    },
  };
}
