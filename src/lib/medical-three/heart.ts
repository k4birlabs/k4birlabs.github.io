import {
  ANATOMY_COLORS,
  cardiacScale,
  createBaseScene,
  createSceneLoop,
  type MedicalSceneController,
} from './shared';
import { enhanceOrganMaterials, fitModelToView, loadGltfModel } from './model-loader';

export async function initHeart(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
): Promise<MedicalSceneController> {
  const { scene, camera, renderer } = createBaseScene(canvas);
  const heart = await loadGltfModel('/models/medical/heart.glb');

  fitModelToView(heart, 2.6);
  enhanceOrganMaterials(heart, ANATOMY_COLORS.heartWet);
  heart.rotation.y = Math.PI * 0.15;
  scene.add(heart);

  const baseScale = heart.scale.x;
  camera.position.set(0.1, 0.15, 4.8);
  camera.lookAt(0, 0, 0);

  let phase = 0;

  return createSceneLoop(canvas, container, camera, renderer, scene, (frame) => {
    phase += 0.018;
    const s = baseScale * cardiacScale(phase);
    heart.scale.setScalar(s);
    heart.rotation.y += 0.003;
    heart.rotation.z = Math.sin(frame * 0.006) * 0.04;
  });
}
