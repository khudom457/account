import { EDITABLE_COPY } from "./editable-copy";
const EDITABLE_KEYS = new Set(EDITABLE_COPY.map(entry => entry.key));
export type LocalizedText = { km: string; en: string };
export type ContentLink = { id: string; label: LocalizedText; url: string };
export type StoreContent = {
  branding: { logoUrl: string; primaryColor: string; pageBackground: string; textColor: string; contentWidth: number; cornerRadius: number };
  announcements: { purchaseEnabled: boolean; sharingEnabled: boolean; purchaseTitle: LocalizedText; videoLabel: LocalizedText; videoUrl: string; purchaseBody: LocalizedText; sharingTitle: LocalizedText; sharingLinks: ContentLink[] };
  navigation: { deposit: boolean; gmail: boolean; orders: boolean; api: boolean; tools: boolean };
  footer: { copyright: LocalizedText; showPayments: boolean; bankImageUrl: string; links: ContentLink[] };
  pages: { about: LocalizedText; terms: LocalizedText; privacy: LocalizedText; depositHelp: LocalizedText };
  copy: Record<string, LocalizedText>;
};

export const DEFAULT_STORE_CONTENT: StoreContent = {
  branding: { logoUrl: "/assets/soahoem-logo.png", primaryColor: "#6055ff", pageBackground: "#f8f7fa", textColor: "#474454", contentWidth: 1392, cornerRadius: 20 },
  announcements: {
    purchaseEnabled: true, sharingEnabled: true,
    purchaseTitle: { km: "ចង់ដឹងពីរបៀបទិញគណនី Facebook?", en: "Want to know how to buy a Facebook account?" },
    videoLabel: { km: "🎬 របៀបទិញគណនី Facebook", en: "🎬 How to buy a Facebook account" },
    videoUrl: "https://www.youtube.com/shorts/Gas976U53FU",
    purchaseBody: { km: "សម្រាប់ការចូលប្រើប្រាស់ងាយស្រួល សូមជ្រើសរើស account ដែលមាន email|passmail ។ ចំពោះ account ដែលមិនមាន email|passmail អាចត្រូវការផ្ទៀងផ្ទាត់ជាមួយ email។ សូមអានការណែនាំអំពី clear cache និងការកំណត់ IP មុនពេល log in ។", en: "For easier access, choose an account that includes email|passmail. Accounts without email|passmail may require email verification. Read the guidance on clearing your cache and configuring your IP before logging in." },
    sharingTitle: { km: "ចែករំលែកវិធីប្រើប្រាស់", en: "Sharing Method" },
    sharingLinks: [
      { id: "checkpoint", label: { km: "គន្លឹះការពារ Checkpoint Facebook", en: "Tips for Facebook checkpoint checks" }, url: "https://otp.soahoem.com/?page=guide" },
      { id: "disabled", label: { km: "🎬 ពិនិត្យគណនីដែលត្រូវបានបិទ", en: "🎬 Check for disabled accounts" }, url: "https://youtu.be/YK5R_f-9hQc" },
      { id: "login", label: { km: "🎬 របៀបចូលគណនី Facebook", en: "🎬 How to log in to a Facebook account" }, url: "https://youtu.be/V_sOxFWiBsk" },
      { id: "hotmail", label: { km: "🎬 របៀបទទួលលេខកូដពី Facebook ក្នុង Hotmail", en: "🎬 How to get Facebook codes sent to Hotmail" }, url: "https://youtu.be/NNoMFMzgo7o" },
      { id: "otp", label: { km: "OTP.SOAHOEM.COM", en: "OTP.SOAHOEM.COM" }, url: "https://otp.soahoem.com/" },
    ],
  },
  navigation: { deposit: true, gmail: true, orders: true, api: true, tools: true },
  footer: {
    copyright: { km: "", en: "" }, showPayments: true, bankImageUrl: "https://soahoem.com/assets/img/icons/aba-khqr.png",
    links: [
      { id: "facebook", label: { km: "Facebook", en: "Facebook" }, url: "https://www.facebook.com/soahoemkh/" },
      { id: "tiktok", label: { km: "TikTok", en: "TikTok" }, url: "https://www.tiktok.com/@soahoemkh" },
      { id: "telegram", label: { km: "Telegram", en: "Telegram" }, url: "https://t.me/soahoemmmo" },
      { id: "tools", label: { km: "ឆានែលកម្មវិធី", en: "Tools channel" }, url: "https://t.me/toolbrohoem" },
      { id: "instagram", label: { km: "Instagram", en: "Instagram" }, url: "https://www.instagram.com/brohoem/" },
    ],
  },
  pages: { about: { km: "", en: "" }, terms: { km: "", en: "" }, privacy: { km: "", en: "" }, depositHelp: { km: "", en: "" } },
  copy: {},
};

/** Stored partial content remains compatible with older saved settings. */
export function resolveStoreContent(value?: Partial<StoreContent> | null): StoreContent {
  const d = DEFAULT_STORE_CONTENT;
  return {
    branding: { ...d.branding, ...value?.branding },
    announcements: { ...d.announcements, ...value?.announcements },
    navigation: { ...d.navigation, ...value?.navigation },
    footer: { ...d.footer, ...value?.footer },
    pages: { ...d.pages, ...value?.pages },
    copy: { ...value?.copy },
  };
}

