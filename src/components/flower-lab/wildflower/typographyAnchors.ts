import type { GlyphSamplingResult, SampledPoint } from "@/lib/sample-text-points";

export interface EligibleAnchor {
  pt: SampledPoint;
  adjDirX: number;
  adjDirY: number; // canvas Y-down
  stemLen: number;
  projTipX: number;
  projTipY: number;
}

export function buildEligibleAnchors(
  sampling: GlyphSamplingResult,
  stemLengthRatio: number,
  minSpacingRatio: number,
  flowerClearanceRatio = 0,
  minTipSpacingRatio = 0.42,
): EligibleAnchor[] {
  const { points, maskCanvas, width, height, fontSize } = sampling;
  const ctx = maskCanvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx ? ctx.getImageData(0, 0, width, height).data : null;

  const isOccluded = (x: number, y: number) => {
    if (!imgData) return false;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= width || iy >= height) return false;
    return imgData[(iy * width + ix) * 4 + 3] > 64;
  };

  const flowerOverlapsGlyph = (x: number, y: number, radius: number) => {
    if (!imgData || radius <= 0) return false;
    const sampleRadii = [0.4, 0.7, 1];
    const spokes = 16;
    for (const radiusRatio of sampleRadii) {
      const sampleRadius = radius * radiusRatio;
      for (let i = 0; i < spokes; i++) {
        const angle = (i / spokes) * Math.PI * 2;
        if (isOccluded(x + Math.cos(angle) * sampleRadius, y + Math.sin(angle) * sampleRadius)) {
          return true;
        }
      }
    }
    return false;
  };

  const minSpacing = fontSize * minSpacingRatio;
  const minSpacing2 = minSpacing * minSpacing;
  const minTipSpacing = fontSize * minTipSpacingRatio;
  const minTipSpacing2 = minTipSpacing * minTipSpacing;
  const selected: EligibleAnchor[] = [];

  for (const pt of points) {
    // Blend the sampled outward normal with the lab's subtle upward bias.
    const bx = pt.normalX;
    const by = pt.normalY - 0.25;
    const bLen = Math.hypot(bx, by) || 1;
    const adjDirX = bx / bLen;
    const adjDirY = by / bLen;

    const stemLen = fontSize * (stemLengthRatio * (0.85 + pt.seed * 0.35));
    const projTipX = pt.x + adjDirX * stemLen;
    const projTipY = pt.y + adjDirY * stemLen;
    const midX = pt.x + adjDirX * (stemLen * 0.55);
    const midY = pt.y + adjDirY * (stemLen * 0.55);

    // Reject stems and flower tips that would overlap another glyph.
    if (isOccluded(midX, midY) || isOccluded(projTipX, projTipY)) continue;

    let tooClose = false;
    for (const existing of selected) {
      if ((existing.pt.x - pt.x) ** 2 + (existing.pt.y - pt.y) ** 2 < minSpacing2) {
        tooClose = true;
        break;
      }
      if (
        (existing.projTipX - projTipX) ** 2 + (existing.projTipY - projTipY) ** 2 <
        minTipSpacing2
      ) {
        tooClose = true;
        break;
      }
    }

    // Keep the full bloom head outside the actual sampled lettering silhouette.
    if (flowerOverlapsGlyph(projTipX, projTipY, fontSize * flowerClearanceRatio)) continue;

    if (!tooClose) selected.push({ pt, adjDirX, adjDirY, stemLen, projTipX, projTipY });
  }

  return selected;
}

/** Reserve a stable anchor near each headline word group, then fill remaining slots by proximity. */
export function selectClusteredAnchors(anchors: EligibleAnchor[], count: number): EligibleAnchor[] {
  if (anchors.length === 0) return [];

  const focalCenters = [
    { nx: 0.04, ny: 0.12 }, // Top of "F"
    { nx: 0.03, ny: 0.28 }, // Middle of "F"
    { nx: 0.5, ny: 0.2 },
    { nx: 0.78, ny: 0.2 },
    { nx: 0.8, ny: 0.78 },
  ];

  const selected = new Set<EligibleAnchor>();

  // Guarantee one upward-growing flower on top of "F" and one outward-growing flower from middle of "F"
  const fTop = anchors
    .filter((a) => a.pt.nx < 0.11 && a.pt.ny < 0.22 && a.adjDirY < -0.25)
    .sort((a, b) => a.pt.ny - b.pt.ny)[0];
  if (fTop && selected.size < count) selected.add(fTop);

  const fMid = anchors
    .filter((a) => !selected.has(a) && a.pt.nx < 0.11 && a.pt.ny >= 0.18 && a.pt.ny <= 0.36 && a.adjDirX < -0.25)
    .sort((a, b) => Math.abs(a.pt.ny - 0.27) - Math.abs(b.pt.ny - 0.27))[0];
  if (fMid && selected.size < count) selected.add(fMid);

  const scored = anchors.map((anchor) => ({
    anchor,
    distance: Math.min(
      ...focalCenters.map((center) =>
        Math.hypot(anchor.pt.nx - center.nx, anchor.pt.ny - center.ny),
      ),
    ),
  }));
  scored.sort((a, b) => a.distance - b.distance);

  for (const center of focalCenters) {
    const nearest = anchors
      .filter((anchor) => !selected.has(anchor))
      .sort(
        (a, b) =>
          Math.hypot(a.pt.nx - center.nx, a.pt.ny - center.ny) -
          Math.hypot(b.pt.nx - center.nx, b.pt.ny - center.ny),
      )[0];
    if (nearest && selected.size < count) selected.add(nearest);
  }

  // When selecting a full-headline set (e.g. hero with 40+ slots), distribute across
  // horizontal slices + upper/lower lines so every letter gets ~2 anchors.
  if (count >= 40) {
    const slices = 16;
    for (let s = 0; s < slices && selected.size < count; s++) {
      const xMin = s / slices;
      const xMax = (s + 1) / slices;
      const inSlice = anchors.filter(
        (a) => !selected.has(a) && a.pt.nx >= xMin && a.pt.nx < xMax,
      );
      const topLine = inSlice.filter((a) => a.pt.ny < 0.5);
      const botLine = inSlice.filter((a) => a.pt.ny >= 0.5);
      for (const pick of [topLine[0], topLine[1], botLine[0], botLine[1]]) {
        if (pick && selected.size < count) selected.add(pick);
      }
    }
  }

  for (const { anchor } of scored) {
    if (selected.size >= count) break;
    selected.add(anchor);
  }
  return [...selected];
}
