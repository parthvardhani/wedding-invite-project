// Coordinates are relative to the viewport width, origin at the flower's heart.
export const milestones = [
  ["Closed", 0],
  ["Unlock", 0.3],
  ["Aperture", 0.86],
  ["Bloom", 1.12],
  ["Names", 2.35],
  ["Reveal", 3],
] as const;
export const duration = 3;
export function ease(time: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

// Each ring alternates lower and upper petals so no single seam crosses the flower.
export const petals = [2, 1, 0].flatMap((depth) =>
  [0, 4, 2, 6, 1, 5, 3, 7].map((index) => {
    const outer = depth === 1;
    const theta = ((index + depth * 0.5) * Math.PI) / 4;
    // Pivot and axis measured from the two PNG silhouettes, ignoring transparent margins.
    const base = outer ? [0.081, 0.948] : [0.493, 0.87];
    const tip = outer ? [0.88, 0.029] : [0.499, 0.101];
    const dx = (tip[0] - base[0]) / 1.5,
      dy = base[1] - tip[1];
    const l2 = dx * dx + dy * dy;
    return {
      depth,
      outer,
      index,
      theta,
      local(u: number, v: number) {
        const x = (u - base[0]) / 1.5,
          y = base[1] - v;
        return [(x * dy - y * dx) / l2, (x * dx + y * dy) / l2];
      },
    };
  }),
);

export function pose(petal: (typeof petals)[number], time: number, aspect: number, idle = 0) {
  const { outer, index, theta } = petal;
  const radius = Math.hypot(1, aspect) * 0.5;
  // Front petals sweep past first. The smaller, shaded back ring
  // enlarges in perspective before the viewer passes through its opening.
  const depth = petal.depth;
  // Keep the closed pose continuous as the seal releases.
  const breath =
    (Math.sin((idle * Math.PI) / 3 + theta * 2 + depth * 1.4) *
      ease(idle, 0, 1) *
      (1 - ease(time, 0, 0.48))) /
    (1 + depth);
  const lag = 0.09 * (1 + Math.cos(theta - 2.45));
  const t = time - lag;
  const travel = ease(t, 0.08 + depth * 0.22, 1.04 + depth * 0.4);
  const lift = Math.sin(Math.PI * travel);
  const advance = ease(time, 0.1, 1.9);
  const magnification = 1 / (1 - advance * (0.69 - depth * 0.055));
  const angle = theta + 0.012 * breath + (0.44 - depth * 0.085) * travel + 0.12 * advance;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const reach =
    radius * (depth === 2 ? 1.14 : outer ? 1.64 : 1.03) * magnification * (1 + 0.017 * breath);
  const offset =
    radius *
    magnification *
    (-0.075 +
      0.086 * ease(t, 0.05, 0.38 + depth * 0.12) +
      (0.67 - 0.08 * depth) * travel * (0.52 + 0.48 * travel));
  const shadow = (0.009 + 0.002 * breath + 0.032 * lift) * magnification * (outer ? 0.72 : 1);
  return {
    shadow,
    lift,
    vertex(across: number, along: number) {
      // Cup the edges and bend the tip back progressively. Project the depth
      // around each petal's base, keeping the orthographic camera still.
      const bend = along * (0.14 - 0.045 * breath + 0.65 * lift);
      const curve = across * across;
      const z = reach * (curve * 0.56 + along * Math.sin(bend) * 0.46);
      const perspective = 1 / (1 + z * 0.26);
      const lateral =
        reach *
        (across * (outer ? 1.12 : 0.755) + -0.12 * lift * along * (1 - along)) *
        perspective;
      const radial = offset + reach * along * Math.cos(bend * 0.69) * perspective;
      return [c * lateral + s * radial, s * lateral - c * radial, z];
    },
  };
}
