import type {
  BackgroundPatternId,
  FontProfileId,
  ThemeConfig,
  ThemePreset,
} from "./types";

export const THEME_STORAGE_KEY = "biet_tactical_theme_v2";

export interface BackgroundPatternOption {
  id: BackgroundPatternId;
  code: string;
  name: string;
  description: string;
}

export interface FontProfileOption {
  id: FontProfileId;
  code: string;
  name: string;
  description: string;
  scifi: string;
  display: string;
  body: string;
  mono: string;
  sample: string;
}

export const FONT_PROFILES: FontProfileOption[] = [
  {
    id: "endfield-neo",
    code: "01",
    name: "Sleek Modern",
    description: "Plus Jakarta Sans + JetBrains Mono",
    scifi: "'Plus Jakarta Sans', 'DM Sans', sans-serif",
    display: "'Plus Jakarta Sans', 'DM Sans', sans-serif",
    body: "'Plus Jakarta Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
    sample: "Campus 2026",
  },
  {
    id: "marathon-swiss",
    code: "02",
    name: "Editorial Swiss",
    description: "Archivo + DM Sans + IBM Plex Mono",
    scifi: "'Archivo', 'DM Sans', sans-serif",
    display: "'Archivo', sans-serif",
    body: "'DM Sans', sans-serif",
    mono: "'IBM Plex Mono', monospace",
    sample: "Grid System",
  },
  {
    id: "cyber-vector",
    code: "03",
    name: "Technical Neo",
    description: "Oxanium + Rajdhani + IBM Plex Sans",
    scifi: "'Oxanium', 'Rajdhani', sans-serif",
    display: "'Rajdhani', 'Oxanium', sans-serif",
    body: "'IBM Plex Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
    sample: "Sector A-U",
  },
  {
    id: "terminal-mono",
    code: "04",
    name: "Clean Mono",
    description: "Unified monospace precision layout",
    scifi: "'IBM Plex Mono', monospace",
    display: "'IBM Plex Mono', monospace",
    body: "'IBM Plex Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
    sample: "IST 09:00",
  },
];

