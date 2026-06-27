import {
  ANATOMY_COLORS,
  createBaseScene,
  createSceneLoop,
  type MedicalSceneController,
} from './shared';
import { enhanceOrganMaterials, fitModelToView, loadGltfModel } from './model-loader';

export async function initBrain(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
): Promise<MedicalSceneController> {
  const { scene, camera, renderer } = createBaseScene(canvas);
  const brain = await loadGltfModel('/models/medical/brain.glb');

  fitModelToView(brain, 2.8);
  enhanceOrganMaterials(brain, ANATOMY_COLORS.brain);
  brain.rotation.x = -0.15;
  scene.add(brain);

  camera.position.set(0, 0.2, 5.2);
  camera.lookAt(0, 0, 0);

  return createSceneLoop(canvas, container, camera, renderer, scene, (frame) => {
    brain.rotation.y += 0.003;
    brain.rotation.z = Math.sin(frame * 0.005) * 0.06;
  });
}
