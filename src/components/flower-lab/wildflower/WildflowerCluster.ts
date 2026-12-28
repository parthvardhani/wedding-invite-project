import * as THREE from "three";
import { createSeededRng, WILDFLOWER_PALETTE } from "./palette";
import { SPECIES_PRESETS, type WildflowerSpeciesId } from "./species";
import { createWildflowerMesh, type WildflowerInstance } from "./WildflowerMesh";

export interface ClusterNodeConfig {
  primary: WildflowerSpeciesId;
  secondary?: WildflowerSpeciesId;
  tertiary?: WildflowerSpeciesId;
  leaves?: number;
  seed: number;
  /** Initial growth direction (defaults to upward (0, 1)) */
  dirX?: number;
  dirY?: number;
  /** Stem length in world units */
  stemLength?: number;
  /** Base stem thickness */
  stemBaseRadius?: number;
  /** Multiplier for the seeded S-curve control point offsets */
  stemCurvature?: number;
  /** Primary flower scale multiplier */
  primaryScale?: number;
  /** Secondary flower scale multiplier */
  secondaryScale?: number;
  /** Viewer-facing tilt in radians (default ~1.05 rad = three-quarter open toward camera) */
  flowerTilt?: number;
  /** Use lower-res petal grid for small typography instances */
  highRes?: boolean;
}

export interface WildflowerClusterInstance {
  group: THREE.Group;
  flowerHeadCount: number;
  /** Local tip offset of the primary flower relative to cluster origin */
  primaryTipLocal: THREE.Vector3;
  update: (elapsed: number, progressMs: number) => void;
  dispose: () => void;
}

function buildTaperedStemGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  baseRadius: number,
  tipRadius: number,
  radialSegments = 6
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const cols = radialSegments + 1;
  const rows = tubularSegments + 1;
  const positions = new Float32Array(rows * cols * 3);
  const normals = new Float32Array(rows * cols * 3);
  const indices: number[] = [];

  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const P = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = baseRadius + (tipRadius - baseRadius) * Math.pow(t, 0.85);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = P.x + r * normal.x;
      vertex.y = P.y + r * normal.y;
      vertex.z = P.z + r * normal.z;

      const idx = (i * cols + j) * 3;
      positions[idx] = vertex.x;
      positions[idx + 1] = vertex.y;
      positions[idx + 2] = vertex.z;

      normals[idx] = normal.x;
      normals[idx + 1] = normal.y;
      normals[idx + 2] = normal.z;
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

