import type * as THREE from "three";

let sharedRenderer: THREE.WebGLRenderer | null = null;
let lastWidth = 0;
let lastHeight = 0;
let lastDpr = 0;

function getRenderPixelRatio() {
  return Math.max(1, Math.min(3, window.devicePixelRatio || 1));
}

export function getSharedWebGLRenderer(three: typeof THREE): THREE.WebGLRenderer {
  if (!sharedRenderer) {
    sharedRenderer = new three.WebGLRenderer({ alpha: true, antialias: true });
    sharedRenderer.setPixelRatio(getRenderPixelRatio());
    lastDpr = getRenderPixelRatio();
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
  const dpr = getRenderPixelRatio();
  const targetW = Math.max(1, Math.round(width * dpr));
  const targetH = Math.max(1, Math.round(height * dpr));

  if (lastDpr !== dpr) {
    renderer.setPixelRatio(dpr);
    lastDpr = dpr;
    lastWidth = 0;
    lastHeight = 0;
  }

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
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(renderer.domElement, 0, 0, targetW, targetH);
}
