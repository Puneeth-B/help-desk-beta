import React, { useEffect, useRef } from "react";
import type { BackgroundIntensity, BackgroundPatternId } from "../types";
import { markGyroActive, subscribeGyroStatus } from "../parallax";

interface BackgroundPatternLayerProps {
  pattern: BackgroundPatternId;
  intensity: BackgroundIntensity;
  parallaxEnabled: boolean;
}

interface TopoStrata {
  farBase: string;
  midBase: string;
  midHazard: string;
  nearBase: string;
  nearAcid: string;
  nearSignal: string;
  markers: {
    x: number;
    y: number;
    label: string;
    color: string;
  }[];
}

// ---------------------------------------------------------------------------
// Deterministic High-Density Endfield Topographic Field (Marching Squares)
// Computed once at module level and cached across renders for 60-120fps motion.
// ---------------------------------------------------------------------------
const TOPO_WIDTH = 1600;
const TOPO_HEIGHT = 1000;
const TOPO_COLS = 92;
const TOPO_ROWS = 58;

function evalTerrainHeight(u: number, v: number): number {
  // Multi-peak industrial massif + ridge saddles + basins across the full frame
  const g = (
    cx: number,
    cy: number,
    sx: number,
    sy: number,
    amp: number,
    rot = 0
  ) => {
    const dx = u - cx;
    const dy = v - cy;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const rx = (dx * c - dy * s) / sx;
    const ry = (dx * s + dy * c) / sy;
    return amp * Math.exp(-(rx * rx + ry * ry));
  };

  let h = 0;
  // Upper-left prominent Endfield ridge massif
  h += g(0.18, 0.22, 0.22, 0.16, 1.05, -0.45);
  h += g(0.32, 0.14, 0.15, 0.13, 0.52, 0.25);
  // Central tactical saddle & peak
  h += g(0.51, 0.54, 0.17, 0.14, 0.88, 0.38);
  h += g(0.41, 0.67, 0.14, 0.11, 0.44, -0.3);
  // Lower-right high elevation basin & ridge wall
  h += g(0.84, 0.78, 0.23, 0.18, 1.12, -0.52);
  h += g(0.92, 0.56, 0.15, 0.14, 0.58, 0.2);
  // Upper-right secondary plateau
  h += g(0.79, 0.2, 0.18, 0.15, 0.78, 0.6);
  // Lower-left deep survey valley depression
  h += g(0.15, 0.82, 0.2, 0.16, -0.52, 0.15);
  // Mid-left knoll
  h += g(0.08, 0.5, 0.14, 0.14, 0.48, -0.2);

  // Subtle organic geological warp waves
  h += 0.085 * Math.sin(u * 9.5 + v * 4.2) * Math.cos(v * 7.4 - u * 3.1);
  h += 0.045 * Math.cos(u * 15.0 - v * 11.5);

  return h;
}

