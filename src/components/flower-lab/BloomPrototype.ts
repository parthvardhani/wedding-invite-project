/**
 * Adapted from ISHAN142005/BLOOM (MIT License, Copyright (c) 2026 Ishan)
 * Parametric Stargazer-style petal BufferGeometry + GLSL vertex/fragment shaders
 * with arc-length-preserving spine unfurling (uBloom: 0 -> 1).
 */
import * as THREE from "three";

const PETAL_COMMON = /* glsl */ `
const float PI_VAL = 3.14159265359;

uniform float uTime;
uniform float uBloom;
uniform float uLength;
uniform float uWidth;
uniform float uWhorl;
uniform float uSeed;
uniform float uWindPhase;
uniform float uRuffleAmp;
uniform float uArchScale;

float petalWidthProfile(float v, float uSign) {
  float vClamped = clamp(v, 0.0, 1.0);
  float env = pow(sin(pow(vClamped, 0.74) * PI_VAL), 0.68);
  float baseShape = mix(0.14, 1.0, smoothstep(0.0, 0.22, vClamped));
  float tipPoint = 1.0 - 0.14 * smoothstep(0.75, 0.98, vClamped);
  float asym = 1.0 + 0.042 * sin(vClamped * 6.5 + uSeed * 9.1) * uSign
                   + 0.025 * cos(vClamped * 13.0 + uSeed * 4.7);
  float marginWave = 1.0 + 0.032 * sin(vClamped * 18.0 + uSeed * 15.0) * sin(vClamped * PI_VAL);
  return max(0.0, env * baseShape * tipPoint * asym * marginWave);
}

float petalSpineAngle(float s, float bloomVal, float breeze) {
  float bBase = smoothstep(0.0, 0.72, bloomVal);
  float bMid  = smoothstep(0.10, 0.88, bloomVal);
  float bTip  = smoothstep(0.24, 1.0, bloomVal);

  float budAngle = mix(0.42, -0.34, pow(s, 0.92));

  float baseOpen = mix(0.28, 0.38, uWhorl);
  float midFlare = mix(1.06, 1.20, uWhorl) * uArchScale;
  float tipRecurve = mix(1.66, 1.88, uWhorl) * uArchScale;

  float openAngle = baseOpen
    + (midFlare - baseOpen) * smoothstep(0.0, 0.52, s)
    + (tipRecurve - midFlare) * pow(smoothstep(0.38, 1.0, s), 1.35);

  float segBloom = mix(bBase, mix(bMid, bTip, smoothstep(0.35, 0.95, s)), smoothstep(0.0, 0.65, s));
  float angle = mix(budAngle, openAngle, segBloom);

  angle += 0.045 * sin(uSeed * 12.7 + s * 2.4) * segBloom;
  angle += breeze * pow(s, 1.45) * (0.25 + 0.75 * segBloom);

  return angle;
}

struct PetalSample {
  vec3 position;
  vec3 spineTangent;
  vec3 spineNormal;
  float halfWidth;
};

PetalSample evalPetalSample(float u, float v) {
  float vClamped = clamp(v, 0.0, 1.0);
  float absU = abs(u);
  float uSign = u >= 0.0 ? 1.0 : -1.0;

  float breeze =
      0.032 * sin(uTime * 0.78 + uWindPhase)
    + 0.016 * sin(uTime * 1.29 + uWindPhase * 1.7 + uSeed * 3.1);

  float lateralSway =
      0.022 * sin(uTime * 0.63 + uWindPhase * 1.3 + uSeed * 5.2) * pow(vClamped, 1.75) * (0.2 + 0.8 * uBloom);

  const int STEPS = 12;
  float ds = (uLength * vClamped) / float(STEPS);
  float y = 0.0;
  float z = 0.035 + 0.022 * uWhorl;
  float lastAngle = 0.0;

  for (int i = 0; i < STEPS; i++) {
    float sMid = ((float(i) + 0.5) / float(STEPS)) * vClamped;
    float a = petalSpineAngle(sMid, uBloom, breeze);
    y += cos(a) * ds;
    z += sin(a) * ds;
    lastAngle = a;
  }

  vec3 spineT = vec3(0.0, cos(lastAngle), sin(lastAngle));
  vec3 spineN = vec3(0.0, sin(lastAngle), -cos(lastAngle));

  float growthScale = mix(0.28, 1.0, smoothstep(0.0, 0.32, uBloom));
  y *= growthScale;
  z *= growthScale;

  float wProfile = petalWidthProfile(vClamped, uSign);
  float budNarrow = mix(0.46, 1.0, smoothstep(0.04, 0.65, uBloom));
  float halfWidth = uWidth * 0.5 * wProfile * budNarrow * growthScale;
  float x = u * halfWidth + lateralSway;

  float budCup = mix(0.24, 0.0, smoothstep(0.15, 0.80, uBloom));
  float baseCup = 0.16 * (1.0 - smoothstep(0.0, 0.58, vClamped));
  float upperReflex = -0.14 * smoothstep(0.32, 0.92, vClamped) * smoothstep(0.25, 0.95, uBloom);
  float cupHeight = (budCup + baseCup + upperReflex) * (absU * absU) * (0.35 + 0.65 * wProfile) * growthScale;

  float midribGroove = -0.052 * exp(-u * u * 24.0) * sin(vClamped * PI_VAL) * (0.4 + 0.6 * uBloom) * growthScale;

  float edgeMask = pow(absU, 2.15) * smoothstep(0.14, 0.38, vClamped) * (1.0 - smoothstep(0.84, 1.0, vClamped));
  float ruffleWave =
      sin(vClamped * 16.5 + uSeed * 13.7 + uSign * 1.1 + uTime * 0.45) * 0.68
    + sin(vClamped * 28.0 - uSeed * 7.3 + u * 2.5) * 0.32;
  float ruffle = edgeMask * ruffleWave * 0.072 * uRuffleAmp * smoothstep(0.25, 0.95, uBloom) * growthScale;

  float twist = 0.055 * sin(uSeed * 8.4) * u * smoothstep(0.25, 1.0, vClamped) * uBloom * growthScale;

  float normalOffset = cupHeight + midribGroove + ruffle + twist;
  vec3 pos = vec3(x, y, z) + spineN * normalOffset;

  PetalSample result;
  result.position = pos;
  result.spineTangent = spineT;
  result.spineNormal = spineN;
  result.halfWidth = halfWidth;
  return result;
}
`;

