import { initBrain } from './brain';
import { initCell } from './cell';
import { initDnaHelix } from './dna-helix';
import { initEcgWave } from './ecg-wave';
import { initHeart } from './heart';
import { initMolecule } from './molecule';
import { initNeuron } from './neuron';
import type { MedicalSceneController, MedicalVariant } from './shared';

type SceneInit = (
  canvas: HTMLCanvasElement,
  container: HTMLElement,
) => MedicalSceneController | Promise<MedicalSceneController>;

const inits: Record<MedicalVariant, SceneInit> = {
  dna: initDnaHelix,
  ecg: initEcgWave,
  molecule: initMolecule,
  heart: initHeart,
  neuron: initNeuron,
  cell: initCell,
  brain: initBrain,
};

const controllers = new Set<MedicalSceneController>();
const LG_QUERY = '(min-width: 1024px)';

function isVisibleForMount(container: HTMLElement): boolean {
  if (!container.hasAttribute('data-medical-lg')) return true;
  return window.matchMedia(LG_QUERY).matches;
}

function whenSized(container: HTMLElement, onReady: () => void) {
  const tryMount = () => {
    if (!isVisibleForMount(container)) return false;

    const { width, height } = container.getBoundingClientRect();
    if (width > 0 && height > 0) {
      onReady();
      return true;
    }
    return false;
  };

  if (tryMount()) return;

  const observer = new ResizeObserver(() => {
    if (tryMount()) observer.disconnect();
  });
  observer.observe(container);

  if (container.hasAttribute('data-medical-lg')) {
    const lgMedia = window.matchMedia(LG_QUERY);
    const onBreakpoint = () => {
      if (tryMount()) lgMedia.removeEventListener('change', onBreakpoint);
    };
    lgMedia.addEventListener('change', onBreakpoint);
  }
}

function mountElement(el: HTMLElement) {
  if (el.dataset.medicalMounted === 'true') return;

  const variant = el.dataset.medicalScene as MedicalVariant | undefined;
  if (!variant || !(variant in inits)) return;

  whenSized(el, () => {
    if (el.dataset.medicalMounted === 'true') return;
    el.dataset.medicalMounted = 'true';

    void initMedicalScene(el, variant).then((controller) => {
      if (controller) controllers.add(controller);
    });
  });
}

export function initMedicalScene(
  container: HTMLElement,
  variant: MedicalVariant,
): Promise<MedicalSceneController | null> {
  const canvas = container.querySelector('canvas');
  if (!canvas || !(variant in inits)) return Promise.resolve(null);

  return Promise.resolve(inits[variant](canvas, container)).catch((error) => {
    console.error(`[medical-three] Failed to init "${variant}"`, error);
    return null;
  });
}

export function mountMedicalScenes() {
  const elements = [...document.querySelectorAll<HTMLElement>('[data-medical-scene]')];
  elements.sort((a, b) => {
    const aDna = a.dataset.medicalScene === 'dna' ? 0 : 1;
    const bDna = b.dataset.medicalScene === 'dna' ? 0 : 1;
    return aDna - bDna;
  });

  for (const el of elements) mountElement(el);
}

export function disposeMedicalScenes() {
  for (const controller of controllers) controller.dispose();
  controllers.clear();

  for (const el of document.querySelectorAll<HTMLElement>('[data-medical-scene]')) {
    delete el.dataset.medicalMounted;
  }
}