function buildContourPath(
  grid: Float32Array,
  cols: number,
  rows: number,
  threshold: number
): string {
  const dx = TOPO_WIDTH / cols;
  const dy = TOPO_HEIGHT / rows;
  const parts: string[] = [];

  const interp = (a: number, b: number) => {
    const denom = b - a;
    if (Math.abs(denom) < 1e-6) return 0.5;
    const t = (threshold - a) / denom;
    return t < 0 ? 0 : t > 1 ? 1 : t;
  };

  for (let j = 0; j < rows; j++) {
    const rowOffset = j * (cols + 1);
    const nextRowOffset = (j + 1) * (cols + 1);
    const y = j * dy;

    for (let i = 0; i < cols; i++) {
      const v00 = grid[rowOffset + i];
      const v10 = grid[rowOffset + i + 1];
      const v11 = grid[nextRowOffset + i + 1];
      const v01 = grid[nextRowOffset + i];

      const idx =
        (v00 >= threshold ? 8 : 0) |
        (v10 >= threshold ? 4 : 0) |
        (v11 >= threshold ? 2 : 0) |
        (v01 >= threshold ? 1 : 0);

      if (idx === 0 || idx === 15) continue;

      const x = i * dx;

      const topX = x + dx * interp(v00, v10);
      const topY = y;
      const rightX = x + dx;
      const rightY = y + dy * interp(v10, v11);
      const bottomX = x + dx * interp(v01, v11);
      const bottomY = y + dy;
      const leftX = x;
      const leftY = y + dy * interp(v00, v01);

      const seg = (x1: number, y1: number, x2: number, y2: number) => {
        parts.push(
          `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`
        );
      };

      switch (idx) {
        case 1:
        case 14:
          seg(leftX, leftY, bottomX, bottomY);
          break;
        case 2:
        case 13:
          seg(bottomX, bottomY, rightX, rightY);
          break;
        case 3:
        case 12:
          seg(leftX, leftY, rightX, rightY);
          break;
        case 4:
        case 11:
          seg(topX, topY, rightX, rightY);
          break;
        case 5: {
          const center = (v00 + v10 + v11 + v01) * 0.25;
          if (center >= threshold) {
            seg(topX, topY, leftX, leftY);
            seg(bottomX, bottomY, rightX, rightY);
          } else {
            seg(topX, topY, rightX, rightY);
            seg(leftX, leftY, bottomX, bottomY);
          }
          break;
        }
        case 6:
        case 9:
          seg(topX, topY, bottomX, bottomY);
          break;
        case 7:
        case 8:
          seg(topX, topY, leftX, leftY);
          break;
        case 10: {
          const center = (v00 + v10 + v11 + v01) * 0.25;
          if (center >= threshold) {
            seg(topX, topY, rightX, rightY);
            seg(leftX, leftY, bottomX, bottomY);
          } else {
            seg(topX, topY, leftX, leftY);
            seg(bottomX, bottomY, rightX, rightY);
          }
          break;
        }
      }
    }
  }

  return parts.join("");
}

let cachedTopoStrata: TopoStrata | null = null;

function getTopoStrata(): TopoStrata {
  if (cachedTopoStrata) return cachedTopoStrata;

  const grid = new Float32Array((TOPO_COLS + 1) * (TOPO_ROWS + 1));
  for (let j = 0; j <= TOPO_ROWS; j++) {
    const v = j / TOPO_ROWS;
    const rowOffset = j * (TOPO_COLS + 1);
    for (let i = 0; i <= TOPO_COLS; i++) {
      const u = i / TOPO_COLS;
      grid[rowOffset + i] = evalTerrainHeight(u, v);
    }
  }

  // 28 tightly spaced Endfield contour elevation thresholds
  const levels: number[] = [];
  const totalLevels = 28;
  const minH = -0.36;
  const maxH = 1.08;
  for (let k = 0; k < totalLevels; k++) {
    levels.push(minH + ((maxH - minH) * k) / (totalLevels - 1));
  }

  const farBase: string[] = [];
  const midBase: string[] = [];
  const midHazard: string[] = [];
  const nearBase: string[] = [];
  const nearAcid: string[] = [];
  const nearSignal: string[] = [];

  levels.forEach((lvl, idx) => {
    const path = buildContourPath(grid, TOPO_COLS, TOPO_ROWS, lvl);
    if (!path) return;

    if (idx < 10) {
      farBase.push(path);
    } else if (idx < 20) {
      if (idx === 12 || idx === 16) {
        midHazard.push(path);
      } else {
        midBase.push(path);
      }
    } else {
      if (idx === 22) {
        nearAcid.push(path);
      } else if (idx === 25) {
        nearSignal.push(path);
      } else {
        nearBase.push(path);
      }
    }
  });

  cachedTopoStrata = {
    farBase: farBase.join(""),
    midBase: midBase.join(""),
    midHazard: midHazard.join(""),
    nearBase: nearBase.join(""),
    nearAcid: nearAcid.join(""),
    nearSignal: nearSignal.join(""),
    markers: [
      { x: 288, y: 220, label: "+ ELV.1420M", color: "var(--accent-hazard)" },
      { x: 816, y: 540, label: "+ PK.1180M", color: "var(--accent-signal)" },
      { x: 1344, y: 780, label: "+ SEC.1640M", color: "var(--accent-acid)" },
      { x: 1264, y: 200, label: "+ RDG.1090M", color: "var(--accent-hazard)" },
      { x: 240, y: 820, label: "- BSN.0410M", color: "var(--ink-muted)" },
    ],
  };

  return cachedTopoStrata;
}

