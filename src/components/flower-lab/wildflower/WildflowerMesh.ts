/**
 * Shared BLOOM-derived parametric petal shader & geometry system
 * (Adapted from ISHAN142005/BLOOM, MIT License, Copyright (c) 2026 Ishan)
 * combined with HelloFlower-inspired multi-petal species configuration
 * (C4RL05/helloflower, MIT License, Copyright (c) 2026 HelloEnjoy).
 */
import * as THREE from "three";
import { createSeededRng } from "./palette";
import type { SpeciesPreset } from "./species";

const WILDFLOWER_VERT = /* glsl */ `
const float PI_VAL = 3.14159265359;

uniform float uTime;
uniform float uBloom;
uniform float uLength;
uniform float uWidth;
uniform float uNotchAmp;
uniform float uRidgeAmp;
uniform float uCupAmp;
uniform float uRuffleAmp;
uniform float uOpenAngle;
uniform float uSeed;
uniform float uWindPhase;
uniform float uShapeType;
uniform float uAttachRadius;

varying vec2 vPetalUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

float petalProfile(float v, float uSign) {
  float vc = clamp(v, 0.002, 0.998);
  if (uShapeType > 4.5) {
    // 5: Leaf — soft tapered lanceolate silhouette with gentle asymmetry
    float env = sin(pow(vc, 0.65) * PI_VAL);
    float asym = 1.0 + 0.07 * sin(vc * 4.5 + uSeed) * uSign;
    return max(0.02, env * asym);
  }
  if (uShapeType < 0.5) {
    // 0: Cosmos — broad, rounded obovate petal with convex sides & minimal centre gap
    float swell = sin(pow(vc, 0.56) * PI_VAL * 0.86);
    float baseConnect = mix(0.32, 1.0, smoothstep(0.0, 0.26, vc));
    float tipCurve = sqrt(max(0.0, 1.0 - pow(smoothstep(0.70, 1.0, vc), 2.1)));
    float asym = 1.0 + 0.04 * sin(vc * 4.5 + uSeed * 7.0) * uSign;
    return max(0.02, swell * baseConnect * tipCurve * asym);
  }
  if (uShapeType < 1.5) {
    // 1: Chamomile — slender strap-like petal with smoothly rounded tip (not pointed)
    float baseTaper = mix(0.42, 1.0, smoothstep(0.0, 0.2, vc));
    float body = 1.0 - 0.08 * vc;
    float tipRound = sqrt(max(0.0, 1.0 - pow(smoothstep(0.72, 1.0, vc), 2.0)));
    return max(0.02, baseTaper * body * tipRound);
  }
  if (uShapeType < 3.5) {
    // 2: Forget-me-not & 3: Buttercup — broad, rounded, soft orbicular petal
    float env = pow(sin(pow(vc, 0.70) * PI_VAL), 0.45);
    float baseTaper = mix(0.22, 1.0, smoothstep(0.0, 0.26, vc));
    return max(0.02, env * baseTaper);
  }
  // 4: Bud
  return max(0.02, sin(pow(vc, 0.75) * PI_VAL) * mix(0.28, 1.0, smoothstep(0.0, 0.25, vc)));
}

vec3 evalSurface(float u, float v, out vec3 outSpineNormal) {
  float vc = clamp(v, 0.002, 0.998);
  float absU = abs(u);
  float uSign = u >= 0.0 ? 1.0 : -1.0;

  float bBase = smoothstep(0.0, 0.65, uBloom);
  float bTip = smoothstep(0.20, 1.0, uBloom);
  float segBloom = mix(bBase, bTip, smoothstep(0.15, 0.9, vc));

  float budAngle = mix(0.26, -0.16, pow(vc, 0.9));
  // Open outward quickly from attachment plane so the flower center sits cleanly above
  float openAngle = mix(0.92, uOpenAngle, smoothstep(0.0, 0.65, vc));
  float angle = mix(budAngle, openAngle, segBloom);

  float breeze = 0.02 * sin(uTime * 1.05 + uWindPhase + uSeed * 4.0) * pow(vc, 1.3) * segBloom;
  angle += breeze;

  // Softly scalloped outer tip for Cosmos (smooth, never flat-cut)
  float tipNotch = 1.0 - uNotchAmp * smoothstep(0.86, 1.0, vc) * (0.5 + 0.5 * cos(absU * 8.0 + uSeed * 3.0));

  float lenScale = mix(0.25, 1.0, smoothstep(0.0, 0.35, uBloom)) * tipNotch;
  float ds = (uLength * vc * lenScale) / 8.0;
  float y = 0.015;
  float z = uAttachRadius;
  for (int i = 0; i < 8; i++) {
    float sMid = ((float(i) + 0.5) / 8.0) * vc;
    float a = mix(
      mix(0.26, -0.16, pow(sMid, 0.9)),
      mix(0.92, uOpenAngle, smoothstep(0.0, 0.65, sMid)),
      mix(bBase, bTip, smoothstep(0.15, 0.9, sMid))
    ) + breeze;
    y += cos(a) * ds;
    z += sin(a) * ds;
  }

  outSpineNormal = vec3(0.0, sin(angle), -cos(angle));

  float wProf = petalProfile(vc, uSign);
  float budNarrow = mix(0.45, 1.0, smoothstep(0.05, 0.65, uBloom));
  float halfW = uWidth * 0.5 * wProf * budNarrow * lenScale;
  float x = u * halfW;

  // Positive cup lifts edges slightly toward +Y (away from receptacle)
  float cup = -uCupAmp * (absU * absU) * (0.4 + 0.6 * wProf) * lenScale;
  float ridge = -uRidgeAmp * cos(absU * 12.0) * sin(vc * PI_VAL) * segBloom;
  float ruffle = uRuffleAmp * 0.03 * pow(absU, 2.0) * sin(vc * 12.0 + uSeed * 9.0) * sin(vc * PI_VAL) * segBloom;

  vec3 pos = vec3(x, y, z) + outSpineNormal * (cup + ridge + ruffle);
  return pos;
}

void main() {
  float u = position.x;
  float v = position.y;
  vec3 spineN;
  vec3 pos = evalSurface(u, v, spineN);

  float du = 0.02;
  float dv = 0.02;
  vec3 tmpN;
  vec3 dPdu = evalSurface(min(0.98, u + du), v, tmpN) - evalSurface(max(-0.98, u - du), v, tmpN);
  vec3 dPdv = evalSurface(u, min(0.98, v + dv), tmpN) - evalSurface(u, max(0.02, v - dv), tmpN);

  vec3 crossN = cross(dPdv, dPdu);
  float crossLen = length(crossN);
  vec3 localN = crossLen > 1e-5 ? (crossN / crossLen) : spineN;
  if (dot(localN, spineN) < 0.0) localN = -localN;

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * localN);
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  vPetalUv = vec2(u, v);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const WILDFLOWER_FRAG = /* glsl */ `
precision highp float;

