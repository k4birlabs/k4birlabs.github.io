import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  Vector3,
} from 'three';
import {
  bloodMaterial,
  createBaseScene,
  createSceneLoop,
  type MedicalSceneController,
} from './shared';

/**
 * Biconcave disc profile from Evans–Fung RBC model.
 * Equatorial radius 3.9 µm, rim thickness 2.5 µm, minimum center 0.9 µm.
 */
function buildBloodCell(): Group {
  const group = new Group();
  const slices = 48;
  const stacks = 64;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  const equatorialR = 1;
  const rimH = 0.64;
  const centerH = 0.23;

  for (let i = 0; i <= stacks; i++) {
    const v = i / stacks;
    const phi = v * Math.PI;

    for (let j = 0; j <= slices; j++) {
      const u = j / slices;
      const theta = u * Math.PI * 2;

      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const radial = equatorialR * sinP;
      const heightProfile =
        centerH +
        (rimH - centerH) * Math.pow(Math.abs(sinP), 1.6) * (0.55 + 0.45 * Math.pow(cosT, 2));
      const y = cosP * heightProfile;

      const x = radial * cosT;
      const z = radial * sinT;

      positions.push(x, y, z);

      const n = new Vector3(x, y * 1.4, z).normalize();
      normals.push(n.x, n.y, n.z);
    }
  }

  const row = slices + 1;
  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < slices; j++) {
      const a = i * row + j;
      const b = a + row;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c, c, b, d);
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const membrane = new Mesh(geo, bloodMaterial());
  group.add(membrane);

  return group;
}

export function initCell(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
): MedicalSceneController {
  const { scene, camera, renderer } = createBaseScene(canvas);
  const cell = buildBloodCell();
  scene.add(cell);

  camera.position.set(0, 0.35, 3.2);
  camera.lookAt(0, 0, 0);

  return createSceneLoop(canvas, container, camera, renderer, scene, (frame) => {
    cell.rotation.y += 0.005;
    cell.rotation.x = Math.sin(frame * 0.008) * 0.12;
    cell.rotation.z += 0.002;
  });
}
