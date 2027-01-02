"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

export type SeasonPref = "auto" | "spring" | "summer" | "fall" | "winter" | "off";
export type ActiveSeason = "spring" | "summer" | "fall" | "winter" | "off";

const STORAGE_KEY = "gather-season-pref";

function detectSeasonFromMonth(monthIndex: number): Exclude<ActiveSeason, "off"> {
  if (monthIndex === 11 || monthIndex === 0 || monthIndex === 1) return "winter";
  if (monthIndex >= 2 && monthIndex <= 4) return "spring";
  if (monthIndex >= 5 && monthIndex <= 7) return "summer";
  return "fall";
}

const SEASON_OPTIONS: { value: SeasonPref; label: string; emoji: string }[] = [
  { value: "auto", label: "Auto", emoji: "🗓️" },
  { value: "spring", label: "Spring", emoji: "🌸" },
  { value: "summer", label: "Summer", emoji: "☀️" },
  { value: "fall", label: "Fall", emoji: "🍂" },
  { value: "winter", label: "Winter", emoji: "❄️" },
  { value: "off", label: "Off", emoji: "⏸️" },
];

type SeasonalContextValue = {
  pref: SeasonPref;
  activeSeason: ActiveSeason;
  setPref: (next: SeasonPref) => void;
};

const SeasonalContext = createContext<SeasonalContextValue>({
  pref: "auto",
  activeSeason: "winter",
  setPref: () => {},
});

export function useSeason() {
  return useContext(SeasonalContext);
}

// Fixed deterministic particle positions to avoid hydration mismatches & layout shifts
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

const PETALS = [
  { left: "8%", width: 9, height: 6, duration: "20s", delay: "-3s", drift: "65px", color: "rgba(251, 207, 232, 0.72)" },
  { left: "19%", width: 8, height: 5, duration: "24s", delay: "-12s", drift: "80px", color: "rgba(254, 215, 170, 0.65)" },
  { left: "31%", width: 10, height: 6, duration: "22s", delay: "-6s", drift: "70px", color: "rgba(252, 231, 243, 0.8)" },
  { left: "44%", width: 8, height: 5, duration: "26s", delay: "-18s", drift: "90px", color: "rgba(253, 186, 116, 0.48)" },
  { left: "56%", width: 9, height: 6, duration: "21s", delay: "-9s", drift: "60px", color: "rgba(249, 168, 212, 0.55)" },
  { left: "67%", width: 7, height: 5, duration: "25s", delay: "-15s", drift: "75px", color: "rgba(254, 215, 170, 0.62)" },
  { left: "78%", width: 9, height: 6, duration: "23s", delay: "-4s", drift: "55px", color: "rgba(251, 207, 232, 0.68)" },
  { left: "89%", width: 8, height: 5, duration: "27s", delay: "-20s", drift: "45px", color: "rgba(252, 231, 243, 0.75)" },
  { left: "12%", width: 7, height: 5, duration: "28s", delay: "-22s", drift: "85px", color: "rgba(251, 207, 232, 0.55)" },
  { left: "62%", width: 8, height: 5, duration: "29s", delay: "-11s", drift: "68px", color: "rgba(254, 215, 170, 0.5)" },
];

const LEAVES = [
  { left: "7%", size: 13, duration: "21s", delay: "-2s", drift: "50px", color: "#d97706", opacity: 0.42 },
  { left: "18%", size: 11, duration: "25s", delay: "-11s", drift: "-40px", color: "#c2410c", opacity: 0.36 },
  { left: "29%", size: 12, duration: "23s", delay: "-7s", drift: "45px", color: "#b45309", opacity: 0.38 },
  { left: "42%", size: 14, duration: "26s", delay: "-17s", drift: "-35px", color: "#ea580c", opacity: 0.32 },
  { left: "54%", size: 11, duration: "22s", delay: "-5s", drift: "55px", color: "#a16207", opacity: 0.36 },
  { left: "66%", size: 13, duration: "27s", delay: "-14s", drift: "-48px", color: "#c2410c", opacity: 0.34 },
  { left: "77%", size: 12, duration: "24s", delay: "-9s", drift: "38px", color: "#d97706", opacity: 0.4 },
  { left: "88%", size: 13, duration: "28s", delay: "-20s", drift: "-42px", color: "#b45309", opacity: 0.35 },
  { left: "36%", size: 10, duration: "30s", delay: "-23s", drift: "40px", color: "#9a3412", opacity: 0.28 },
  { left: "72%", size: 11, duration: "29s", delay: "-18s", drift: "-30px", color: "#ca8a04", opacity: 0.32 },
];