export const BACKGROUND_PATTERNS: BackgroundPatternOption[] = [
  {
    id: "endfield-topo",
    code: "01",
    name: "Topography",
    description: "Layered elevation contours with gentle depth shift",
  },
  {
    id: "classic-grid",
    code: "02",
    name: "Subtle Grid",
    description: "Soft architectural grid with fine accent intersections",
  },
  {
    id: "marathon-isometric",
    code: "03",
    name: "Isometric Mesh",
    description: "Quiet 60° geometric wireframe lattice",
  },
  {
    id: "radar-polar",
    code: "04",
    name: "Orbital Rings",
    description: "Delicate concentric rings and soft radial guides",
  },
  {
    id: "circuit-traces",
    code: "05",
    name: "Fine Traces",
    description: "Minimal architectural schematic pathways",
  },
  {
    id: "clean-matte",
    code: "06",
    name: "Clean Matte",
    description: "Pure distraction-free matte canvas",
  },
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "endfield-volt",
    name: "Obsidian Gold",
    tag: "Default",
    mode: "dark",
    surfaceBase: "#0D0F13",
    surfacePanel: "#14171D",
    surfaceElevated: "#1C2028",
    surfaceInset: "#0B0D11",
    surfaceRail: "#101218",
    accentPrimary: "#EED44A",
    accentSecondary: "#A8E05F",
    accentSignal: "#52D1E6",
  },
  {
    id: "aether-cyan",
    name: "Arctic Slate",
    tag: "Cool",
    mode: "dark",
    surfaceBase: "#0A0E14",
    surfacePanel: "#111722",
    surfaceElevated: "#182130",
    surfaceInset: "#080B10",
    surfaceRail: "#0D121B",
    accentPrimary: "#52D1E6",
    accentSecondary: "#6EE7B7",
    accentSignal: "#93C5FD",
  },
  {
    id: "marathon-acid",
    name: "Sage Graphite",
    tag: "Crisp",
    mode: "dark",
    surfaceBase: "#0C0F0E",
    surfacePanel: "#131816",
    surfaceElevated: "#1B221F",
    surfaceInset: "#090B0A",
    surfaceRail: "#101412",
    accentPrimary: "#A8E05F",
    accentSecondary: "#52D1E6",
    accentSignal: "#F2C94C",
  },
  {
    id: "orbital-amber",
    name: "Warm Carbon",
    tag: "Amber",
    mode: "dark",
    surfaceBase: "#110F0D",
    surfacePanel: "#191613",
    surfaceElevated: "#231F1B",
    surfaceInset: "#0C0A09",
    surfaceRail: "#14120F",
    accentPrimary: "#F08C4B",
    accentSecondary: "#EED44A",
    accentSignal: "#67D5E8",
  },
  {
    id: "valkyrie-crimson",
    name: "Rose Charcoal",
    tag: "Warm",
    mode: "dark",
    surfaceBase: "#110D0F",
    surfacePanel: "#191417",
    surfaceElevated: "#241C20",
    surfaceInset: "#0B080A",
    surfaceRail: "#141012",
    accentPrimary: "#F06A7E",
    accentSecondary: "#F2C063",
    accentSignal: "#74C7EC",
  },
  {
    id: "phantom-violet",
    name: "Dusk Iris",
    tag: "Soft",
    mode: "dark",
    surfaceBase: "#0E0D14",
    surfacePanel: "#151420",
    surfaceElevated: "#1E1C2C",
    surfaceInset: "#0A090F",
    surfaceRail: "#11101A",
    accentPrimary: "#B18CFF",
    accentSecondary: "#67D5E8",
    accentSignal: "#A8E05F",
  },
  {
    id: "light-industrial",
    name: "Soft Alabaster",
    tag: "Light",
    mode: "light",
    surfaceBase: "#F4F4F1",
    surfacePanel: "#FFFFFF",
    surfaceElevated: "#F8F8F5",
    surfaceInset: "#EFEFEB",
    surfaceRail: "#F9F9F6",
    accentPrimary: "#2563EB",
    accentSecondary: "#0D9488",
    accentSignal: "#0284C7",
  },
];

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  presetId: THEME_PRESETS[0].id,
  mode: THEME_PRESETS[0].mode,
  surfaceBase: THEME_PRESETS[0].surfaceBase,
  surfacePanel: THEME_PRESETS[0].surfacePanel,
  surfaceElevated: THEME_PRESETS[0].surfaceElevated,
  surfaceInset: THEME_PRESETS[0].surfaceInset,
  surfaceRail: THEME_PRESETS[0].surfaceRail,
  accentPrimary: THEME_PRESETS[0].accentPrimary,
  accentSecondary: THEME_PRESETS[0].accentSecondary,
  accentSignal: THEME_PRESETS[0].accentSignal,
  customCursor: true,
  glitchEffects: false,
  backgroundPattern: "endfield-topo",
  backgroundIntensity: "low",
  fontProfile: "endfield-neo",
  windowOpacity: 0.9,
  parallaxEnabled: true,
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 20, g: 23, b: 29 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function toRgbaString(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamped = Math.max(0.25, Math.min(1, alpha));
  return clamped >= 0.995
    ? `rgb(${r}, ${g}, ${b})`
    : `rgba(${r}, ${g}, ${b}, ${clamped.toFixed(3)})`;
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function loadStoredTheme(): ThemeConfig {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    return {
      ...DEFAULT_THEME_CONFIG,
      ...parsed,
      windowOpacity:
        typeof parsed.windowOpacity === "number" &&
        !Number.isNaN(parsed.windowOpacity)
          ? Math.max(0.35, Math.min(1, parsed.windowOpacity))
          : DEFAULT_THEME_CONFIG.windowOpacity,
    };
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

export function applyThemeToDocument(config: ThemeConfig) {
  const root = document.documentElement;
  const isLight = config.mode === "light";

  const primaryRgb = hexToRgb(config.accentPrimary);
  const secondaryRgb = hexToRgb(config.accentSecondary);
  const signalRgb = hexToRgb(config.accentSignal);

  const primaryLuminance = getRelativeLuminance(config.accentPrimary);
  const primaryContrastInk = primaryLuminance > 0.36 ? "#0D0F13" : "#F5F7FA";
  const secondaryLuminance = getRelativeLuminance(config.accentSecondary);
  const secondaryContrastInk = secondaryLuminance > 0.36 ? "#0D0F13" : "#F5F7FA";

  const intensityMultiplier =
    config.backgroundIntensity === "low"
      ? 0.55
      : config.backgroundIntensity === "high"
        ? 1.35
        : 0.92;

  const winAlpha = Math.max(0.35, Math.min(1, config.windowOpacity ?? 0.9));
  const elevatedAlpha = Math.min(1, winAlpha + 0.04);
  const insetAlpha = Math.min(1, winAlpha + 0.04);
  const railAlpha = Math.min(1, winAlpha + 0.03);

  const fontProfile =
    FONT_PROFILES.find((f) => f.id === config.fontProfile) || FONT_PROFILES[0];

  root.classList.toggle("dark", !isLight);
  root.classList.toggle("theme-light", isLight);
  root.classList.toggle("custom-cursor-active", config.customCursor);
  root.classList.toggle("glitch-disabled", !config.glitchEffects);

  // Solid base canvas & solid fallback references
  root.style.setProperty("--surface-base", config.surfaceBase);
  root.style.setProperty("--surface-panel-solid", config.surfacePanel);
  root.style.setProperty("--surface-rail-solid", config.surfaceRail);
  root.style.setProperty("--surface-inset-solid", config.surfaceInset);

  // Opacity-aware translucent surfaces
  root.style.setProperty("--window-opacity", winAlpha.toFixed(2));
  root.style.setProperty(
    "--surface-panel",
    toRgbaString(config.surfacePanel, winAlpha)
  );
  root.style.setProperty(
    "--surface-elevated",
    toRgbaString(config.surfaceElevated, elevatedAlpha)
  );
  root.style.setProperty(
    "--surface-inset",
    toRgbaString(config.surfaceInset, insetAlpha)
  );
  root.style.setProperty(
    "--surface-rail",
    toRgbaString(config.surfaceRail, railAlpha)
  );

  // Dynamic typography profile
  root.style.setProperty("--font-scifi", fontProfile.scifi);
  root.style.setProperty("--font-display", fontProfile.display);
  root.style.setProperty("--font-body", fontProfile.body);
  root.style.setProperty("--font-mono", fontProfile.mono);

  root.style.setProperty("--accent-hazard", config.accentPrimary);
  root.style.setProperty("--accent-acid", config.accentSecondary);
  root.style.setProperty("--accent-signal", config.accentSignal);

  root.style.setProperty(
    "--accent-hazard-rgb",
    `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`
  );
  root.style.setProperty(
    "--accent-acid-rgb",
    `${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}`
  );
  root.style.setProperty(
    "--accent-signal-rgb",
    `${signalRgb.r}, ${signalRgb.g}, ${signalRgb.b}`
  );

  root.style.setProperty("--ink-on-accent", primaryContrastInk);
  root.style.setProperty("--ink-on-secondary", secondaryContrastInk);
  root.style.setProperty("--bg-pattern-opacity", String(intensityMultiplier));

  if (isLight) {
    root.style.setProperty("--ink-primary", "#111418");
    root.style.setProperty("--ink-secondary", "#47505E");
    root.style.setProperty("--ink-muted", "#6E7786");
    root.style.setProperty("--ink-inverse", "#FFFFFF");
    root.style.setProperty("--hairline-subtle", "rgba(17, 20, 24, 0.06)");
    root.style.setProperty("--hairline-default", "rgba(17, 20, 24, 0.10)");
    root.style.setProperty("--hairline-strong", "rgba(17, 20, 24, 0.18)");
    root.style.setProperty(
      "--shadow-surface",
      "0 1px 2px rgba(17, 20, 24, 0.04), 0 8px 20px -12px rgba(17, 20, 24, 0.09)"
    );
    root.style.setProperty(
      "--shadow-hover",
      "0 4px 16px -6px rgba(17, 20, 24, 0.12)"
    );
    root.style.setProperty(
      "--grid-line",
      `rgba(17, 20, 24, ${(0.032 * intensityMultiplier).toFixed(3)})`
    );
    root.style.setProperty(
      "--grid-dot",
      `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, ${Math.min(0.4, 0.18 * intensityMultiplier).toFixed(3)})`
    );
  } else {
    root.style.setProperty("--ink-primary", "#F2F4F7");
    root.style.setProperty("--ink-secondary", "#A9B1BE");
    root.style.setProperty("--ink-muted", "#737C8C");
    root.style.setProperty("--ink-inverse", "#0D0F13");
    root.style.setProperty("--hairline-subtle", "rgba(242, 244, 247, 0.06)");
    root.style.setProperty("--hairline-default", "rgba(242, 244, 247, 0.11)");
    root.style.setProperty("--hairline-strong", "rgba(242, 244, 247, 0.19)");
    root.style.setProperty(
      "--shadow-surface",
      "0 1px 2px rgba(0, 0, 0, 0.22), 0 8px 24px -12px rgba(0, 0, 0, 0.45)"
    );
    root.style.setProperty(
      "--shadow-hover",
      "0 4px 16px -6px rgba(0, 0, 0, 0.5)"
    );
    root.style.setProperty(
      "--grid-line",
      `rgba(242, 244, 247, ${(0.022 * intensityMultiplier).toFixed(3)})`
    );
    root.style.setProperty(
      "--grid-dot",
      `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, ${Math.min(0.35, 0.12 * intensityMultiplier).toFixed(3)})`
    );
  }
}
