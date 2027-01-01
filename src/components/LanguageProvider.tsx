"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  isValidLanguage,
  type AppLanguage,
} from "@/lib/i18n";
import { Globe } from "lucide-react";

const STORAGE_KEY = "gather-language";

type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (next: AppLanguage, userId?: string | null) => void;
  syncFromProfile: (preferred?: string | null) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue>({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  syncFromProfile: () => {},
  t: (key) => TRANSLATIONS.en[key] || key,
});

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(DEFAULT_LANGUAGE);
  const [syncedProfile, setSyncedProfile] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidLanguage(saved)) {
        setLanguageState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function applyLanguage(next: AppLanguage) {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // ignore storage errors
    }
  }

  function syncFromProfile(preferred?: string | null) {
    if (syncedProfile) return;
    if (isValidLanguage(preferred)) {
      applyLanguage(preferred);
      setSyncedProfile(true);
    }
  }

  function setLanguage(next: AppLanguage, userId?: string | null) {
    applyLanguage(next);
    setSyncedProfile(true);
    if (userId) {
      const supabase = createClient();
      void supabase
        .from("profiles")
        .update({ preferred_language: next })
        .eq("id", userId)
        .then(() => {
          // silently ignore if SQL migration hasn't been applied yet
        });
    }
  }

  function t(key: string): string {
    return TRANSLATIONS[language][key] || TRANSLATIONS.en[key] || key;
  }

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, syncFromProfile, t }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function LanguageSwitcher({
  userId,
  variant = "sidebar",
}: {
  userId?: string | null;
  variant?: "sidebar" | "pill" | "form";
}) {
  const { language, setLanguage, t } = useLanguage();

  if (variant === "form") {
    return (
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc]">
        <span className="text-xs font-semibold text-[#475569] inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-[#2563eb]" />
          <span>{t("common.language")}</span>
        </span>
        <select
          aria-label="Choose language"
          value={language}
          onChange={(e) => setLanguage(e.target.value as AppLanguage, userId)}
          className="text-xs font-semibold text-[#0f172a] bg-transparent focus:outline-none cursor-pointer"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.nativeLabel}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (variant === "pill") {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-white/90 shadow-2xs">
        <Globe className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
        <select
          aria-label="Choose language"
          value={language}
          onChange={(e) => setLanguage(e.target.value as AppLanguage, userId)}
          className="text-xs font-semibold text-[#0f172a] bg-transparent focus:outline-none cursor-pointer"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.nativeLabel}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/65 border border-[#dbeafe]/80">
      <span className="text-[11px] font-semibold text-[#64748b] inline-flex items-center gap-1.5 shrink-0">
        <Globe className="w-3.5 h-3.5 text-[#2563eb]" />
        <span>{t("common.language")}</span>
      </span>
      <select
        aria-label="Choose language"
        value={language}
        onChange={(e) => setLanguage(e.target.value as AppLanguage, userId)}
        className="text-[11px] font-semibold text-[#0f172a] bg-transparent focus:outline-none cursor-pointer text-right"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );
}
