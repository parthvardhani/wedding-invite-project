export const WILDFLOWER_PALETTE = {
  dustyPink: "#C68F9A",
  softBlush: "#E5BBC3",
  warmIvory: "#F0E5CD",
  ivoryShadow: "#D8CDB6",
  butterYellow: "#DEC480",
  softLavender: "#B6B0CB",
  lavenderDeep: "#8D86A8",
  sageGreen: "#89977D",
  oliveGreen: "#65765D",
  goldenPollen: "#B99A53",
  warmAmber: "#C8A452",
  creamBg: "#FAF8F3",
} as const;

export function createSeededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