export function contentText(value: LocalizedText, language: "km" | "en"): string {
  return value[language] || value[language === "km" ? "en" : "km"] || "";
}

/** Links are plain HTTPS or local paths; no HTML, scripts, credentials, or protocol-relative URLs. */
export function safeContentUrl(value: unknown, allowEmpty = true): boolean {
  if (typeof value !== "string") return false;
  if (!value) return allowEmpty;
  if (/[\u0000-\u0020\\]/.test(value)) return false;
  if (/^\/(?!\/)/.test(value)) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !!url.hostname && !url.username && !url.password; } catch { return false; }
}

/** Shared, strict server validation; each persisted property is explicitly allowlisted. */
export function validateStoreContent(input: unknown): StoreContent {
  const object = (value: unknown, name: string): Record<string, unknown> => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${name} is invalid.`);
    return value as Record<string, unknown>;
  };
  const text = (value: unknown, name: string, max = 2000): string => {
    if (typeof value !== "string" || value.length > max) throw new Error(`${name} must contain 0–${max} characters.`);
    return value.trim();
  };
  const localized = (value: unknown, name: string, max = 2000): LocalizedText => {
    const v = object(value, name); return { km: text(v.km, name, max), en: text(v.en, name, max) };
  };
  const url = (value: unknown, name: string): string => {
    const v = text(value, name, 1000); if (!safeContentUrl(v)) throw new Error("Use an HTTPS URL or a local path."); return v;
  };
  const boolean = (value: unknown, name: string): boolean => { if (typeof value !== "boolean") throw new Error(`${name} must be true or false.`); return value; };
  const integer = (value: unknown, name: string, min: number, max: number): number => {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) throw new Error(`${name} must be a whole number from ${min} to ${max}.`); return value;
  };
  const color = (value: unknown): string => { if (typeof value !== "string" || !/^#[a-fA-F0-9]{6}$/.test(value)) throw new Error("Choose a six-digit hex color."); return value; };
  const links = (value: unknown, name: string): ContentLink[] => {
    if (!Array.isArray(value) || value.length > 12) throw new Error("Use at most 12 links in each section.");
    const used = new Set<string>();
    return value.map(item => { const v = object(item, name); const id = text(v.id, "Link ID", 60); if (!/^[a-zA-Z0-9_-]+$/.test(id) || used.has(id)) throw new Error("Each link needs a unique ID."); used.add(id); const href = url(v.url, "Link URL"); if (!href) throw new Error("Link URL is required."); return { id, label: localized(v.label, "Link label", 200), url: href }; });
  };
  const v = object(input, "Store content"), b = object(v.branding, "Branding"), a = object(v.announcements, "Announcements"), n = object(v.navigation, "Navigation"), f = object(v.footer, "Footer"), p = object(v.pages, "Pages"), copy = object(v.copy, "Interface text");
  if (Object.keys(copy).length > 400) throw new Error("Use at most 400 interface text overrides.");
  const overrides: Record<string, LocalizedText> = Object.create(null);
  for (const [key, val] of Object.entries(copy)) {
    if (!EDITABLE_KEYS.has(key) || ["__proto__", "prototype", "constructor"].includes(key)) throw new Error("Interface text key is invalid.");
    overrides[key] = localized(val, "Interface text", 3000);
  }
  if (JSON.stringify(overrides).length > 150000) throw new Error("Interface text is too large.");
  return {
    branding: { logoUrl: url(b.logoUrl, "Logo URL"), primaryColor: color(b.primaryColor), pageBackground: color(b.pageBackground), textColor: color(b.textColor), contentWidth: integer(b.contentWidth, "Content width", 960, 1600), cornerRadius: integer(b.cornerRadius, "Corner radius", 0, 32) },
    announcements: { purchaseEnabled: boolean(a.purchaseEnabled, "Purchase announcement"), sharingEnabled: boolean(a.sharingEnabled, "Sharing announcement"), purchaseTitle: localized(a.purchaseTitle, "Announcement title", 200), videoLabel: localized(a.videoLabel, "Video label", 200), videoUrl: url(a.videoUrl, "Video URL"), purchaseBody: localized(a.purchaseBody, "Announcement body", 5000), sharingTitle: localized(a.sharingTitle, "Sharing title", 200), sharingLinks: links(a.sharingLinks, "Sharing links") },
    navigation: { deposit: boolean(n.deposit, "Deposit navigation"), gmail: boolean(n.gmail, "Gmail navigation"), orders: boolean(n.orders, "Orders navigation"), api: boolean(n.api, "API navigation"), tools: boolean(n.tools, "Tools section") },
    footer: { copyright: localized(f.copyright, "Footer text", 300), showPayments: boolean(f.showPayments, "Payment logos"), bankImageUrl: url(f.bankImageUrl, "Bank image URL"), links: links(f.links, "Footer links") },
    pages: { about: localized(p.about, "About page", 12000), terms: localized(p.terms, "Terms page", 12000), privacy: localized(p.privacy, "Privacy page", 12000), depositHelp: localized(p.depositHelp, "Deposit help", 5000) },
    copy: overrides,
  };
}
