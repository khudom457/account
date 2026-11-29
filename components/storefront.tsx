"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { X, Sun, Moon, Monitor, Menu, UserRound, Check, Send, CreditCard, ShoppingBag, LogIn, LogOut } from "lucide-react";
import { money, type Bootstrap, type Product } from "../lib/store-types";
import { originalAnnouncement, originalNotice, referenceAnnouncement, referenceAnnouncementEnglish, referenceProduct } from "../lib/reference-ui";
import ReferenceToolDetail, { type ToolPlanSelection } from "./reference-tool-detail";
import { LanguageSwitcher, useLocale } from "./locale-provider";
import "../app/storefront.css";

type Props = { data: Bootstrap; detail?: Product; children?: ReactNode; activeView?: string; onLogout?: () => void | Promise<void>; onBuy: (product: Product, options?: ToolPlanSelection) => void; onNavigate: (view: string) => void; onDetails: (product: Product) => void; dark: boolean; onToggleTheme: () => void };

export function StoreLogo({ name = "SOAHOEM.COM", compact = false }: { name?: string; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <span className={`sf-logo ${compact ? "sf-logo-compact" : ""}`}><img src={failed ? "/assets/soahoem-logo.png" : "https://soahoem.com/assets/img/soahoem.png"} alt="" onError={() => setFailed(true)} /><span>{name}</span></span>;
}
function ToolImage({ product }: { product: Product }) {
  const { t } = useLocale();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [product.image]);
  return product.image && !failed ? <img src={product.image} alt={product.name} loading="lazy" onError={() => setFailed(true)} /> : <span className="sf-image-unavailable"><Monitor size={30} /><span>{t("រូបភាពមិនទាន់មាន", "Image unavailable")}</span></span>;
}
function BankImage() {
  const [failed,setFailed] = useState(false);
  return failed ? <span className="sf-bank-fallback">ABA<span>KHQR</span></span> : <img src="https://soahoem.com/assets/img/icons/aba-khqr.png" width="50" alt="ABA KHQR" onError={() => setFailed(true)} />;
}
function Facebook({ size = 22 }: { size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12c0-5.523-4.477-10-10-10z" /></svg>; }
function Instagram({ size = 23 }: { size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>; }
function Youtube({ size = 24 }: { size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4" /><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" /></svg>; }
function FacebookMark() { return <svg className="sf-facebook" xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="#1877F2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12c0-5.523-4.477-10-10-10z" /></svg>; }
function External({ href, children, className, label }: { href: string; children: ReactNode; className?: string; label?: string }) { return <a href={href} className={className} aria-label={label} target="_blank" rel="noopener noreferrer">{children}</a>; }
function HighlightLine({ text }: { text: string }) {
  if (text.startsWith("Format:") || text.startsWith("ទម្រង់៖")) return <strong>{text}</strong>;
  const prefix = ["⚠️ (សូមពិនិត្យស្ថានភាពមុនចូលគណនី)", "⚠️ (Check account status before login)", "⚠️ (សូម Check Live មុន Login)"].find(value => text.startsWith(value));
  const emphasize = (value: string) => value.split(/(១០នាទី|10 minutes|ពាក្យសម្ងាត់|គណនីត្រូវបានបិទ|password|disabled)/gi).map((part, i) => /^(១០នាទី|10 minutes|ពាក្យសម្ងាត់|គណនីត្រូវបានបិទ|password|disabled)$/i.test(part) ? <strong key={i}>{part}</strong> : part);
  if (prefix) return <><strong>⚠️ </strong><External href="https://youtu.be/YK5R_f-9hQc"><strong>{prefix.slice("⚠️ ".length)}</strong></External>{emphasize(text.slice(prefix.length))}</>;
  if (text.startsWith("💜")) return <>{emphasize(text)}</>;
  return <>{text}</>;
}

export default function Storefront({ data, detail, children, activeView, onLogout, onBuy, onNavigate, onDetails, dark, onToggleTheme }: Props) {
  const { language, t } = useLocale();
  const [hidden, setHidden] = useState<string[]>([]);
  const [themeMenu, setThemeMenu] = useState(false);
  const [themeMode, setThemeMode] = useState<"light" | "dark" | "system">("system");
  const [themeReady, setThemeReady] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!themeRef.current?.contains(event.target as Node)) setThemeMenu(false); if (!userMenuRef.current?.contains(event.target as Node)) setUserMenu(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setThemeMenu(false); setMobileMenu(false); setUserMenu(false); } };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", escape); };
  }, []);
  useEffect(() => {
    const savedMode = localStorage.getItem("soahoem-theme-mode");
    const savedTheme = localStorage.getItem("soahoem-theme");
    const mode = savedMode === "system" ? "system" : savedTheme === "light" || savedTheme === "dark" ? savedTheme : "system";
    setThemeMode(mode);
    localStorage.setItem("soahoem-theme-mode", mode);
    setThemeReady(true);
  }, []);
  useEffect(() => {
    if (!themeReady) return;
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      const next = themeMode === "system" ? preference.matches : themeMode === "dark";
      if (next !== dark) onToggleTheme();
    };
    syncTheme();
    if (themeMode !== "system") return;
    preference.addEventListener("change", syncTheme);
    return () => preference.removeEventListener("change", syncTheme);
  }, [themeReady, themeMode, dark, onToggleTheme]);
  const selectTheme = (mode: "light" | "dark" | "system") => {
    localStorage.setItem("soahoem-theme-mode", mode);
    if (mode !== "system") localStorage.setItem("soahoem-theme", mode);
    setThemeMode(mode);
    setThemeMenu(false);
  };
  const products = data.products.filter(p => p.active).map(product => referenceProduct(product, language));
  const sourceProduct = (product: Product) => data.products.find(item => item.id === product.id) || product;
  const accounts = products.filter(p => p.kind === "account");
  const tools = products.filter(p => p.kind === "tool");
  const name = data.settings.storeName || "SOAHOEM.COM";
  const announcement = !data.settings.announcement || data.settings.announcement === originalAnnouncement ? t(referenceAnnouncement, referenceAnnouncementEnglish) : data.settings.announcement;
  const dismiss = (id: string) => setHidden(v => [...v,id]);
  const navigate = (view: string) => { setMobileMenu(false); setUserMenu(false); setThemeMenu(false); onNavigate(view); };
  const hasInterior = children !== undefined && children !== null;
  const customerNav = [["wallet", t("បញ្ចូលប្រាក់", "Deposit")], ["gmail-otp", t("OTP Gmail", "Gmail OTP")], ["orders", t("ប្រវត្តិបញ្ជាទិញ", "Order History")], ["api", "API"]] as const;
  const logout = () => { setUserMenu(false); setMobileMenu(false); void onLogout?.(); };

  return <div className={`sf-storefront ${hasInterior ? "sf-with-interior" : ""} ${data.user ? "" : "sf-guest"}`} data-language={language}>
    <header className={`sf-navbar ${data.user ? "sf-authenticated" : "sf-anonymous"}`}>
      <div className="sf-navbar-brand"><button className="sf-mobile-toggle" aria-label={t("បើក ឬបិទម៉ឺនុយ", "Toggle navigation")} aria-expanded={mobileMenu} onClick={() => setMobileMenu(!mobileMenu)}><Menu size={24} /></button><button className="sf-brand-button" aria-label={t("ទំព័រដើមរបស់ហាង", "Store home")} onClick={() => navigate("store")}><StoreLogo name={name} /></button></div>
      {data.user && <nav className="sf-customer-nav" aria-label={t("ម៉ឺនុយអតិថិជន", "Customer navigation")}>{customerNav.map(([view,label]) => <button key={view} className={activeView === view ? "sf-active" : ""} aria-current={activeView === view ? "page" : undefined} onClick={() => navigate(view)}>{label}</button>)}</nav>}
      <div className="sf-header-actions">
        {data.user && <button className="sf-balance-chip" onClick={() => navigate("wallet")} aria-label={`${t("សមតុល្យ", "Balance")} ${money(data.user.balanceCents)}`}>{money(data.user.balanceCents)}</button>}
        <LanguageSwitcher className="sf-language-switcher" />
        <div className="sf-theme-switcher" ref={themeRef}><button className="sf-icon-button" aria-label={t("ជ្រើសរើសពណ៌ផ្ទៃ", "Choose color theme")} aria-haspopup="menu" aria-expanded={themeMenu} onClick={() => { setThemeMenu(!themeMenu); setUserMenu(false); }}>{themeMode === "system" ? <Monitor size={20} /> : dark ? <Moon size={23} /> : <Sun size={23} />}</button>{themeMenu && <div className="sf-theme-menu" role="menu">{([['light','ភ្លឺ','Light',Sun],['dark','ងងឹត','Dark',Moon],['system','តាមប្រព័ន្ធ','System',Monitor]] as const).map(([mode,km,en,Icon]) => <button role="menuitemradio" aria-checked={themeMode === mode} className={themeMode === mode ? "sf-selected" : ""} key={mode} onClick={() => selectTheme(mode)}><Icon size={18} />{t(km,en)}{themeMode === mode && <Check size={15} />}</button>)}</div>}</div>
        {data.user ? <div className="sf-user-switcher" ref={userMenuRef}>
          <button className="sf-user-avatar" id="sf-user-menu-trigger" aria-label={t("បើកម៉ឺនុយគណនី", "Open account menu")} aria-haspopup="menu" aria-expanded={userMenu} onClick={() => { setUserMenu(!userMenu); setThemeMenu(false); }}><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#d7e5ff" /><circle cx="20" cy="14.5" r="7.4" fill="#3983e8" /><path d="M6 35c.9-8.4 6.1-12.3 14-12.3S33.1 26.6 34 35a20 20 0 0 1-28 0z" fill="#3983e8" /></svg></button>
          {userMenu && <div className="sf-user-menu" role="menu" aria-labelledby="sf-user-menu-trigger"><div className="sf-user-identity"><strong title={data.user.name}>{data.user.name}</strong><small title={data.user.email}>{data.user.email}</small></div><div className="sf-user-menu-links"><button role="menuitem" onClick={() => navigate("profile")}><UserRound size={17} />{t("ព័ត៌មានគណនី", "My Profile")}</button><button role="menuitem" onClick={() => navigate("wallet")}><CreditCard size={17} />{t("បញ្ចូលប្រាក់", "Deposit")}</button><button role="menuitem" onClick={() => navigate("gmail-otp")}><ShoppingBag size={17} />{t("ការបញ្ជាទិញរបស់ខ្ញុំ", "My Orders")}</button></div><button className="sf-logout" role="menuitem" disabled={!onLogout} onClick={logout}><LogOut size={17} />{t("ចាកចេញ", "Logout")}</button></div>}
        </div> : <a className="sf-button sf-header-login" href="/login" target="_top"><LogIn size={18} /><span>{t("ចូល/ចុះឈ្មោះ", "Login/Register")}</span></a>}
      </div>
    </header>
    {mobileMenu && <div className="sf-mobile-overlay" onClick={() => setMobileMenu(false)}><nav className="sf-mobile-menu" onClick={event => event.stopPropagation()} aria-label={t("ម៉ឺនុយហាង", "Store navigation")}><button className="sf-mobile-close" onClick={() => setMobileMenu(false)} aria-label={t("បិទម៉ឺនុយ", "Close navigation")}><X size={24} /></button><StoreLogo name={name} compact /><button onClick={() => navigate("store")}>{t("តម្លៃសេវាកម្ម", "Price of Service")}</button>{data.user ? <>{customerNav.map(([view,label]) => <button className={activeView === view ? "sf-active" : ""} key={view} onClick={() => navigate(view)}>{label}</button>)}<button onClick={() => navigate("profile")}>{t("ព័ត៌មានគណនី", "My Profile")}</button><button disabled={!onLogout} onClick={logout}>{t("ចាកចេញ", "Logout")}</button></> : <a className="sf-button sf-mobile-login" href="/login" target="_top"><LogIn size={18} />{t("ចូល/ចុះឈ្មោះ", "Login/Register")}</a>}</nav></div>}

    <main className={`sf-container sf-main ${hasInterior ? "sf-interior" : ""}`}>
      {hasInterior ? children : detail ? <ReferenceToolDetail key={detail.id} product={referenceProduct(detail, language)} onBuy={(product, options) => onBuy(sourceProduct(product), options)} onBack={() => navigate("store")} /> : <>
      <section className="sf-announcements" aria-label={t("សេចក្ដីជូនដំណឹងរបស់ហាង", "Store announcements")}>
        {!hidden.includes("purchase") && <div className="sf-notice"><span className="sf-bell" aria-hidden="true">🔔</span><div className="sf-notice-body"><strong>{t("ចង់ដឹងពីរបៀបទិញគណនី Facebook?", "Want to know how to buy a Facebook account?")}</strong><h2 className="sf-video-heading">{t("ចុចមើលវីដេអូ", "Watch the video")} 👉 <External href="https://www.youtube.com/shorts/Gas976U53FU">🎬{t("របៀបទិញគណនី Facebook", "How to buy a Facebook account")}</External></h2><p>{announcement}</p></div><button className="sf-notice-close" onClick={() => dismiss("purchase")} aria-label={t("បិទសេចក្ដីណែនាំអំពីការទិញ", "Dismiss purchase announcement")}><X size={17} /></button></div>}
        {!hidden.includes("sharing") && <div className="sf-notice sf-sharing-notice"><span className="sf-bell" aria-hidden="true">🔔</span><div className="sf-notice-body"><strong>{t("ចែករំលែកវិធីប្រើប្រាស់", "Sharing Method")}</strong><ul className="sf-guide-list">
          <li><External href="https://otp.soahoem.com/?page=guide">{t("គន្លឹះការពារ Checkpoint Facebook", "Tips for Facebook checkpoint checks")}</External></li>
          <li><External href="https://youtu.be/EsxW4koJY-g" label={t("មើលវីដេអូណែនាំ", "Watch the video guide")}>🎬</External><External href="https://youtu.be/YK5R_f-9hQc">{t("ពិនិត្យគណនីដែលត្រូវបានបិទ", "Check for disabled accounts")}</External></li>
          <li><External href="https://youtu.be/EsxW4koJY-g" label={t("មើលវីដេអូណែនាំ", "Watch the video guide")}>🎬</External><External href="https://youtu.be/V_sOxFWiBsk">{t("របៀបចូលគណនី Facebook", "How to log in to a Facebook account")}</External></li>
          <li><External href="https://youtu.be/NNoMFMzgo7o"><strong>🎬{t("របៀបទទួលលេខកូដពី Facebook ក្នុង Hotmail", "How to get Facebook codes sent to Hotmail")}</strong></External></li>
          <li><External href="https://otp.soahoem.com/">OTP.SOAHOEM.COM</External></li>
        </ul></div><button className="sf-notice-close" onClick={() => dismiss("sharing")} aria-label={t("បិទវិធីប្រើប្រាស់", "Dismiss sharing methods")}><X size={17} /></button></div>}
      </section>

      <section className="sf-product-grid" aria-label={t("ផលិតផលគណនី Facebook", "Facebook account products")}>{accounts.map(product => <article className="sf-product-card" key={product.id}><h2 className="sf-account-title"><FacebookMark /><span>{product.name}</span></h2><div className="sf-product-body"><div className="sf-product-price"><span><span className="sf-currency">$</span> <span className="sf-amount">{(product.priceCents / 100).toFixed(2)}</span> <span className="sf-duration">/{t("គណនី", "account")}</span></span><span className={`sf-stock ${product.stock ? "sf-in-stock" : "sf-no-stock"}`}>{product.stock > 0 ? `✅ ${t("មានស្តុក", "In Stock")} ${product.stock}` : t("🚫 អស់ស្តុក", "🚫 No Stock")}</span></div><div className="sf-shorttext"><ul>{product.description.map((text,i) => <li key={i}><HighlightLine text={text} /></li>)}</ul></div><div className="sf-product-action"><button className="sf-button sf-full" onClick={() => product.stock > 0 ? onBuy(sourceProduct(product)) : navigate("support")}>{product.stock > 0 ? t("ទិញឥឡូវនេះ", "Buy Now") : t("ទាក់ទងយើង", "Contact Us")}</button></div></div></article>)}</section>

      {tools.length > 0 && <section className="sf-tools-section" aria-labelledby="sf-tools-title"><h2 id="sf-tools-title">{t("កម្មវិធី", "Tools")}</h2><div className="sf-tools-grid">{tools.map(product => <article className="sf-tool-card" key={product.id}><button className="sf-tool-image" onClick={() => onDetails(sourceProduct(product))} aria-label={`${t("មើលព័ត៌មានលម្អិត", "View details")}: ${product.name}`}><ToolImage product={product} /></button><div className="sf-tool-body"><h3>{product.name}</h3><p>{product.description[0] || product.name}</p><button className="sf-button sf-full sf-small-button" onClick={() => onDetails(sourceProduct(product))}>{t("មើលព័ត៌មានលម្អិត", "View Details")}</button></div></article>)}</div></section>}
      </>}
    </main>

    <footer className="sf-footer"><div className="sf-container sf-footer-main"><div className="sf-copyright">© {new Date().getFullYear()} <span>{name === "SOAHOEM.COM" ? "SOAHOEM" : name}</span></div><div className="sf-footer-payments"><strong>{t("ធនាគារកម្ពុជាដែលទទួល៖", "Accepted Cambodian banks:")}</strong><BankImage /></div><div className="sf-social-links"><External href="https://www.facebook.com/soahoemkh/" className="sf-social-facebook"><Facebook size={22} /><span>Facebook</span></External><External href="https://www.tiktok.com/@soahoemkh" className="sf-social-tiktok"><svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="currentColor" d="M16.6 2c.3 2.7 1.8 4.3 4.4 4.5v3.1a8.3 8.3 0 0 1-4.4-1.3v7.4A6.3 6.3 0 1 1 11 9.4v3.2a3 3 0 1 0 2.3 2.9V2z" /></svg><span>TikTok</span></External><External href="https://t.me/soahoemmmo"><Send size={23} fill="currentColor" /><span>Telegram</span></External><External href="https://t.me/toolbrohoem"><Youtube size={24} /><span>{t("ឆានែលកម្មវិធី", "Tools channel")}</span></External><External href="https://www.instagram.com/brohoem/"><Instagram size={23} /><span>Instagram</span></External></div></div><div className="sf-container sf-demo-disclosure"><span>{t("គេហទំព័រគំរូ · សមតុល្យ និងទិន្នន័យសាកល្បង · មិនមានការទូទាត់ប្រាក់ពិត", "Demonstration website · Sample balance and data · No real payments")}{data.settings.notice && data.settings.notice !== originalNotice && <small>{data.settings.notice}</small>}</span><div>{data.user?.role === "admin" && <button onClick={() => navigate("admin")}>{t("គ្រប់គ្រងហាង", "Admin")}</button>}<button onClick={() => navigate("guide")}>{t("មគ្គុទ្ទេសក៍", "Guide")}</button></div></div></footer>
  </div>;
}
