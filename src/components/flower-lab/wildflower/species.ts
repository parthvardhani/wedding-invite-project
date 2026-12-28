import { WILDFLOWER_PALETTE } from "./palette";

export type WildflowerSpeciesId =
  | "cosmos"
  | "chamomile"
  | "forget-me-not"
  | "buttercup"
  | "bud"
  | "leaf";

export interface SpeciesPreset {
  id: WildflowerSpeciesId;
  /** Shader shape profile selector: 0=cosmos, 1=chamomile, 2=forget-me-not, 3=buttercup, 4=bud, 5=leaf */
  shapeType: number;
  name: string;
  role: string;
  petalCount: number;
  petalLength: number;
  petalWidth: number;
  notchAmp: number;
  ridgeAmp: number;
  cupAmp: number;
  ruffleAmp: number;
  /** Angle from +Y (flower axis) toward +Z (radial outward). ~1.45 = open flat */
  openAngle: number;
  baseColor: string;
  tipColor: string;
  edgeColor: string;
  centerColor: string | null;
  centerRadius: number;
  relativeScale: number;
}

export const SPECIES_PRESETS: Record<WildflowerSpeciesId, SpeciesPreset> = {
  cosmos: {
    id: "cosmos",
    shapeType: 0,
    name: "Cosmos",
    role: "Primary flower",
    petalCount: 8,
    petalLength: 1.24,
    petalWidth: 0.96,
    notchAmp: 0.055,
    ridgeAmp: 0.012,
    cupAmp: 0.035,
    ruffleAmp: 0.16,
    openAngle: 1.46,
    baseColor: WILDFLOWER_PALETTE.dustyPink,
    tipColor: WILDFLOWER_PALETTE.softBlush,
    edgeColor: "#B87E8B",
    centerColor: WILDFLOWER_PALETTE.goldenPollen,
    centerRadius: 0.25,
    relativeScale: 1.0,
  },
  chamomile: {
    id: "chamomile",
    shapeType: 1,
    name: "Chamomile",
    role: "Secondary flower",
    petalCount: 14,
    petalLength: 1.02,
    petalWidth: 0.28,
    notchAmp: 0.0,
    ridgeAmp: 0.008,
    cupAmp: 0.025,
    ruffleAmp: 0.08,
    openAngle: 1.54,
    baseColor: "#E5DAC0",
    tipColor: WILDFLOWER_PALETTE.warmIvory,
    edgeColor: "#C8BCA2",
    centerColor: "#D4AF5A",
    centerRadius: 0.30,
    relativeScale: 0.78,
  },
  "forget-me-not": {
    id: "forget-me-not",
    shapeType: 2,
    name: "Forget-me-not",
    role: "Tiny accent",
    petalCount: 5,
    petalLength: 0.78,
    petalWidth: 0.68,
    notchAmp: 0.02,
    ridgeAmp: 0.006,
    cupAmp: 0.025,
    ruffleAmp: 0.05,
    openAngle: 1.50,
    baseColor: "#A9A1C5",
    tipColor: "#CBC5E0",
    edgeColor: "#8E86AD",
    centerColor: WILDFLOWER_PALETTE.butterYellow,
    centerRadius: 0.18,
    relativeScale: 0.56,
  },
  buttercup: {
    id: "buttercup",
    shapeType: 3,
    name: "Buttercup",
    role: "Accent flower",
    petalCount: 5,
    petalLength: 0.92,
    petalWidth: 0.82,
    notchAmp: 0.0,
    ridgeAmp: 0.008,
    cupAmp: 0.09,
    ruffleAmp: 0.06,
    openAngle: 1.28,
    baseColor: WILDFLOWER_PALETTE.butterYellow,
    tipColor: "#F2E4B2",
    edgeColor: "#CCA95E",
    centerColor: WILDFLOWER_PALETTE.goldenPollen,
    centerRadius: 0.21,
    relativeScale: 0.68,
  },
  bud: {
    id: "bud",
    shapeType: 4,
    name: "Unopened Bud",
    role: "Botanical bud",
    petalCount: 4,
    petalLength: 0.68,
    petalWidth: 0.42,
    notchAmp: 0.0,
    ridgeAmp: 0.005,
    cupAmp: 0.18,
    ruffleAmp: 0.03,
    openAngle: 0.30,
    baseColor: WILDFLOWER_PALETTE.sageGreen,
    tipColor: WILDFLOWER_PALETTE.softBlush,
    edgeColor: WILDFLOWER_PALETTE.oliveGreen,
    centerColor: null,
    centerRadius: 0.0,
    relativeScale: 0.48,
  },
  leaf: {
    id: "leaf",
    shapeType: 5,
    name: "Botanical Leaf",
    role: "Foliage",
    petalCount: 1,
    petalLength: 1.22,
    petalWidth: 0.48,
    notchAmp: 0.0,
    ridgeAmp: 0.018,
    cupAmp: 0.05,
    ruffleAmp: 0.06,
    openAngle: 0.88,
    baseColor: WILDFLOWER_PALETTE.sageGreen,
    tipColor: "#A5B39A",
    edgeColor: "#6E7F64",
    centerColor: null,
    centerRadius: 0.0,
    relativeScale: 0.78,
  },
};

export const SPECIES_LIST: SpeciesPreset[] = [
  SPECIES_PRESETS.cosmos,
  SPECIES_PRESETS.chamomile,
  SPECIES_PRESETS["forget-me-not"],
  SPECIES_PRESETS.buttercup,
  SPECIES_PRESETS.bud,
  SPECIES_PRESETS.leaf,
];
