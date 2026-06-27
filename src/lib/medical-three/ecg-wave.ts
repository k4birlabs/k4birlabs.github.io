import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import {
  createBaseScene,
  createSceneLoop,
  MEDICAL_COLORS,
  type MedicalSceneController,
} from './shared';

/** Clinically shaped PQRST complex (normalized amplitudes). */
function ecgSample(t: number): number {
  if (t < 0.06) return 0;
  if (t < 0.1) return 0.11 * Math.sin(((t - 0.06) / 0.04) * Math.PI);
  if (t < 0.18) return 0;
  if (t < 0.2) return -0.1;
  if (t < 0.205) return -0.18;
  if (t < 0.22) return 1;
  if (t < 0.24) return -0.28;
  if (t < 0.26) return 0.08;
  if (t < 0.3) return 0;
  if (t < 0.44) return 0.32 * Math.sin(((t - 0.3) / 0.14) * Math.PI);
  return 0;
}

function buildEcg(scene: import('three').Scene): {
  group: Group;
  traceGeo: BufferGeometry;
  pulse: Mesh;
} {
  const group = new Group();

  const gridMat = new LineBasicMaterial({
    color: MEDICAL_COLORS.line,
    transparent: true,
    opacity: 0.12,
  });

  for (let i = -4; i <= 4; i++) {
    const y = i * 0.35;
    const hGeo = new BufferGeometry().setFromPoints([
      new Vector3(-5.5, y, 0),
      new Vector3(5.5, y, 0),
    ]);
    group.add(new Line(hGeo, gridMat));

    const x = i * 1.1;
    const vGeo = new BufferGeometry().setFromPoints([
      new Vector3(x, -1.6, 0),
      new Vector3(x, 1.6, 0),
    ]);
    group.add(new Line(vGeo, gridMat));
  }

  const pointCount = 180;
  const positions = new Float32Array(pointCount * 3);
  const traceGeo = new BufferGeometry();
  traceGeo.setAttribute('position', new Float32BufferAttribute(positions, 3));

  const trace = new Line(
    traceGeo,
    new LineBasicMaterial({
      color: MEDICAL_COLORS.accent,
      transparent: true,
      opacity: 0.95,
    }),
  );
  group.add(trace);

  const baseline = new Line(
    new BufferGeometry().setFromPoints([new Vector3(-5.5, 0, 0), new Vector3(5.5, 0, 0)]),
    new LineBasicMaterial({
      color: MEDICAL_COLORS.brandBright,
      transparent: true,
      opacity: 0.25,
    }),
  );
  group.add(baseline);

  const pulse = new Mesh(
    new SphereGeometry(0.07, 16, 16),
    new MeshBasicMaterial({ color: MEDICAL_COLORS.accentBright }),
  );
  group.add(pulse);

  scene.add(group);
  return { group, traceGeo, pulse };
}

function updateTrace(
  traceGeo: BufferGeometry,
  pulse: Mesh,
  phase: number,
  pointCount: number,
) {
  const positions = traceGeo.attributes.position as Float32BufferAttribute;
  const span = 5.2;
  const startX = -span / 2;

  for (let i = 0; i < pointCount; i++) {
    const xNorm = i / (pointCount - 1);
    const x = startX + xNorm * span;
    const t = (xNorm + phase) % 1;
    const y = ecgSample(t) * 1.15;
    positions.setXYZ(i, x, y, 0);
  }
  positions.needsUpdate = true;
  traceGeo.computeBoundingSphere();

  const tipT = phase % 1;
  const tipX = startX + tipT * span;
  pulse.position.set(tipX, ecgSample(tipT) * 1.15, 0.02);
}

export function initEcgWave(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
): MedicalSceneController {
  const { scene, camera, renderer } = createBaseScene(canvas);
  const { traceGeo, pulse } = buildEcg(scene);

  camera.position.set(0, 0, 4.5);
  camera.lookAt(0, 0, 0);

  const pointCount = 180;
  let phase = 0;
  updateTrace(traceGeo, pulse, phase, pointCount);

  return createSceneLoop(canvas, container, camera, renderer, scene, () => {
    phase = (phase + 0.006) % 1;
    updateTrace(traceGeo, pulse, phase, pointCount);
  });
}
