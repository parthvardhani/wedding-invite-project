export interface MudraHandsProps {
  /** Normalized mudra progress: 0 = outside, 0.5 = folded Namaste, 1 = parted & faded. */
  progress: number;
  src: string;
}

/** Quintic smootherstep for zero-jerk acceleration and feather-soft motion. */
function smoother(x: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Renders the split two-palm Namaste (anjali mudra) entrance (0 -> 0.5)
 * and scroll-driven parting reveal (0.5 -> 1) using `mudra.png`.
 */
export function MudraHands({ progress, src }: MudraHandsProps) {
  const p = Math.max(0, Math.min(1, progress));

  const meet = smoother(p, 0, 0.5);
  const part = smoother(p, 0.52, 0.96);
  const fadeOut = smoother(p, 0.8, 0.99);
  const blurPx = 8 * smoother(p, 0.66, 0.96);

  const distanceCqw = p <= 0.5 ? -34 * (1 - meet) : -68 * part;
  const angle = p <= 0.5 ? -3.2 * (1 - meet) : -5 * part;
  const scale = p <= 0.5 ? 1 : 1 + 0.28 * part;
  const opacity = p <= 0.5 ? smoother(p, 0.02, 0.44) : 1 - fadeOut;

  if (opacity <= 0.001) return null;

  return (
    <div
      className="bl-mudra"
      aria-hidden="true"
      style={{
        opacity,
        filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
      }}
    >
      {[false, true].map((mirror, i) => {
        const side = mirror ? -1 : 1;
        return (
          <div className="bl-mudra-palm" key={i}>
            <div
              className="bl-mudra-wrist"
              style={{
                transform: `translate3d(${(distanceCqw * side).toFixed(3)}cqw, 0, 0) rotate(${(angle * side).toFixed(3)}deg) scale(${scale.toFixed(4)})`,
              }}
            >
              <img
                alt=""
                src={src}
                style={{
                  clipPath: mirror ? "inset(0 0 0 50%)" : "inset(0 50% 0 0)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
