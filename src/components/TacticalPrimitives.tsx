import React, { useEffect, useRef, useState } from "react";

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/:-";

interface ScrambleLabelProps {
  text: string;
  className?: string;
}

/**
 * Lightweight uppercase text-decode hover micro-interaction.
 * Respects prefers-reduced-motion automatically.
 */
export const ScrambleLabel: React.FC<ScrambleLabelProps> = ({ text, className }) => {
  const [display, setDisplay] = useState(text);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    setDisplay(text);
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [text]);

  const triggerScramble = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }

    let step = 0;
    const totalSteps = Math.max(text.length * 1.4, 10);

    const tick = () => {
      step += 0.85;
      const revealed = Math.floor((step / totalSteps) * text.length);
      let next = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " " || i < revealed) {
          next += ch;
        } else {
          next += SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        }
      }
      setDisplay(next);
      if (step < totalSteps) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
        frameRef.current = null;
      }
    };

    frameRef.current = requestAnimationFrame(tick);
  };

  return (
    <span onMouseEnter={triggerScramble} className={className}>
      {display}
    </span>
  );
};

/**
 * Subtle diegetic Swiss-grid corner registration crosshairs (+).
 */
export const CornerCrosshairs: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
    <span className="absolute -top-[7px] -left-[5px] font-mono text-[10px] leading-none text-[#F5F5F2]/35">
      +
    </span>
    <span className="absolute -top-[7px] -right-[5px] font-mono text-[10px] leading-none text-[#F5F5F2]/35">
      +
    </span>
    <span className="absolute -bottom-[7px] -left-[5px] font-mono text-[10px] leading-none text-[#F5F5F2]/35">
      +
    </span>
    <span className="absolute -bottom-[7px] -right-[5px] font-mono text-[10px] leading-none text-[#F5F5F2]/35">
      +
    </span>
  </div>
);

/**
 * Mechanical stepped/segmented tactical loader (replaces generic spinners).
 */
export const SteppedLoader: React.FC<{ label?: string; compact?: boolean }> = ({
  label,
  compact = false,
}) => (
  <span className="inline-flex items-center gap-2 font-tech text-[0.7rem] text-[#CCFF00]">
    <span className="inline-flex items-center gap-[3px]" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((idx) => (
        <span
          key={idx}
          className="stepped-bar-seg"
          style={{
            height: compact ? "9px" : "12px",
            animationDelay: `${idx * 110}ms`,
          }}
        />
      ))}
    </span>
    {label && <span>{label}</span>}
  </span>
);

/**
 * Thin Swiss coordinate ruler strip with technical tick marks.
 */
export const CoordinateRuler: React.FC<{ codeLeft?: string; codeRight?: string }> = ({
  codeLeft = "X:000",
  codeRight = "Y:1440",
}) => (
  <div
    className="flex items-center justify-between gap-3 py-1 border-b border-[rgba(245,245,242,0.08)] select-none"
    aria-hidden="true"
  >
    <span className="font-tech text-[0.62rem] text-[#7C8494]">{codeLeft}</span>
    <div className="flex-1 flex items-center justify-between overflow-hidden h-2 opacity-40">
      {Array.from({ length: 24 }).map((_, i) => (
        <span
          key={i}
          className={`w-px bg-[#F5F5F2] ${i % 6 === 0 ? "h-2 bg-[#F5E027]" : "h-1"}`}
        />
      ))}
    </div>
    <span className="font-tech text-[0.62rem] text-[#7C8494]">{codeRight}</span>
  </div>
);