uniform vec3 uBaseColor;
uniform vec3 uTipColor;
uniform vec3 uEdgeColor;
uniform float uRidgeAmp;
uniform float uShapeType;
uniform vec3 uKeyLightPos;

varying vec2 vPetalUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  float u = vPetalUv.x;
  float v = vPetalUv.y;
  float absU = abs(u);

  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vViewDir);
  vec3 L = normalize(uKeyLightPos - vWorldPos);

  // Soft luminous base-to-tip gradient with subtle radial petal veining
  vec3 col = mix(uBaseColor, uTipColor, smoothstep(0.06, 0.80, v));

  float edgeMask = smoothstep(0.74, 1.0, absU) * 0.48 + smoothstep(0.84, 1.0, v) * 0.36;
  col = mix(col, uEdgeColor, clamp(edgeMask, 0.0, 1.0) * 0.34);

  if (uShapeType > 4.5) {
    float midVein = exp(-absU * absU * 48.0) * (1.0 - v * 0.45);
    col = mix(col, uEdgeColor * 1.15, midVein * 0.45);
  } else {
    float ridgeShade = sin(absU * 16.0 - v * 2.5) * 0.5 + 0.5;
    col *= (1.0 - uRidgeAmp * 0.7 + uRidgeAmp * 1.6 * ridgeShade);
    // Warm sunlit throat bounce near the pollen centre
    float throatGlow = exp(-v * 6.5) * 0.12;
    col += vec3(0.95, 0.82, 0.48) * throatGlow;
  }

  float wrap = clamp((dot(N, L) + 0.70) / 1.70, 0.0, 1.0);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float rim = pow(1.0 - ndotv, 2.6);

  vec3 lit = col * (0.84 + 0.24 * wrap);
  lit += uTipColor * rim * 0.16;
  lit *= mix(0.92, 1.0, smoothstep(0.0, 0.28, v));

  gl_FragColor = vec4(lit, 1.0);
  #include <colorspace_fragment>
}
`;

let highResPetalGeo: THREE.BufferGeometry | null = null;
let lowResPetalGeo: THREE.BufferGeometry | null = null;
let sharedCenterGeo: THREE.SphereGeometry | null = null;

function buildPetalGrid(uSeg: number, vSeg: number): THREE.BufferGeometry {
  const cols = uSeg + 1;
  const rows = vSeg + 1;
  const positions = new Float32Array(cols * rows * 3);
  const indices: number[] = [];

  let pIdx = 0;
  for (let iy = 0; iy < rows; iy++) {
    const v = iy / vSeg;
    for (let ix = 0; ix < cols; ix++) {
      const u = (ix / uSeg) * 2 - 1;
      positions[pIdx++] = u;
      positions[pIdx++] = v;
      positions[pIdx++] = 0;
    }
  }

  for (let iy = 0; iy < vSeg; iy++) {
    for (let ix = 0; ix < uSeg; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0.5), 2.5);
  return geo;
}

export function getSharedPetalGeometry(highRes = true): THREE.BufferGeometry {
  if (highRes) {
    if (!highResPetalGeo) highResPetalGeo = buildPetalGrid(20, 28);
    return highResPetalGeo;
  }
  if (!lowResPetalGeo) lowResPetalGeo = buildPetalGrid(10, 14);
  return lowResPetalGeo;
}

function getSharedCenterGeometry(): THREE.SphereGeometry {
  if (!sharedCenterGeo) {
    sharedCenterGeo = new THREE.SphereGeometry(1, 12, 10);
  }
  return sharedCenterGeo;
}

export interface WildflowerOverrides {
  petalLength?: number;
  petalWidth?: number;
  cupAmp?: number;
  ruffleAmp?: number;
}

export interface WildflowerInstance {
  group: THREE.Group;
  update: (elapsed: number, bloom: number) => void;
  dispose: () => void;
}

export function createWildflowerMesh(
  preset: SpeciesPreset,
  seed = 1,
  overrides?: WildflowerOverrides,
  highRes = true
): WildflowerInstance {
  const rng = createSeededRng(seed);
  const group = new THREE.Group();
  const petalGeo = getSharedPetalGeometry(highRes);
  const materials: THREE.ShaderMaterial[] = [];

  const isLeaf = preset.id === "leaf";
  const length = overrides?.petalLength ?? preset.petalLength;
  const width = overrides?.petalWidth ?? preset.petalWidth;
  const cupAmp = overrides?.cupAmp ?? preset.cupAmp;
  const ruffleAmp = overrides?.ruffleAmp ?? preset.ruffleAmp;
  const attachRadius = isLeaf ? 0 : Math.max(0.04, preset.centerRadius * 0.55);

  for (let i = 0; i < preset.petalCount; i++) {
    const jitterLen = length * (0.90 + rng() * 0.20);
    const jitterWidth = width * (0.91 + rng() * 0.18);
    const jitterCup = cupAmp * (0.8 + rng() * 0.4);
    const mat = new THREE.ShaderMaterial({
      vertexShader: WILDFLOWER_VERT,
      fragmentShader: WILDFLOWER_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uBloom: { value: 0 },
        uLength: { value: jitterLen },
        uWidth: { value: jitterWidth },
        uNotchAmp: { value: preset.notchAmp },
        uRidgeAmp: { value: preset.ridgeAmp },
        uCupAmp: { value: jitterCup },
        uRuffleAmp: { value: ruffleAmp },
        uOpenAngle: { value: preset.openAngle + (rng() - 0.5) * 0.14 },
        uSeed: { value: rng() * 10 },
        uWindPhase: { value: i * 0.9 + rng() * 2 },
        uShapeType: { value: preset.shapeType },
        uAttachRadius: { value: attachRadius },
        uBaseColor: { value: new THREE.Color(preset.baseColor) },
        uTipColor: { value: new THREE.Color(preset.tipColor) },
        uEdgeColor: { value: new THREE.Color(preset.edgeColor) },
        uKeyLightPos: { value: new THREE.Vector3(3, 5, 4) },
      },
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(petalGeo, mat);
    if (!isLeaf) {
      const baseAngle = (i / preset.petalCount) * Math.PI * 2;
      mesh.rotation.y = baseAngle + (rng() - 0.5) * 0.15;
      mesh.position.y = (i % 2) * 0.01;
    }
    group.add(mesh);
  }

  let centerGroup: THREE.Group | null = null;
  let centerMat: THREE.MeshStandardMaterial | null = null;
  let pollenMat: THREE.MeshStandardMaterial | null = null;

  if (preset.centerColor && preset.centerRadius > 0) {
    centerGroup = new THREE.Group();
    centerMat = new THREE.MeshStandardMaterial({
      color: preset.centerColor,
      emissive: preset.centerColor,
      emissiveIntensity: 0.32,
      roughness: 0.78,
      metalness: 0.0,
    });
    pollenMat = new THREE.MeshStandardMaterial({
      color: "#F8E59E",
      emissive: "#F2D785",
      emissiveIntensity: 0.35,
      roughness: 0.7,
      metalness: 0.0,
    });
    const cGeo = getSharedCenterGeometry();

    // Softly domed central disc
    const mainDisc = new THREE.Mesh(cGeo, centerMat);
    mainDisc.scale.set(preset.centerRadius, preset.centerRadius * 0.52, preset.centerRadius);
    mainDisc.position.y = 0.12 + preset.centerRadius * 0.28;
    centerGroup.add(mainDisc);

    // Organic golden-angle phyllotaxis pollen distribution (simplified for lowRes typography)
    const pollenCount = highRes ? 14 : 6;
    const goldenAngle = 2.3999632;
    for (let s = 0; s < pollenCount; s++) {
      const t = (s + 0.5) / pollenCount;
      const r = preset.centerRadius * 0.85 * Math.sqrt(t);
      const a = s * goldenAngle + rng() * 0.2;
      const dot = new THREE.Mesh(cGeo, pollenMat);
      dot.scale.setScalar(preset.centerRadius * (0.10 + rng() * 0.04));
      dot.position.set(
        Math.cos(a) * r,
        0.13 + preset.centerRadius * 0.54 * (1 - t * 0.45),
        Math.sin(a) * r
      );
      centerGroup.add(dot);
    }

    group.add(centerGroup);
  }

  return {
    group,
    update(elapsed: number, bloom: number) {
      for (const m of materials) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uBloom.value = bloom;
      }
      if (centerGroup) {
        const s = 0.15 + 0.85 * Math.min(1, bloom * 1.35);
        centerGroup.scale.setScalar(s);
      }
    },
    dispose() {
      materials.forEach((m) => m.dispose());
      centerMat?.dispose();
      pollenMat?.dispose();
    },
  };
}
