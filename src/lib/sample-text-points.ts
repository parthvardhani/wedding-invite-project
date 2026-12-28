import { BOTANICAL_CONFIG } from "@/components/hero-flowers/config";

export interface SampledPoint {
  /** Pixel X relative to the headline container */
  x: number;
  /** Pixel Y relative to the headline container */
  y: number;
  /** Normalized X in [0, 1] */
  nx: number;
  /** Normalized Y in [0, 1] */
  ny: number;
  /** Local outward-facing surface normal X */
  normalX: number;
  /** Local outward-facing surface normal Y (canvas +Y is down) */
  normalY: number;
  /** Local contour tangent X */
  tangentX: number;
  /** Local contour tangent Y */
  tangentY: number;
  /** Deterministic variation seed in [0, 1) */
  seed: number;
}

export interface GlyphSamplingResult {
  points: SampledPoint[];
  contourPoints: Array<{ x: number; y: number }>;
  maskCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  fontSize: number;
}

/** Mulberry32 deterministic PRNG */
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Rasterizes the actual rendered headline by grouping DOM text nodes into
 * same-line runs, preserving mixed regular/italic typography, kerning,
 * letter-spacing, and responsive wrapping.
 */
export function sampleGlyphContours(
  el: HTMLElement,
  seed: number = BOTANICAL_CONFIG.seed
): GlyphSamplingResult {
  const rect = el.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width;
  maskCanvas.height = height;
  const ctx = maskCanvas.getContext("2d", { willReadFrequently: true });

  const rootStyle = window.getComputedStyle(el);
  const fontSize = parseFloat(rootStyle.fontSize) || 64;

  if (!ctx) {
    return { points: [], contourPoints: [], maskCanvas, width, height, fontSize };
  }

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#000000";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node: Node | null;

  while ((node = walker.nextNode())) {
    const textNode = node as Text;
    const content = textNode.textContent || "";
    if (!content.trim()) continue;

    const parentEl = textNode.parentElement || el;
    const style = window.getComputedStyle(parentEl);
    const localFontSize = parseFloat(style.fontSize) || fontSize;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

    if ("letterSpacing" in ctx && style.letterSpacing && style.letterSpacing !== "normal") {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        style.letterSpacing;
    } else if ("letterSpacing" in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    }

    const metrics = ctx.measureText("Mg");
    const ascent = metrics.fontBoundingBoxAscent ?? localFontSize * 0.78;
    const descent = metrics.fontBoundingBoxDescent ?? localFontSize * 0.22;
    const emHeight = ascent + descent;

    // Group consecutive characters on the same visual line into a single text run
    // so kerning and italic overhang match the browser's text shaper.
    const range = document.createRange();
    let runStart = -1;
    let runTop = 0;

    const flushRun = (endIdx: number) => {
      if (runStart < 0 || endIdx <= runStart) return;
      const runText = content.slice(runStart, endIdx);
      if (!runText.trim()) return;

      range.setStart(textNode, runStart);
      range.setEnd(textNode, endIdx);
      const runRect = range.getBoundingClientRect();
      if (runRect.width === 0 || runRect.height === 0) return;

      const x = runRect.left - rect.left;
      const verticalCenter = (runRect.top + runRect.bottom) / 2 - rect.top;
      const baselineY = verticalCenter - emHeight / 2 + ascent;
      ctx.fillText(runText, x, baselineY);
    };

    for (let i = 0; i < content.length; i++) {
      const ch = content[i];
      if (ch === "\n" || ch === "\r") {
        flushRun(i);
        runStart = -1;
        continue;
      }
      range.setStart(textNode, i);
      range.setEnd(textNode, i + 1);
      const charRect = range.getBoundingClientRect();
      if (charRect.width === 0 && charRect.height === 0) continue;

      if (runStart === -1) {
        runStart = i;
        runTop = charRect.top;
      } else if (Math.abs(charRect.top - runTop) > localFontSize * 0.35) {
        flushRun(i);
        runStart = i;
        runTop = charRect.top;
      }
    }
    flushRun(content.length);
  }

  const { data } = ctx.getImageData(0, 0, width, height);
  const alphaAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return 0;
    return data[(y * width + x) * 4 + 3] / 255;
  };

  const contourCandidates: Array<{
    x: number;
    y: number;
    normalX: number;
    normalY: number;
    tangentX: number;
    tangentY: number;
  }> = [];

  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const a = alphaAt(x, y);
      if (a < 0.35) continue;

      const isEdge =
        alphaAt(x - 1, y) < 0.25 ||
        alphaAt(x + 1, y) < 0.25 ||
        alphaAt(x, y - 1) < 0.25 ||
        alphaAt(x, y + 1) < 0.25;

      if (!isEdge) continue;

      let gx = 0;
      let gy = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx === 0 && dy === 0) continue;
          const dist2 = dx * dx + dy * dy;
          const val = alphaAt(x + dx, y + dy);
          gx -= (dx / dist2) * val;
          gy -= (dy / dist2) * val;
        }
      }

      const len = Math.hypot(gx, gy);
      if (len < 1e-4) continue;

      const normalX = gx / len;
      const normalY = gy / len;
      const tangentX = -normalY;
      const tangentY = normalX;

      contourCandidates.push({ x, y, normalX, normalY, tangentX, tangentY });
    }
  }

  // Deterministic shuffle
  const rng = createRng(seed);
  for (let i = contourCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [contourCandidates[i], contourCandidates[j]] = [contourCandidates[j], contourCandidates[i]];
  }

  // Minimum-distance (Poisson-disc) sampling
  const minSpacing = fontSize * BOTANICAL_CONFIG.minAnchorSpacingRatio;
  const minSpacing2 = minSpacing * minSpacing;
  const points: SampledPoint[] = [];

  for (const c of contourCandidates) {
    let tooClose = false;
    for (const p of points) {
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      if (dx * dx + dy * dy < minSpacing2) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      points.push({
        x: c.x,
        y: c.y,
        nx: c.x / width,
        ny: c.y / height,
        normalX: c.normalX,
        normalY: c.normalY,
        tangentX: c.tangentX,
        tangentY: c.tangentY,
        seed: rng(),
      });
    }
  }

  return {
    points,
    contourPoints: contourCandidates.map((c) => ({ x: c.x, y: c.y })),
    maskCanvas,
    width,
    height,
    fontSize,
  };
}
