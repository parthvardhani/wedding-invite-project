/**
 * Adapted from C4RL05/helloflower (MIT License, Copyright (c) 2026 HelloEnjoy)
 * TypeScript spline-deformed petal mesh + custom camera-headlight PetalMaterial
 * with multi-corolla layered rings.
 */
import * as THREE from "three";
import type { FlowerPrototypeInstance } from "./BloomPrototype";

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = mat3(modelMatrix) * normal;
    vViewDirW = cameraPosition - worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uAmbient;
  uniform vec3 uCamColor;
  uniform vec3 uMainDir;
  uniform vec3 uMainColor;
  uniform vec3 uBaseColor;
  uniform vec3 uTipColor;
  uniform vec3 uSpecColor;
  uniform float uShininess;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  void main() {
    // Procedural petal gradient replacing external lightmap texture
    vec3 tex = mix(uBaseColor, uTipColor, smoothstep(0.08, 0.92, vUv.y));
    float specMask = smoothstep(0.25, 0.95, vUv.y);
    vec3 N = normalize(vNormalW);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vViewDirW);
    vec3 Lm = normalize(uMainDir);
    float ndv = max(dot(N, V), 0.0);
    float ndlm = max(dot(N, Lm), 0.0);
    vec3 primary = vec3(uAmbient) + uCamColor * ndv + uMainColor * ndlm;
    vec3 color = tex * primary;
    vec3 H = normalize(Lm + V);
    float spec = pow(max(dot(N, H), 0.0), uShininess);
    gl_FragColor = vec4(color + uSpecColor * spec * specMask, 1.0);
  }
`;

function buildHelloFlowerPetalGeometry(
  segX: number,
  segY: number,
  length: number,
  width: number,
  cup: number,
  openAngle: number
): THREE.BufferGeometry {
  const cols = segX + 1;
  const rows = segY + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  let pIdx = 0;
  let uvIdx = 0;
  for (let iy = 0; iy < rows; iy++) {
    const v = iy / segY;
    // Cubic spline-like arch along petal spine
    const arch = Math.sin(v * Math.PI * 0.5) * openAngle;
    const spineY = Math.cos(arch) * v * length;
    const spineZ = Math.sin(arch) * v * length;
    // Width envelope
    const halfW = width * 0.5 * Math.sin(Math.pow(v, 0.72) * Math.PI);

    for (let ix = 0; ix < cols; ix++) {
      const u = (ix / segX) * 2 - 1;
      const x = u * halfW;
      const cupOffset = cup * Math.sin(Math.PI * (ix / segX)) * Math.sin(Math.PI * v);
      positions[pIdx++] = x;
      positions[pIdx++] = spineY;
      positions[pIdx++] = spineZ - cupOffset;
      uvs[uvIdx++] = ix / segX;
      uvs[uvIdx++] = v;
    }
  }

  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createHelloFlower(): FlowerPrototypeInstance {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.ShaderMaterial[] = [];
  const petals: Array<{ pivot: THREE.Group; baseTilt: number; targetTilt: number; delay: number }> = [];

  const corollas = [
    { count: 8, len: 1.5, width: 0.78, cup: 0.16, open: 0.85, baseCol: 0xd99b9b, tipCol: 0xf7e7e4, tilt: 0.68 },
    { count: 7, len: 1.15, width: 0.62, cup: 0.14, open: 0.65, baseCol: 0xc97b84, tipCol: 0xf2cfd2, tilt: 0.48 },
    { count: 5, len: 0.78, width: 0.45, cup: 0.12, open: 0.45, baseCol: 0x9e4b56, tipCol: 0xe6b5ba, tilt: 0.30 },
  ];

  corollas.forEach((c, cIdx) => {
    const geo = buildHelloFlowerPetalGeometry(10, 12, c.len, c.width, c.cup, c.open);
    geometries.push(geo);

    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uAmbient: { value: 0.32 },
        uCamColor: { value: new THREE.Color(0.72, 0.72, 0.72) },
        uMainDir: { value: new THREE.Vector3(0.3, 1.0, 0.5).normalize() },
        uMainColor: { value: new THREE.Color(0.38, 0.38, 0.38) },
        uBaseColor: { value: new THREE.Color(c.baseCol) },
        uTipColor: { value: new THREE.Color(c.tipCol) },
        uSpecColor: { value: new THREE.Color(0.08, 0.06, 0.06) },
        uShininess: { value: 13 },
      },
    });
    materials.push(mat);

    for (let i = 0; i < c.count; i++) {
      const ring = new THREE.Group();
      ring.rotation.y = (i / c.count) * Math.PI * 2 + cIdx * 0.42;

      const pivot = new THREE.Group();
      const mesh = new THREE.Mesh(geo, mat);
      pivot.add(mesh);
      ring.add(pivot);
      group.add(ring);

      petals.push({
        pivot,
        baseTilt: -0.15,
        targetTilt: c.tilt,
        delay: cIdx * 0.12 + (i % 3) * 0.03,
      });
    }
  });

  // Soft butter-yellow center
  const centerGeo = new THREE.SphereGeometry(0.22, 12, 10);
  centerGeo.scale(1, 0.55, 1);
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xe6c26e, roughness: 0.75 });
  const centerMesh = new THREE.Mesh(centerGeo, centerMat);
  centerMesh.position.y = 0.08;
  group.add(centerMesh);

  group.rotation.x = 0.55;

  return {
    group,
    update(elapsed: number, bloom: number) {
      for (const p of petals) {
        const localT = Math.max(0, Math.min(1, (bloom - p.delay) / Math.max(0.2, 1 - p.delay)));
        const eased = 1 - Math.pow(1 - localT, 3);
        const breeze = Math.sin(elapsed * 1.4 + p.delay * 10) * 0.03 * eased;
        p.pivot.rotation.x = p.baseTilt + (p.targetTilt - p.baseTilt) * eased + breeze;
        p.pivot.scale.setScalar(0.35 + 0.65 * eased);
      }
      centerMesh.scale.setScalar(0.3 + 0.7 * bloom);
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      centerGeo.dispose();
      centerMat.dispose();
    },
  };
}
