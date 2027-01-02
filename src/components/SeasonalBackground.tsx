"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

export type SeasonPref =
  | "auto"
  | "sunny"
  | "rain"
  | "snow"
  | "leaves"
  | "blossom"
  | "aurora"
  | "golden_hour"
  | "candlelight"
  | "fireflies"
  | "nature"
  | "off";

export type ActiveSeason = Exclude<SeasonPref, "auto">;

const STORAGE_KEY = "gather-season-pref";

const DARK_THEMES = new Set<ActiveSeason>(["aurora", "candlelight", "fireflies"]);

const LEGACY_MAP: Record<string, SeasonPref> = {
  spring: "blossom",
  summer: "sunny",
  fall: "leaves",
  winter: "snow",
};

function detectSeasonFromMonth(monthIndex: number): ActiveSeason {
  if (monthIndex === 11 || monthIndex === 0 || monthIndex === 1) return "snow";
  if (monthIndex >= 2 && monthIndex <= 4) return "blossom";
  if (monthIndex >= 5 && monthIndex <= 7) return "sunny";
  return "leaves";
}

const VALID_PREFS: SeasonPref[] = [
  "auto",
  "sunny",
  "rain",
  "snow",
  "leaves",
  "blossom",
  "aurora",
  "golden_hour",
  "candlelight",
  "fireflies",
  "nature",
  "off",
];

const THEME_OPTIONS: { value: SeasonPref; labelKey: string; emoji: string }[] = [
  { value: "auto", labelKey: "season.auto", emoji: "🗓️" },
  { value: "sunny", labelKey: "theme.sunny", emoji: "☀️" },
  { value: "rain", labelKey: "theme.rain", emoji: "🌧️" },
  { value: "snow", labelKey: "theme.snow", emoji: "❄️" },
  { value: "leaves", labelKey: "theme.leaves", emoji: "🍂" },
  { value: "blossom", labelKey: "theme.blossom", emoji: "🌸" },
  { value: "aurora", labelKey: "theme.aurora", emoji: "🌌" },
  { value: "golden_hour", labelKey: "theme.golden_hour", emoji: "🌇" },
  { value: "candlelight", labelKey: "theme.candlelight", emoji: "🕯️" },
  { value: "fireflies", labelKey: "theme.fireflies", emoji: "✨" },
  { value: "nature", labelKey: "theme.nature", emoji: "🌿" },
  { value: "off", labelKey: "season.off", emoji: "⏸️" },
];

type SeasonalContextValue = {
  pref: SeasonPref;
  activeSeason: ActiveSeason;
  isDarkTheme: boolean;
  setPref: (next: SeasonPref) => void;
};

const SeasonalContext = createContext<SeasonalContextValue>({
  pref: "auto",
  activeSeason: "snow",
  isDarkTheme: false,
  setPref: () => {},
});

export function useSeason() {
  return useContext(SeasonalContext);
}

// Deterministic particle arrays (zero hydration mismatch, GPU-only transform/opacity)
const SNOWFLAKES = [
  { left: "6%", size: 8, duration: "19s", delay: "-2s", drift: "18px", opacity: 0.88 },
  { left: "14%", size: 6, duration: "24s", delay: "-11s", drift: "-14px", opacity: 0.72 },
  { left: "23%", size: 9, duration: "21s", delay: "-5s", drift: "22px", opacity: 0.85 },
  { left: "32%", size: 5.5, duration: "26s", delay: "-15s", drift: "-12px", opacity: 0.68 },
  { left: "41%", size: 7.5, duration: "22s", delay: "-8s", drift: "16px", opacity: 0.78 },
  { left: "51%", size: 6, duration: "25s", delay: "-19s", drift: "-18px", opacity: 0.72 },
  { left: "60%", size: 8.5, duration: "20s", delay: "-3s", drift: "14px", opacity: 0.86 },
  { left: "68%", size: 5.5, duration: "27s", delay: "-13s", drift: "-16px", opacity: 0.66 },
  { left: "76%", size: 8, duration: "23s", delay: "-7s", drift: "20px", opacity: 0.84 },
  { left: "84%", size: 7, duration: "21s", delay: "-16s", drift: "-14px", opacity: 0.76 },
  { left: "92%", size: 8.5, duration: "25s", delay: "-10s", drift: "12px", opacity: 0.8 },
  { left: "18%", size: 5.5, duration: "29s", delay: "-21s", drift: "16px", opacity: 0.65 },
  { left: "47%", size: 7, duration: "28s", delay: "-14s", drift: "-20px", opacity: 0.75 },
  { left: "72%", size: 5.5, duration: "30s", delay: "-24s", drift: "14px", opacity: 0.65 },
];

