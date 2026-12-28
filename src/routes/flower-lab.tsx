import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import type { FlowerPrototypeInstance } from "@/components/flower-lab/BloomPrototype";
import { WildflowerGardenLab } from "@/components/flower-lab/WildflowerGardenLab";

export const Route = createFileRoute("/flower-lab")({
  component: FlowerLabPage,
});

type PrototypeKey = "bloom" | "helloflower" | "digital-peony";

interface LabCardConfig {
  key: PrototypeKey;
  name: string;
  repo: string;
  license: string;
  summary: string;
  tradeOff: string;
}

const PROTOTYPES: LabCardConfig[] = [
  {
    key: "bloom",
    name: "BLOOM",
    repo: "ISHAN142005/BLOOM",
    license: "MIT",
    summary:
      "Parametric GLSL vertex-displaced petal mesh with arc-length-preserving spine unfurling, subtle ruffling, and backlit subsurface shading.",
    tradeOff:
      "Highest botanical realism & zero CPU vertex updates per frame; shader-driven (needs custom color/palette uniforms for multiple species).",
  },
  {
    key: "helloflower",
    name: "HelloFlower",
    repo: "C4RL05/helloflower",
    license: "MIT",
    summary:
      "TypeScript spline-curved petal grid with sin·sin cupping, multi-corolla rings, and a clean camera-headlight + directional ShaderMaterial.",
    tradeOff:
      "Cleanest TypeScript architecture for multi-species customization; easy to adjust petal count, length, cup, and color per flower.",
  },
  {
    key: "digital-peony",
    name: "Digital Peony",
    repo: "LewisOrton/digital-peony",
    license: "Apache-2.0",
    summary:
      "Uniform B-spline side & top petal profiles adapted to WebGL BufferGeometry with soft matte vertex-colored layered peony whorls.",
    tradeOff:
      "Sculptural layered peony silhouette; original repo targets WebGPU/TSL, so only the B-spline geometry generator is reused here.",
  },
];

function FlowerCanvas({
  prototypeKey,
  sizePx,
  flowerScale,
  replaySignal,
}: {
  prototypeKey: PrototypeKey;
  sizePx: number;
  flowerScale: number;
  replaySignal: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const bloomStartRef = useRef<number>(performance.now());

  useEffect(() => {
    bloomStartRef.current = performance.now();
  }, [replaySignal]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | undefined;

    Promise.all([
      import("three"),
      prototypeKey === "bloom"
        ? import("@/components/flower-lab/BloomPrototype").then((m) => m.createBloomFlower)
        : prototypeKey === "helloflower"
          ? import("@/components/flower-lab/HelloFlowerPrototype").then((m) => m.createHelloFlower)
          : import("@/components/flower-lab/DigitalPeonyPrototype").then(
              (m) => m.createDigitalPeonyFlower
            ),
    ]).then(([THREE, createFlower]) => {
      if (cancelled) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      camera.position.set(0, 1.35, 5.2);
      camera.lookAt(0, 0.25, 0);

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(sizePx, sizePx);
      host.innerHTML = "";
      host.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xfffaf2, 1.35);
      const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.4);
      keyLight.position.set(3, 5, 4);
      const fillLight = new THREE.DirectionalLight(0xe8efe4, 0.6);
      fillLight.position.set(-3, 2, 2);
      scene.add(ambient, keyLight, fillLight);

      const flower: FlowerPrototypeInstance = createFlower();
      flower.group.scale.setScalar(flowerScale);
      scene.add(flower.group);

      const startTime = performance.now();
      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const elapsed = (now - startTime) / 1000;
        const bloomElapsed = now - bloomStartRef.current;
        const bloom = Math.min(1, bloomElapsed / 1300);

        flower.update(elapsed, bloom);
        flower.group.rotation.y = Math.sin(elapsed * 0.45) * 0.35;
        renderer.render(scene, camera);
      };
      rafId = requestAnimationFrame(animate);

      cleanup = () => {
        cancelAnimationFrame(rafId);
        flower.dispose();
        renderer.dispose();
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanup?.();
    };
  }, [prototypeKey, sizePx, flowerScale]);

  return (
    <div
      ref={hostRef}
      style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
      className="flex items-center justify-center"
    />
  );
}

