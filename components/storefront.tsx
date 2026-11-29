"use client";

import { ReactNode, useEffect, useRef, useState, type CSSProperties } from "react";
import { X, Sun, Moon, Monitor, Menu, UserRound, Check, Send, CreditCard, ShoppingBag, LogIn, LogOut, ShieldCheck, Link as LinkIcon } from "lucide-react";
import { money, type Bootstrap, type Product } from "../lib/store-types";
import { originalAnnouncement, originalNotice, referenceProduct, isReferenceProductDetails } from "../lib/reference-ui";
import { contentText, resolveStoreContent, safeContentUrl } from "../lib/store-content";
import ReferenceToolDetail, { type ToolPlanSelection } from "./reference-tool-detail";
import { LanguageSwitcher, useLocale } from "./locale-provider";
import "../app/storefront.css";

type Props = { data: Bootstrap; detail?: Product; children?: ReactNode; activeView?: string; onLogout?: () => void | Promise<void>; onBuy: (product: Product, options?: ToolPlanSelection) => void; onNavigate: (view: string) => void; onDetails: (product: Product) => void; dark: boolean; onToggleTheme: () => void };

export function StoreLogo({ name = "SOAHOEM.COM", compact = false, logoUrl = "/assets/soahoem-logo.png" }: { name?: string; compact?: boolean; logoUrl?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logoUrl]);
  return <span className={`sf-logo ${compact ? "sf-logo-compact" : ""}`}><img src={failed || !safeContentUrl(logoUrl, false) ? "/assets/soahoem-logo.png" : logoUrl} alt="" onError={() => setFailed(true)} /><span>{name}</span></span>;
}
function ToolImage({ product }: { product: Product }) {
  const { t } = useLocale();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [product.image]);
  return product.image && safeContentUrl(product.image, false) && !failed ? <img src={product.image} alt={product.name} loading="lazy" onError={() => setFailed(true)} /> : <span className="sf-image-unavailable"><Monitor size={30} /><span>{t("រូបភាពមិនទាន់មាន", "Image unavailable")}</span></span>;
}
function BankImage({ src }: { src: string }) {
  const [failed,setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return failed || !safeContentUrl(src, false) ? <span className="sf-bank-fallback">ABA<span>KHQR</span></span> : <img src={src} width="50" alt="ABA KHQR" onError={() => setFailed(true)} />;
}
function Facebook({ size = 22 }: { size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12c0-5.523-4.477-10-10-10z" /></svg>; }
function TikTok() { return <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="currentColor" d="M16.6 2c.3 2.7 1.8 4.3 4.4 4.5v3.1a8.3 8.3 0 0 1-4.4-1.3v7.4A6.3 6.3 0 1 1 11 9.4v3.2a3 3 0 1 0 2.3 2.9V2z" /></svg>; }
function Instagram({ size = 23 }: { size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>; }
function Youtube({ size = 24 }: { size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4" /><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" /></svg>; }
function FacebookMark() { return <svg className="sf-facebook" xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="#1877F2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12c0-5.523-4.477-10-10-10z" /></svg>; }
function External({ href, children, className, label }: { href: string; children: ReactNode; className?: string; label?: string }) { return safeContentUrl(href, false) ? <a href={href} className={className} aria-label={label} title={label} target="_blank" rel="noopener noreferrer">{children}</a> : <span className={className}>{children}</span>; }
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
  const content = resolveStoreContent(data.settings.content);
  const ct = (value: { km: string; en: string }) => contentText(value, language);
  const style = { "--store-primary": content.branding.primaryColor, "--store-background": content.branding.pageBackground, "--store-text": content.branding.textColor, "--store-width": `${content.branding.contentWidth}px`, "--store-radius": `${content.branding.cornerRadius}px` } as CSSProperties;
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
  const announcement = ct(content.announcements.purchaseBody);
  const legacyAnnouncement = data.settings.announcement && data.settings.announcement !== originalAnnouncement && data.settings.announcement !== announcement ? data.settings.announcement : "";
  const dismiss = (id: string) => setHidden(v => [...v,id]);
  const navigate = (view: string) => { setMobileMenu(false); setUserMenu(false); setThemeMenu(false); onNavigate(view); };
  const hasInterior = children !== undefined && children !== null;
  const customerNav = [["wallet", t("បញ្ចូលប្រាក់", "Deposit"), content.navigation.deposit], ["gmail-otp", t("OTP Gmail", "Gmail OTP"), content.navigation.gmail], ["orders", t("ប្រវត្តិបញ្ជាទិញ", "Order History"), content.navigation.orders], ["api", "API", content.navigation.api]].filter(item => item[2]) as [string, string, boolean][];
  const supportUrl = data.settings.supportTelegram ? (data.settings.supportTelegram.startsWith("https://") ? data.settings.supportTelegram : `https://t.me/${data.settings.supportTelegram.replace(/^@/, "")}`) : "";
  const logout = () => { setUserMenu(false); setMobileMenu(false); void onLogout?.(); };

  return <div className={`sf-storefront ${hasInterior ? "sf-with-interior" : ""} ${data.user ? "" : "sf-guest"}`} data-language={language} style={style}>
    <header className={`sf-navbar ${data.user ? "sf-authenticated" : "sf-anonymous"}`}>
      <div className="sf-navbar-brand"><button className="sf-mobile-toggle" aria-label={t("បើក ឬបិទម៉ឺនុយ", "Toggle navigation")} aria-expanded={mobileMenu} onClick={() => setMobileMenu(!mobileMenu)}><Menu size={24} /></button><button className="sf-brand-button" aria-label={t("ទំព័រដើមរបស់ហាង", "Store home")} onClick={() => navigate("store")}><StoreLogo name={name} logoUrl={content.branding.logoUrl} /></button></div>
      {data.user && <nav className="sf-customer-nav" aria-label={t("ម៉ឺនុយអតិថិជន", "Customer navigation")}>{customerNav.map(([view,label]) => <button key={view} className={activeView === view ? "sf-active" : ""} aria-current={activeView === view ? "page" : undefined} onClick={() => navigate(view)}>{label}</button>)}</nav>}
      <div className="sf-header-actions">
        {data.user && <button className="sf-balance-chip" onClick={() => navigate("wallet")} aria-label={`${t("សមតុល្យ", "Balance")} ${money(data.user.balanceCents)}`}>{money(data.user.balanceCents)}</button>}
        <LanguageSwitcher className="sf-language-switcher" />
        <div className="sf-theme-switcher" ref={themeRef}><button className="sf-icon-button" aria-label={t("ជ្រើសរើសពណ៌ផ្ទៃ", "Choose color theme")} aria-haspopup="menu" aria-expanded={themeMenu} onClick={() => { setThemeMenu(!themeMenu); setUserMenu(false); }}>{themeMode === "system" ? <Monitor size={20} /> : dark ? <Moon size={23} /> : <Sun size={23} />}</button>{themeMenu && <div className="sf-theme-menu" role="menu">{([['light','ភ្លឺ','Light',Sun],['dark','ងងឹត','Dark',Moon],['system','តាមប្រព័ន្ធ','System',Monitor]] as const).map(([mode,km,en,Icon]) => <button role="menuitemradio" aria-checked={themeMode === mode} className={themeMode === mode ? "sf-selected" : ""} key={mode} onClick={() => selectTheme(mode)}><Icon size={18} />{t(km,en)}{themeMode === mode && <Check size={15} />}</button>)}</div>}</div>
        {data.user ? <div className="sf-user-switcher" ref={userMenuRef}>
          <button className="sf-user-avatar" id="sf-user-menu-trigger" aria-label={t("បើកម៉ឺនុយគណនី", "Open account menu")} aria-haspopup="menu" aria-expanded={userMenu} onClick={() => { setUserMenu(!userMenu); setThemeMenu(false); }}><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#d7e5ff" /><circle cx="20" cy="14.5" r="7.4" fill="#3983e8" /><path d="M6 35c.9-8.4 6.1-12.3 14-12.3S33.1 26.6 34 35a20 20 0 0 1-28 0z" fill="#3983e8" /></svg></button>
          {userMenu && <div className="sf-user-menu" role="menu" aria-labelledby="sf-user-menu-trigger"><div className="sf-user-identity"><strong title={data.user.name}>{data.user.name}</strong><small title={data.user.email}>{data.user.email}</small></div><div className="sf-user-menu-links"><button role="menuitem" onClick={() => navigate("profile")}><UserRound size={17} />{t("ព័ត៌មានគណនី", "My Profile")}</button>{content.navigation.deposit && <button role="menuitem" onClick={() => navigate("wallet")}><CreditCard size={17} />{t("បញ្ចូលប្រាក់", "Deposit")}</button>}{content.navigation.orders && <button role="menuitem" onClick={() => navigate("orders")}><ShoppingBag size={17} />{t("ការបញ្ជាទិញរបស់ខ្ញុំ", "My Orders")}</button>}{data.user.role === "admin" && <button role="menuitem" onClick={() => navigate("admin")}><ShieldCheck size={17} />{t("គ្រប់គ្រងហាង", "Manage store")}</button>}</div><button className="sf-logout" role="menuitem" disabled={!onLogout} onClick={logout}><LogOut size={17} />{t("ចាកចេញ", "Logout")}</button></div>}
        </div> : <a className="sf-button sf-header-login" href="/login" target="_top"><LogIn size={18} /><span>{t("ចូល/ចុះឈ្មោះ", "Login/Register")}</span></a>}
      </div>
    </header>
    {mobileMenu && <div className="sf-mobile-overlay" onClick={() => setMobileMenu(false)}><nav className="sf-mobile-menu" onClick={event => event.stopPropagation()} aria-label={t("ម៉ឺនុយហាង", "Store navigation")}><button className="sf-mobile-close" onClick={() => setMobileMenu(false)} aria-label={t("បិទម៉ឺនុយ", "Close navigation")}><X size={24} /></button><StoreLogo name={name} logoUrl={content.branding.logoUrl} compact /><button onClick={() => navigate("store")}>{t("តម្លៃសេវាកម្ម", "Price of Service")}</button>{data.user ? <>{customerNav.map(([view,label]) => <button className={activeView === view ? "sf-active" : ""} key={view} onClick={() => navigate(view)}>{label}</button>)}<button onClick={() => navigate("profile")}>{t("ព័ត៌មានគណនី", "My Profile")}</button>{data.user.role === "admin" && <button onClick={() => navigate("admin")}>{t("គ្រប់គ្រងហាង", "Manage store")}</button>}<button disabled={!onLogout} onClick={logout}>{t("ចាកចេញ", "Logout")}</button></> : <a className="sf-button sf-mobile-login" href="/login" target="_top"><LogIn size={18} />{t("ចូល/ចុះឈ្មោះ", "Login/Register")}</a>}</nav></div>}

    <main className={`sf-container sf-main ${hasInterior ? "sf-interior" : ""}`}>
      {hasInterior ? children : detail ? <ReferenceToolDetail key={detail.id} product={referenceProduct(detail, language)} onBuy={(product, options) => onBuy(sourceProduct(product), options)} onBack={() => navigate("store")} supportUrl={supportUrl} /> : <>
      {(content.announcements.purchaseEnabled || content.announcements.sharingEnabled || legacyAnnouncement) && <section className="sf-announcements" aria-label={t("សេចក្ដីជូនដំណឹងរបស់ហាង", "Store announcements")}>
        {content.announcements.purchaseEnabled && !hidden.includes("purchase") && <div className="sf-notice"><span className="sf-bell" aria-hidden="true">🔔</span><div className="sf-notice-body"><strong>{ct(content.announcements.purchaseTitle)}</strong>{ct(content.announcements.videoLabel) && <h2 className="sf-video-heading"><External href={content.announcements.videoUrl}>{ct(content.announcements.videoLabel)}</External></h2>}<p>{announcement}</p></div><button className="sf-notice-close" onClick={() => dismiss("purchase")} aria-label={t("បិទសេចក្ដីណែនាំអំពីការទិញ", "Dismiss purchase announcement")}><X size={17} /></button></div>}
        {content.announcements.sharingEnabled && !hidden.includes("sharing") && <div className="sf-notice sf-sharing-notice"><span className="sf-bell" aria-hidden="true">🔔</span><div className="sf-notice-body"><strong>{ct(content.announcements.sharingTitle)}</strong><ul className="sf-guide-list">{content.announcements.sharingLinks.map(link => <li key={link.id}><External href={link.url}>{ct(link.label)}</External></li>)}</ul></div><button className="sf-notice-close" onClick={() => dismiss("sharing")} aria-label={t("បិទវិធីប្រើប្រាស់", "Dismiss sharing methods")}><X size={17} /></button></div>}
        {legacyAnnouncement && <div className="sf-notice sf-custom-announcement"><span className="sf-bell" aria-hidden="true">🔔</span><div className="sf-notice-body"><p>{legacyAnnouncement}</p></div></div>}
      </section>}

      <section className="sf-product-grid" aria-label={t("ផលិតផលគណនី Facebook", "Facebook account products")}>{accounts.map(product => <article className="sf-product-card" key={product.id}>{product.image && <div className="sf-account-image"><ToolImage product={product} /></div>}<h2 className="sf-account-title"><FacebookMark /><span>{product.name}</span></h2><div className="sf-product-body"><div className="sf-product-price"><span><span className="sf-currency">$</span> <span className="sf-amount">{(product.priceCents / 100).toFixed(2)}</span> <span className="sf-duration">/{t("គណនី", "account")}</span></span><span className={`sf-stock ${product.stock ? "sf-in-stock" : "sf-no-stock"}`}>{product.stock > 0 ? `✅ ${t("មានស្តុក", "In Stock")} ${product.stock}` : t("🚫 អស់ស្តុក", "🚫 No Stock")}</span></div><div className="sf-shorttext"><ul>{product.description.map((text,i) => <li key={i}><HighlightLine text={text} /></li>)}</ul>{product.details && !isReferenceProductDetails(product.details) && <details className="sf-account-details"><summary>{t("ព័ត៌មានបន្ថែម", "More information")}</summary><p>{product.details}</p></details>}{!product.hideTutorial && product.tutorialUrl && <p className="sf-account-tutorial"><External href={product.tutorialUrl}>{t("មើលវីដេអូណែនាំ", "Watch tutorial")}</External></p>}</div><div className="sf-product-action"><button className="sf-button sf-full" onClick={() => product.stock > 0 ? onBuy(sourceProduct(product)) : navigate("support")}>{product.stock > 0 ? t("ទិញឥឡូវនេះ", "Buy Now") : t("ទាក់ទងយើង", "Contact Us")}</button></div></div></article>)}</section>

      {content.navigation.tools && tools.length > 0 && <section className="sf-tools-section" aria-labelledby="sf-tools-title"><h2 id="sf-tools-title">{t("កម្មវិធី", "Tools")}</h2><div className="sf-tools-grid">{tools.map(product => <article className="sf-tool-card" key={product.id}>{!product.hideImage && <button className="sf-tool-image" onClick={() => onDetails(sourceProduct(product))} aria-label={`${t("មើលព័ត៌មានលម្អិត", "View details")}: ${product.name}`}><ToolImage product={product} /></button>}<div className="sf-tool-body"><h3>{product.name}</h3><p>{product.description[0] || product.name}</p><button className="sf-button sf-full sf-small-button" onClick={() => onDetails(sourceProduct(product))}>{t("មើលព័ត៌មានលម្អិត", "View Details")}</button></div></article>)}</div></section>}
      </>}
    </main>

    <footer className="sf-footer">
      <div className="sf-container sf-footer-main">
        <div className="sf-copyright">{ct(content.footer.copyright) || <>© {new Date().getFullYear()} <span>{name}</span></>}</div>
        {content.footer.showPayments && <div className="sf-footer-payments"><strong>{t("ធនាគារកម្ពុជាដែលទទួល៖", "Accepted Cambodian banks:")}</strong><BankImage src={content.footer.bankImageUrl} /></div>}
        <div className="sf-social-links">{content.footer.links.map(link => <External href={link.url} key={link.id} label={ct(link.label)} className={['facebook','tiktok','telegram','tools','instagram'].includes(link.id) ? '' : 'sf-custom-footer-link'}>{link.id === "facebook" ? <Facebook /> : link.id === "tiktok" ? <TikTok /> : link.id === "telegram" ? <Send size={23} /> : link.id === "tools" ? <Youtube /> : link.id === "instagram" ? <Instagram /> : <LinkIcon size={21} />}<span>{ct(link.label)}</span></External>)}</div>
      </div>
      <div className="sf-container sf-demo-disclosure"><span>{t("គេហទំព័រគំរូ · សមតុល្យ និងទិន្នន័យសាកល្បង · មិនមានការទូទាត់ប្រាក់ពិត", "Demonstration website · Sample balance and data · No real payments")}{data.settings.notice && data.settings.notice !== originalNotice && <small>{data.settings.notice}</small>}</span><div>{ct(content.pages.about) && <button onClick={() => navigate("page-about")}>{t("អំពីហាង", "About us")}</button>}{ct(content.pages.terms) && <button onClick={() => navigate("page-terms")}>{t("លក្ខខណ្ឌ", "Terms")}</button>}{ct(content.pages.privacy) && <button onClick={() => navigate("page-privacy")}>{t("ឯកជនភាព", "Privacy")}</button>}{data.user?.role === "admin" && <button onClick={() => navigate("admin")}>{t("គ្រប់គ្រងហាង", "Admin")}</button>}<button onClick={() => navigate("guide")}>{t("មគ្គុទ្ទេសក៍", "Guide")}</button></div></div>
    </footer>
  </div>;
}