const RAINDROPS = [
  { left: "4%", height: 34, duration: "1.35s", delay: "-0.2s", opacity: 0.72 },
  { left: "10%", height: 26, duration: "1.65s", delay: "-1.1s", opacity: 0.58 },
  { left: "16%", height: 40, duration: "1.25s", delay: "-0.6s", opacity: 0.68 },
  { left: "22%", height: 28, duration: "1.8s", delay: "-1.4s", opacity: 0.55 },
  { left: "28%", height: 36, duration: "1.45s", delay: "-0.8s", opacity: 0.66 },
  { left: "34%", height: 26, duration: "1.7s", delay: "-1.7s", opacity: 0.54 },
  { left: "40%", height: 42, duration: "1.2s", delay: "-0.3s", opacity: 0.74 },
  { left: "46%", height: 30, duration: "1.55s", delay: "-1.2s", opacity: 0.6 },
  { left: "52%", height: 38, duration: "1.4s", delay: "-0.9s", opacity: 0.68 },
  { left: "58%", height: 26, duration: "1.85s", delay: "-1.5s", opacity: 0.52 },
  { left: "64%", height: 40, duration: "1.3s", delay: "-0.5s", opacity: 0.7 },
  { left: "70%", height: 30, duration: "1.6s", delay: "-1.3s", opacity: 0.58 },
  { left: "76%", height: 36, duration: "1.5s", delay: "-0.7s", opacity: 0.64 },
  { left: "82%", height: 28, duration: "1.9s", delay: "-1.9s", opacity: 0.52 },
  { left: "88%", height: 34, duration: "1.42s", delay: "-0.4s", opacity: 0.66 },
  { left: "94%", height: 26, duration: "1.75s", delay: "-1.8s", opacity: 0.54 },
  { left: "13%", height: 32, duration: "1.6s", delay: "-0.9s", opacity: 0.6 },
  { left: "37%", height: 30, duration: "1.5s", delay: "-1.1s", opacity: 0.56 },
  { left: "61%", height: 34, duration: "1.48s", delay: "-0.6s", opacity: 0.62 },
  { left: "85%", height: 30, duration: "1.62s", delay: "-1.3s", opacity: 0.58 },
];

const SUN_MOTES = [
  { left: "16%", top: "24%", size: 5, duration: "9s", delay: "-1s" },
  { left: "28%", top: "58%", size: 4, duration: "11s", delay: "-5s" },
  { left: "44%", top: "32%", size: 6, duration: "10s", delay: "-3s" },
  { left: "58%", top: "64%", size: 4.5, duration: "12s", delay: "-7s" },
  { left: "70%", top: "26%", size: 5.5, duration: "8.5s", delay: "-2s" },
  { left: "82%", top: "48%", size: 4, duration: "11.5s", delay: "-6s" },
  { left: "36%", top: "76%", size: 5, duration: "10.5s", delay: "-4s" },
  { left: "64%", top: "42%", size: 3.5, duration: "13s", delay: "-8s" },
];