export function SeasonalProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPrefState] = useState<SeasonPref>("auto");
  const [autoSeason, setAutoSeason] = useState<Exclude<ActiveSeason, "off">>(() =>
    detectSeasonFromMonth(new Date().getMonth())
  );

  useEffect(() => {
    setAutoSeason(detectSeasonFromMonth(new Date().getMonth()));
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as SeasonPref | null;
      if (
        saved &&
        ["auto", "spring", "summer", "fall", "winter", "off"].includes(saved)
      ) {
        setPrefState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function setPref(next: SeasonPref) {
    setPrefState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }

  const activeSeason: ActiveSeason = pref === "auto" ? autoSeason : pref;

  return (
    <SeasonalContext.Provider value={{ pref, activeSeason, setPref }}>
      <SeasonalBackgroundLayer season={activeSeason} />
      {children}
    </SeasonalContext.Provider>
  );
}

function SeasonalBackgroundLayer({ season }: { season: ActiveSeason }) {
  const meshPalette =
    season === "spring"
      ? {
          base: "bg-[#f8fafc]",
          blob1: "bg-[#bbf7d0]/70", // soft sage
          blob2: "bg-[#fbcfe8]/70", // blossom pink
          blob3: "bg-[#bae6fd]/65", // pastel sky
        }
      : season === "summer"
        ? {
            base: "bg-[#f0f9ff]",
            blob1: "bg-[#7dd3fc]/65", // sky blue
            blob2: "bg-[#fef08a]/55", // warm sunlight
            blob3: "bg-[#bae6fd]/70", // airy cyan mist
          }
        : season === "fall"
          ? {
              base: "bg-[#fffbeb]",
              blob1: "bg-[#fed7aa]/70", // warm peach
              blob2: "bg-[#fde68a]/60", // soft cream/amber
              blob3: "bg-[#fecaca]/55", // muted terracotta blush
            }
          : season === "winter"
            ? {
                base: "bg-[#f0f9ff]",
                blob1: "bg-[#bae6fd]/75", // cool misty blue
                blob2: "bg-[#ddd6fe]/65", // soft lavender
                blob3: "bg-[#dbeafe]/75", // crisp ice blue
              }
            : {
                base: "bg-[#f0f9ff]",
                blob1: "bg-[#e0f2fe]/65",
                blob2: "bg-[#dbeafe]/60",
                blob3: "bg-[#bae6fd]/55",
              };

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 -z-10 pointer-events-none overflow-hidden transition-colors duration-1000 ${meshPalette.base}`}
    >
      {/* Animated Soft Radial Mesh Gradient Blobs */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={`gather-mesh-blob gather-mesh-blob-1 ${meshPalette.blob1} transition-colors duration-1000`}
          style={season === "off" ? { animation: "none" } : undefined}
        />
        <div
          className={`gather-mesh-blob gather-mesh-blob-2 ${meshPalette.blob2} transition-colors duration-1000`}
          style={season === "off" ? { animation: "none" } : undefined}
        />
        <div
          className={`gather-mesh-blob gather-mesh-blob-3 ${meshPalette.blob3} transition-colors duration-1000`}
          style={season === "off" ? { animation: "none" } : undefined}
        />
      </div>

      {/* Subtle Film Grain Overlay (inline SVG feTurbulence) */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-[0.04] mix-blend-multiply pointer-events-none"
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

      {/* WINTER: Sparse gentle snowflakes */}
      {season === "winter" && (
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

      {/* SPRING: Soft drifting blossom & peach petals */}
      {season === "spring" && (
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

      {/* SUMMER: Warm sunlight glow & drifting sunbeams from top-right corner */}
      {season === "summer" && (
        <div className="gather-particles-layer absolute inset-0">
          <div className="gather-sun-glow" />
          <div className="gather-sunbeam gather-sunbeam-1" />
          <div className="gather-sunbeam gather-sunbeam-2" />
        </div>
      )}

      {/* FALL: Gentle tumbling autumn leaves */}
      {season === "fall" && (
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
    </div>
  );
}

export function SeasonSwitcher() {
  const { pref, activeSeason, setPref } = useSeason();
  const { t } = useLanguage();
  const activeOption =
    SEASON_OPTIONS.find((o) => o.value === activeSeason) || SEASON_OPTIONS[0];

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/65 border border-[#dbeafe]/80">
      <span className="text-[11px] font-semibold text-[#64748b] inline-flex items-center gap-1.5 shrink-0">
        <span>{pref === "auto" ? activeOption.emoji : SEASON_OPTIONS.find((o) => o.value === pref)?.emoji}</span>
        <span>{t("common.theme")}</span>
      </span>
      <select
        aria-label="Choose seasonal background"
        value={pref}
        onChange={(e) => setPref(e.target.value as SeasonPref)}
        className="text-[11px] font-semibold text-[#0f172a] bg-transparent focus:outline-none cursor-pointer text-right"
      >
        {SEASON_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.value === "auto"
              ? `${t("season.auto")} (${t(`season.${activeSeason}`)})`
              : `${opt.emoji} ${t(`season.${opt.value}`)}`}
          </option>
        ))}
      </select>
    </div>
  );
}