const PETAL_VERT = /* glsl */ `
${PETAL_COMMON}
varying vec2 vPetalUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vThickness;
varying float vBloomLocal;

void main() {
  float u = position.x;
  float v = position.y;
  PetalSample center = evalPetalSample(u, v);

  float du = 0.014;
  float dv = 0.012;
  vec3 posU1 = evalPetalSample(min(1.0, u + du), v).position;
  vec3 posU0 = evalPetalSample(max(-1.0, u - du), v).position;
  vec3 posV1 = evalPetalSample(u, min(1.0, v + dv)).position;
  vec3 posV0 = evalPetalSample(u, max(0.0, v - dv)).position;

  vec3 dPdu = posU1 - posU0;
  vec3 dPdv = posV1 - posV0;
  vec3 localNormal = normalize(cross(dPdv, dPdu));
  if (dot(localNormal, center.spineNormal) < 0.0) {
    localNormal = -localNormal;
  }

  vec4 worldPos = modelMatrix * vec4(center.position, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * localNormal);
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  vPetalUv = vec2(u, v);
  vBloomLocal = uBloom;

  float edgeThin = smoothstep(0.35, 1.0, abs(u));
  float tipThin = smoothstep(0.45, 1.0, v);
  vThickness = clamp(0.85 - 0.52 * edgeThin - 0.25 * tipThin, 0.15, 1.0);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const PETAL_FRAG = /* glsl */ `