const PETALS = [
  { left: "6%", width: 13, height: 9, duration: "17s", delay: "-3s", drift: "65px", color: "rgba(244, 114, 182, 0.72)" },
  { left: "15%", width: 11, height: 8, duration: "21s", delay: "-12s", drift: "80px", color: "rgba(251, 207, 232, 0.9)" },
  { left: "25%", width: 14, height: 9, duration: "19s", delay: "-6s", drift: "70px", color: "rgba(249, 168, 212, 0.85)" },
  { left: "36%", width: 12, height: 8, duration: "23s", delay: "-18s", drift: "90px", color: "rgba(255, 255, 255, 0.9)" },
  { left: "48%", width: 13, height: 9, duration: "18s", delay: "-9s", drift: "60px", color: "rgba(244, 114, 182, 0.68)" },
  { left: "58%", width: 11, height: 8, duration: "22s", delay: "-15s", drift: "75px", color: "rgba(251, 207, 232, 0.88)" },
  { left: "69%", width: 14, height: 9, duration: "20s", delay: "-4s", drift: "55px", color: "rgba(249, 168, 212, 0.82)" },
  { left: "80%", width: 12, height: 8, duration: "24s", delay: "-20s", drift: "45px", color: "rgba(255, 255, 255, 0.88)" },
  { left: "90%", width: 13, height: 9, duration: "21s", delay: "-10s", drift: "-50px", color: "rgba(244, 114, 182, 0.65)" },
  { left: "12%", width: 11, height: 8, duration: "25s", delay: "-22s", drift: "85px", color: "rgba(251, 207, 232, 0.82)" },
  { left: "42%", width: 12, height: 8, duration: "22s", delay: "-7s", drift: "-60px", color: "rgba(249, 168, 212, 0.78)" },
  { left: "74%", width: 12, height: 8, duration: "24s", delay: "-14s", drift: "68px", color: "rgba(254, 215, 170, 0.76)" },
];

const LEAVES = [
  { left: "6%", size: 20, duration: "18s", delay: "-2s", drift: "55px", color: "#d97706", opacity: 0.78 },
  { left: "16%", size: 17, duration: "22s", delay: "-11s", drift: "-45px", color: "#c2410c", opacity: 0.72 },
  { left: "26%", size: 19, duration: "20s", delay: "-7s", drift: "50px", color: "#b45309", opacity: 0.74 },
  { left: "38%", size: 22, duration: "23s", delay: "-17s", drift: "-40px", color: "#ea580c", opacity: 0.68 },
  { left: "50%", size: 18, duration: "19s", delay: "-5s", drift: "60px", color: "#a16207", opacity: 0.72 },
  { left: "62%", size: 20, duration: "24s", delay: "-14s", drift: "-52px", color: "#c2410c", opacity: 0.7 },
  { left: "74%", size: 19, duration: "21s", delay: "-9s", drift: "42px", color: "#d97706", opacity: 0.76 },
  { left: "86%", size: 21, duration: "25s", delay: "-20s", drift: "-46px", color: "#b45309", opacity: 0.7 },
  { left: "32%", size: 16, duration: "26s", delay: "-23s", drift: "45px", color: "#9a3412", opacity: 0.62 },
  { left: "68%", size: 18, duration: "24s", delay: "-18s", drift: "-35px", color: "#ca8a04", opacity: 0.68 },
  { left: "92%", size: 17, duration: "22s", delay: "-6s", drift: "-55px", color: "#ea580c", opacity: 0.65 },
];

const NATURE_MOTES = [
  { left: "12%", top: "28%", size: 7, duration: "10s", delay: "-1s" },
  { left: "24%", top: "64%", size: 6, duration: "12s", delay: "-5s" },
  { left: "38%", top: "36%", size: 8, duration: "11s", delay: "-3s" },
  { left: "52%", top: "70%", size: 6, duration: "13s", delay: "-7s" },
  { left: "66%", top: "24%", size: 7, duration: "9.5s", delay: "-2s" },
  { left: "78%", top: "54%", size: 6, duration: "12.5s", delay: "-6s" },
  { left: "88%", top: "34%", size: 7, duration: "11.5s", delay: "-4s" },
  { left: "44%", top: "82%", size: 5.5, duration: "14s", delay: "-8s" },
];