/**
 * Editable full-viewport sci-fi background pattern renderer.
 * Features dense multi-strata Endfield Topography with smooth GPU mouse parallax
 * on desktop and native DeviceOrientation gyroscope parallax on mobile devices.
 */
export const BackgroundPatternLayer: React.FC<BackgroundPatternLayerProps> = ({
  pattern,
  intensity,
  parallaxEnabled,
}) => {
  const farLayerRef = useRef<HTMLDivElement | null>(null);
  const midLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);
  const singleLayerRef = useRef<HTMLDivElement | null>(null);

  // Smooth mouse parallax (desktop) + DeviceOrientation gyroscope parallax (mobile)
  useEffect(() => {
    if (pattern === "clean-matte") return;

    const resetTransforms = () => {
      if (farLayerRef.current) farLayerRef.current.style.transform = "translate3d(0, 0, 0)";
      if (midLayerRef.current) midLayerRef.current.style.transform = "translate3d(0, 0, 0)";
      if (nearLayerRef.current) nearLayerRef.current.style.transform = "translate3d(0, 0, 0)";
      if (singleLayerRef.current) singleLayerRef.current.style.transform = "translate3d(0, 0, 0)";
    };

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!parallaxEnabled || prefersReduced) {
      resetTransforms();
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let hasGyroData = false;
    let baseGamma: number | null = null;
    let baseBeta: number | null = null;
    let rafId = 0;

    const clamp = (val: number, min: number, max: number) =>
      val < min ? min : val > max ? max : val;

    const handlePointerMove = (e: PointerEvent) => {
      // Desktop mouse drives parallax; on mobile, live gyro takes precedence
      if (e.pointerType === "touch" && hasGyroData) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetX = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      targetY = clamp((e.clientY / h - 0.5) * 2, -1, 1);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (hasGyroData || e.touches.length === 0) return;
      const touch = e.touches[0];
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetX = clamp((touch.clientX / w - 0.5) * 2, -1, 1);
      targetY = clamp((touch.clientY / h - 0.5) * 2, -1, 1);
    };

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma !== "number" || typeof e.beta !== "number") return;
      if (Number.isNaN(e.gamma) || Number.isNaN(e.beta)) return;

      if (!hasGyroData) {
        hasGyroData = true;
        markGyroActive();
      }

      // Calibrate to user's natural holding posture on first reading,
      // then gently drift calibration so re-posturing stays comfortable.
      if (baseGamma === null || baseBeta === null) {
        baseGamma = e.gamma;
        baseBeta = e.beta;
      } else {
        baseGamma += (e.gamma - baseGamma) * 0.004;
        baseBeta += (e.beta - baseBeta) * 0.004;
      }

      const rawDx = e.gamma - baseGamma;
      const rawDy = e.beta - baseBeta;

      // Account for screen orientation angle (portrait vs landscape)
      const angle =
        typeof window.screen?.orientation?.angle === "number"
          ? window.screen.orientation.angle
          : 0;

      let tiltX = rawDx;
      let tiltY = rawDy;
      if (angle === 90) {
        tiltX = rawDy;
        tiltY = -rawDx;
      } else if (angle === -90 || angle === 270) {
        tiltX = -rawDy;
        tiltY = rawDx;
      } else if (angle === 180) {
        tiltX = -rawDx;
        tiltY = -rawDy;
      }

      // ±24 degrees tilt maps to full [-1, 1] parallax sweep
      targetX = clamp(tiltX / 24, -1, 1);
      targetY = clamp(tiltY / 24, -1, 1);
    };

    const handleOrientationReset = () => {
      baseGamma = null;
      baseBeta = null;
    };

    let gyroAttached = false;
    const attachGyro = () => {
      if (gyroAttached) return;
      if (typeof window.DeviceOrientationEvent === "undefined") return;
      window.addEventListener("deviceorientation", handleDeviceOrientation, {
        passive: true,
      });
      gyroAttached = true;
    };

    const unsubscribeGyro = subscribeGyroStatus((status) => {
      if (status === "ready" || status === "active") {
        attachGyro();
      }
    });

    const animate = () => {
      // Silky, subtle damping
      currentX += (targetX - currentX) * 0.065;
      currentY += (targetY - currentY) * 0.065;

      if (pattern === "endfield-topo") {
        // Gentle multi-depth parallax for calm terrain relief
        if (farLayerRef.current) {
          const x = (-currentX * 10).toFixed(2);
          const y = (-currentY * 8).toFixed(2);
          farLayerRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
        if (midLayerRef.current) {
          const x = (-currentX * 22).toFixed(2);
          const y = (-currentY * 16).toFixed(2);
          midLayerRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
        if (nearLayerRef.current) {
          const x = (-currentX * 36).toFixed(2);
          const y = (-currentY * 26).toFixed(2);
          nearLayerRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
      } else if (singleLayerRef.current) {
        const x = (-currentX * 14).toFixed(2);
        const y = (-currentY * 10).toFixed(2);
        singleLayerRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("orientationchange", handleOrientationReset);
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      unsubscribeGyro();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("orientationchange", handleOrientationReset);
      if (gyroAttached) {
        window.removeEventListener("deviceorientation", handleDeviceOrientation);
      }
    };
  }, [pattern, parallaxEnabled]);

  if (pattern === "clean-matte") {
    return null;
  }

  const baseOpacity =
    intensity === "low" ? 0.36 : intensity === "high" ? 0.82 : 0.56;

  if (pattern === "classic-grid") {
    return (
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          ref={singleLayerRef}
          className="absolute -inset-[40px]"
          style={{
            willChange: "transform",
            backgroundImage: `
              radial-gradient(circle, var(--grid-dot) 1px, transparent 1px),
              linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
              linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px)
            `,
            backgroundSize: "96px 96px, 24px 24px, 24px 24px",
            backgroundPosition: "-1px -1px, -1px -1px, -1px -1px",
          }}
        />
      </div>
    );
  }

  if (pattern === "endfield-topo") {
    const topo = getTopoStrata();

    return (
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
        style={{ opacity: baseOpacity }}
      >
        {/* DEPTH LAYER 0 (FAR): Soft sub-grid + deep valley contours */}
        <div
          ref={farLayerRef}
          className="absolute -inset-[56px]"
          style={{ willChange: "transform" }}
        >
          <svg
            className="w-full h-full"
            viewBox={`0 0 ${TOPO_WIDTH} ${TOPO_HEIGHT}`}
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={topo.farBase}
              stroke="var(--ink-primary)"
              strokeOpacity="0.09"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* DEPTH LAYER 1 (MID): Mid-elevation contours + quiet accent contour */}
        <div
          ref={midLayerRef}
          className="absolute -inset-[56px]"
          style={{ willChange: "transform" }}
        >
          <svg
            className="w-full h-full"
            viewBox={`0 0 ${TOPO_WIDTH} ${TOPO_HEIGHT}`}
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={topo.midBase}
              stroke="var(--ink-primary)"
              strokeOpacity="0.14"
              strokeWidth="0.95"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={topo.midHazard}
              stroke="var(--accent-hazard)"
              strokeOpacity="0.28"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* DEPTH LAYER 2 (NEAR): Peak contours + whisper accent highlights */}
        <div
          ref={nearLayerRef}
          className="absolute -inset-[56px]"
          style={{ willChange: "transform" }}
        >
          <svg
            className="w-full h-full"
            viewBox={`0 0 ${TOPO_WIDTH} ${TOPO_HEIGHT}`}
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={topo.nearBase}
              stroke="var(--ink-primary)"
              strokeOpacity="0.2"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={topo.nearAcid}
              stroke="var(--accent-acid)"
              strokeOpacity="0.22"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
            <path
              d={topo.nearSignal}
              stroke="var(--accent-signal)"
              strokeOpacity="0.24"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (pattern === "marathon-isometric") {
    return (
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
        style={{ opacity: baseOpacity }}
      >
        <div
          ref={singleLayerRef}
          className="absolute -inset-[40px]"
          style={{ willChange: "transform" }}
        >
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="marathon-iso"
                width="64"
                height="110.85"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 32 0 L 64 18.475 L 64 55.425 L 32 73.9 L 0 55.425 L 0 18.475 Z"
                  fill="none"
                  stroke="var(--hairline-default)"
                  strokeWidth="0.75"
                />
                <path
                  d="M 32 73.9 L 32 110.85 M 0 55.425 L 64 18.475 M 64 55.425 L 0 18.475"
                  fill="none"
                  stroke="var(--hairline-subtle)"
                  strokeWidth="0.65"
                />
                <circle
                  cx="32"
                  cy="36.95"
                  r="1.35"
                  fill="var(--accent-acid)"
                  fillOpacity="0.45"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#marathon-iso)" />
          </svg>
        </div>
      </div>
    );
  }

  if (pattern === "radar-polar") {
    return (
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
        style={{ opacity: baseOpacity }}
      >
        <div
          ref={singleLayerRef}
          className="absolute -inset-[40px]"
          style={{ willChange: "transform" }}
        >
          <svg
            className="w-full h-full"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Concentric Range Rings */}
            <g stroke="var(--hairline-default)" strokeWidth="0.9">
              <circle cx="720" cy="450" r="120" />
              <circle cx="720" cy="450" r="240" strokeDasharray="4 8" />
              <circle cx="720" cy="450" r="360" />
              <circle
                cx="720"
                cy="450"
                r="480"
                stroke="var(--accent-hazard)"
                strokeOpacity="0.18"
                strokeDasharray="10 8"
              />
              <circle cx="720" cy="450" r="620" />
              <circle cx="720" cy="450" r="760" strokeDasharray="2 10" />
            </g>

            {/* Azimuth Guides */}
            <g stroke="var(--hairline-subtle)" strokeWidth="0.85">
              <line x1="720" y1="0" x2="720" y2="900" />
              <line x1="0" y1="450" x2="1440" y2="450" />
              <line x1="270" y1="0" x2="1170" y2="900" />
              <line x1="1170" y1="0" x2="270" y2="900" />
            </g>
          </svg>
        </div>
      </div>
    );
  }

  // circuit-traces
  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
      style={{ opacity: baseOpacity }}
    >
      <div
        ref={singleLayerRef}
        className="absolute -inset-[40px]"
        style={{ willChange: "transform" }}
      >
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id="tactical-circuit"
              width="160"
              height="160"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 0 32 L 42 32 L 58 48 L 112 48 M 160 32 L 136 32 L 120 48"
                fill="none"
                stroke="var(--hairline-default)"
                strokeWidth="0.9"
              />
              <path
                d="M 24 0 L 24 68 L 48 92 L 48 160"
                fill="none"
                stroke="var(--hairline-subtle)"
                strokeWidth="0.9"
              />
              <path
                d="M 88 160 L 88 118 L 116 90 L 160 90"
                fill="none"
                stroke="var(--accent-hazard)"
                strokeOpacity="0.18"
                strokeWidth="0.9"
              />
              <path
                d="M 0 124 L 30 124 L 46 140 L 132 140 L 148 124 L 160 124"
                fill="none"
                stroke="var(--hairline-default)"
                strokeWidth="0.8"
              />
              <circle
                cx="112"
                cy="48"
                r="2"
                fill="var(--accent-acid)"
                fillOpacity="0.28"
              />
              <circle
                cx="24"
                cy="68"
                r="2.2"
                fill="none"
                stroke="var(--accent-signal)"
                strokeOpacity="0.3"
                strokeWidth="0.9"
              />
              <circle
                cx="88"
                cy="118"
                r="1.8"
                fill="var(--accent-hazard)"
                fillOpacity="0.32"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#tactical-circuit)" />
        </svg>
      </div>
    </div>
  );
};
