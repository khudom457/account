"use client";

import { useMemo, useState } from "react";
import { Bell, X, LogIn, Sun, Moon, UserRound, LayoutDashboard, Search, CircleHelp, BookOpen, Monitor, MessageCircle, ShoppingCart, Check, CircleSlash, Code2, Layers, Download, Settings2, Wallet } from "lucide-react";
import type { Bootstrap, Product } from "../lib/store-types";
import { money } from "../lib/store-types";
import "../app/storefront.css";

type Props = {
  data: Bootstrap;
  onBuy: (product: Product) => void;
  onNavigate: (view: string) => void;
  onDetails: (product: Product) => void;
  dark: boolean;
  onToggleTheme: () => void;
};

export function StoreLogo({ name = "SOAHOEM.COM", compact = false }: { name?: string; compact?: boolean }) {
  return <span className={`sf-logo ${compact ? "sf-logo-compact" : ""}`}><span className="sf-logo-mark"><img src="/assets/soahoem-logo.png" alt="" width="50" height="50" /></span><span>{name}</span></span>;
}

function FacebookMark() {
  return <span className="sf-facebook" aria-hidden="true">f</span>;
}

function ToolArtwork({ product, variant }: { product: Product; variant: number }) {
  if (product.image && /^(https?:\/\/|\/)/.test(product.image)) {
    return <div className="sf-tool-art sf-uploaded-art"><img src={product.image} alt={product.name} loading="lazy" /></div>;
  }
  return <div className={`sf-tool-art sf-art-${variant % 2}`} aria-hidden="true">
    <span className="sf-art-grid" />
    <div className="sf-tool-window">
      <div className="sf-window-bar"><span /><span /><span /><b>SOAHOEM TOOLS</b></div>
      <div className="sf-window-content">
        <aside><i className="sf-mini-icon"><Layers size={12} /></i><i /><i /><i /><i /></aside>
        <div className="sf-window-main">
          <div className="sf-window-title"><span /> <Settings2 size={12} /></div>
          <div className="sf-window-stats"><span /><span /><span /></div>
          {[0,1,2].map(n => <div className="sf-window-row" key={n}><i /><span /><em>Ready</em></div>)}
        </div>
      </div>
    </div>
    <span className="sf-art-icon">{variant % 2 ? <Code2 size={27} /> : <Monitor size={27} />}</span>
  </div>;
}