const FIREFLIES = [
  { left: "9%", top: "72%", size: 5, duration: "7s", delay: "-1s" },
  { left: "18%", top: "38%", size: 4, duration: "9s", delay: "-4s" },
  { left: "27%", top: "64%", size: 6, duration: "8s", delay: "-2.5s" },
  { left: "37%", top: "24%", size: 4.5, duration: "10s", delay: "-6s" },
  { left: "48%", top: "58%", size: 5, duration: "7.5s", delay: "-3s" },
  { left: "59%", top: "32%", size: 4, duration: "9.5s", delay: "-5.5s" },
  { left: "68%", top: "74%", size: 5.5, duration: "8.2s", delay: "-1.8s" },
  { left: "77%", top: "46%", size: 4.5, duration: "10.5s", delay: "-7s" },
  { left: "86%", top: "66%", size: 5, duration: "7.8s", delay: "-3.6s" },
  { left: "92%", top: "28%", size: 4, duration: "9.2s", delay: "-4.8s" },
  { left: "22%", top: "82%", size: 4.5, duration: "11s", delay: "-8s" },
  { left: "63%", top: "18%", size: 4, duration: "8.8s", delay: "-2s" },
];

export function SeasonalProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPrefState] = useState<SeasonPref>("auto");
  const [autoSeason, setAutoSeason] = useState<ActiveSeason>(() =>
    detectSeasonFromMonth(new Date().getMonth())
  );

  useEffect(() => {
    setAutoSeason(detectSeasonFromMonth(new Date().getMonth()));
    try {
      const savedRaw = window.localStorage.getItem(STORAGE_KEY);
      const mapped = savedRaw ? LEGACY_MAP[savedRaw] || savedRaw : null;
      if (mapped && VALID_PREFS.includes(mapped as SeasonPref)) {
        setPrefState(mapped as SeasonPref);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const activeSeason: ActiveSeason = pref === "auto" ? autoSeason : pref;
  const isDarkTheme = DARK_THEMES.has(activeSeason);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.gatherTheme = activeSeason;
      document.documentElement.dataset.gatherDark = isDarkTheme ? "true" : "false";
    }
  }, [activeSeason, isDarkTheme]);

  function setPref(next: SeasonPref) {
    setPrefState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }

  return (
    <SeasonalContext.Provider value={{ pref, activeSeason, isDarkTheme, setPref }}>
      <SeasonalBackgroundLayer season={activeSeason} />
      {children}
    </SeasonalContext.Provider>
  );
}

