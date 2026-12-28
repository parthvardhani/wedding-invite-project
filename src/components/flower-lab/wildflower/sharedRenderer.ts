import type * as THREE from "three";

let sharedRenderer: THREE.WebGLRenderer | null = null;
let lastWidth = 0;
let lastHeight = 0;

export function getSharedWebGLRenderer(three: typeof THREE): THREE.WebGLRenderer {
  if (!sharedRenderer) {
    sharedRenderer = new three.WebGLRenderer({ alpha: true, antialias: true });
    sharedRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    sharedRenderer.outputColorSpace = three.SRGBColorSpace;
  }
  return sharedRenderer;
}

/**
 * Renders a Three.js scene using the single shared WebGLRenderer and blits
 * the frame onto a lightweight 2D <canvas>, avoiding redundant renderer resizes.
 */
export function renderSceneToCanvas(
  three: typeof THREE,
  scene: THREE.Scene,
  camera: THREE.Camera,
  targetCanvas: HTMLCanvasElement,
  width: number,
  height: number
) {
  const renderer = getSharedWebGLRenderer(three);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.max(1, Math.round(width * dpr));
  const targetH = Math.max(1, Math.round(height * dpr));

  if (targetCanvas.width !== targetW || targetCanvas.height !== targetH) {
    targetCanvas.width = targetW;
    targetCanvas.height = targetH;
  }

  if (lastWidth !== width || lastHeight !== height) {
    renderer.setSize(width, height, false);
    lastWidth = width;
    lastHeight = height;
  }

  renderer.render(scene, camera);

  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(renderer.domElement, 0, 0, targetW, targetH);
}
