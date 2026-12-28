import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Shuffle } from "lucide-react";
import {
  SPECIES_LIST,
  SPECIES_PRESETS,
  type WildflowerSpeciesId,
} from "./wildflower/species";
import type { WildflowerOverrides } from "./wildflower/WildflowerMesh";
import type { ClusterNodeConfig } from "./wildflower/WildflowerCluster";
import { TypographyCompositionLab } from "./TypographyCompositionLab";

type ViewAngle = "front" | "three-quarter" | "side";

interface PerfMetrics {
  fps: number;
  rafIntervalMs: number;
  cpuMs: number;
  drawCalls: number;
  triangles: number;
  flowerHeadCount: number;
}

function useInViewport(ref: React.RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref]);
  return visible;
}

function SpeciesViewport({
  speciesId,
  angle,
  sizePx,
  seed,
  overrides,
  replaySignal,
}: {
  speciesId: WildflowerSpeciesId;
  angle: ViewAngle;
  sizePx: number;
  seed: number;
  overrides?: WildflowerOverrides;
  replaySignal: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visible = useInViewport(canvasRef);
  const bloomStartRef = useRef<number>(performance.now());

  useEffect(() => {
    bloomStartRef.current = performance.now();
  }, [replaySignal, speciesId, seed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !visible) return;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | undefined;

    Promise.all([
      import("three"),
      import("./wildflower/WildflowerMesh"),
      import("./wildflower/sharedRenderer"),
    ]).then(([THREE, { createWildflowerMesh }, { renderSceneToCanvas }]) => {
      if (cancelled) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      if (angle === "front") {
        camera.position.set(0, 3.6, 1.1);
      } else if (angle === "three-quarter") {
        camera.position.set(1.7, 2.3, 3.1);
      } else {
        camera.position.set(3.8, 0.9, 0.3);
      }
      camera.lookAt(0, 0.25, 0);

      const ambient = new THREE.AmbientLight(0xfffaf2, 1.35);
      const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
      keyLight.position.set(3, 5, 4);
      scene.add(ambient, keyLight);

      const preset = SPECIES_PRESETS[speciesId];
      const flower = createWildflowerMesh(preset, seed, overrides);
      scene.add(flower.group);

      const start = performance.now();
      const animate = (now: number) => {
        const elapsed = (now - start) / 1000;
        const bloom = Math.min(1, (now - bloomStartRef.current) / 850);
        flower.update(elapsed, bloom);
        renderSceneToCanvas(THREE, scene, camera, canvas, sizePx, sizePx);

        // Stop continuous rAF once static inspection view has settled
        if (bloom < 1) {
          rafId = requestAnimationFrame(animate);
        }
      };
      rafId = requestAnimationFrame(animate);

      cleanup = () => {
        cancelAnimationFrame(rafId);
        flower.dispose();
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanup?.();
    };
  }, [
    visible,
    speciesId,
    angle,
    sizePx,
    seed,
    replaySignal,
    overrides?.petalLength,
    overrides?.petalWidth,
    overrides?.cupAmp,
    overrides?.ruffleAmp,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
      className="block"
    />
  );
}

function ClusterViewport({
  clusters,
  width,
  height,
  replaySignal,
  speed = 1,
}: {
  clusters: Array<ClusterNodeConfig & { x?: number; y?: number }>;
  width: number;
  height: number;
  replaySignal: number;
  speed?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visible = useInViewport(canvasRef);
  const startRef = useRef<number>(performance.now());
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    startRef.current = performance.now();
  }, [replaySignal, speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !visible) return;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | undefined;

    Promise.all([
      import("three"),
      import("./wildflower/WildflowerCluster"),
      import("./wildflower/sharedRenderer"),
    ]).then(([THREE, { createWildflowerCluster }, { renderSceneToCanvas }]) => {
      if (cancelled) return;

      const scene = new THREE.Scene();
      const aspect = width / height;
      const frustumH = 3.4;
      const frustumW = frustumH * aspect;
      const camera = new THREE.OrthographicCamera(
        -frustumW / 2,
        frustumW / 2,
        frustumH / 2,
        -frustumH / 2,
        0.1,
        50
      );
      camera.position.set(0, 0.9, 8);
      camera.lookAt(0, 0.9, 0);

      const ambient = new THREE.AmbientLight(0xfffaf2, 1.35);
      const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
      keyLight.position.set(3, 5, 4);
      scene.add(ambient, keyLight);

      const instances = clusters.map((cfg, idx) => {
        const inst = createWildflowerCluster(cfg);
        const defaultX =
          clusters.length === 1
            ? 0
            : ((idx / Math.max(1, clusters.length - 1)) - 0.5) * (frustumW * 0.72);
        inst.group.position.set(cfg.x ?? defaultX, cfg.y ?? -0.15, 0);
        scene.add(inst.group);
        return inst;
      });

      const start = performance.now();
      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const elapsed = (now - start) / 1000;
        const progressMs = (now - startRef.current) * speedRef.current;

        instances.forEach((inst, i) => {
          inst.update(elapsed, Math.max(0, progressMs - i * 45));
        });
        renderSceneToCanvas(THREE, scene, camera, canvas, width, height);
      };
      rafId = requestAnimationFrame(animate);

      cleanup = () => {
        cancelAnimationFrame(rafId);
        instances.forEach((i) => i.dispose());
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanup?.();
    };
  }, [visible, clusters, width, height, replaySignal]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className="block"
    />
  );
}

/** Isolated single-renderer WebGL benchmark */
function IsolatedPerfBenchmark({
  count,
  seed,
  replaySignal,
}: {
  count: 5 | 10 | 15;
  seed: number;
  replaySignal: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const visible = useInViewport(hostRef);
  const startRef = useRef<number>(performance.now());
  const [metrics, setMetrics] = useState<PerfMetrics>({
    fps: 60,
    rafIntervalMs: 16.7,
    cpuMs: 0.4,
    drawCalls: 0,
    triangles: 0,
    flowerHeadCount: count,
  });

  useEffect(() => {
    startRef.current = performance.now();
  }, [replaySignal, count]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !visible) return;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | undefined;

    Promise.all([import("three"), import("./wildflower/WildflowerCluster")]).then(
      ([THREE, { createWildflowerCluster }]) => {
        if (cancelled) return;

        const width = 720;
        const height = 160;
        const scene = new THREE.Scene();
        const aspect = width / height;
        const frustumH = 3.4;
        const frustumW = frustumH * aspect;
        const camera = new THREE.OrthographicCamera(
          -frustumW / 2,
          frustumW / 2,
          frustumH / 2,
          -frustumH / 2,
          0.1,
          50
        );
        camera.position.set(0, 0.9, 8);
        camera.lookAt(0, 0.9, 0);

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setSize(width, height);
        host.innerHTML = "";
        host.appendChild(renderer.domElement);

        const ambient = new THREE.AmbientLight(0xfffaf2, 1.35);
        const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
        keyLight.position.set(3, 5, 4);
        scene.add(ambient, keyLight);

        const pool: WildflowerSpeciesId[] = [
          "cosmos",
          "chamomile",
          "forget-me-not",
          "buttercup",
          "bud",
        ];
        const instances = Array.from({ length: count }).map((_, i) => {
          const inst = createWildflowerCluster({
            primary: pool[i % pool.length],
            secondary: i % 2 === 0 ? "bud" : undefined,
            leaves: 1,
            seed: seed + i * 19,
          });
          const x = ((i / Math.max(1, count - 1)) - 0.5) * (frustumW * 0.85);
          inst.group.position.set(x, -0.15, 0);
          scene.add(inst.group);
          return inst;
        });

        const totalFlowerHeads = instances.reduce((acc, inst) => acc + inst.flowerHeadCount, 0);

        const start = performance.now();
        let frames = 0;
        let lastFpsTime = start;
        let cpuAccum = 0;

        const animate = (now: number) => {
          rafId = requestAnimationFrame(animate);
          const t0 = performance.now();
          const elapsed = (now - start) / 1000;
          const progressMs = now - startRef.current;

          instances.forEach((inst, i) => {
            inst.update(elapsed, Math.max(0, progressMs - i * 45));
          });
          renderer.render(scene, camera);
          cpuAccum += performance.now() - t0;
          frames++;

          if (now - lastFpsTime >= 500) {
            const elapsedWin = now - lastFpsTime;
            const fps = Math.round((frames * 1000) / elapsedWin);
            const rafIntervalMs = +(elapsedWin / frames).toFixed(1);
            const cpuMs = +(cpuAccum / frames).toFixed(2);
            setMetrics({
              fps,
              rafIntervalMs,
              cpuMs,
              drawCalls: renderer.info.render.calls,
              triangles: renderer.info.render.triangles,
              flowerHeadCount: totalFlowerHeads,
            });
            frames = 0;
            cpuAccum = 0;
            lastFpsTime = now;
          }
        };
        rafId = requestAnimationFrame(animate);

        cleanup = () => {
          cancelAnimationFrame(rafId);
          instances.forEach((i) => i.dispose());
          renderer.dispose();
        };
      }
    );

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanup?.();
    };
  }, [visible, count, seed]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-[#6B7066]">FPS / rAF</p>
          <p className="font-medium text-[#1A1C19]">
            {metrics.fps} FPS ({metrics.rafIntervalMs} ms)
          </p>
        </div>
        <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-[#6B7066]">CPU Submit</p>
          <p className="font-medium text-[#1A1C19]">{metrics.cpuMs} ms/frame</p>
        </div>
        <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-[#6B7066]">Draw Calls</p>
          <p className="font-medium text-[#1A1C19]">{metrics.drawCalls}</p>
        </div>
        <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-[#6B7066]">Triangles</p>
          <p className="font-medium text-[#1A1C19]">{metrics.triangles.toLocaleString()}</p>
        </div>
        <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-[#6B7066]">Clusters / Heads</p>
          <p className="font-medium text-[#1A1C19]">
            {count} clusters ({metrics.flowerHeadCount} heads)
          </p>
        </div>
      </div>

      <div
        ref={hostRef}
        className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] flex justify-center overflow-hidden min-h-[160px]"
      />
    </div>
  );
}

const CLUSTER_PRESETS: Array<{ title: string; subtitle: string; cfg: ClusterNodeConfig }> = [
  {
    title: "Cosmos & Bud",
    subtitle: "Primary dusty pink + unopened bud",
    cfg: { primary: "cosmos", secondary: "bud", leaves: 2, seed: 101 },
  },
  {
    title: "Chamomile & Forget-me-not",
    subtitle: "Warm ivory + muted lavender accent",
    cfg: { primary: "chamomile", secondary: "forget-me-not", leaves: 2, seed: 204 },
  },
  {
    title: "Buttercup Sprig",
    subtitle: "Soft butter yellow + sage foliage",
    cfg: { primary: "buttercup", secondary: "leaf", leaves: 2, seed: 309 },
  },
];

export function WildflowerGardenLab() {
  const [selectedSpecies, setSelectedSpecies] = useState<WildflowerSpeciesId>("cosmos");
  const [seed, setSeed] = useState(42);
  const [replay, setReplay] = useState(0);
  const [clusterSpeed, setClusterSpeed] = useState<1 | 0.5 | 0.25>(1);
  const [perfCount, setPerfCount] = useState<5 | 10 | 15>(10);

  const activePreset = SPECIES_PRESETS[selectedSpecies];
  const [overrides, setOverrides] = useState<WildflowerOverrides>({});

  const memoizedMixedClusters = useMemo(
    () => [
      { primary: "cosmos" as const, secondary: "bud" as const, leaves: 2, seed: seed + 1, x: -0.7 },
      {
        primary: "chamomile" as const,
        secondary: "forget-me-not" as const,
        leaves: 1,
        seed: seed + 2,
        x: 0.1,
      },
      { primary: "buttercup" as const, leaves: 2, seed: seed + 3, x: 0.8 },
    ],
    [seed]
  );

  const memoizedPresets = useMemo(
    () => CLUSTER_PRESETS.map((cp) => ({ ...cp, list: [{ ...cp.cfg, seed: cp.cfg.seed + seed }] })),
    [seed]
  );

  const selectSpecies = (id: WildflowerSpeciesId) => {
    setSelectedSpecies(id);
    setOverrides({});
    setReplay((r) => r + 1);
  };

  return (
    <div className="space-y-12">
      {/* 1. Individual Species Inspector */}
      <section className="rounded-sm border border-[#E8E4DA] bg-[#F3F3EC]/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl text-[#1A1C19]">
              1. Species Inspector — {activePreset.name}
            </h2>
            <p className="text-xs text-[#6B7066]">
              {activePreset.role} · {activePreset.petalCount} petal(s) · Front, Three-Quarter &amp; Side views
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D8D3C8] bg-[#FAF8F3] text-xs text-[#1A1C19] hover:border-[#2C3E2D] cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" /> Seed #{seed}
            </button>
            <button
              type="button"
              onClick={() => setReplay((r) => r + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2C3E2D] text-[#FAF8F3] text-xs font-medium hover:bg-[#213022] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Replay Bloom
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {SPECIES_LIST.map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => selectSpecies(sp.id)}
              className={`px-3.5 py-1.5 rounded-full border text-xs transition-colors cursor-pointer ${
                selectedSpecies === sp.id
                  ? "bg-[#2C3E2D] text-[#FAF8F3] border-[#2C3E2D]"
                  : "bg-[#FAF8F3] text-[#4F544B] border-[#DFDDD2] hover:border-[#2C3E2D]"
              }`}
            >
              {sp.name}
            </button>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 grid sm:grid-cols-3 gap-4">
            {(["front", "three-quarter", "side"] as const).map((angle) => (
              <div
                key={angle}
                className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] p-3 flex flex-col items-center"
              >
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#6B7066] mb-2">
                  {angle}
                </span>
                <SpeciesViewport
                  speciesId={selectedSpecies}
                  angle={angle}
                  sizePx={180}
                  seed={seed}
                  overrides={overrides}
                  replaySignal={replay}
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] p-4 space-y-3 text-xs">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#6B7066]">
                Geometry Parameters
              </p>
              <label className="block">
                <span className="flex justify-between text-[#4F544B]">
                  <span>Petal Length</span>
                  <span>{(overrides.petalLength ?? activePreset.petalLength).toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.4}
                  max={1.8}
                  step={0.05}
                  value={overrides.petalLength ?? activePreset.petalLength}
                  onChange={(e) =>
                    setOverrides((o) => ({ ...o, petalLength: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-[#2C3E2D]"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-[#4F544B]">
                  <span>Petal Width</span>
                  <span>{(overrides.petalWidth ?? activePreset.petalWidth).toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.15}
                  max={1.1}
                  step={0.02}
                  value={overrides.petalWidth ?? activePreset.petalWidth}
                  onChange={(e) =>
                    setOverrides((o) => ({ ...o, petalWidth: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-[#2C3E2D]"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-[#4F544B]">
                  <span>Cupping</span>
                  <span>{(overrides.cupAmp ?? activePreset.cupAmp).toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.35}
                  step={0.01}
                  value={overrides.cupAmp ?? activePreset.cupAmp}
                  onChange={(e) =>
                    setOverrides((o) => ({ ...o, cupAmp: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-[#2C3E2D]"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-[#4F544B]">
                  <span>Ruffling</span>
                  <span>{(overrides.ruffleAmp ?? activePreset.ruffleAmp).toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.8}
                  step={0.02}
                  value={overrides.ruffleAmp ?? activePreset.ruffleAmp}
                  onChange={(e) =>
                    setOverrides((o) => ({ ...o, ruffleAmp: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-[#2C3E2D]"
                />
              </label>
            </div>

            <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] p-4">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#6B7066] mb-3">
                Actual Display Sizes
              </p>
              <div className="flex items-end justify-between gap-3">
                {([12, 16, 24, 32] as const).map((sz) => (
                  <div key={sz} className="flex flex-col items-center gap-1.5">
                    <SpeciesViewport
                      speciesId={selectedSpecies}
                      angle="front"
                      sizePx={sz}
                      seed={seed}
                      overrides={overrides}
                      replaySignal={replay}
                    />
                    <span className="text-[10px] text-[#6B7066]">{sz}px</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Botanical Clusters & Mixed Wildflower Composition */}
      <section className="rounded-sm border border-[#E8E4DA] bg-[#F3F3EC]/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl text-[#1A1C19]">
              2. Botanical Clusters &amp; Mixed Composition
            </h2>
            <p className="text-xs text-[#6B7066]">
              Cubic Bézier S-curved tapered stems → sage leaves → bud &amp; petal unfurling
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="inline-flex rounded-full border border-[#DFDDD2] bg-[#FAF8F3] p-0.5">
              {([1, 0.5, 0.25] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    setClusterSpeed(sp);
                    setReplay((r) => r + 1);
                  }}
                  className={`px-2 py-1 rounded-full cursor-pointer ${
                    clusterSpeed === sp ? "bg-[#2C3E2D] text-[#FAF8F3]" : "text-[#6B7066]"
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setReplay((r) => r + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2C3E2D] text-[#FAF8F3] font-medium hover:bg-[#213022] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Replay Clusters
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-5">
          {memoizedPresets.map((cp) => (
            <div
              key={cp.title}
              className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] p-4 flex flex-col items-center"
            >
              <ClusterViewport
                clusters={cp.list}
                width={180}
                height={180}
                replaySignal={replay}
                speed={clusterSpeed}
              />
              <h3 className="font-display text-base text-[#1A1C19] mt-2">{cp.title}</h3>
              <p className="text-[11px] text-[#6B7066] text-center">{cp.subtitle}</p>
            </div>
          ))}

          <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] p-4 flex flex-col items-center">
            <ClusterViewport
              clusters={memoizedMixedClusters}
              width={210}
              height={180}
              replaySignal={replay}
              speed={clusterSpeed}
            />
            <h3 className="font-display text-base text-[#1A1C19] mt-2">Mixed Wildflowers</h3>
            <p className="text-[11px] text-[#6B7066] text-center">
              Asymmetric hierarchy &amp; depth
            </p>
          </div>
        </div>
      </section>

      {/* 3. Glyph-Anchored Typography Composition (Phase 1 sampling) */}
      <TypographyCompositionLab seed={seed} />

      {/* 4. Isolated Performance Benchmark */}
      <section className="rounded-sm border border-[#E8E4DA] bg-[#F3F3EC]/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-2xl text-[#1A1C19]">
              4. Isolated Performance Benchmark
            </h2>
            <p className="text-xs text-[#6B7066]">
              Dedicated single WebGLRenderer · Off-screen sections paused via IntersectionObserver
            </p>
          </div>
          <div className="flex items-center gap-2">
            {([5, 10, 15] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setPerfCount(n);
                  setReplay((r) => r + 1);
                }}
                className={`px-3 py-1 rounded-full border text-xs cursor-pointer ${
                  perfCount === n
                    ? "bg-[#2C3E2D] text-[#FAF8F3] border-[#2C3E2D]"
                    : "bg-[#FAF8F3] text-[#4F544B] border-[#DFDDD2]"
                }`}
              >
                {n} Flowers
              </button>
            ))}
          </div>
        </div>

        <IsolatedPerfBenchmark count={perfCount} seed={seed} replaySignal={replay} />
      </section>
    </div>
  );
}
