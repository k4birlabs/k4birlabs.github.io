import {
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import {
  ANATOMY_COLORS,
  createBaseScene,
  createSceneLoop,
  type MedicalSceneController,
} from './shared';

function branchCurve(angles: number[], length: number, spread: number, zBias: number) {
  const points = [new Vector3(0, 0, 0)];
  let x = 0;
  let y = 0;
  let z = 0;
  for (const angle of angles) {
    x += Math.cos(angle) * spread;
    y += Math.sin(angle) * spread;
    z += zBias;
    points.push(new Vector3(x * length, y * length, z));
  }
  return new CatmullRomCurve3(points);
}

function buildNeuron(): { group: Group; signal: Mesh; path: CatmullRomCurve3 } {
  const group = new Group();

  const soma = new Mesh(
    new SphereGeometry(0.38, 32, 32),
    new MeshPhysicalMaterial({
      color: ANATOMY_COLORS.soma,
      roughness: 0.45,
      metalness: 0.05,
      transmission: 0.08,
      thickness: 0.4,
      clearcoat: 0.2,
    }),
  );
  group.add(soma);

  const dendriteMat = new MeshStandardMaterial({
    color: ANATOMY_COLORS.dendrite,
    emissive: ANATOMY_COLORS.dendrite,
    emissiveIntensity: 0.08,
    roughness: 0.5,
    metalness: 0.1,
  });

  const dendriteAngles: [number, number, number][] = [
    [0.7, 1.3, 0.05],
    [2.0, 2.7, -0.04],
    [-0.6, 0.2, 0.06],
    [3.4, 4.0, -0.03],
    [-2.0, -1.4, 0.05],
    [1.8, 2.4, -0.04],
    [-1.2, -0.5, 0.03],
  ];

  for (const [a, b, zBias] of dendriteAngles) {
    const curve = branchCurve([a, (a + b) / 2, b], 0.4, 0.5, zBias);
    const tube = new Mesh(new TubeGeometry(curve, 20, 0.022, 8, false), dendriteMat);
    group.add(tube);
  }

  const axonPoints = [
    new Vector3(0, 0, 0),
    new Vector3(0.15, -0.45, 0.05),
    new Vector3(-0.05, -1.1, -0.03),
    new Vector3(0.08, -1.85, 0.06),
    new Vector3(-0.1, -2.7, 0),
  ];
  const axonCurve = new CatmullRomCurve3(axonPoints);

  const myelinMat = new MeshPhysicalMaterial({
    color: ANATOMY_COLORS.myelin,
    roughness: 0.55,
    metalness: 0.02,
    clearcoat: 0.15,
  });
  const nodeMat = new MeshStandardMaterial({
    color: ANATOMY_COLORS.axon,
    roughness: 0.6,
    metalness: 0.05,
  });

  const segments = 5;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 0.82) / segments;
    const subPoints = [
      axonCurve.getPointAt(t0),
      axonCurve.getPointAt((t0 + t1) / 2),
      axonCurve.getPointAt(t1),
    ];
    const subCurve = new CatmullRomCurve3(subPoints);
    const sheath = new Mesh(new TubeGeometry(subCurve, 12, 0.055, 10, false), myelinMat);
    group.add(sheath);

    if (i < segments - 1) {
      const nodeT = (i + 0.86) / segments;
      const nodeCurve = new CatmullRomCurve3([
        axonCurve.getPointAt(nodeT),
        axonCurve.getPointAt(nodeT + 0.02),
      ]);
      const node = new Mesh(new TubeGeometry(nodeCurve, 4, 0.028, 6, false), nodeMat);
      group.add(node);
    }
  }

  const signal = new Mesh(
    new SphereGeometry(0.07, 16, 16),
    new MeshStandardMaterial({
      color: 0xfff4a8,
      emissive: 0xffcc44,
      emissiveIntensity: 1.2,
    }),
  );
  group.add(signal);

  group.rotation.z = 0.2;
  return { group, signal, path: axonCurve };
}

export function initNeuron(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
): MedicalSceneController {
  const { scene, camera, renderer } = createBaseScene(canvas);
  const { group, signal, path } = buildNeuron();
  scene.add(group);

  camera.position.set(0, 0.2, 5.8);
  camera.lookAt(0, -0.6, 0);

  let phase = 0;
  const signalPos = new Vector3();

  return createSceneLoop(canvas, container, camera, renderer, scene, (frame) => {
    phase = (phase + 0.014) % 1;
    path.getPointAt(phase, signalPos);
    signal.position.copy(signalPos);
    group.rotation.y = Math.sin(frame * 0.005) * 0.15;
  });
}
