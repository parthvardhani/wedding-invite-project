import { useEffect, useRef, useState } from "react";

const end = 3.2;
export function ease(t: number, a: number, b: number) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
export function useEnvelope(startMusic: () => void) {
  const [time, setTime] = useState(0);
  const [running, run] = useState(false);
  const clock = useRef(0);
  const open = time >= end;
  useEffect(() => {
    if (!running) return;
    let id = 0;
    function tick(now: number) {
      const t = Math.max(0, Math.min(end, (now - clock.current) / 1000));
      setTime(t);
      if (t < end) id = requestAnimationFrame(tick);
      else run(false);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);
  function play(from: number) {
    clock.current = performance.now() - from * 1000;
    setTime(from);
    run(true);
  }
  function seek(t: number) {
    run(false);
    setTime(t);
  }
  function start() {
    if (time === 0 && !running) startMusic();
    if (time > 0 || running || matchMedia("(prefers-reduced-motion: reduce)").matches) seek(end);
    else play(0);
  }
  const controls = import.meta.env.DEV && (
    <details className="tg-inspect">
      <summary>Motion · {time.toFixed(2)}s</summary>
      <input
        type="range"
        aria-label="Envelope progress"
        min="0"
        max={end}
        step=".01"
        value={time}
        onChange={(e) => seek(+e.target.value)}
      />
      <button onClick={() => play(0)}>Replay</button>
      <button onClick={() => (running ? seek(time) : play(open ? 0 : time))}>
        {running ? "Pause" : "Play"}
      </button>
      {["Closed", "Seal", "Gold", "Sides", "Lift", "Reveal"].map((name, i) => (
        <button key={name} onClick={() => seek([0, 0.24, 0.78, 1.32, 1.85, end][i])}>
          {name}
        </button>
      ))}
    </details>
  );
  return { open, time, start, controls };
}
