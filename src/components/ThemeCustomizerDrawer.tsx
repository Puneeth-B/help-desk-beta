import React, { useEffect, useState } from "react";
import { Compass, RotateCcw, Sliders, X } from "lucide-react";
import type {
  BackgroundIntensity,
  BackgroundPatternId,
  ThemeConfig,
  ThemePreset,
} from "../types";
import {
  BACKGROUND_PATTERNS,
  DEFAULT_THEME_CONFIG,
  FONT_PROFILES,
  THEME_PRESETS,
} from "../theme";
import {
  type GyroStatus,
  getGyroStatus,
  requestGyroPermission,
  subscribeGyroStatus,
} from "../parallax";

interface ThemeCustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  onChangeTheme: (next: ThemeConfig) => void;
}

const OPACITY_PRESETS: { value: number; label: string }[] = [
  { value: 0.5, label: "50%" },
  { value: 0.72, label: "72%" },
  { value: 0.86, label: "86%" },
  { value: 1, label: "100%" },
];

const PatternPreviewIcon: React.FC<{ id: BackgroundPatternId }> = ({ id }) => {
  if (id === "classic-grid") {
    return (
      <svg viewBox="0 0 36 24" className="w-9 h-6 shrink-0" fill="none">
        <path
          d="M0 8H36M0 16H36M12 0V24M24 0V24"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <circle cx="12" cy="8" r="1.5" fill="var(--accent-hazard)" />
        <circle cx="24" cy="16" r="1.5" fill="var(--accent-acid)" />
      </svg>
    );
  }
  if (id === "endfield-topo") {
    return (
      <svg viewBox="0 0 36 24" className="w-9 h-6 shrink-0" fill="none">
        <path
          d="M0 6C7 2 13 8 20 3C26 -1 31 2 36 0"
          stroke="currentColor"
          strokeOpacity="0.38"
          strokeWidth="0.9"
        />
        <path
          d="M0 11C7 6 14 13 21 7C26 3 31 5 36 2"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="0.95"
        />
        <path
          d="M0 16C8 10 14 18 22 11C28 7 32 9 36 6"
          stroke="var(--accent-hazard)"
          strokeWidth="1.15"
        />
        <path
          d="M0 21C8 15 16 22 24 16C29 12 33 14 36 11"
          stroke="var(--accent-acid)"
          strokeOpacity="0.8"
          strokeWidth="1"
        />
        <path
          d="M10 24C16 20 22 23 28 19C31 17 34 18 36 16"
          stroke="var(--accent-signal)"
          strokeOpacity="0.7"
          strokeWidth="0.9"
        />
      </svg>
    );
  }
  if (id === "marathon-isometric") {
    return (
      <svg viewBox="0 0 36 24" className="w-9 h-6 shrink-0" fill="none">
        <path
          d="M18 2L32 9V19L18 23L4 19V9L18 2Z"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <path
          d="M4 9L18 15L32 9M18 15V23"
          stroke="var(--accent-acid)"
          strokeOpacity="0.75"
          strokeWidth="1"
        />
      </svg>
    );
  }
  if (id === "radar-polar") {
    return (
      <svg viewBox="0 0 36 24" className="w-9 h-6 shrink-0" fill="none">
        <circle
          cx="18"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <circle
          cx="18"
          cy="12"
          r="5"
          stroke="var(--accent-hazard)"
          strokeOpacity="0.75"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <path
          d="M18 1V23M4 12H32"
          stroke="var(--accent-signal)"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
      </svg>
    );
  }
  if (id === "circuit-traces") {
    return (
      <svg viewBox="0 0 36 24" className="w-9 h-6 shrink-0" fill="none">
        <path
          d="M0 6H10L15 11H27M0 18H13L18 13H36"
          stroke="currentColor"
          strokeOpacity="0.5"
          strokeWidth="1.1"
        />
        <rect x="26" y="9" width="4" height="4" fill="var(--accent-hazard)" />
        <circle cx="13" cy="18" r="1.5" fill="var(--accent-acid)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 24" className="w-9 h-6 shrink-0" fill="none">
      <rect
        x="4"
        y="4"
        width="28"
        height="16"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeDasharray="3 3"
      />
    </svg>
  );
};

export const ThemeCustomizerDrawer: React.FC<ThemeCustomizerDrawerProps> = ({
  open,
  onClose,
  theme,
  onChangeTheme,
}) => {
  const [gyroStatus, setGyroStatus] = useState<GyroStatus>(() =>
    getGyroStatus()
  );

  useEffect(() => {
    return subscribeGyroStatus(setGyroStatus);
  }, []);

  if (!open) return null;

  const applyPreset = (preset: ThemePreset) => {
    onChangeTheme({
      ...theme,
      presetId: preset.id,
      mode: preset.mode,
      surfaceBase: preset.surfaceBase,
      surfacePanel: preset.surfacePanel,
      surfaceElevated: preset.surfaceElevated,
      surfaceInset: preset.surfaceInset,
      surfaceRail: preset.surfaceRail,
      accentPrimary: preset.accentPrimary,
      accentSecondary: preset.accentSecondary,
      accentSignal: preset.accentSignal,
    });
  };

  const updateCustomField = <K extends keyof ThemeConfig>(
    key: K,
    value: ThemeConfig[K]
  ) => {
    const isMetaSetting =
      key === "customCursor" ||
      key === "glitchEffects" ||
      key === "backgroundPattern" ||
      key === "backgroundIntensity" ||
      key === "fontProfile" ||
      key === "windowOpacity" ||
      key === "parallaxEnabled";

    onChangeTheme({
      ...theme,
      presetId: isMetaSetting ? theme.presetId : "custom",
      [key]: value,
    });
  };

  const handleToggleParallax = async () => {
    const next = !theme.parallaxEnabled;
    updateCustomField("parallaxEnabled", next);
    if (next && gyroStatus === "needs-permission") {
      await requestGyroPermission();
    }
  };

  const handleRequestGyro = async () => {
    if (!theme.parallaxEnabled) {
      updateCustomField("parallaxEnabled", true);
    }
    await requestGyroPermission();
  };

  const switchSurfaceMode = (mode: "dark" | "light") => {
    const basePreset =
      mode === "light"
        ? THEME_PRESETS.find((p) => p.id === "light-industrial")!
        : THEME_PRESETS[0];
    onChangeTheme({
      ...theme,
      presetId: "custom",
      mode,
      surfaceBase: basePreset.surfaceBase,
      surfacePanel: basePreset.surfacePanel,
      surfaceElevated: basePreset.surfaceElevated,
      surfaceInset: basePreset.surfaceInset,
      surfaceRail: basePreset.surfaceRail,
    });
  };

  const intensities: { id: BackgroundIntensity; label: string }[] = [
    { id: "low", label: "Subtle" },
    { id: "med", label: "Balanced" },
    { id: "high", label: "Crisp" },
  ];

  const opacityPercent = Math.round((theme.windowOpacity ?? 0.86) * 100);

  const gyroBadge =
    gyroStatus === "active"
      ? "Gyro active"
      : gyroStatus === "ready"
        ? "Gyro ready"
        : gyroStatus === "needs-permission"
          ? "Tap to enable gyro"
          : gyroStatus === "denied"
            ? "Gyro blocked"
            : gyroStatus === "desktop"
              ? "Mouse parallax"
              : "Touch parallax";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Soft Backdrop Scrim */}
      <div
        className="flex-1 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sleek Frosted Appearance Drawer */}
      <aside className="relative w-full max-w-md h-full bg-[var(--surface-rail)] backdrop-blur-xl border-l border-[var(--hairline-default)] flex flex-col overflow-hidden reveal-right shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[var(--hairline-subtle)] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--ink-primary)] m-0 flex items-center gap-2">
              <Sliders size={15} className="text-[var(--accent-hazard)]" />
              <span>Appearance Studio</span>
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5 mb-0">
              Personalize surfaces, background, typography, and motion
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-[var(--hairline-default)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
            aria-label="Close appearance studio"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* 1. Surface Opacity */}
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)] mb-2">
              <span>Surface opacity</span>
              <span className="font-mono text-[var(--ink-primary)] tabular-data">
                {opacityPercent}%
              </span>
            </div>

            <div className="rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] p-3.5 space-y-3">
              <div className="flex items-center justify-between text-[0.72rem] text-[var(--ink-muted)]">
                <span>Frosted translucent</span>
                <span>Solid matte</span>
              </div>

              <input
                type="range"
                min={35}
                max={100}
                step={1}
                value={opacityPercent}
                onChange={(e) =>
                  updateCustomField(
                    "windowOpacity",
                    Number(e.target.value) / 100
                  )
                }
                aria-label="Window surface opacity percentage"
                className="tactical-range"
              />

              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[var(--surface-inset)] border border-[var(--hairline-subtle)]">
                {OPACITY_PRESETS.map((preset) => {
                  const active = Math.abs(theme.windowOpacity - preset.value) < 0.025;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        updateCustomField("windowOpacity", preset.value)
                      }
                      className={`py-1.5 rounded-md font-mono text-xs tabular-data cursor-pointer transition-colors ${
                        active
                          ? "bg-[var(--accent-hazard)] text-[var(--ink-on-accent)] font-semibold"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Typography */}
          <div className="pt-4 border-t border-[var(--hairline-subtle)]">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)] mb-2.5">
              <span>Typography</span>
              <span className="text-[var(--ink-muted)] tabular-data">
                {FONT_PROFILES.length} styles
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {FONT_PROFILES.map((fp) => {
                const isActive = theme.fontProfile === fp.id;
                return (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => updateCustomField("fontProfile", fp.id)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      isActive
                        ? "border-[var(--accent-hazard)]/60 bg-[var(--surface-elevated)]"
                        : "border-[var(--hairline-default)] bg-[var(--surface-panel)] hover:border-[var(--hairline-strong)]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-sm font-semibold text-[var(--ink-primary)] truncate"
                          style={{ fontFamily: fp.scifi }}
                        >
                          {fp.name}
                        </span>
                        <span
                          className="text-[0.7rem] text-[var(--ink-muted)] shrink-0"
                          style={{ fontFamily: fp.mono }}
                        >
                          {fp.sample}
                        </span>
                      </div>
                      <div
                        className="text-xs text-[var(--ink-muted)] truncate mt-0.5"
                        style={{ fontFamily: fp.body }}
                      >
                        {fp.description}
                      </div>
                    </div>

                    <span
                      className={`text-xs font-medium shrink-0 ${
                        isActive
                          ? "text-[var(--accent-hazard)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {isActive ? "Active" : "Select"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Background Pattern */}
          <div className="pt-4 border-t border-[var(--hairline-subtle)]">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)] mb-2.5">
              <span>Background pattern</span>
              <span className="text-[var(--ink-muted)] tabular-data">
                {BACKGROUND_PATTERNS.length} styles
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {BACKGROUND_PATTERNS.map((bg) => {
                const isActive = theme.backgroundPattern === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => updateCustomField("backgroundPattern", bg.id)}
                    className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      isActive
                        ? "border-[var(--accent-hazard)]/60 bg-[var(--surface-elevated)]"
                        : "border-[var(--hairline-default)] bg-[var(--surface-panel)] hover:border-[var(--hairline-strong)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="rounded-lg bg-[var(--surface-inset)] border border-[var(--hairline-subtle)] p-1.5 text-[var(--ink-primary)] shrink-0">
                        <PatternPreviewIcon id={bg.id} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--ink-primary)] truncate">
                          {bg.name}
                        </div>
                        <div className="text-xs text-[var(--ink-muted)] truncate">
                          {bg.description}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-medium shrink-0 ${
                        isActive
                          ? "text-[var(--accent-hazard)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {isActive ? "Active" : ""}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Pattern Visibility Intensity */}
            <div className="mt-3">
              <div className="text-xs text-[var(--ink-muted)] mb-1.5">
                Pattern visibility
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-[var(--hairline-default)] bg-[var(--surface-inset)]">
                {intensities.map((item) => {
                  const active = theme.backgroundIntensity === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        updateCustomField("backgroundIntensity", item.id)
                      }
                      className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? "bg-[var(--accent-hazard)] text-[var(--ink-on-accent)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Color Presets */}
          <div className="pt-4 border-t border-[var(--hairline-subtle)]">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)] mb-2.5">
              <span>Color presets</span>
              <span className="text-[var(--ink-muted)] tabular-data">
                {THEME_PRESETS.length} palettes
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {THEME_PRESETS.map((preset) => {
                const isSelected = theme.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      isSelected
                        ? "border-[var(--accent-hazard)]/60 bg-[var(--surface-elevated)]"
                        : "border-[var(--hairline-default)] bg-[var(--surface-panel)] hover:border-[var(--hairline-strong)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className="w-4 h-4 rounded-full border border-[var(--hairline-strong)] block"
                          style={{ backgroundColor: preset.surfaceBase }}
                        />
                        <span
                          className="w-4 h-4 rounded-full block"
                          style={{ backgroundColor: preset.accentPrimary }}
                        />
                        <span
                          className="w-3 h-3 rounded-full block"
                          style={{ backgroundColor: preset.accentSecondary }}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--ink-primary)] truncate">
                          {preset.name}
                        </div>
                        <div className="text-xs text-[var(--ink-muted)]">
                          {preset.tag} · {preset.mode === "light" ? "Light" : "Dark"}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-medium shrink-0 ${
                        isSelected
                          ? "text-[var(--accent-hazard)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {isSelected ? "Active" : "Apply"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Custom Colors */}
          <div className="pt-4 border-t border-[var(--hairline-subtle)] space-y-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Custom colors</span>
              <span className="text-[var(--ink-muted)]">Live preview</span>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-[var(--hairline-default)] bg-[var(--surface-inset)]">
              <button
                type="button"
                onClick={() => switchSurfaceMode("dark")}
                className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  theme.mode === "dark"
                    ? "bg-[var(--accent-hazard)] text-[var(--ink-on-accent)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Dark mode
              </button>
              <button
                type="button"
                onClick={() => switchSurfaceMode("light")}
                className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  theme.mode === "light"
                    ? "bg-[var(--accent-hazard)] text-[var(--ink-on-accent)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Light mode
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] p-2.5 cursor-pointer">
                <span className="block text-[0.72rem] text-[var(--ink-muted)] mb-1.5">
                  Primary accent
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={theme.accentPrimary}
                    onChange={(e) =>
                      updateCustomField("accentPrimary", e.target.value)
                    }
                    className="w-7 h-7 rounded-md bg-transparent border-0 p-0 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-[var(--ink-primary)] uppercase">
                    {theme.accentPrimary}
                  </span>
                </div>
              </label>

              <label className="block rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] p-2.5 cursor-pointer">
                <span className="block text-[0.72rem] text-[var(--ink-muted)] mb-1.5">
                  Secondary accent
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={theme.accentSecondary}
                    onChange={(e) =>
                      updateCustomField("accentSecondary", e.target.value)
                    }
                    className="w-7 h-7 rounded-md bg-transparent border-0 p-0 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-[var(--ink-primary)] uppercase">
                    {theme.accentSecondary}
                  </span>
                </div>
              </label>

              <label className="block rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] p-2.5 cursor-pointer">
                <span className="block text-[0.72rem] text-[var(--ink-muted)] mb-1.5">
                  Highlight accent
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={theme.accentSignal}
                    onChange={(e) =>
                      updateCustomField("accentSignal", e.target.value)
                    }
                    className="w-7 h-7 rounded-md bg-transparent border-0 p-0 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-[var(--ink-primary)] uppercase">
                    {theme.accentSignal}
                  </span>
                </div>
              </label>

              <label className="block rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] p-2.5 cursor-pointer">
                <span className="block text-[0.72rem] text-[var(--ink-muted)] mb-1.5">
                  Canvas base
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={theme.surfaceBase}
                    onChange={(e) =>
                      updateCustomField("surfaceBase", e.target.value)
                    }
                    className="w-7 h-7 rounded-md bg-transparent border-0 p-0 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-[var(--ink-primary)] uppercase">
                    {theme.surfaceBase}
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* 6. Motion & Pointer */}
          <div className="pt-4 border-t border-[var(--hairline-subtle)] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Motion &amp; pointer</span>
              <span className="text-[var(--ink-muted)]">{gyroBadge}</span>
            </div>

            <button
              type="button"
              onClick={() => void handleToggleParallax()}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] flex items-center justify-between cursor-pointer hover:border-[var(--hairline-strong)] transition-colors"
            >
              <div className="text-left">
                <div className="text-sm font-medium text-[var(--ink-primary)]">
                  Depth parallax &amp; gyroscope
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  Gentle terrain shift on pointer or tilt
                </div>
              </div>
              <span
                className={`text-xs font-medium ${
                  theme.parallaxEnabled
                    ? "text-[var(--accent-hazard)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                {theme.parallaxEnabled ? "On" : "Off"}
              </span>
            </button>

            {gyroStatus === "needs-permission" && (
              <button
                type="button"
                onClick={() => void handleRequestGyro()}
                className="btn-tactical btn-tactical-primary w-full py-2 px-3"
              >
                <Compass size={14} />
                <span>Enable mobile gyroscope</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                updateCustomField("customCursor", !theme.customCursor)
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] flex items-center justify-between cursor-pointer hover:border-[var(--hairline-strong)] transition-colors"
            >
              <div className="text-left">
                <div className="text-sm font-medium text-[var(--ink-primary)]">
                  Minimal halo cursor
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  Smooth soft ring cursor on desktop
                </div>
              </div>
              <span
                className={`text-xs font-medium ${
                  theme.customCursor
                    ? "text-[var(--accent-hazard)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                {theme.customCursor ? "On" : "Off"}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateCustomField("glitchEffects", !theme.glitchEffects)
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-default)] flex items-center justify-between cursor-pointer hover:border-[var(--hairline-strong)] transition-colors"
            >
              <div className="text-left">
                <div className="text-sm font-medium text-[var(--ink-primary)]">
                  Subtle ambient sweep
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  Faint light drift &amp; texture overlay
                </div>
              </div>
              <span
                className={`text-xs font-medium ${
                  theme.glitchEffects
                    ? "text-[var(--accent-hazard)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                {theme.glitchEffects ? "On" : "Off"}
              </span>
            </button>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--hairline-subtle)] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onChangeTheme(DEFAULT_THEME_CONFIG)}
            className="btn-tactical btn-tactical-ghost py-2 px-3"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-tactical btn-tactical-primary py-2 px-5"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};