precision highp float;
uniform float uSeed;
uniform float uWhorl;
uniform vec3 uKeyLightPos;
varying vec2 vPetalUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying float vThickness;
varying float vBloomLocal;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  float u = vPetalUv.x;
  float v = vPetalUv.y;
  float absU = abs(u);
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vViewDir);
  vec3 L = normalize(uKeyLightPos - vWorldPos);

  // Muted dusty rose -> blush pink -> warm ivory margin
  vec3 throatCol = vec3(0.55, 0.25, 0.30);
  vec3 midCol = vec3(0.82, 0.53, 0.57);
  vec3 marginCol = vec3(0.97, 0.93, 0.90);

  float marginMask = smoothstep(0.52, 0.98, absU) + smoothstep(0.76, 1.0, v) * 0.65;
  marginMask = clamp(marginMask, 0.0, 1.0);

  vec3 baseCol = mix(throatCol, midCol, smoothstep(0.05, 0.45, v));
  baseCol = mix(baseCol, marginCol, marginMask * 0.78);

  // Subtle longitudinal veins
  float veins = sin(absU * 24.0 - v * 4.0 + uSeed * 6.0) * 0.5 + 0.5;
  baseCol *= (0.95 + 0.07 * veins);

  float wrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.8);

  // Soft matte lighting + subtle backlit translucency
  vec3 lit = baseCol * (0.48 + 0.62 * wrap);
  lit += vec3(0.95, 0.78, 0.80) * fresnel * 0.22;
  float throatAO = mix(0.45, 1.0, smoothstep(0.0, 0.32, v));
  float whorlAO = mix(1.0, mix(0.68, 1.0, smoothstep(0.1, 0.55, v)), uWhorl);
  lit *= throatAO * whorlAO;

  gl_FragColor = vec4(lit, 1.0);
}
`;

function createPetalPlaneGeometry(uSegments = 16, vSegments = 20): THREE.BufferGeometry {
  const cols = uSegments + 1;
  const rows = vSegments + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  let pIdx = 0;
  let uvIdx = 0;
  for (let iy = 0; iy < rows; iy++) {
    const v = iy / vSegments;
    for (let ix = 0; ix < cols; ix++) {
      const rawU = (ix / uSegments) * 2 - 1;
      const u = Math.sign(rawU) * Math.pow(Math.abs(rawU), 0.92);
      positions[pIdx++] = u;
      positions[pIdx++] = v;
      positions[pIdx++] = 0;
      uvs[uvIdx++] = (u + 1) * 0.5;
      uvs[uvIdx++] = v;
    }
  }

  for (let iy = 0; iy < vSegments; iy++) {
    for (let ix = 0; ix < uSegments; ix++) {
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
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0.8), 3.6);
  return geo;
}

export interface FlowerPrototypeInstance {
  group: THREE.Group;
  update: (elapsed: number, bloom: number) => void;
  dispose: () => void;
}

export function createBloomFlower(): FlowerPrototypeInstance {
  const group = new THREE.Group();
  const petalGeo = createPetalPlaneGeometry(16, 20);
  const materials: THREE.ShaderMaterial[] = [];

  const petalCount = 6;
  for (let i = 0; i < petalCount; i++) {
    const isOuter = i % 2 === 1;
    const mat = new THREE.ShaderMaterial({
      vertexShader: PETAL_VERT,
      fragmentShader: PETAL_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uBloom: { value: 0 },
        uLength: { value: isOuter ? 1.55 : 1.45 },
        uWidth: { value: isOuter ? 0.82 : 0.92 },
        uWhorl: { value: isOuter ? 1.0 : 0.0 },
        uSeed: { value: 0.17 + i * 0.31 },
        uWindPhase: { value: i * 1.1 },
        uRuffleAmp: { value: 0.9 },
        uArchScale: { value: 1.0 },
        uKeyLightPos: { value: new THREE.Vector3(3, 5, 4) },
      },
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(petalGeo, mat);
    mesh.rotation.y = (i / petalCount) * Math.PI * 2;
    group.add(mesh);
  }

  // Clustered stamens
  const stamenGeo = new THREE.CylinderGeometry(0.018, 0.012, 0.55, 6);
  const antherGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const stamenMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.8 });
  const antherMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.6 });

  const stamenGroup = new THREE.Group();
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const holder = new THREE.Group();
    const fil = new THREE.Mesh(stamenGeo, stamenMat);
    fil.position.y = 0.28;
    const ant = new THREE.Mesh(antherGeo, antherMat);
    ant.position.y = 0.56;
    ant.scale.set(1.3, 0.7, 0.8);
    holder.add(fil, ant);
    holder.rotation.y = a;
    holder.rotation.x = 0.28;
    stamenGroup.add(holder);
  }
  group.add(stamenGroup);

  group.rotation.x = 0.55;

  return {
    group,
    update(elapsed: number, bloom: number) {
      for (const m of materials) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uBloom.value = bloom;
      }
      stamenGroup.scale.setScalar(0.2 + 0.8 * Math.min(1, bloom * 1.4));
    },
    dispose() {
      petalGeo.dispose();
      stamenGeo.dispose();
      antherGeo.dispose();
      stamenMat.dispose();
      antherMat.dispose();
      materials.forEach((m) => m.dispose());
    },
  };
}
