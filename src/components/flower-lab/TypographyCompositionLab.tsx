import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  sampleGlyphContours,
  type GlyphSamplingResult,
  type SampledPoint,
} from "@/lib/sample-text-points";
import type { WildflowerSpeciesId } from "./wildflower/species";
import type { WildflowerClusterInstance } from "./wildflower/WildflowerCluster";

type DensityPreset = "sparse" | "balanced" | "lush";
type InteractionMode = "preset" | "cursor";

const DENSITY_COUNTS: Record<DensityPreset, number> = {
  sparse: 4,
  balanced: 8,
  lush: 13,
};

const PAD = 100;
const MAX_CURSOR_ACTIVE = 4;

interface EligibleAnchor {
  pt: SampledPoint;
  adjDirX: number;
  adjDirY: number; // canvas Y-down
  stemLen: number;
  projTipX: number;
  projTipY: number;
}

function buildEligibleAnchors(
  sampling: GlyphSamplingResult,
  stemLengthRatio: number,
  minSpacingRatio: number
): EligibleAnchor[] {
  const { points, maskCanvas, width, height, fontSize } = sampling;
  const ctx = maskCanvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx ? ctx.getImageData(0, 0, width, height).data : null;

  const isOccluded = (x: number, y: number) => {
    if (!imgData) return false;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= width || iy >= height) return false;
    return imgData[(iy * width + ix) * 4 + 3] > 64;
  };

  const minSpacing = fontSize * minSpacingRatio;
  const minSpacing2 = minSpacing * minSpacing;
  const selected: EligibleAnchor[] = [];

  for (const pt of points) {
    // Blend outward normal with subtle upward bias (canvas -Y is up)
    const bx = pt.normalX;
    const by = pt.normalY - 0.25;
    const bLen = Math.hypot(bx, by) || 1;
    const adjDirX = bx / bLen;
    const adjDirY = by / bLen;

    const stemLen = fontSize * (stemLengthRatio * (0.85 + pt.seed * 0.35));
    const projTipX = pt.x + adjDirX * stemLen;
    const projTipY = pt.y + adjDirY * stemLen;

    // Reject placements where the projected stem midpoint or flower tip hits another letter
    const midX = pt.x + adjDirX * (stemLen * 0.55);
    const midY = pt.y + adjDirY * (stemLen * 0.55);
    if (isOccluded(midX, midY) || isOccluded(projTipX, projTipY)) continue;

    // Enforce minimum spatial separation
    let tooClose = false;
    for (const s of selected) {
      if ((s.pt.x - pt.x) ** 2 + (s.pt.y - pt.y) ** 2 < minSpacing2) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      selected.push({ pt, adjDirX, adjDirY, stemLen, projTipX, projTipY });
    }
  }

  return selected;
}

function selectClusteredAnchors(anchors: EligibleAnchor[], count: number): EligibleAnchor[] {
  if (anchors.length === 0) return [];
  // Art-direction focal regions: beginning of "Forever", upper "Begins", ending of "Invitation"
  const focalCenters = [
    { nx: 0.08, ny: 0.24 },
    { nx: 0.50, ny: 0.20 },
    { nx: 0.80, ny: 0.78 },
  ];

  const scored = anchors.map((a) => ({
    a,
    dist: Math.min(...focalCenters.map((fc) => Math.hypot(a.pt.nx - fc.nx, a.pt.ny - fc.ny))),
  }));
  scored.sort((x, y) => x.dist - y.dist);
  return scored.slice(0, count).map((s) => s.a);
}

