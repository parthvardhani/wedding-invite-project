/**
 * Centralized botanical typography configuration.
 * Values are expressed relative to the computed headline fontSize (in px)
 * unless noted otherwise.
 */
export const BOTANICAL_CONFIG = {
  /** Stem length as a fraction of fontSize (12–32%) */
  stemLengthMinRatio: 0.12,
  stemLengthMaxRatio: 0.32,

  /** Flower diameter as a fraction of fontSize (8–19%) */
  flowerDiameterMinRatio: 0.08,
  flowerDiameterMaxRatio: 0.19,

  /** Stem thickness as a fraction of fontSize (0.5–1%) */
  stemThicknessMinRatio: 0.005,
  stemThicknessMaxRatio: 0.01,

  /** Minimum anchor spacing as a fraction of fontSize (28%) */
  minAnchorSpacingRatio: 0.28,

  /** Cursor activation radius as a fraction of fontSize (65%) */
  cursorRadiusRatio: 0.65,

  /** Bloom duration in ms (800–1400ms) */
  bloomDurationMinMs: 800,
  bloomDurationMaxMs: 1400,

  /** Leaf length as a fraction of fontSize (5–10%) */
  leafLengthMinRatio: 0.05,
  leafLengthMaxRatio: 0.1,

  /** Maximum simultaneously active flowers */
  maxActiveFlowers: 14,

  /** Seed for deterministic placement */
  seed: 20261228,
} as const;

/** Production hero values drawn from the visually reviewed Phase 2E lab. */
export const HERO_BOTANICAL_CONFIG = {
  /** Internal rollout switch. There is no public control. */
  enabled: true,
  flowerSizeRatio: 0.54,
  stemLengthRatio: 0.48,
  stemThicknessRatio: 0.0065,
  flowerClearanceRatio: 0.04,
  stemCurvature: 1.45,
  flowerTilt: 1.05,
  minSpacingRatio: 0.14,
  minTipSpacingRatio: 0.30,
  cursorEnterRadiusRatio: 0.85,
  cursorExitRadiusRatio: 1.15,
  maxGrowingClusters: 10,
  maxAnimatingClusters: 20,
  maxAnchorClusters: 68,
  animationCapMs: 1450,
  lingerMs: 120,
  staggerMaxMs: 45,
  seed: BOTANICAL_CONFIG.seed,
} as const;