function FlowerLabPage() {
  const [activeTab, setActiveTab] = useState<"wildflower" | "prototypes">("wildflower");
  const [replayAll, setReplayAll] = useState(0);
  const [replays, setReplays] = useState<Record<PrototypeKey, number>>({
    bloom: 0,
    helloflower: 0,
    "digital-peony": 0,
  });

  const triggerAll = () => {
    setReplayAll((n) => n + 1);
    setReplays((r) => ({
      bloom: r.bloom + 1,
      helloflower: r.helloflower + 1,
      "digital-peony": r["digital-peony"] + 1,
    }));
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1A1C19]">
      <header className="border-b border-[#E8E4DA] bg-[#FAF8F3]/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#6B7066] hover:text-[#1A1C19]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Link>
            <span className="text-[#C8C3B8]">/</span>
            <h1 className="font-display text-lg text-[#1A1C19]">Flower Lab — Prototype Comparison</h1>
            <span className="ml-2 px-2 py-0.5 rounded-full bg-[#2C3E2D]/10 text-[#2C3E2D] text-[10px] font-medium tracking-wide">
              Phase 2E — Runtime Verification
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-[#DFDDD2] bg-[#F3F3EC] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("wildflower")}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  activeTab === "wildflower"
                    ? "bg-[#2C3E2D] text-[#FAF8F3]"
                    : "text-[#6B7066] hover:text-[#1A1C19]"
                }`}
              >
                Wildflower Garden
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("prototypes")}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  activeTab === "prototypes"
                    ? "bg-[#2C3E2D] text-[#FAF8F3]"
                    : "text-[#6B7066] hover:text-[#1A1C19]"
                }`}
              >
                Original 3 Prototypes
              </button>
            </div>
            {activeTab === "prototypes" && (
              <button
                type="button"
                onClick={triggerAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#2C3E2D] text-[#FAF8F3] text-xs font-medium hover:bg-[#213022] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Replay All
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {activeTab === "wildflower" ? (
          <WildflowerGardenLab />
        ) : (
          <>
            <p className="text-xs text-[#575C53] mb-8 max-w-2xl">
              Isolated side-by-side comparison of the three commercially-licensed Three.js WebGL
              botanical prototypes on our warm cream background, with both a large inspection view
              and a ~28px headline-scale preview.
            </p>

            <div className="grid md:grid-cols-3 gap-7">
          {PROTOTYPES.map((p) => (
            <article
              key={p.key}
              className="rounded-sm border border-[#E8E4DA] bg-[#F3F3EC]/60 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display text-2xl text-[#1A1C19]">{p.name}</h2>
                    <p className="text-[11px] text-[#6B7066]">
                      {p.repo} · <span className="font-medium text-[#2C3E2D]">{p.license}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setReplays((prev) => ({ ...prev, [p.key]: prev[p.key] + 1 }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#D8D3C8] bg-[#FAF8F3] text-[11px] text-[#1A1C19] hover:border-[#2C3E2D] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Replay
                  </button>
                </div>

                {/* Large Inspection View */}
                <div className="rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] flex items-center justify-center py-4">
                  <FlowerCanvas
                    prototypeKey={p.key}
                    sizePx={260}
                    flowerScale={1.0}
                    replaySignal={replays[p.key] + replayAll}
                  />
                </div>

                {/* ~28px Headline-Scale Preview */}
                <div className="mt-4 rounded-sm border border-[#E8E4DA] bg-[#FAF8F3] px-4 py-3 flex items-center justify-between">
                  <span className="text-[11px] text-[#6B7066]">~28px headline scale</span>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl text-[#1A1C19]">Aa</span>
                    <FlowerCanvas
                      prototypeKey={p.key}
                      sizePx={32}
                      flowerScale={1.0}
                      replaySignal={replays[p.key] + replayAll}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E8E4DA] space-y-2 text-xs text-[#4F544B]">
                <p>{p.summary}</p>
                <p className="text-[11px] text-[#6B7066]">
                  <strong className="text-[#1A1C19]">Trade-off:</strong> {p.tradeOff}
                </p>
              </div>
            </article>
          ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
