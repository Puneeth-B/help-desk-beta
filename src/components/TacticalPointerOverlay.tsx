import React, { useEffect, useRef } from "react";
import type { BackgroundIntensity, BackgroundPatternId } from "../types";
import { BackgroundPatternLayer } from "./BackgroundPatternLayer";

interface TacticalPointerOverlayProps {
  customCursorEnabled: boolean;
  glitchEnabled: boolean;
  backgroundPattern: BackgroundPatternId;
  backgroundIntensity: BackgroundIntensity;
  parallaxEnabled: boolean;
}

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], [role="radio"], [role="tab"], .bracket-card';

export const TacticalPointerOverlay: React.FC<TacticalPointerOverlayProps> = ({
  customCursorEnabled,
  glitchEnabled,
  backgroundPattern,
  backgroundIntensity,
  parallaxEnabled,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  // Smooth pointer tracking, gentle interactive halo, spotlight coords, and soft click/touch ripples
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isFinePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;
    let isHoveringInteractive = false;
    let isPressed = false;
    let isVisible = false;
    let rafId = 0;

    const spawnPulseRing = (x: number, y: number) => {
      if (prefersReduced) return;
      const ring = document.createElement("div");
      ring.className = "touch-pulse-ring";
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      document.body.appendChild(ring);
      window.setTimeout(() => {
        ring.remove();
      }, 440);
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      isVisible = e.pointerType === "mouse";

      const targetEl = e.target as HTMLElement | null;
      isHoveringInteractive = Boolean(targetEl?.closest(INTERACTIVE_SELECTOR));

      if (!prefersReduced) {
        document.documentElement.style.setProperty("--pointer-x", `${targetX}px`);
        document.documentElement.style.setProperty("--pointer-y", `${targetY}px`);
      }

      if (dotRef.current && customCursorEnabled && isFinePointer && isVisible) {
        dotRef.current.style.opacity = isHoveringInteractive ? "0.95" : "0.85";
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${isPressed ? 0.72 : 1})`;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      isPressed = true;
      targetX = e.clientX;
      targetY = e.clientY;
      spawnPulseRing(e.clientX, e.clientY);

      if (!prefersReduced) {
        document.documentElement.style.setProperty("--pointer-x", `${targetX}px`);
        document.documentElement.style.setProperty("--pointer-y", `${targetY}px`);
      }
    };

    const handlePointerUp = () => {
      isPressed = false;
    };

    const handlePointerLeave = () => {
      isVisible = false;
      if (outerRef.current) outerRef.current.style.opacity = "0";
      if (dotRef.current) dotRef.current.style.opacity = "0";
    };

    const animate = () => {
      if (customCursorEnabled && isFinePointer && !prefersReduced) {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;

        if (outerRef.current) {
          outerRef.current.style.opacity = isVisible
            ? isHoveringInteractive
              ? "0.85"
              : "0.45"
            : "0";
          const scale = isPressed ? 0.8 : isHoveringInteractive ? 1.38 : 1;
          outerRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) scale(${scale})`;
        }
      } else {
        if (outerRef.current) outerRef.current.style.opacity = "0";
        if (dotRef.current) dotRef.current.style.opacity = "0";
      }

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [customCursorEnabled]);

  return (
    <>
      {/* Editable Background Pattern Layer */}
      <BackgroundPatternLayer
        pattern={backgroundPattern}
        intensity={backgroundIntensity}
        parallaxEnabled={parallaxEnabled}
      />

      {/* Soft Reactive Pointer Spotlight */}
      <div className="tactical-spotlight" aria-hidden="true" />

      {/* Optional Ultra-Subtle Ambient Texture */}
      {glitchEnabled && (
        <>
          <div className="tactical-scanlines" aria-hidden="true" />
          <div className="glitch-sweep-bar" aria-hidden="true" />
        </>
      )}

      {/* Sleek Minimal Circular Halo Cursor (Desktop Fine Pointers Only) */}
      {customCursorEnabled && (
        <div className="hidden md:block pointer-events-none" aria-hidden="true">
          <div
            ref={outerRef}
            className="fixed top-0 left-0 z-[9999] w-6 h-6 rounded-full opacity-0 pointer-events-none border border-[var(--accent-hazard)]/75 bg-[var(--accent-hazard)]/[0.04] transition-opacity duration-200"
            style={{ willChange: "transform, opacity" }}
          />
          <div
            ref={dotRef}
            className="fixed top-0 left-0 z-[9999] w-1.5 h-1.5 rounded-full opacity-0 pointer-events-none bg-[var(--accent-hazard)]"
            style={{ willChange: "transform, opacity" }}
          />
        </div>
      )}
    </>
  );
};
