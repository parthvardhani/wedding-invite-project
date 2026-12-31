import { useInvitationMusic } from "../useInvitationMusic";
import { useEffect, useRef, useState } from "react";
import type { InviteData } from "@/lib/invite-types";
import { duration, ease, milestones } from "./motion";
import { MudraHands } from "./MudraHands";
import type { createFlower } from "./renderer";
import "./lotus.css";

const assets = "/blooming-lotus/";
const figmaAssets = "/blooming-lotus/figma/";
const loadImage = async (path: string) => {
  const element = new Image();
  element.src = path;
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
  const [mudraPost, setMudraPost] = useState<number | null>(null);
  const [mudraTarget, setMudraTarget] = useState<number | null>(null);
  const mudraRef = useRef(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const open = time >= duration;
  const finished = open && !import.meta.env.DEV;
  const mudraPre = Math.max(0, Math.min(1, (time - 1.85) / (duration - 1.85))) * 0.5;
  const baseMudra = mudraPost ?? mudraPre;
  const mudra = open && scrollProgress > 0 ? 0.5 + scrollProgress * 0.5 : baseMudra;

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
        loadImage(assets + "lotus-petal-inner.png"),
        loadImage(assets + "lotus-petal-outer.png"),
        loadImage(assets + "couple-illustration.png"),
        loadImage(figmaAssets + "arch-bg.png"),
        loadImage(figmaAssets + "ganapati.png"),
        loadImage(figmaAssets + "ganeshay-namah.png"),
        loadImage(figmaAssets + "lantern.png"),
        loadImage(figmaAssets + "pillar-garland.png"),
        loadImage(figmaAssets + "title-crest.png"),
        loadImage(figmaAssets + "mudra.png"),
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

  useEffect(() => {
    if (!open) {
      setScrollProgress(0);
      return;
    }
    let frame = 0;
    const updateScroll = () => {
      frame = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setScrollProgress(p);
    };
    const onScroll = () => {
      if (frame === 0) frame = requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  function seek(t: number) {
    position.current = t;
    flower.current?.draw(t, idle.current);
    setTime(t);
    if (t < 1.85) {
      setMudraPost(null);
      setMudraTarget(null);
    }
  }
  useEffect(() => {
    mudraRef.current = mudra;
  }, [mudra]);

  // Trigger a single continuous 0 -> 0.5 mudra animation at 1.85s during playback
  // so there is zero velocity hitch when the lotus finishes at 3.0s.
  useEffect(() => {
    if (!playing || time < 1.85 || mudraPost !== null || mudraTarget !== null) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMudraPost(0.5);
      return;
    }
    setMudraPost(0);
    setMudraTarget(0.5);
  }, [playing, time, mudraPost, mudraTarget]);

  useEffect(() => {
    if (!open || mudraPost !== null || mudraTarget !== null) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMudraPost(0.5);
      return;
    }
    setMudraTarget(0.5);
  }, [open, mudraPost, mudraTarget]);

  useEffect(() => {
    if (mudraTarget === null) return;
    const from = mudraRef.current;
    const to = mudraTarget;
    if (Math.abs(to - from) < 0.001) {
      setMudraPost(to);
      setMudraTarget(null);
      return;
    }
    const ms = Math.max(200, Math.abs(to - from) * 2600);
    const start = performance.now();
    let frame = 0;
    function step(now: number) {
      const k = Math.min(1, (now - start) / ms);
      const next = from + (to - from) * k;
      setMudraPost(next);
      if (k < 1) frame = requestAnimationFrame(step);
      else setMudraTarget(null);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [mudraTarget]);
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
  const archReveal = ease(time, 1.0, 2.7);
  const ganapatiReveal = ease(time, 1.4, 2.75);
  const namahReveal = ease(time, 1.55, 2.8);
  const lanternReveal = ease(time, 1.55, 2.85);
  const garlandReveal = ease(time, 1.35, 2.75);
  const titleReveal = ease(time, 1.75, 2.95);

  const entranceLift = ease(scrollProgress, 0, 0.52);
  const coupleReveal = ease(scrollProgress, 0.14, 0.48);
  const coupleGlideUp = ease(scrollProgress, 0.5, 0.9);
  const coupleY = 38 * (1 - coupleGlideUp);
  const couplePhotoReveal = ease(scrollProgress, 0.48, 0.92);
  const weddingEvent = data.events.find((e) => e.kind === "Wedding") ?? data.events[0];
  const displayDate = data.weddingDate
    ? new Date(data.weddingDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "28 January 2027";
  const displayPlace =
    [weddingEvent?.venue, weddingEvent?.address].filter(Boolean).join(", ") || "Jaipur, Rajasthan";

  return (
    <main className="bl-root">
      <div className="bl-scroll-track" data-scrollable={open}>
        <div className="bl-stage" ref={stage}>
          {player}
          <article
            className="bl-invite"
            aria-label={`${data.groomName} & ${data.brideName} wedding invitation`}
            aria-hidden={!open}
            data-live={time >= 1.4 && scrollProgress < 0.5}
          >
            {/* Revealed from bottom on white background as 1st page moves up & hands part */}
            <div
              className="bl-couple-copy"
              style={{
                opacity: coupleReveal,
                transform: `translate3d(0, ${coupleY.toFixed(2)}svh, 0) scale(${(0.86 + 0.14 * coupleReveal).toFixed(4)})`,
              }}
            >
              <div className="bl-couple-eyebrow">Wedding Invitation</div>
              <h1 className="bl-couple-names">
                <span className="bl-couple-name">{data.groomName}</span>
                <span className="bl-couple-weds">weds</span>
                <span className="bl-couple-name">{data.brideName}</span>
              </h1>
              <p className="bl-couple-date">{displayDate}</p>
              <p className="bl-couple-place">{displayPlace}</p>
            </div>

            <img
              className="bl-couple"
              alt={`${data.groomName} and ${data.brideName}`}
              src={assets + "couple-illustration.png"}
              style={{
                opacity: couplePhotoReveal,
                transform: `translate3d(-50%, ${((1 - couplePhotoReveal) * 36).toFixed(2)}svh, 0)`,
              }}
            />

            {/* 1st Figma Landing Page: moves up on scroll */}
            <div
              className="bl-entrance"
              style={{
                transform: `translate3d(0, ${(-entranceLift * 105).toFixed(2)}%, 0)`,
              }}
            >
              <img
                alt=""
                src={figmaAssets + "arch-bg.png"}
                className="bl-arch-bg"
                style={{
                  opacity: archReveal,
                  transform: `scale(${(1.04 - 0.04 * archReveal).toFixed(4)})`,
                }}
              />
              <img
                alt=""
                src={figmaAssets + "ganapati.png"}
                className="bl-ganapati"
                style={{
                  opacity: ganapatiReveal,
                  transform: `translateY(${((1 - ganapatiReveal) * 18).toFixed(1)}px) scale(${(0.92 + 0.08 * ganapatiReveal).toFixed(4)})`,
                }}
              />
              <div
                className="bl-ganeshay-namah"
                aria-label="Shri Ganeshay Namah"
                style={{
                  opacity: namahReveal,
                  transform: `translate(-50%, ${((1 - namahReveal) * 12).toFixed(1)}px)`,
                }}
              >
                <img alt="" src={figmaAssets + "ganeshay-namah.png"} />
              </div>
              <div
                className="bl-lantern bl-lantern--left"
                aria-hidden="true"
                style={{
                  opacity: lanternReveal,
                  transform: `translateY(${((1 - lanternReveal) * -22).toFixed(1)}px)`,
                }}
              >
                <img alt="" src={figmaAssets + "lantern.png"} />
              </div>
              <div
                className="bl-lantern bl-lantern--right"
                aria-hidden="true"
                style={{
                  opacity: lanternReveal,
                  transform: `translateY(${((1 - lanternReveal) * -22).toFixed(1)}px)`,
                }}
              >
                <img alt="" src={figmaAssets + "lantern.png"} />
              </div>
              {(
                [
                  ["tl", false],
                  ["bl", false],
                  ["br", true],
                  ["tr", true],
                ] as const
              ).map(([slot, right]) => (
                <div
                  className={`bl-garland-slot bl-garland-slot--${slot}`}
                  key={slot}
                  aria-hidden="true"
                  style={{
                    opacity: garlandReveal,
                    transform: `scale(${(0.95 + 0.05 * garlandReveal).toFixed(4)})`,
                  }}
                >
                  <div className={`bl-garland-rot${right ? " bl-garland-rot--right" : ""}`}>
                    <div className="bl-garland-crop">
                      <img alt="" src={figmaAssets + "pillar-garland.png"} />
                    </div>
                  </div>
                </div>
              ))}
              <div
                className="bl-title-crest"
                aria-label="You are cordially invited to the wedding celebration. Please join us as we celebrate love, family, and new beginnings."
                style={{
                  opacity: titleReveal,
                  transform: `translate(-50%, ${((1 - titleReveal) * 12).toFixed(1)}px) scale(${(0.95 + 0.05 * titleReveal).toFixed(4)})`,
                }}
              >
                <img alt="" src={figmaAssets + "title-crest.png"} />
              </div>
            </div>

            <MudraHands progress={mudra} src={figmaAssets + "mudra.png"} />

            {open && scrollProgress < 0.2 && (
              <div
                className="bl-scroll-cue"
                aria-hidden="true"
                style={{ opacity: 1 - ease(scrollProgress, 0, 0.18) }}
              >
                <span>Scroll to reveal</span>
                <span aria-hidden="true">⌄</span>
              </div>
            )}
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
              {open && (
                <>
                  <input
                    aria-label="Mudra progress"
                    type="range"
                    min={0}
                    max={1}
                    step=".005"
                    value={mudra}
                    onChange={(e) => {
                      const v = +e.target.value;
                      setMudraTarget(null);
                      setMudraPost(v);
                      if (v >= 0.5) setScrollProgress((v - 0.5) * 2);
                    }}
                  />
                  <div>
                    {(
                      [
                        ["Hands Out", 0],
                        ["Namaste", 0.5],
                        ["Revealed", 1],
                      ] as const
                    ).map(([label, v]) => (
                      <button
                        key={label}
                        aria-pressed={Math.abs(mudra - v) < 0.02}
                        onClick={() => {
                          setMudraTarget(v);
                          if (v >= 0.5) setScrollProgress((v - 0.5) * 2);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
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