export function TypographyCompositionLab({ seed }: { seed: number }) {
  const headlineRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const debugCanvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const [sampling, setSampling] = useState<GlyphSamplingResult | null>(null);
  const [density, setDensity] = useState<DensityPreset>("balanced");
  const [mode, setMode] = useState<InteractionMode>("preset");
  const [speed, setSpeed] = useState<1 | 0.5 | 0.25>(1);
  const [replay, setReplay] = useState(0);
  const [showDebug, setShowDebug] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  // Adjustable font-relative controls (Phase 2E art-direction starting ranges)
  const [flowerSizeRatio, setFlowerSizeRatio] = useState(0.40);
  const [stemLengthRatio, setStemLengthRatio] = useState(0.44);
  const [stemThicknessRatio, setStemThicknessRatio] = useState(0.007);
  const [flowerTilt, setFlowerTilt] = useState(1.05);
  const [minSpacingRatio, setMinSpacingRatio] = useState(0.60);

  const [perfInfo, setPerfInfo] = useState({
    fps: 60,
    cpuMs: 0.3,
    growingClusters: 0,
    retractingClusters: 0,
  });

  const cursorRef = useRef<{ x: number; y: number } | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const startTimeRef = useRef(performance.now());

  useEffect(() => {
    startTimeRef.current = performance.now();
  }, [replay, density, mode, seed]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const measure = () => {
      if (!headlineRef.current) return;
      setSampling(sampleGlyphContours(headlineRef.current, seed));
    };
    if (document.fonts?.ready) {
      document.fonts.ready.then(measure);
    } else {
      measure();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [seed]);

  const eligibleAnchors = useMemo(() => {
    if (!sampling) return [];
    return buildEligibleAnchors(sampling, stemLengthRatio, minSpacingRatio);
  }, [sampling, stemLengthRatio, minSpacingRatio]);

  const activeAnchors = useMemo(() => {
    if (mode === "preset") {
      return selectClusteredAnchors(eligibleAnchors, DENSITY_COUNTS[density]);
    }
    return eligibleAnchors;
  }, [eligibleAnchors, mode, density]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sampling || activeAnchors.length === 0 || !isVisible) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const isTouchOnly =
      typeof window !== "undefined" &&
      window.matchMedia?.("(hover: none) and (pointer: coarse)").matches;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | undefined;

    const { width, height, fontSize } = sampling;
    const canvasW = width + PAD * 2;
    const canvasH = height + PAD * 2;

    Promise.all([
      import("three"),
      import("./wildflower/WildflowerCluster"),
      import("./wildflower/sharedRenderer"),
    ]).then(([THREE, { createWildflowerCluster }, { renderSceneToCanvas }]) => {
      if (cancelled) return;

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(
        -canvasW / 2,
        canvasW / 2,
        canvasH / 2,
        -canvasH / 2,
        0.1,
        500
      );
      camera.position.set(0, 0, 200);

      const ambient = new THREE.AmbientLight(0xfffaf2, 1.35);
      const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
      keyLight.position.set(80, 140, 160);
      scene.add(ambient, keyLight);

      const speciesPool: WildflowerSpeciesId[] = [
        "cosmos",
        "chamomile",
        "forget-me-not",
        "buttercup",
      ];
      const secondaryPool: Array<WildflowerSpeciesId | undefined> = [
        "bud",
        "forget-me-not",
        undefined,
        "bud",
      ];

      interface AnchorNode {
        anchor: EligibleAnchor;
        cluster: WildflowerClusterInstance;
        progressMs: number;
        isActive: boolean;
      }

      const nodes: AnchorNode[] = activeAnchors.map((anchor, idx) => {
        const primaryDiam = fontSize * (flowerSizeRatio * (0.88 + anchor.pt.seed * 0.24));
        const secondaryDiam = primaryDiam * 0.55;
        const stemBaseRadius = fontSize * stemThicknessRatio;

        const cluster = createWildflowerCluster({
          primary: speciesPool[idx % speciesPool.length],
          secondary: secondaryPool[idx % secondaryPool.length],
          leaves: idx % 3 === 0 ? 2 : 1,
          seed: seed + idx * 17,
          dirX: anchor.adjDirX,
          dirY: -anchor.adjDirY,
          stemLength: anchor.stemLen,
          stemBaseRadius,
          primaryScale: primaryDiam / 2.5,
          secondaryScale: secondaryDiam / 2.2,
          flowerTilt,
          highRes: false,
        });

        cluster.group.position.set(anchor.pt.x - width / 2, -(anchor.pt.y - height / 2), 0);
        scene.add(cluster.group);

        return {
          anchor,
          cluster,
          progressMs: 0,
          isActive: false,
        };
      });

      const enterRadius = fontSize * 0.65;
      const exitRadius = fontSize * 0.88;
      let lastNow = performance.now();
      let frames = 0;
      let cpuAccum = 0;
      let lastPerfTime = lastNow;

      const drawDebug = (activeCount: number) => {
        const dbg = debugCanvasRef.current;
        if (!dbg || !showDebug) return;
        dbg.width = canvasW;
        dbg.height = canvasH;
        const ctx = dbg.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, canvasW, canvasH);

        for (const n of nodes) {
          const ax = n.anchor.pt.x + PAD;
          const ay = n.anchor.pt.y + PAD;
          const tx = n.anchor.projTipX + PAD;
          const ty = n.anchor.projTipY + PAD;

          // Original outward normal (green)
          ctx.strokeStyle = "rgba(22, 163, 74, 0.7)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax + n.anchor.pt.normalX * 16, ay + n.anchor.pt.normalY * 16);
          ctx.stroke();

          // Adjusted growth direction to projected tip (blue)
          ctx.strokeStyle = n.isActive ? "#2563eb" : "rgba(37, 99, 235, 0.45)";
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Projected flower head (amber)
          ctx.strokeStyle = "rgba(217, 119, 6, 0.8)";
          ctx.beginPath();
          ctx.arc(tx, ty, 5, 0, Math.PI * 2);
          ctx.stroke();

          // Anchor dot
          ctx.fillStyle = n.isActive ? "#dc2626" : "#15803d";
          ctx.beginPath();
          ctx.arc(ax, ay, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        if (cursorRef.current && modeRef.current === "cursor") {
          ctx.strokeStyle = "rgba(220, 38, 38, 0.65)";
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(cursorRef.current.x + PAD, cursorRef.current.y + PAD, enterRadius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = "#1A1C19";
        ctx.font = "11px monospace";
        ctx.fillText(`Active clusters: ${activeCount}`, 10, 18);
      };

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const t0 = performance.now();
        const dt = Math.min(50, now - lastNow) * speedRef.current;
        lastNow = now;
        const elapsed = (now - startTimeRef.current) / 1000;

        let growingCount = 0;
        let retractingCount = 0;

        if (modeRef.current === "preset") {
          const totalMs = prefersReducedMotion
            ? 1400
            : (now - startTimeRef.current) * speedRef.current;
          nodes.forEach((n, i) => {
            n.isActive = true;
            n.cluster.update(elapsed, Math.max(0, totalMs - i * 55));
          });
          growingCount = nodes.length;
        } else if (isTouchOnly) {
          // Clean static headline on touch-only devices
          nodes.forEach((n) => {
            n.isActive = false;
            n.progressMs = 0;
            n.cluster.update(elapsed, 0);
          });
        } else {
          const cur = cursorRef.current;
          if (!cur) {
            nodes.forEach((n) => {
              n.isActive = false;
              n.progressMs = Math.max(0, n.progressMs - dt * 1.5);
              if (n.progressMs > 1) retractingCount++;
              n.cluster.update(elapsed, n.progressMs);
            });
          } else {
            // Sort by distance to cursor and apply hysteresis + MAX_CURSOR_ACTIVE cap
            const withDist = nodes.map((n) => ({
              n,
              d: Math.hypot(n.anchor.pt.x - cur.x, n.anchor.pt.y - cur.y),
            }));
            withDist.sort((a, b) => a.d - b.d);

            let kept = 0;
            for (const { n, d } of withDist) {
              const shouldStay = n.isActive && d <= exitRadius;
              const shouldEnter = !n.isActive && d <= enterRadius;
              if ((shouldStay || shouldEnter) && kept < MAX_CURSOR_ACTIVE) {
                n.isActive = true;
                kept++;
                n.progressMs = prefersReducedMotion
                  ? 1200
                  : Math.min(1200, n.progressMs + dt);
              } else {
                n.isActive = false;
                n.progressMs = prefersReducedMotion
                  ? 0
                  : Math.max(0, n.progressMs - dt * 1.5);
                if (n.progressMs > 1) retractingCount++;
              }
              n.cluster.update(elapsed, n.progressMs);
            }
            growingCount = kept;
          }
        }

        renderSceneToCanvas(THREE, scene, camera, canvas, canvasW, canvasH);
        if (showDebug) drawDebug(growingCount);

        cpuAccum += performance.now() - t0;
        frames++;
        if (now - lastPerfTime >= 500) {
          const win = now - lastPerfTime;
          setPerfInfo({
            fps: Math.round((frames * 1000) / win),
            cpuMs: +(cpuAccum / frames).toFixed(2),
            growingClusters: growingCount,
            retractingClusters: retractingCount,
          });
          frames = 0;
          cpuAccum = 0;
          lastPerfTime = now;
        }
      };
      rafId = requestAnimationFrame(animate);

      cleanup = () => {
        cancelAnimationFrame(rafId);
        nodes.forEach((n) => n.cluster.dispose());
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanup?.();
    };
  }, [
    sampling,
    activeAnchors,
    flowerSizeRatio,
    stemThicknessRatio,
    flowerTilt,
    seed,
    isVisible,
    replay,
    showDebug,
  ]);

  return (
    <section
      ref={sectionRef}
      className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] p-6 sm:p-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-2xl text-[#1A1C19]">
            3. Glyph-Anchored Typography Composition
          </h2>
          <p className="text-xs text-[#6B7066]">
            {perfInfo.fps} FPS · {perfInfo.cpuMs} ms/frame · Growing: {perfInfo.growingClusters} ·
            Retracting: {perfInfo.retractingClusters}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-full border border-[#DFDDD2] bg-[#F3F3EC] p-0.5">
            {(["preset", "cursor"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  mode === m ? "bg-[#2C3E2D] text-[#FAF8F3]" : "text-[#6B7066]"
                }`}
              >
                {m === "preset" ? "Preset Density" : "Cursor Proximity"}
              </button>
            ))}
          </div>

          {mode === "preset" && (
            <div className="inline-flex rounded-full border border-[#DFDDD2] bg-[#F3F3EC] p-0.5">
              {(["sparse", "balanced", "lush"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDensity(d)}
                  className={`px-2.5 py-1 rounded-full capitalize cursor-pointer ${
                    density === d ? "bg-[#2C3E2D] text-[#FAF8F3]" : "text-[#6B7066]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex rounded-full border border-[#DFDDD2] bg-[#F3F3EC] p-0.5">
            {([1, 0.5, 0.25] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  setSpeed(sp);
                  setReplay((r) => r + 1);
                }}
                className={`px-2 py-1 rounded-full cursor-pointer ${
                  speed === sp ? "bg-[#2C3E2D] text-[#FAF8F3]" : "text-[#6B7066]"
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowDebug((v) => !v)}
            className={`px-2.5 py-1 rounded-full border cursor-pointer ${
              showDebug
                ? "bg-[#2C3E2D] text-[#FAF8F3] border-[#2C3E2D]"
                : "bg-[#F3F3EC] text-[#6B7066] border-[#DFDDD2]"
            }`}
          >
            Debug
          </button>

          <button
            type="button"
            onClick={() => setReplay((r) => r + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2C3E2D] text-[#FAF8F3] font-medium hover:bg-[#213022] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Replay
          </button>
        </div>
      </div>

      {/* Font-relative composition controls */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8 p-3 rounded-sm border border-[#E8E4DA] bg-[#F3F3EC]/50 text-[11px]">
        <label className="block">
          <span className="flex justify-between text-[#4F544B]">
            <span>Flower Size</span>
            <span>{Math.round(flowerSizeRatio * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.2}
            max={0.45}
            step={0.02}
            value={flowerSizeRatio}
            onChange={(e) => setFlowerSizeRatio(parseFloat(e.target.value))}
            className="w-full accent-[#2C3E2D]"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[#4F544B]">
            <span>Stem Length</span>
            <span>{Math.round(stemLengthRatio * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.22}
            max={0.6}
            step={0.02}
            value={stemLengthRatio}
            onChange={(e) => setStemLengthRatio(parseFloat(e.target.value))}
            className="w-full accent-[#2C3E2D]"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[#4F544B]">
            <span>Stem Thickness</span>
            <span>{(stemThicknessRatio * 100).toFixed(1)}%</span>
          </span>
          <input
            type="range"
            min={0.004}
            max={0.012}
            step={0.001}
            value={stemThicknessRatio}
            onChange={(e) => setStemThicknessRatio(parseFloat(e.target.value))}
            className="w-full accent-[#2C3E2D]"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[#4F544B]">
            <span>Flower Tilt</span>
            <span>{flowerTilt.toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={0.4}
            max={1.45}
            step={0.05}
            value={flowerTilt}
            onChange={(e) => setFlowerTilt(parseFloat(e.target.value))}
            className="w-full accent-[#2C3E2D]"
          />
        </label>
        <label className="block">
          <span className="flex justify-between text-[#4F544B]">
            <span>Anchor Spacing</span>
            <span>{Math.round(minSpacingRatio * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.25}
            max={0.75}
            step={0.03}
            value={minSpacingRatio}
            onChange={(e) => setMinSpacingRatio(parseFloat(e.target.value))}
            className="w-full accent-[#2C3E2D]"
          />
        </label>
      </div>

      <div className="py-12 flex justify-center overflow-visible">
        <div
          className="relative inline-block text-center"
          onPointerMove={(e) => {
            const rect = headlineRef.current?.getBoundingClientRect();
            if (!rect) return;
            cursorRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
          }}
          onPointerLeave={() => {
            cursorRef.current = null;
          }}
        >
          {sampling && (
            <>
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                style={{
                  left: `-${PAD}px`,
                  top: `-${PAD}px`,
                  width: `${sampling.width + PAD * 2}px`,
                  height: `${sampling.height + PAD * 2}px`,
                }}
                className="pointer-events-none absolute z-0"
              />
              {showDebug && (
                <canvas
                  ref={debugCanvasRef}
                  aria-hidden="true"
                  style={{
                    left: `-${PAD}px`,
                    top: `-${PAD}px`,
                    width: `${sampling.width + PAD * 2}px`,
                    height: `${sampling.height + PAD * 2}px`,
                  }}
                  className="pointer-events-none absolute z-20"
                />
              )}
            </>
          )}
          <p
            ref={headlineRef}
            className="relative z-10 font-display text-4xl sm:text-5xl lg:text-[4.25rem] leading-[1.05] tracking-tight text-[#1A1C19]"
          >
            Forever Begins with an{" "}
            <span className="italic text-[#5A6B58]">Invitation</span>
          </p>
        </div>
      </div>
    </section>
  );
}