export default function Storefront({ data, onBuy, onNavigate, onDetails, dark, onToggleTheme }: Props) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("all");
  const [stockOnly, setStockOnly] = useState(false);
  const [hiddenNotices, setHiddenNotices] = useState<string[]>([]);
  const allProducts = data.products.filter(p => p.active);
  const accountProducts = useMemo(() => allProducts.filter(p => p.kind === "account" && (!query || `${p.name} ${p.region} ${p.description.join(" ")}`.toLowerCase().includes(query.toLowerCase())) && (region === "all" || p.region === region) && (!stockOnly || p.stock > 0)), [allProducts, query, region, stockOnly]);
  const tools = allProducts.filter(p => p.kind === "tool");
  const dismiss = (key: string) => setHiddenNotices(v => [...v,key]);
  const name = data.settings.storeName || "SOAHOEM.COM";
  const hasFilters = !!query || region !== "all" || stockOnly;
  const resetFilters = () => { setQuery(""); setRegion("all"); setStockOnly(false); };
  const tutorial = () => onNavigate("guide");

  return <div className="sf-storefront">
    <div className="sf-container">
      <header className="sf-navbar">
        <button className="sf-brand-button" aria-label="Store home" onClick={() => {resetFilters();onNavigate("store");}}><StoreLogo name={name} /></button>
        <div className="sf-header-actions">
          <span className="sf-demo-label">DEMO STORE</span>
          <button className="sf-icon-button sf-theme-button" onClick={onToggleTheme} aria-label={dark ? "Use light theme" : "Use dark theme"} title={dark ? "Light theme" : "Dark theme"}>{dark ? <Sun size={21} /> : <Moon size={21} />}</button>
          {data.user?.role === "admin" && <button className="sf-admin-link" onClick={() => onNavigate("admin")}><LayoutDashboard size={17} /><span>Admin</span></button>}
          <button className="sf-button sf-header-login" onClick={() => onNavigate(data.user ? "dashboard" : "login")}>{data.user ? <UserRound size={17} /> : <LogIn size={17} />}<span>{data.user ? "My Account" : "Login/Register"}</span></button>
        </div>
      </header>

      <main className="sf-main">
        <section className="sf-announcements" aria-label="Store announcements">
          {!hiddenNotices.includes("buy") && <div className="sf-notice">
            <Bell className="sf-notice-icon" size={25} fill="currentColor" strokeWidth={1.5} />
            <div className="sf-notice-body">
              <h2>ចង់ដឹងពីរបៀបទិញ Facebook Account?</h2>
              <button className="sf-video-heading" onClick={tutorial}>មើលការណែនាំ <span className="sf-video-symbol"><BookOpen size={23} /></span><span>របៀបទិញទំនិញ</span></button>
              <p>{data.settings.announcement || "ជ្រើសរើសទំនិញដែលអ្នកចង់បាន បញ្ចូលចំនួន និងពិនិត្យតម្លៃសរុប មុនពេលបញ្ជាក់ការទិញ។ ទំនិញដែលបានទិញរួចនឹងមាននៅក្នុងគណនីរបស់អ្នក។"}</p>
            </div>
            <button className="sf-notice-close" onClick={() => dismiss("buy")} aria-label="Dismiss purchase guide"><X size={18} /></button>
          </div>}
          {!hiddenNotices.includes("guide") && <div className="sf-notice sf-sharing-notice">
            <Bell className="sf-notice-icon" size={25} fill="currentColor" strokeWidth={1.5} />
            <div className="sf-notice-body">
              <h2>Sharing Method</h2>
              <ul className="sf-guide-list">
                <li><button onClick={tutorial}>ការណែនាំសម្រាប់អ្នកប្រើប្រាស់ថ្មី</button></li>
                <li><button onClick={tutorial}><BookOpen size={15} />របៀបជ្រើសរើស និងទិញទំនិញ</button></li>
                <li><button onClick={() => onNavigate("wallet")}><Wallet size={15} />របៀបបញ្ចូលទឹកប្រាក់ក្នុងគណនី</button></li>
                <li><button onClick={() => onNavigate("orders")}><Download size={15} />មើល និងទាញយកទំនិញដែលបានទិញ</button></li>
                <li><button onClick={() => onNavigate("support")}><MessageCircle size={15} />ទំនាក់ទំនងផ្នែកជំនួយ</button></li>
              </ul>
            </div>
            <button className="sf-notice-close" onClick={() => dismiss("guide")} aria-label="Dismiss sharing guide"><X size={18} /></button>
          </div>}
        </section>

        <section className="sf-products-section" aria-labelledby="sf-products-title">
          <div className="sf-catalog-toolbar">
            <div className="sf-section-label"><h1 id="sf-products-title">Price of Service</h1><span>{allProducts.filter(p => p.kind === "account").length} products</span></div>
            <div className="sf-catalog-controls">
              <label className="sf-search"><Search size={17} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products…" aria-label="Search products" /></label>
              <select className="sf-select" value={region} onChange={e => setRegion(e.target.value)} aria-label="Filter by region"><option value="all">All regions</option><option value="KH">Cambodia</option><option value="USA">United States</option></select>
              <label className="sf-stock-filter"><input type="checkbox" checked={stockOnly} onChange={e => setStockOnly(e.target.checked)} /><span>In stock</span></label>
            </div>
          </div>
          <div className="sf-product-grid">
            {accountProducts.map(product => <article className="sf-product-card" key={product.id}>
              <h2><FacebookMark /><span>{product.name}</span></h2>
              <div className="sf-product-price"><span className="sf-currency">$</span><strong>{(product.priceCents / 100).toFixed(2)}</strong><span className="sf-unit">/account</span><span className={`sf-stock ${product.stock > 0 ? "sf-stock-available" : "sf-stock-empty"}`}>{product.stock > 0 ? <><Check size={14} strokeWidth={3} /><span>In Stock {product.stock.toLocaleString()}</span></> : <><CircleSlash size={14} /><span>No Stock</span></>}</span></div>
              <ul className="sf-product-features">{product.description.map((line,i) => <li key={`${product.id}-${i}`}>{line}</li>)}</ul>
              <div className="sf-product-bottom"><button className="sf-button sf-buy-button" onClick={() => product.stock > 0 ? onBuy(product) : onNavigate("support")}>{product.stock > 0 ? <ShoppingCart size={17} /> : <MessageCircle size={17} />}<span>{product.stock > 0 ? "Buy Now" : "Contact Us"}</span></button></div>
            </article>)}
          </div>
          {accountProducts.length === 0 && <div className="sf-empty"><Search size={32} /><h3>No matching products</h3><p>សាកល្បងពាក្យស្វែងរក ឬតំបន់ផ្សេងទៀត។</p><button className="sf-button" onClick={resetFilters}>Clear filters</button></div>}
          {hasFilters && accountProducts.length > 0 && <div className="sf-filter-summary">Showing {accountProducts.length} {accountProducts.length === 1 ? "product" : "products"}<button onClick={resetFilters}>Clear filters</button></div>}
        </section>

        {tools.length > 0 && <section className="sf-tools-section" aria-labelledby="sf-tools-title"><div className="sf-tools-heading"><h2 id="sf-tools-title"><Monitor size={23} />Tools</h2><span>Software & licenses</span></div><div className="sf-tools-grid">{tools.map((product,index) => <article className="sf-tool-card" key={product.id}>
          <button className="sf-art-button" onClick={() => onDetails(product)} aria-label={`View ${product.name}`}><ToolArtwork product={product} variant={index} /></button>
          <div className="sf-tool-copy"><h3>{product.name}</h3><p>{product.description[0] || "Software licenses with monthly and lifetime plans."}</p><div className="sf-tool-footer"><span><strong>{money(product.priceCents)}</strong><small> / month</small></span><button className="sf-button sf-tool-button" onClick={() => onDetails(product)}>View Details</button></div></div>
        </article>)}</div></section>}

        <section className="sf-help-band"><div><span className="sf-help-icon"><CircleHelp size={23} /></span><div><h2>ត្រូវការជំនួយ?</h2><p>ទាក់ទងយើងសម្រាប់សំណួរអំពីទំនិញ និងការបញ្ជាទិញ។</p></div></div><button className="sf-outline-button" onClick={() => onNavigate("support")}><MessageCircle size={17} />Contact Support</button></section>
      </main>

      <footer className="sf-footer"><div className="sf-footer-main"><div><span className="sf-footer-brand">© {new Date().getFullYear()} {name.replace(/\.com$/i,"")}</span><p>ហាងទំនិញឌីជីថលរបស់អ្នក</p></div><div className="sf-footer-payments"><span>We accept Cambodia Bank:</span><div><b className="sf-aba-logo">ABA<span>′</span></b><b className="sf-khqr-logo">KHQR</b><span className="sf-payment-note">Setup required</span></div></div><button className="sf-footer-contact" onClick={() => onNavigate("support")} aria-label="Contact support"><MessageCircle size={20} /></button></div><div className="sf-demo-disclosure"><span className="sf-demo-label">DEMO</span><span>ទិន្នន័យគំរូ និងប្រាក់សាកល្បង។ ការទិញនៅទីនេះមិនគិតប្រាក់ពិតទេ។</span></div></footer>
    </div>
  </div>;
}