export function createWildflowerCluster(config: ClusterNodeConfig): WildflowerClusterInstance {
  const rng = createSeededRng(config.seed);
  const group = new THREE.Group();
  const stemMat = new THREE.MeshBasicMaterial({
    color: WILDFLOWER_PALETTE.sageGreen,
  });

  const dir = new THREE.Vector2(config.dirX ?? 0, config.dirY ?? 1).normalize();
  const perp = new THREE.Vector2(-dir.y, dir.x);
  const stemLen = config.stemLength ?? 1.55 + rng() * 0.45;
  const baseR = config.stemBaseRadius ?? 0.018;
  const stemCurvature = config.stemCurvature ?? 1;
  const highRes = config.highRes ?? true;
  const baseTilt = config.flowerTilt ?? 1.05;

  // S-shaped cubic Bézier stem with seeded curvature variation
  const sway1 = (rng() - 0.5) * stemLen * (0.34 + rng() * 0.24) * stemCurvature;
  const sway2 =
    -sway1 * (0.45 + rng() * 0.4) + (rng() - 0.5) * stemLen * 0.28 * stemCurvature;
  const p0 = new THREE.Vector3(0, 0, -stemLen * 0.06);
  const p1 = new THREE.Vector3(
    dir.x * stemLen * 0.34 + perp.x * sway1,
    dir.y * stemLen * 0.34 + perp.y * sway1,
    -stemLen * 0.05
  );
  const p2 = new THREE.Vector3(
    dir.x * stemLen * 0.72 + perp.x * sway2,
    dir.y * stemLen * 0.72 + perp.y * sway2,
    -stemLen * 0.04
  );
  const p3 = new THREE.Vector3(
    dir.x * stemLen + perp.x * (sway2 * 0.5),
    dir.y * stemLen + perp.y * (sway2 * 0.5),
    -stemLen * 0.02
  );

  const MAIN_SEGS = 22;
  const RADIAL_SEGS = 6;
  const INDICES_PER_SEG = RADIAL_SEGS * 6;
  const mainCurve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
  const mainStemGeo = buildTaperedStemGeometry(
    mainCurve,
    MAIN_SEGS,
    baseR,
    baseR * 0.42,
    RADIAL_SEGS
  );
  mainStemGeo.setDrawRange(0, 0);
  group.add(new THREE.Mesh(mainStemGeo, stemMat));

  // Primary flower: decoupled viewer-facing orientation (never edge-on or upside down)
  const primaryPreset = SPECIES_PRESETS[config.primary];
  const primaryFlower = createWildflowerMesh(primaryPreset, config.seed + 11, undefined, highRes);
  const pScale = (config.primaryScale ?? 0.56) * primaryPreset.relativeScale;
  primaryFlower.group.scale.setScalar(pScale);
  primaryFlower.group.rotation.order = "YXZ";
  primaryFlower.group.rotation.x = baseTilt + (rng() - 0.5) * 0.34;
  primaryFlower.group.rotation.y = (rng() - 0.5) * 0.55;
  primaryFlower.group.rotation.z = (rng() - 0.5) * 0.28;
  primaryFlower.group.visible = false;
  group.add(primaryFlower.group);

  const extraDisposables: Array<{ dispose: () => void }> = [mainStemGeo];
  const leaves: Array<{ inst: WildflowerInstance; triggerT: number }> = [];

  const leafCount = config.leaves ?? 2;
  for (let i = 0; i < leafCount; i++) {
    const t = 0.20 + i * 0.20 + rng() * 0.08;
    const pos = mainCurve.getPointAt(Math.min(0.48, t));
    const leaf = createWildflowerMesh(
      SPECIES_PRESETS.leaf,
      config.seed + 31 + i,
      {
        petalLength: SPECIES_PRESETS.leaf.petalLength * (0.65 + rng() * 0.22),
        petalWidth: SPECIES_PRESETS.leaf.petalWidth * (0.72 + rng() * 0.22),
      },
      highRes
    );
    leaf.group.position.copy(pos);
    const side = (i + (rng() < 0.3 ? 1 : 0)) % 2 === 0 ? 1 : -1;
    leaf.group.rotation.z =
      Math.atan2(dir.y, dir.x) - Math.PI / 2 + side * (0.78 + rng() * 0.35);
    leaf.group.rotation.y = side * (0.32 + rng() * 0.28);
    // Keep leaves proportional to stem length so they never poke into the flower head
    const maxLeafScale = Math.min(config.primaryScale ?? 0.56, stemLen * 0.022);
    leaf.group.scale.setScalar(Math.max(0.18, maxLeafScale * (0.75 + rng() * 0.2)));
    leaf.group.visible = false;
    group.add(leaf.group);
    leaves.push({ inst: leaf, triggerT: t });
  }

  const secondaryBranches: Array<{
    curve: THREE.CubicBezierCurve3;
    geo: THREE.BufferGeometry;
    segs: number;
    indicesPerSeg: number;
    triggerT: number;
    staggerMs: number;
    flower: WildflowerInstance;
  }> = [];

  const addSideBranch = (
    speciesId: WildflowerSpeciesId,
    branchStartT: number,
    side: number,
    lenFactor: number,
    scaleMult: number,
    staggerMs: number,
    seedOffset: number
  ) => {
    const b0 = mainCurve.getPointAt(branchStartT);
    const bLen = stemLen * lenFactor;
    const bDir = new THREE.Vector2(
      dir.x * 0.65 + perp.x * side * 0.76,
      dir.y * 0.65 + perp.y * side * 0.76
    ).normalize();

    const b1 = new THREE.Vector3(b0.x + bDir.x * bLen * 0.35, b0.y + bDir.y * bLen * 0.35, b0.z - 0.03);
    const b2 = new THREE.Vector3(
      b0.x + bDir.x * bLen * 0.75 + perp.x * side * bLen * 0.2,
      b0.y + bDir.y * bLen * 0.75 + perp.y * side * bLen * 0.2,
      b0.z - 0.05
    );
    const b3 = new THREE.Vector3(
      b0.x + bDir.x * bLen + perp.x * side * bLen * 0.14,
      b0.y + bDir.y * bLen + perp.y * side * bLen * 0.14,
      b0.z - 0.06
    );

    const B_SEGS = 14;
    const B_RAD = 5;
    const branchCurve = new THREE.CubicBezierCurve3(b0, b1, b2, b3);
    const branchGeo = buildTaperedStemGeometry(branchCurve, B_SEGS, baseR * 0.65, baseR * 0.3, B_RAD);
    branchGeo.setDrawRange(0, 0);
    group.add(new THREE.Mesh(branchGeo, stemMat));
    extraDisposables.push(branchGeo);

    const secPreset = SPECIES_PRESETS[speciesId];
    const secFlower = createWildflowerMesh(secPreset, config.seed + seedOffset, undefined, highRes);
    const sScale = (config.secondaryScale ?? 0.45) * scaleMult * secPreset.relativeScale;
    secFlower.group.scale.setScalar(sScale);
    secFlower.group.rotation.order = "YXZ";
    secFlower.group.rotation.x = baseTilt + (rng() - 0.5) * 0.28;
    secFlower.group.rotation.y = (rng() - 0.5) * 0.48;
    secFlower.group.visible = false;
    group.add(secFlower.group);

    secondaryBranches.push({
      curve: branchCurve,
      geo: branchGeo,
      segs: B_SEGS,
      indicesPerSeg: B_RAD * 6,
      triggerT: branchStartT,
      staggerMs,
      flower: secFlower,
    });
  };

  const firstSide = rng() < 0.5 ? -1 : 1;
  if (config.secondary) {
    addSideBranch(
      config.secondary,
      0.38 + rng() * 0.16,
      firstSide,
      0.38 + rng() * 0.2,
      1.0,
      140,
      71
    );
  }
  if (config.tertiary) {
    addSideBranch(
      config.tertiary,
      0.54 + rng() * 0.16,
      -firstSide,
      0.28 + rng() * 0.14,
      0.78,
      260,
      113
    );
  }

  const stemDurationMs = 460 + rng() * 140;
  const bloomDurationMs = 640 + rng() * 200;
  const flowerHeadCount =
    1 +
    (config.secondary && config.secondary !== "leaf" ? 1 : 0) +
    (config.tertiary && config.tertiary !== "leaf" ? 1 : 0);

  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 2.4);

  return {
    group,
    flowerHeadCount,
    primaryTipLocal: p3.clone(),
    update(elapsed: number, progressMs: number) {
      if (progressMs <= 1) {
        group.visible = false;
        mainStemGeo.setDrawRange(0, 0);
        primaryFlower.group.visible = false;
        leaves.forEach((l) => (l.inst.group.visible = false));
        secondaryBranches.forEach((sb) => {
          sb.geo.setDrawRange(0, 0);
          sb.flower.group.visible = false;
        });
        return;
      }
      group.visible = true;

      // Stage 1: Sprout & eased curved stem growth
      const linearStemT = Math.max(0, Math.min(1, progressMs / stemDurationMs));
      const easedStemT = easeOutCubic(linearStemT);
      const segsVisible = Math.round(easedStemT * MAIN_SEGS);
      const tipT = segsVisible / MAIN_SEGS;
      mainStemGeo.setDrawRange(0, segsVisible * INDICES_PER_SEG);

      // Stage 2: Leaves unfold as stem passes their nodes
      for (const l of leaves) {
        if (tipT >= l.triggerT) {
          l.inst.group.visible = true;
          const lRaw = Math.max(0, Math.min(1, (progressMs - stemDurationMs * l.triggerT) / 360));
          l.inst.update(elapsed, easeOutCubic(lRaw));
        } else {
          l.inst.group.visible = false;
        }
      }

      // Stage 3 & 4: Closed bud travels with tip from the start -> petals gradually unfurl
      if (segsVisible >= 1) {
        primaryFlower.group.visible = true;
        primaryFlower.group.position.copy(mainCurve.getPointAt(tipT));
        primaryFlower.group.position.z += Math.max(1.2, stemLen * 0.14);
        const bloomRaw = Math.max(
          0,
          Math.min(1, (progressMs - stemDurationMs * 0.42) / bloomDurationMs)
        );
        primaryFlower.update(elapsed, easeOutCubic(bloomRaw));
      } else {
        primaryFlower.group.visible = false;
      }

      // Staggered secondary blossom & tertiary bud
      for (const sb of secondaryBranches) {
        if (tipT >= sb.triggerT) {
          const bRaw = Math.max(0, Math.min(1, (easedStemT - sb.triggerT) / (1 - sb.triggerT)));
          const bSegs = Math.round(easeOutCubic(bRaw) * sb.segs);
          const bTipT = bSegs / sb.segs;
          sb.geo.setDrawRange(0, bSegs * sb.indicesPerSeg);

          if (bSegs >= 2) {
            sb.flower.group.visible = true;
            sb.flower.group.position.copy(sb.curve.getPointAt(bTipT));
            const bBloomRaw = Math.max(
              0,
              Math.min(1, (progressMs - (stemDurationMs * 0.72 + sb.staggerMs)) / (bloomDurationMs * 0.85))
            );
            sb.flower.update(elapsed, easeOutCubic(bBloomRaw));
          } else {
            sb.flower.group.visible = false;
          }
        } else {
          sb.geo.setDrawRange(0, 0);
          sb.flower.group.visible = false;
        }
      }

      // Gentle settling breeze (never mechanical rotation)
      group.rotation.z = Math.sin(elapsed * 0.95 + config.seed) * 0.024;
    },
    dispose() {
      primaryFlower.dispose();
      leaves.forEach((l) => l.inst.dispose());
      secondaryBranches.forEach((sb) => sb.flower.dispose());
      extraDisposables.forEach((d) => d.dispose());
      stemMat.dispose();
    },
  };
}