function getMeshPalette(season: ActiveSeason) {
  switch (season) {
    case "sunny":
      return {
        base: "bg-[#f0f9ff]",
        blob1: "bg-[#fde68a]/65",
        blob2: "bg-[#7dd3fc]/65",
        blob3: "bg-[#fef08a]/55",
        grain: "opacity-[0.09] mix-blend-overlay",
      };
    case "rain":
      return {
        base: "bg-[#e2e8f0]",
        blob1: "bg-[#94a3b8]/55",
        blob2: "bg-[#7dd3fc]/45",
        blob3: "bg-[#cbd5e1]/65",
        grain: "opacity-[0.11] mix-blend-overlay",
      };
    case "snow":
      return {
        base: "bg-[#f0f9ff]",
        blob1: "bg-[#bae6fd]/75",
        blob2: "bg-[#ddd6fe]/65",
        blob3: "bg-[#dbeafe]/75",
        grain: "opacity-[0.10] mix-blend-overlay",
      };
    case "leaves":
      return {
        base: "bg-[#fffbeb]",
        blob1: "bg-[#fed7aa]/70",
        blob2: "bg-[#fde68a]/60",
        blob3: "bg-[#fecaca]/55",
        grain: "opacity-[0.10] mix-blend-overlay",
      };
    case "blossom":
      return {
        base: "bg-[#fff1f5]",
        blob1: "bg-[#fbcfe8]/78", // sakura blush
        blob2: "bg-[#fda4af]/58", // pastel rose
        blob3: "bg-[#f5d0fe]/62", // soft magenta glow
        grain: "opacity-[0.09] mix-blend-overlay",
      };
    case "aurora":
      return {
        base: "bg-[#0b132b]",
        blob1: "bg-[#14b8a6]/45",
        blob2: "bg-[#7c3aed]/42",
        blob3: "bg-[#2563eb]/45",
        grain: "opacity-[0.14] mix-blend-overlay",
      };
    case "golden_hour":
      return {
        base: "bg-[#fff1f2]",
        blob1: "bg-[#fdba74]/68",
        blob2: "bg-[#f9a8d4]/62",
        blob3: "bg-[#c4b5fd]/58",
        grain: "opacity-[0.10] mix-blend-overlay",
      };
    case "candlelight":
      return {
        base: "bg-[#1c130d]",
        blob1: "bg-[#b45309]/45",
        blob2: "bg-[#78350f]/55",
        blob3: "bg-[#f59e0b]/35",
        grain: "opacity-[0.13] mix-blend-overlay",
      };
    case "fireflies":
      return {
        base: "bg-[#0b1a1b]",
        blob1: "bg-[#134e4a]/55",
        blob2: "bg-[#312e81]/48",
        blob3: "bg-[#1e3a5f]/50",
        grain: "opacity-[0.12] mix-blend-overlay",
      };
    case "nature":
      return {
        base: "bg-[#f0fdf4]",
        blob1: "bg-[#bbf7d0]/72", // pale mint
        blob2: "bg-[#86efac]/55", // fresh emerald
        blob3: "bg-[#d9f99d]/55", // soft moss
        grain: "opacity-[0.09] mix-blend-overlay",
      };
    case "off":
    default:
      return {
        base: "bg-[#f0f9ff]",
        blob1: "bg-[#e0f2fe]/65",
        blob2: "bg-[#dbeafe]/60",
        blob3: "bg-[#bae6fd]/55",
        grain: "opacity-[0.06] mix-blend-overlay",
      };
  }
}

