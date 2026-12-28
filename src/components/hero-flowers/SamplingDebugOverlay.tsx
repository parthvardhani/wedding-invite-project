import { useEffect, useRef } from "react";
import type { GlyphSamplingResult } from "@/lib/sample-text-points";
import { BOTANICAL_CONFIG } from "@/components/hero-flowers/config";

export interface DebugLayers {
  mask: boolean;
  contours: boolean;
  anchors: boolean;
  normals: boolean;
  tangents: boolean;
}

interface SamplingDebugOverlayProps {
  sampling: GlyphSamplingResult | null;
  cursor: { x: number; y: number } | null;
  layers: DebugLayers;
}

export function SamplingDebugOverlay({ sampling, cursor, layers }: SamplingDebugOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sampling) return;

    const { width, height, maskCanvas, contourPoints, points, fontSize } = sampling;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    // 1. Rasterized glyph mask
    if (layers.mask) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.drawImage(maskCanvas, 0, 0);
      ctx.restore();
    }

    // 2. Extracted glyph contours
    if (layers.contours) {
      ctx.fillStyle = "rgba(14, 165, 233, 0.55)";
      for (const c of contourPoints) {
        ctx.fillRect(c.x, c.y, 1.5, 1.5);
      }
    }

    const radius = fontSize * BOTANICAL_CONFIG.cursorRadiusRatio;

    // 3. Selected anchor points, outward normals, and tangents
    for (const p of points) {
      const isActive =
        cursor !== null && Math.hypot(p.x - cursor.x, p.y - cursor.y) <= radius;

      if (layers.tangents) {
        ctx.strokeStyle = isActive ? "rgba(217, 119, 6, 0.95)" : "rgba(217, 119, 6, 0.45)";
        ctx.lineWidth = isActive ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(p.x - p.tangentX * 8, p.y - p.tangentY * 8);
        ctx.lineTo(p.x + p.tangentX * 8, p.y + p.tangentY * 8);
        ctx.stroke();
      }

      if (layers.normals) {
        ctx.strokeStyle = isActive ? "#16a34a" : "rgba(22, 163, 74, 0.45)";
        ctx.lineWidth = isActive ? 2 : 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.normalX * 16, p.y + p.normalY * 16);
        ctx.stroke();
      }

      if (layers.anchors) {
        ctx.fillStyle = isActive ? "#dc2626" : "rgba(21, 128, 61, 0.5)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, isActive ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Cursor position & activation radius
    if (cursor) {
      ctx.strokeStyle = "rgba(220, 38, 38, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [sampling, cursor, layers]);

  if (!sampling) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20"
    />
  );
}
