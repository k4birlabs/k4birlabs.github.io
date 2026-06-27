import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { tissueMaterial } from './shared';

// NIH 3D Print Exchange / Human Reference Atlas (CC BY 4.0)
// https://github.com/code4fukui/human_organs

export async function loadGltfModel(url: string): Promise<Group> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  return gltf.scene;
}

export function fitModelToView(model: Group, targetSize = 2.4) {
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  model.position.sub(center);
  model.scale.setScalar(targetSize / maxDim);
}

export function enhanceOrganMaterials(model: Group, fallbackColor: number) {
  model.traverse((child) => {
    if (!(child instanceof Mesh)) return;

    const current = child.material;
    const standard = Array.isArray(current) ? current[0] : current;

    if (standard instanceof MeshStandardMaterial && standard.map) {
      standard.roughness = Math.min(standard.roughness, 0.55);
      standard.metalness = 0.04;
      return;
    }

    child.material = tissueMaterial(fallbackColor, { transmission: 0.04 });
  });
}
