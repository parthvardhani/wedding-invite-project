/**
 * Adapted from LewisOrton/digital-peony (Apache-2.0 License)
 * Uniform B-spline side & top petal profiles converted to standard WebGL BufferGeometry
 * with multi-whorl layered peony arrangement and individual petal unfolding.
 */
import * as THREE from "three";
import type { FlowerPrototypeInstance } from "./BloomPrototype";

const SIDE_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [0, 0.155],
  [0.18, 0.447],
  [0.55, 0.85],
  [0.82, 0.85],
  [1, 0.48],
];

const TOP_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [-1, 0.768],
  [-0.995, 0.168],
  [0, 0],
  [0.995, 0.168],
  [1, 0.768],
];

function evalBSpline(
  profile: ReadonlyArray<readonly [number, number]>,
  segment: number,
  t: number
) {
  const [p0, p1, p2, p3] = [
    profile[segment],
    profile[segment + 1],
    profile[segment + 2],
    profile[segment + 3],
  ];
  const t2 = t * t;
  const t3 = t2 * t;
  const w0 = (1 - 3 * t + 3 * t2 - t3) / 6;
  const w1 = (4 - 6 * t2 + 3 * t3) / 6;
  const w2 = (1 + 3 * t + 3 * t2 - 3 * t3) / 6;
  const w3 = t3 / 6;
  return {
    pos: p0[0] * w0 + p1[0] * w1 + p2[0] * w2 + p3[0] * w3,
    val: p0[1] * w0 + p1[1] * w1 + p2[1] * w2 + p3[1] * w3,
  };
}

function sampleBSpline(profile: ReadonlyArray<readonly [number, number]>, target: number): number {
  const first = profile[0];
  const second = profile[1];
  const last = profile[profile.length - 1];
  const beforeLast = profile[profile.length - 2];

  const ext: Array<[number, number]> = [
    [first[0] * 2 - second[0], first[1]],
    ...profile.map((p): [number, number] => [p[0], p[1]]),
    [last[0] * 2 - beforeLast[0], last[1]],
  ];

  let prev = evalBSpline(ext, 0, 0);
  if (target <= prev.pos) return prev.val;

  for (let seg = 0; seg < ext.length - 3; seg++) {
    for (let step = 1; step <= 20; step++) {
      const curr = evalBSpline(ext, seg, step / 20);
      if (target <= curr.pos) {
        const a = (target - prev.pos) / (curr.pos - prev.pos || 1);
        return THREE.MathUtils.lerp(prev.val, curr.val, a);
      }
      prev = curr;
    }
  }
  return prev.val;
}

function buildDigitalPeonyPetalGeometry(height = 1.5, cupDepth = 0.34): THREE.BufferGeometry {
  const subX = 16;
  const subY = 12;
  const cols = subX + 1;
  const rows = subY + 1;
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const indices: number[] = [];

  const baseCol = new THREE.Color(0xc46d79);
  const tipCol = new THREE.Color(0xf7e3e3);
  const tmpCol = new THREE.Color();

  let pIdx = 0;
  let cIdx = 0;

  for (let iy = 0; iy < rows; iy++) {
    const v = iy / subY;
    const halfW = sampleBSpline(SIDE_PROFILE, v) * (height * 0.55);

    for (let ix = 0; ix < cols; ix++) {
      const rawU = (ix / subX) * 2 - 1;
      const u = Math.sign(rawU) * Math.pow(Math.abs(rawU), 1.3);
      const x = u * halfW;
      const topDrop = sampleBSpline(TOP_PROFILE, u) * 0.22 * v;
      const y = v * height - topDrop;
      // Cupping along both u and v
      const cup = cupDepth * Math.sin(Math.PI * v) * (1 - u * u * 0.75) + 0.14 * (u * u) * v;
      const z = cup;

      positions[pIdx++] = x;
      positions[pIdx++] = y;
      positions[pIdx++] = z;

      tmpCol.copy(baseCol).lerp(tipCol, Math.pow(v, 0.75));
      colors[cIdx++] = tmpCol.r;
      colors[cIdx++] = tmpCol.g;
      colors[cIdx++] = tmpCol.b;
    }
  }

  for (let iy = 0; iy < subY; iy++) {
    for (let ix = 0; ix < subX; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createDigitalPeonyFlower(): FlowerPrototypeInstance {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const petals: Array<{ pivot: THREE.Group; baseTilt: number; targetTilt: number; delay: number }> = [];

  const whorls = [
    { count: 8, height: 1.55, cup: 0.32, tilt: 0.95, scale: 1.0 },
    { count: 7, height: 1.32, cup: 0.36, tilt: 0.68, scale: 0.92 },
    { count: 6, height: 1.05, cup: 0.40, tilt: 0.42, scale: 0.82 },
    { count: 5, height: 0.78, cup: 0.44, tilt: 0.22, scale: 0.7 },
  ];

  whorls.forEach((w, wIdx) => {
    const geo = buildDigitalPeonyPetalGeometry(w.height, w.cup);
    geometries.push(geo);

    for (let i = 0; i < w.count; i++) {
      const ring = new THREE.Group();
      ring.rotation.y = (i / w.count) * Math.PI * 2 + wIdx * 0.48;

      const pivot = new THREE.Group();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.setScalar(w.scale);
      pivot.add(mesh);
      ring.add(pivot);
      group.add(ring);

      petals.push({
        pivot,
        baseTilt: 0.05,
        targetTilt: w.tilt,
        delay: (whorls.length - 1 - wIdx) * 0.08 + (i % 2) * 0.04,
      });
    }
  });

  const centerGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.8 });
  const centerMesh = new THREE.Mesh(centerGeo, centerMat);
  centerMesh.position.y = 0.16;
  group.add(centerMesh);

  group.rotation.x = 0.55;

  return {
    group,
    update(elapsed: number, bloom: number) {
      for (const p of petals) {
        const localT = Math.max(0, Math.min(1, (bloom - p.delay) / Math.max(0.2, 1 - p.delay)));
        const eased = 1 - Math.pow(1 - localT, 3);
        const sway = Math.sin(elapsed * 1.2 + p.delay * 8) * 0.025 * eased;
        p.pivot.rotation.x = p.baseTilt + (p.targetTilt - p.baseTilt) * eased + sway;
      }
      centerMesh.scale.setScalar(0.3 + 0.7 * bloom);
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      mat.dispose();
      centerGeo.dispose();
      centerMat.dispose();
    },
  };
}
