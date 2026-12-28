import { useEffect, useRef } from "react";
import type { SampledPoint } from "@/lib/sample-text-points";

interface ThreeFlowersProps {
  points: SampledPoint[];
  hovered: boolean;
  width: number;
  height: number;
}

const FLOWER_COLORS = [0xe0a96d, 0xc9737b, 0xe6b8b8, 0x788672, 0xf4a261];
const PAD = 120; // Extra canvas padding around the headline so stems & flowers never clip

export function ThreeFlowers({ points, hovered, width, height }: ThreeFlowersProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || width <= 0 || height <= 0 || points.length === 0) return;

    let cancelled = false;
    let rafId = 0;
    let cleanupFn: (() => void) | undefined;

    const canvasW = width + PAD * 2;
    const canvasH = height + PAD * 2;

    import("three").then((THREE) => {
      if (cancelled) return;

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(
        -canvasW / 2,
        canvasW / 2,
        canvasH / 2,
        -canvasH / 2,
        0.1,
        1000
      );
      camera.position.z = 200;

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(canvasW, canvasH);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xffffff, 1.4);
      scene.add(ambient);
      const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.2);
      dirLight.position.set(40, 80, 120);
      scene.add(dirLight);

      const petalGeo = new THREE.SphereGeometry(6, 10, 8);
      petalGeo.scale(0.65, 1.4, 0.25);

      const centerGeo = new THREE.SphereGeometry(4, 10, 10);
      const centerMat = new THREE.MeshStandardMaterial({ color: 0x8c2f1b, roughness: 0.5 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x5a6b58, roughness: 0.7 });

      interface FlowerNode {
        group: THREE.Group;
        stemGeo: THREE.TubeGeometry;
        totalIndices: number;
        targetScale: number;
        rotSpeed: number;
        progress: number;
        delay: number;
      }

      const halfW = width / 2;
      const halfH = height / 2;

      const flowers: FlowerNode[] = points.map((pt, idx) => {
        // Origin on the letter stroke
        const startX = pt.x - halfW;
        const startY = -(pt.y - halfH);

        // Push outward beyond the text bounding box so flowers never overlap wording
        const dirX = pt.nx - 0.5;
        const dirY = -(pt.ny - 0.5);
        const len = Math.hypot(dirX, dirY) || 1;
        const ux = dirX / len;
        const uy = dirY / len;

        // Compute distance to exit the text box + stem length
        const exitDistX = ux !== 0 ? (ux > 0 ? halfW - startX : -halfW - startX) / ux : 999;
        const exitDistY = uy !== 0 ? (uy > 0 ? halfH - startY : -halfH - startY) / uy : 999;
        const distToEdge = Math.max(0, Math.min(Math.abs(exitDistX), Math.abs(exitDistY)));
        const stemLen = distToEdge + 34 + (idx % 3) * 14;

        const endX = startX + ux * stemLen;
        const endY = startY + uy * stemLen;
        const ctrlX = (startX + endX) / 2 + (idx % 2 === 0 ? 14 : -14);
        const ctrlY = (startY + endY) / 2 + 12;

        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(startX, startY, -4),
          new THREE.Vector3(ctrlX, ctrlY, -2),
          new THREE.Vector3(endX, endY, 0)
        );
        const stemGeo = new THREE.TubeGeometry(curve, 20, 1.35, 6, false);
        const totalIndices = stemGeo.index ? stemGeo.index.count : 0;
        stemGeo.setDrawRange(0, 0);

        const stemMesh = new THREE.Mesh(stemGeo, stemMat);
        scene.add(stemMesh);

        // 3D Flower at the stem tip
        const group = new THREE.Group();
        const color = FLOWER_COLORS[idx % FLOWER_COLORS.length];
        const petalMat = new THREE.MeshStandardMaterial({
          color,
          roughness: 0.45,
          metalness: 0.05,
        });

        const petalCount = 7;
        for (let p = 0; p < petalCount; p++) {
          const petal = new THREE.Mesh(petalGeo, petalMat);
          const a = (p / petalCount) * Math.PI * 2;
          petal.position.set(Math.cos(a) * 8, Math.sin(a) * 8, 0);
          petal.rotation.z = a - Math.PI / 2;
          petal.rotation.x = 0.35;
          group.add(petal);
        }

        const center = new THREE.Mesh(centerGeo, centerMat);
        center.position.z = 2;
        group.add(center);

        group.position.set(endX, endY, 0);
        group.scale.setScalar(0.001);
        scene.add(group);

        return {
          group,
          stemGeo,
          totalIndices,
          targetScale: 0.85 + (idx % 3) * 0.2,
          rotSpeed: (idx % 2 === 0 ? 1 : -1) * 0.012,
          progress: 0,
          delay: (idx % 6) * 0.06,
        };
      });

      const animate = () => {
        rafId = requestAnimationFrame(animate);
        const isHovered = hoveredRef.current;

        for (const f of flowers) {
          // 0 -> 1.0: stem grows; 1.0 -> 2.0: flower blooms
          const targetProg = isHovered ? 2.0 : 0.0;
          const speed = isHovered ? 0.045 : 0.07;
          if (isHovered && f.progress < f.delay) {
            f.progress += speed;
          } else {
            f.progress += (targetProg - f.progress) * speed;
          }

          const stemT = Math.max(0, Math.min(1, f.progress));
          const bloomT = Math.max(0, Math.min(1, f.progress - 1));

          f.stemGeo.setDrawRange(0, Math.floor(f.totalIndices * stemT));

          const s = Math.max(0.001, bloomT * f.targetScale);
          f.group.scale.set(s, s, s);
          f.group.rotation.z += f.rotSpeed;
        }

        renderer.render(scene, camera);
      };
      animate();

      cleanupFn = () => {
        cancelAnimationFrame(rafId);
        flowers.forEach((f) => f.stemGeo.dispose());
        petalGeo.dispose();
        centerGeo.dispose();
        centerMat.dispose();
        stemMat.dispose();
        renderer.dispose();
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanupFn?.();
    };
  }, [points, width, height]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        left: `-${PAD}px`,
        top: `-${PAD}px`,
        width: `${width + PAD * 2}px`,
        height: `${height + PAD * 2}px`,
      }}
      className="pointer-events-none absolute z-0 overflow-visible"
    />
  );
}
