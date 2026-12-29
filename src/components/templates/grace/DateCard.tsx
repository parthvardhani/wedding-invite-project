import { useEffect, useRef, useState, type PointerEvent } from "react";

export function DateCard({ label, value }: { label: string; value: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const foil = ctx.createLinearGradient(0, 0, 240, 280);
    ["#c99853", "#ffedcb", "#fffaf2", "#f3d8aa", "#b07530"].forEach((c, i) =>
      foil.addColorStop(i / 4, c),
    );
    ctx.fillStyle = foil;
    ctx.fillRect(0, 0, 240, 280);
    ctx.fillStyle = "#ffffff28";
    for (let i = -300; i < 240; i += 38) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 225, 280);
      ctx.lineTo(i + 245, 280);
      ctx.lineTo(i + 20, 0);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineWidth = 105;
  }, []);
  function scratch(e: PointerEvent<HTMLCanvasElement>) {
    const el = e.currentTarget;
    const ctx = el.getContext("2d");
    if (!ctx || shown) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * 240) / rect.width,
      y = ((e.clientY - rect.top) * 280) / rect.height;
    if (e.type === "pointerdown") {
      el.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else if (!el.hasPointerCapture(e.pointerId)) return;
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  }
  function finish() {
    const pixels = canvas.current?.getContext("2d")?.getImageData(0, 0, 240, 280).data;
    if (!pixels) return;
    let cleared = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] === 0) cleared++;
    if (cleared > 240 * 280 * 0.36) setShown(true);
  }
  return (
    <button
      type="button"
      aria-label={shown ? label + " " + value : "Reveal " + label}
      onClick={(e) => {
        if (!e.detail) setShown(true);
      }}
    >
      <span>
        {value}
        <canvas
          width="240"
          height="280"
          ref={canvas}
          hidden={shown}
          onPointerDown={scratch}
          onPointerMove={scratch}
          onPointerUp={finish}
        />
      </span>
      {label}
    </button>
  );
}
