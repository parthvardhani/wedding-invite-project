import { ease } from "./useEnvelope";
const art = {
  top: ["/grace/top.webp", "/grace/top-gold.webp"],
  bottom: ["/grace/bottom.webp", "/grace/bottom-gold.webp"],
  left: ["/grace/left.webp", "/grace/left-gold.webp"],
  right: ["/grace/right.webp", "/grace/right-gold.webp"],
  seal: ["/grace/seal.webp", "/grace/seal-gold.webp"],
};

function ringMask(name: keyof typeof art, t: number) {
  if (name === "seal") {
    const p = t / 0.85;
    if (p <= 0 || p >= 1) return "";
    const r = p * 24;
    const r0 = Math.max(0, r - 9);
    const r1 = r + 9;
    const strength = Math.min(1, p * 5, (1 - p) * 3.5);
    return `radial-gradient(circle at 50% 49%, transparent ${r0.toFixed(2)}cqw, rgba(0,0,0,${strength.toFixed(3)}) ${r.toFixed(2)}cqw, transparent ${r1.toFixed(2)}cqw)`;
  }

  const p = (t - 0.14) / 1.68;
  if (p <= 0 || p >= 1) return "";
  const r = 10 + p * 88;
  const r0 = Math.max(0, r - 12);
  const r1 = r + 12;
  const strength = Math.min(1, p * 5, (1 - p) * 3.5);
  return `radial-gradient(circle at 50% 49%, transparent ${r0.toFixed(2)}cqw, rgba(0,0,0,${strength.toFixed(3)}) ${r.toFixed(2)}cqw, transparent ${r1.toFixed(2)}cqw)`;
}

function Layer({ name, t }: { name: keyof typeof art; t: number }) {
  const mask = ringMask(name, t);
  return (
    <span className={"tg-leaf tg-panel-" + name}>
      <img alt="" src={art[name][0]} />
      <span className="tg-glints" style={{ visibility: mask ? "visible" : "hidden" }}>
        <img
          alt=""
          src={art[name][1]}
          style={{ maskImage: mask || "none", WebkitMaskImage: mask || "none" }}
        />
      </span>
    </span>
  );
}
export function Envelope({ time: t, start }: { time: number; start: () => void }) {
  const light = ease(t, 0.6, 1.38) * (1 - ease(t, 1.38, 2.35));
  return (
    <button
      type="button"
      className="tg-cover"
      aria-label={t === 0 ? "Open invitation" : "Skip opening"}
      onClick={start}
    >
      <span className="tg-envelope">
        <img alt="" src="/grace/paper.webp" style={{ opacity: 1 - ease(t, 1.14, 2.28) }} />
        <span className="tg-warm" style={{ opacity: light * 0.35 }} />
        {(["top", "bottom", "left", "right"] as const).map((side, i) => {
          const p = ease(t, [1.12, 1.24, 0.86, 0.72][i], [2.72, 2.95, 2.29, 2.12][i]);
          const deg = p * (i < 2 ? 69 : 76);
          const transform = [
            "rotateX(" + deg + "deg)",
            "rotateX(-" + deg + "deg)",
            "rotateY(-" + deg + "deg)",
            "rotateY(" + deg + "deg)",
          ][i];
          return (
            <span
              key={side}
              className="tg-hinge"
              style={{
                transformOrigin: side,
                transform,
                visibility: p === 1 ? "hidden" : "visible",
              }}
            >
              <Layer name={side} t={t} />
              {side === "right" && <Layer name="seal" t={t} />}
            </span>
          );
        })}
      </span>
    </button>
  );
}
