import * as THREE from "three";
import { petals, pose } from "./motion";

// Shadow maps are created once from the actual transparent silhouettes.
function shadowMap(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  ctx.shadowColor = "#5e281a";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 256;
  ctx.drawImage(image, -256, 0, 256, 384);
  return new THREE.CanvasTexture(canvas);
}
export function createFlower(
  canvas: HTMLCanvasElement,
  inner: HTMLImageElement,
  outer: HTMLImageElement,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 20);
  camera.position.z = 8;
  const textures = [inner, outer].map((image) => {
    const map = new THREE.Texture(image);
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
    const shade = shadowMap(image);
    shade.colorSpace = THREE.SRGBColorSpace;
    return { map, shade };
  });
  const layers = petals.map((petal, i) => {
    const { map, shade } = textures[Number(petal.outer)];
    const geometry = new THREE.PlaneGeometry(1, 1, 16, 22);
    const uv = geometry.getAttribute("uv");
    const coords = Array.from({ length: uv.count }, (_, j) =>
      petal.local(uv.getX(j), 1 - uv.getY(j)),
    );
    const face = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexColors: true,
    });
    const shadow = new THREE.MeshBasicMaterial({
      map: shade,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const color = new THREE.BufferAttribute(new Float32Array(uv.count * 3), 3);
    geometry.setAttribute("color", color);
    const mesh = new THREE.Mesh(geometry, face);
    const under = new THREE.Mesh(geometry, shadow);
    mesh.frustumCulled = under.frustumCulled = false;
    mesh.renderOrder = i * 2 + 1;
    under.renderOrder = i * 2;
    scene.add(under, mesh);
    return { petal, geometry, coords, color, face, shadow, under };
  });
  let aspect = 1;
  return {
    resize(width: number, height: number) {
      aspect = height / width;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.setSize(width, height, false);
      camera.top = aspect / 2;
      camera.bottom = -aspect / 2;
      camera.updateProjectionMatrix();
    },
    draw(time: number, idle = 0) {
      for (const { petal, geometry, coords, color, shadow, under } of layers) {
        const { vertex, shadow: distance, lift } = pose(petal, time, aspect, idle);
        const position = geometry.getAttribute("position");
        coords.forEach(([a, b], i) => {
          const [x, y, z] = vertex(a, b);
          position.setXYZ(i, x, -y, z);
          const light =
            (1 - 0.65 * a * a + 0.09 * lift * (b - 0.3)) *
            (1 - petal.depth * 0.19 * (1 - 0.6 * lift));
          color.setXYZ(i, light, light, light);
        });
        position.needsUpdate = color.needsUpdate = true;
        shadow.opacity = 0.55 - lift * 0.21;
        under.position.set(distance * 0.32, -distance, 0);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      layers.forEach(({ geometry, face, shadow }) => {
        geometry.dispose();
        face.dispose();
        shadow.dispose();
      });
      textures.forEach(({ map, shade }) => {
        map.dispose();
        shade.dispose();
      });
      renderer.dispose();
    },
  };
}