function SeasonalBackgroundLayer({ season }: { season: ActiveSeason }) {
  const palette = getMeshPalette(season);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 -z-10 pointer-events-none overflow-hidden transition-colors duration-1000 ${palette.base}`}
    >
      {/* Animated Soft Radial Mesh Gradient Blobs */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={`gather-mesh-blob gather-mesh-blob-1 ${palette.blob1} transition-colors duration-1000`}
          style={season === "off" ? { animation: "none" } : undefined}
        />
        <div
          className={`gather-mesh-blob gather-mesh-blob-2 ${palette.blob2} transition-colors duration-1000`}
          style={season === "off" ? { animation: "none" } : undefined}
        />
        <div
          className={`gather-mesh-blob gather-mesh-blob-3 ${palette.blob3} transition-colors duration-1000`}
          style={season === "off" ? { animation: "none" } : undefined}
        />
      </div>

      {/* Aurora Ribbons */}
      {season === "aurora" && (
        <div className="gather-particles-layer absolute inset-0 overflow-hidden">
          <div className="gather-aurora-ribbon gather-aurora-ribbon-1" />
          <div className="gather-aurora-ribbon gather-aurora-ribbon-2" />
        </div>
      )}

      {/* Candlelight Breathing Bottom Glow */}
      {season === "candlelight" && (
        <div className="gather-particles-layer absolute inset-0 overflow-hidden">
          <div className="gather-candle-glow" />
        </div>
      )}

      {/* Film Grain Overlay (inline SVG feTurbulence) */}
      <svg
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full pointer-events-none ${palette.grain}`}
      >
        <filter id="gather-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#gather-film-grain)" />
      </svg>

      {/* SNOW */}
      {season === "snow" && (
        <div className="gather-particles-layer absolute inset-0">
          {SNOWFLAKES.map((f, i) => (
            <span
              key={i}
              className="gather-snowflake"
              style={
                {
                  left: f.left,
                  width: `${f.size}px`,
                  height: `${f.size}px`,
                  opacity: f.opacity,
                  animationDuration: f.duration,
                  animationDelay: f.delay,
                  "--drift": f.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* RAIN */}
      {season === "rain" && (
        <div className="gather-particles-layer absolute inset-0">
          {RAINDROPS.map((r, i) => (
            <span
              key={i}
              className="gather-raindrop"
              style={{
                left: r.left,
                height: `${r.height}px`,
                opacity: r.opacity,
                animationDuration: r.duration,
                animationDelay: r.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* SUNNY: Sun glow, sunbeams & floating light motes */}
      {season === "sunny" && (
        <div className="gather-particles-layer absolute inset-0">
          <div className="gather-sun-glow" />
          <div className="gather-sunbeam gather-sunbeam-1" />
          <div className="gather-sunbeam gather-sunbeam-2" />
          {SUN_MOTES.map((m, i) => (
            <span
              key={i}
              className="gather-sun-mote"
              style={{
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                animationDuration: m.duration,
                animationDelay: m.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* BLOSSOM */}
      {season === "blossom" && (
        <div className="gather-particles-layer absolute inset-0">
          {PETALS.map((p, i) => (
            <span
              key={i}
              className="gather-petal"
              style={
                {
                  left: p.left,
                  width: `${p.width}px`,
                  height: `${p.height}px`,
                  backgroundColor: p.color,
                  animationDuration: p.duration,
                  animationDelay: p.delay,
                  "--drift": p.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* LEAVES */}
      {season === "leaves" && (
        <div className="gather-particles-layer absolute inset-0">
          {LEAVES.map((l, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              className="gather-leaf"
              style={
                {
                  left: l.left,
                  width: `${l.size}px`,
                  height: `${l.size}px`,
                  color: l.color,
                  opacity: l.opacity,
                  animationDuration: l.duration,
                  animationDelay: l.delay,
                  "--drift": l.drift,
                } as React.CSSProperties
              }
            >
              <path
                fill="currentColor"
                d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z"
              />
            </svg>
          ))}
        </div>
      )}

      {/* GOLDEN HOUR */}
      {season === "golden_hour" && (
        <div className="gather-particles-layer absolute inset-0">
          <div className="gather-golden-glow" />
        </div>
      )}

      {/* FIREFLIES */}
      {season === "fireflies" && (
        <div className="gather-particles-layer absolute inset-0">
          {FIREFLIES.map((f, i) => (
            <span
              key={i}
              className="gather-firefly"
              style={{
                left: f.left,
                top: f.top,
                width: `${f.size}px`,
                height: `${f.size}px`,
                animationDuration: f.duration,
                animationDelay: f.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* NATURE: Fresh green floating pollen/light motes */}
      {season === "nature" && (
        <div className="gather-particles-layer absolute inset-0">
          {NATURE_MOTES.map((m, i) => (
            <span
              key={i}
              className="gather-nature-mote"
              style={{
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                animationDuration: m.duration,
                animationDelay: m.delay,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function SeasonSwitcher() {
  const { pref, activeSeason, setPref } = useSeason();
  const { t } = useLanguage();
  const activeOption =
    THEME_OPTIONS.find((o) => o.value === activeSeason) || THEME_OPTIONS[0];
  const selectedOption =
    THEME_OPTIONS.find((o) => o.value === pref) || THEME_OPTIONS[0];

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/75 border border-[#dbeafe]/80">
      <span className="text-[11px] font-semibold text-[#64748b] inline-flex items-center gap-1.5 shrink-0">
        <span>{pref === "auto" ? activeOption.emoji : selectedOption.emoji}</span>
        <span>{t("common.theme")}</span>
      </span>
      <select
        aria-label="Choose atmosphere theme"
        value={pref}
        onChange={(e) => setPref(e.target.value as SeasonPref)}
        className="text-[11px] font-semibold text-[#0f172a] bg-transparent focus:outline-none cursor-pointer text-right max-w-[140px]"
      >
        {THEME_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.value === "auto"
              ? `${t("season.auto")} (${t(activeOption.labelKey)})`
              : `${opt.emoji} ${t(opt.labelKey)}`}
          </option>
        ))}
      </select>
    </div>
  );
}
