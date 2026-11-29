"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Languages } from "lucide-react";
import { isLanguage, LANGUAGE_STORAGE_KEY, localizeMessage, type Language } from "@/lib/i18n";
import type { LocalizedText } from "@/lib/store-content";

type LocaleContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (khmer: string, english: string) => string;
  translateMessage: (message: string) => string;
  setCopyOverrides: (copy: Record<string, LocalizedText>) => void;
};
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<Language>("km");
  const [copy, setCopyOverrides] = useState<Record<string, LocalizedText>>({});
  useEffect(() => {
    try { const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY); if (isLanguage(saved)) updateLanguage(saved); } catch { /* Language selection also works without browser storage. */ }
    const sync = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY || event.key === null) updateLanguage(isLanguage(event.newValue) ? event.newValue : "km");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const setLanguage = useCallback((next: Language) => {
    if (!isLanguage(next)) return;
    updateLanguage(next);
    try { localStorage.setItem(LANGUAGE_STORAGE_KEY, next); } catch { /* Keep the in-memory selection. */ }
  }, []);
  const t = useCallback((khmer: string, english: string) => copy[english]?.[language] || (language === "en" ? english : khmer), [language, copy]);
  const translateMessage = useCallback((message: string) => localizeMessage(message, language), [language]);
  const value = useMemo(() => ({ language, setLanguage, t, translateMessage, setCopyOverrides }), [language, setLanguage, t, translateMessage]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used inside LocaleProvider");
  return context;
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { language, setLanguage, t } = useLocale();
  return <label className={`language-switcher ${className}`} title={t("ភាសា", "Language")}>
    <Languages className="language-switcher-icon" size={16} aria-hidden="true" />
    <select aria-label={t("ជ្រើសរើសភាសា", "Choose language")} data-testid="language-switcher" value={language} onChange={event => { if (isLanguage(event.target.value)) setLanguage(event.target.value); }}>
      <option value="km" lang="km">ខ្មែរ</option>
      <option value="en" lang="en">English</option>
    </select>
    <ChevronDown className="language-switcher-chevron" size={14} aria-hidden="true" />
  </label>;
}
