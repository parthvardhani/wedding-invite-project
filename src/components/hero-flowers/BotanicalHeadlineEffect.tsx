import { useEffect, useRef, type RefObject } from "react";
import type { GlyphSamplingResult } from "@/lib/sample-text-points";
import { HERO_BOTANICAL_CONFIG } from "./config";
import {
  buildEligibleAnchors,
  selectClusteredAnchors,
  type EligibleAnchor,
} from "@/components/flower-lab/wildflower/typographyAnchors";
import type { WildflowerClusterInstance } from "@/components/flower-lab/wildflower/WildflowerCluster";

const PAD = 100;
const SPECIES_POOL = ["cosmos", "chamomile", "forget-me-not", "buttercup"] as const;
const SECONDARY_POOL = ["bud", "forget-me-not", undefined, "bud"] as const;

interface ClusterNode {
  anchor: EligibleAnchor;
  cluster: WildflowerClusterInstance;
  progressMs: number;
  lingerRemainingMs: number;
  delayMs: number;
  active: boolean;
  chosen: boolean;
  distanceSquared: number;
}

interface BotanicalHeadlineEffectProps {
  sampling: GlyphSamplingResult | null;
  headlineRef: RefObject<HTMLHeadingElement | null>;
  disabled?: boolean;
}

/** Canvas overlay for the semantic production heading; text remains in the DOM. */
export function BotanicalHeadlineEffect({
  sampling,
  headlineRef,
  disabled = false,
}: BotanicalHeadlineEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const headline = headlineRef.current;
    const canvas = canvasRef.current;
    if (!HERO_BOTANICAL_CONFIG.enabled || disabled || !sampling || !headline || !canvas) {
      return;
    }

    const finePointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    let cancelled = false;
    let failed = false;
    let initializing = false;
    let initialized = false;
    let inViewport = true;
    let pageVisible = !document.hidden;
    let frameId = 0;
    let lastNow = 0;
    let startTime = performance.now();
    let hasPointer = false;
    let cursorX = 0;
    let cursorY = 0;
    let scene: import("three").Scene | null = null;
    let camera: import("three").OrthographicCamera | null = null;
    let renderer: import("three").WebGLRenderer | null = null;

    const { width, height, fontSize } = sampling;
    const canvasWidth = width + PAD * 2;
    const canvasHeight = height + PAD * 2;
    const enterRadius = fontSize * HERO_BOTANICAL_CONFIG.cursorEnterRadiusRatio;
    const enterRadiusSquared = enterRadius * enterRadius;
    const exitRadius = fontSize * HERO_BOTANICAL_CONFIG.cursorExitRadiusRatio;
    const exitRadiusSquared = exitRadius * exitRadius;
    const eligibleAnchors = selectClusteredAnchors(
      buildEligibleAnchors(
        sampling,
        HERO_BOTANICAL_CONFIG.stemLengthRatio,
        HERO_BOTANICAL_CONFIG.minSpacingRatio,
        HERO_BOTANICAL_CONFIG.flowerClearanceRatio,
        HERO_BOTANICAL_CONFIG.minTipSpacingRatio,
      ),
      HERO_BOTANICAL_CONFIG.maxAnchorClusters,
    );

    if (eligibleAnchors.length === 0) return;

    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;

    const nodes: ClusterNode[] = [];
    const stayCandidates: ClusterNode[] = [];
    const enterCandidates: ClusterNode[] = [];

    const clearCanvas = () => {
      renderer?.clear();
    };

    const disposeClusters = () => {
      for (const node of nodes) node.cluster.dispose();
      nodes.length = 0;
      renderer?.dispose();
      renderer = null;
      initialized = false;
    };

    const cancelFrame = () => {
      if (frameId !== 0) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const render = () => {
      if (!renderer || !scene || !camera) return;
      renderer.render(scene, camera);
    };

    const failClosed = () => {
      failed = true;
      cancelFrame();
      disposeClusters();
      clearCanvas();
    };

    const tick = (now: number) => {
      frameId = 0;
      if (cancelled || failed || !inViewport || !pageVisible) return;

      const dt = lastNow === 0 ? 16.67 : Math.min(50, Math.max(0, now - lastNow));
      lastNow = now;
      const elapsed = (now - startTime) / 1000;
      let movingCount = 0;
      let growingCount = 0;
      stayCandidates.length = 0;
      enterCandidates.length = 0;

      for (const node of nodes) {
        node.chosen = false;
        if (node.progressMs > 0) movingCount++;
        if (hasPointer) {
          const dx = node.anchor.pt.x - cursorX;
          const dy = node.anchor.pt.y - cursorY;
          node.distanceSquared = dx * dx + dy * dy;
          if (node.active && node.distanceSquared <= exitRadiusSquared) {
            stayCandidates.push(node);
          } else if (!node.active && node.distanceSquared <= enterRadiusSquared) {
            enterCandidates.push(node);
          }
        }
      }

      stayCandidates.sort((a, b) => a.distanceSquared - b.distanceSquared);
      enterCandidates.sort((a, b) => a.distanceSquared - b.distanceSquared);

      const activeLimit = HERO_BOTANICAL_CONFIG.maxGrowingClusters;
      for (let i = 0; i < stayCandidates.length && growingCount < activeLimit; i++) {
        stayCandidates[i].chosen = true;
        growingCount++;
      }

      for (let i = 0; i < enterCandidates.length && growingCount < activeLimit; i++) {
        const node = enterCandidates[i];
        if (node.progressMs <= 0 && movingCount >= HERO_BOTANICAL_CONFIG.maxAnimatingClusters) {
          continue;
        }
        node.chosen = true;
        growingCount++;
        if (node.progressMs <= 0) movingCount++;
      }

      let hasMotion = growingCount > 0;
      for (const node of nodes) {
        node.active = node.chosen;
        if (node.chosen) {
          node.lingerRemainingMs = HERO_BOTANICAL_CONFIG.lingerMs;
          node.progressMs = Math.min(
            HERO_BOTANICAL_CONFIG.animationCapMs,
            node.progressMs + dt * 1.45,
          );
        } else if (node.lingerRemainingMs > 0 && node.progressMs > 0) {
          node.lingerRemainingMs = Math.max(0, node.lingerRemainingMs - dt);
        } else {
          node.progressMs = Math.max(0, node.progressMs - dt * 3.0);
        }

        if (node.progressMs > 0) hasMotion = true;
        node.cluster.update(elapsed, Math.max(0, node.progressMs - node.delayMs));
      }

      try {
        render();
      } catch {
        // A missing or lost WebGL context leaves the headline itself untouched.
        failClosed();
        return;
      }

      if (hasMotion) frameId = requestAnimationFrame(tick);
      else lastNow = 0;
    };

    const requestFrame = () => {
      if (
        frameId === 0 &&
        !cancelled &&
        !failed &&
        inViewport &&
        pageVisible &&
        finePointer.matches &&
        !reducedMotion.matches
      ) {
        frameId = requestAnimationFrame(tick);
      }
    };

    const cursorIsNearAnchor = (x: number, y: number) => {
      for (const anchor of eligibleAnchors) {
        const dx = anchor.pt.x - x;
        const dy = anchor.pt.y - y;
        if (dx * dx + dy * dy <= exitRadiusSquared) return true;
      }
      return false;
    };

    const initialize = async () => {
      if (initialized || initializing || cancelled || failed || !inViewport || !pageVisible) {
        return;
      }
      initializing = true;

      try {
        const [three, clusterModule] = await Promise.all([
          import("three"),
          import("@/components/flower-lab/wildflower/WildflowerCluster"),
        ]);
        if (cancelled || failed) return;

        renderer = new three.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = three.SRGBColorSpace;
        renderer.setSize(canvasWidth, canvasHeight, false);

        scene = new three.Scene();
        camera = new three.OrthographicCamera(
          -canvasWidth / 2,
          canvasWidth / 2,
          canvasHeight / 2,
          -canvasHeight / 2,
          0.1,
          500,
        );
        camera.position.set(0, 0, 200);

        const ambient = new three.AmbientLight(0xfffaf2, 1.35);
        const keyLight = new three.DirectionalLight(0xfff5e4, 1.35);
        keyLight.position.set(80, 140, 160);
        scene.add(ambient, keyLight);

        for (let index = 0; index < eligibleAnchors.length; index++) {
          const anchor = eligibleAnchors[index];
          const primaryDiameter =
            fontSize * (HERO_BOTANICAL_CONFIG.flowerSizeRatio * (0.88 + anchor.pt.seed * 0.24));
          const cluster = clusterModule.createWildflowerCluster({
            primary: SPECIES_POOL[index % SPECIES_POOL.length],
            secondary: SECONDARY_POOL[index % SECONDARY_POOL.length],
            tertiary: index % 2 === 0 ? "bud" : undefined,
            leaves: 2 + (index % 2),
            seed: HERO_BOTANICAL_CONFIG.seed + index * 17,
            dirX: anchor.adjDirX,
            dirY: -anchor.adjDirY,
            stemLength: anchor.stemLen * (0.88 + anchor.pt.seed * 0.28),
            stemBaseRadius: fontSize * HERO_BOTANICAL_CONFIG.stemThicknessRatio,
            stemCurvature: HERO_BOTANICAL_CONFIG.stemCurvature,
            primaryScale: (primaryDiameter / 2.5) * (0.9 + anchor.pt.seed * 0.22),
            secondaryScale: (primaryDiameter * 0.50) / 2.2,
            flowerTilt: HERO_BOTANICAL_CONFIG.flowerTilt,
            highRes: true,
          });
          cluster.group.position.set(anchor.pt.x - width / 2, -(anchor.pt.y - height / 2), 0);
          scene.add(cluster.group);
          nodes.push({
            anchor,
            cluster,
            progressMs: 0,
            lingerRemainingMs: 0,
            delayMs: anchor.pt.seed * HERO_BOTANICAL_CONFIG.staggerMaxMs,
            active: false,
            chosen: false,
            distanceSquared: Number.POSITIVE_INFINITY,
          });
        }

        initialized = true;
        startTime = performance.now();
        if (hasPointer && cursorIsNearAnchor(cursorX, cursorY)) requestFrame();
      } catch {
        failClosed();
      } finally {
        initializing = false;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      if (!finePointer.matches || reducedMotion.matches) return;
      const rect = headline.getBoundingClientRect();
      cursorX = event.clientX - rect.left;
      cursorY = event.clientY - rect.top;
      hasPointer = true;

      if (initialized) {
        requestFrame();
      } else if (cursorIsNearAnchor(cursorX, cursorY)) {
        void initialize();
      }
    };

    const onPointerOut = (event: PointerEvent) => {
      if (event.relatedTarget !== null) return;
      hasPointer = false;
      if (initialized) requestFrame();
    };

    const onPointerCancel = () => {
      hasPointer = false;
      if (initialized) requestFrame();
    };

    const clearMotion = () => {
      hasPointer = false;
      for (const node of nodes) {
        node.active = false;
        node.progressMs = 0;
        node.lingerRemainingMs = 0;
        node.cluster.update(0, 0);
      }
      cancelFrame();
      if (initialized) {
        try {
          render();
        } catch {
          failClosed();
        }
      } else {
        clearCanvas();
      }
    };

    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      if (!pageVisible) {
        hasPointer = false;
        cancelFrame();
        return;
      }
      lastNow = 0;
      if (inViewport && nodes.some((node) => node.progressMs > 0)) requestFrame();
    };

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              inViewport = entry.isIntersecting;
              if (!inViewport) {
                hasPointer = false;
                cancelFrame();
              } else {
                lastNow = 0;
                if (pageVisible && nodes.some((node) => node.progressMs > 0)) requestFrame();
              }
            },
            { threshold: 0.01 },
          );
    observer?.observe(headline);

    const onPreferenceChange = () => {
      if (!finePointer.matches || reducedMotion.matches) clearMotion();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    finePointer.addEventListener("change", onPreferenceChange);
    reducedMotion.addEventListener("change", onPreferenceChange);

    return () => {
      cancelled = true;
      cancelFrame();
      observer?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("pointercancel", onPointerCancel);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      finePointer.removeEventListener("change", onPreferenceChange);
      reducedMotion.removeEventListener("change", onPreferenceChange);
      disposeClusters();
      clearCanvas();
    };
  }, [disabled, headlineRef, sampling]);

  if (!sampling || disabled || !HERO_BOTANICAL_CONFIG.enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        left: `-${PAD}px`,
        top: `-${PAD}px`,
        width: `${sampling.width + PAD * 2}px`,
        height: `${sampling.height + PAD * 2}px`,
      }}
      className="pointer-events-none absolute z-20"
    />
  );
}
