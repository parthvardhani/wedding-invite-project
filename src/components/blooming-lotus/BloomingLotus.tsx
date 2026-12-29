import { useInvitationMusic } from "../useInvitationMusic";
import { useEffect, useRef, useState } from "react";
import type { InviteData } from "@/lib/invite-types";
import { duration, ease, milestones } from "./motion";
import type { createFlower } from "./renderer";
import "./lotus.css";

const assets = "/blooming-lotus/";
const loadImage = async (name: string) => {
  const element = new Image();
  element.src = assets + name;
  await element.decode();
  return element;
};

export function BloomingLotus({ data }: { data: InviteData }) {
  const { startMusic, player } = useInvitationMusic("bl-music");
  const stage = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const flower = useRef<ReturnType<typeof createFlower> | null>(null);
  const idle = useRef(0);
  const position = useRef(0);
  const origin = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const open = time >= duration;
  const finished = open && !import.meta.env.DEV;

  useEffect(() => {
    if (finished) return;
    const canvas = surface.current!;
    let alive = true;
    let observer: ResizeObserver | undefined;
    const fallback = () => {
      if (!alive) return;
      alive = false;
      setStatus("fallback");
      setPlaying(false);
      setTime(duration);
    };
    canvas.addEventListener("webglcontextlost", fallback);
    const setup = async () => {
      const [module, inner, outer] = await Promise.all([
        import("./renderer"),
        loadImage("lotus-petal-inner.png"),
        loadImage("lotus-petal-outer.png"),
        ...Array.from(stage.current!.querySelectorAll("img"), (img) => img.decode()),
      ]);
      if (!alive) return;
      const scene = module.createFlower(canvas, inner, outer);
      flower.current = scene;
      const resize = () => {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (w && h) {
          scene.resize(w, h);
          scene.draw(position.current, idle.current);
        }
      };
      resize();
      observer = new ResizeObserver(resize);
      observer.observe(canvas);
      setStatus("ready");
    };
    const timeout = window.setTimeout(fallback, 15000);
    setup()
      .finally(() => clearTimeout(timeout))
      .catch((error) => {
        console.warn("Blooming Lotus preview unavailable", error);
        fallback();
      });
    return () => {
      clearTimeout(timeout);
      alive = false;
      canvas.removeEventListener("webglcontextlost", fallback);
      observer?.disconnect();
      flower.current?.dispose();
      flower.current = null;
    };
  }, [finished]);

  useEffect(() => {
    if (open) return;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = overflow;
    };
  }, [open]);

  const resting = status === "ready" && !playing && time === 0;
  useEffect(() => {
    if (!resting) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = performance.now();
    function breathe(now: number) {
      if (now - last >= 1000 / 24) {
        idle.current += Math.min(100, now - last) / 1000;
        last = now;
        flower.current?.draw(0, idle.current);
      }
      frame = requestAnimationFrame(breathe);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (reduced.matches) {
        idle.current = 0;
        flower.current?.draw(0);
      } else if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(breathe);
      }
    }
    sync();
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [resting]);

  function seek(t: number) {
    position.current = t;
    flower.current?.draw(t, idle.current);
    setTime(t);
  }
  useEffect(() => {
    if (!playing) return;
    origin.current = performance.now() - position.current * 1000;
    let frame = 0;
    function tick(now: number) {
      const t = Math.min(duration, Math.max(0, (now - origin.current) / 1000));
      seek(t);
      if (t === duration) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function activate() {
    if (playing || status !== "ready") return;
    startMusic();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) seek(duration);
    else setPlaying(true);
  }
  const glow = Math.sin(Math.PI * ease(time, 0, 0.62));
  const press = 1 - 0.05 * ease(time, 0, 0.1) + 0.82 * ease(time, 0.1, 0.55);
  const longest = Math.max(data.groomName.length + data.brideName.length, 10);
  return (
    <main className="bl-root">
      <div className="bl-stage" ref={stage}>
        {player}
        <article className="bl-invite" aria-hidden={!open}>
          <img alt="" src={assets + "invitation-background.webp"} className="bl-paper" />
          <img
            alt=""
            src={assets + "palace.webp"}
            className="bl-palace"
            style={{ opacity: ease(time, 0.25, 0.65) }}
          />
          <img alt="" src={assets + "ornament.png"} className="bl-crest" />
          <h1
            style={{
              fontSize: Math.max(6, Math.min(13.6, 138 / longest)) + "cqw",
              opacity: ease(time, 2.04, 2.78),
            }}
          >
            {data.groomName} <span>&amp;</span> {data.brideName}
          </h1>
          <img
            className="bl-couple"
            alt={data.groomName + " and " + data.brideName}
            src={assets + "couple-illustration.png"}
            style={{ opacity: ease(time, 1.26, 2.16) }}
          />
        </article>
        {!finished && (
          <div className="bl-layer" style={{ visibility: open ? "hidden" : "visible" }}>
            <canvas ref={surface} aria-hidden="true" />
            {status === "loading" && (
              <div className="bl-loading" role="status">
                Opening invitation…
              </div>
            )}
            <button
              type="button"
              className="bl-seal"
              disabled={status !== "ready" || playing || time > 0}
              onClick={activate}
              style={{
                opacity: status === "ready" ? 1 - ease(time, 0.2, 0.52) : 0,
                transform:
                  "translate(-50%,-50%) perspective(600px) rotateX(" +
                  glow * 7 +
                  "deg) scale(" +
                  press +
                  ")",
                filter:
                  "drop-shadow(0 " +
                  (5 + glow * 4) +
                  "px 8px #74342080) drop-shadow(0 0 " +
                  glow * 17 +
                  "px rgba(255,214,113," +
                  glow +
                  "))",
              }}
            >
              <img alt="" src={assets + "lotus-medallion.png"} />
              <span style={{ opacity: 1 - ease(time, 0.18, 0.36) }}>
                Tap to
                <br />
                bloom
              </span>
            </button>
            {time > 0 && time < 1 && (
              <div className="bl-sparks" aria-hidden="true">
                {Array.from({ length: 14 }, (_, i) => {
                  const p = ease(time, 0.1 + (i % 3) * 0.04, 0.75 + (i % 4) * 0.08);
                  return (
                    <i
                      key={i}
                      style={{
                        transform:
                          "rotate(" +
                          i * 137.5 +
                          "deg) translateY(" +
                          (-12 - p * (15 + (i % 5) * 3)) +
                          "cqw)",
                        opacity: Math.sin(p * Math.PI),
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
      {import.meta.env.DEV && (
        <details className="bl-review">
          <summary>Motion · {time.toFixed(2)}s</summary>
          {status === "ready" ? (
            <>
              <input
                aria-label="Animation progress"
                type="range"
                min={0}
                max={duration}
                step=".001"
                value={time}
                onChange={(e) => {
                  setPlaying(false);
                  seek(+e.target.value);
                }}
              />
              <div>
                <button
                  onClick={() => {
                    origin.current = performance.now();
                    seek(0);
                    setPlaying(true);
                  }}
                >
                  Replay
                </button>
                <button
                  onClick={() => {
                    if (open) seek(0);
                    setPlaying(!playing);
                  }}
                >
                  {playing ? "Pause" : "Play"}
                </button>
                {milestones.map(([name, t]) => (
                  <button
                    key={name}
                    aria-pressed={time === t}
                    onClick={() => {
                      setPlaying(false);
                      seek(t);
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </>
          ) : status === "loading" ? (
            "Preparing artwork"
          ) : (
            "WebGL or artwork unavailable"
          )}
        </details>
      )}
    </main>
  );
}
