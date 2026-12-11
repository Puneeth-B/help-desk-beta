import React from "react";

interface ScrambleLabelProps {
  text: string;
  className?: string;
}

/**
 * Clean, subtle navigation label (replaces aggressive glitchy text scrambling).
 */
export const ScrambleLabel: React.FC<ScrambleLabelProps> = ({ text, className }) => {
  return <span className={className}>{text}</span>;
};

/**
 * Kept as a quiet no-op primitive so layout wrappers stay clean and sleek
 * without visual corner clutter.
 */
export const CornerCrosshairs: React.FC<{ className?: string }> = () => null;

/**
 * Refined minimal loading equalizer indicator.
 */
export const SteppedLoader: React.FC<{ label?: string; compact?: boolean }> = ({
  label,
  compact = false,
}) => (
  <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
    <span className="inline-flex items-center gap-[3px]" aria-hidden="true">
      {[0, 1, 2, 3].map((idx) => (
        <span
          key={idx}
          className="stepped-bar-seg"
          style={{
            height: compact ? "8px" : "10px",
            animationDelay: `${idx * 120}ms`,
          }}
        />
      ))}
    </span>
    {label && <span>{label}</span>}
  </span>
);

/**
 * Subtle quiet header metadata divider.
 */
export const CoordinateRuler: React.FC<{ codeLeft?: string; codeRight?: string }> = ({
  codeLeft,
  codeRight,
}) => (
  <div className="flex items-center justify-between gap-3 py-1.5 text-[0.72rem] text-[var(--ink-muted)] select-none">
    <span className="truncate">{codeLeft}</span>
    <span className="font-mono text-[0.68rem] tabular-data shrink-0">{codeRight}</span>
  </div>
);
