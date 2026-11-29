"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, Monitor } from "lucide-react";
import { money, type Product } from "../lib/store-types";
import "../app/reference-tool-detail.css";

export type ToolPlanSelection = { plan: "monthly" | "lifetime"; months: number };
type Props = { product: Product; onBuy: (product: Product, options?: ToolPlanSelection) => void; onBack: () => void };
const seedDetails = "ផលិតផលគំរូសម្រាប់សាកល្បងការបញ្ជាទិញ និងការទទួលទំនិញ។ លេខកូដដែលទទួលបានមិនអាចប្រើជាមួយសេវាកម្មខាងក្រៅបានទេ។";
const tutorialLinks = [
  ["EsxW4koJY-g", "ទិញ និងទាញយកកម្មវិធី"],
  ["D5lf9YfIMpI", "ដំឡើងកម្មវិធីលើកុំព្យូទ័រ"],
  ["MErXnmr2jdA", "រៀបចំការតភ្ជាប់ ADB"],
  ["QxLWNxeVtG4", "បើកដំណើរការអាជ្ញាបណ្ណ"],
  ["ZJzkEQULQKE", "ភ្ជាប់កម្មវិធីជាមួយ LDPlayer"],
  ["Al-4cbB-rjI", "ស្វែងយល់ពីការប្រើ LDPlayer"],
  ["Pe9cTsFxuiw", "ការរៀបចំឧបករណ៍ Phone Farm"],
  ["REMnska7trg", "ការកំណត់ឈ្មោះជាភាសាអង់គ្លេស"],
  ["KO7D8BCgzd0", "ការរៀបចំអ៊ីមែល"],
  ["_XqIEiB08HA", "ជម្រើសនៃការកំណត់អ៊ីមែល"],
  ["oruZ-unJh4Y", "ធ្វើបច្ចុប្បន្នភាពកម្មវិធី"],
] as const;
const planPrice = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(cents / 100);
function ExternalLink({ href, children }: { href: string; children: ReactNode }) { return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>; }

export default function ReferenceToolDetail({ product, onBuy }: Props) {
  const [plan, setPlan] = useState<"monthly" | "lifetime" | null>(null);
  const [months, setMonths] = useState(1);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => { setPlan(null); setMonths(1); setImageFailed(false); }, [product.id, product.image]);
  const lifetime = product.lifetimePriceCents;
  const total = plan === "lifetime" ? (lifetime ?? 0) : product.priceCents * months;
  const available = product.active && product.stock > 0;
  const hasEditedDetails = !!product.details && product.details !== seedDetails;
  const referenceGuide = product.id === "tool-01" && !hasEditedDetails;
  const description = hasEditedDetails
    ? product.details
    : referenceGuide
      ? "ជ្រើសរើសរយៈពេលប្រើប្រាស់តាមតម្រូវការរបស់អ្នក។ វីដេអូខាងក្រោមគ្របដណ្តប់លើការទិញ ការដំឡើង ការបើកអាជ្ញាបណ្ណ និងការកំណត់ឧបករណ៍ពីគេហទំព័រយោង។ សូមអានព័ត៌មានផលិតផល និងពិនិត្យជម្រើសអាជ្ញាបណ្ណមុនបន្តការបញ្ជាទិញ។"
      : "ជ្រើសរើសអាជ្ញាបណ្ណតាមរយៈពេលដែលអ្នកត្រូវការ។ Monthly គិតថ្លៃតាមចំនួនខែដែលបានជ្រើសរើស ហើយ Lifetime បង្ហាញតម្លៃសម្រាប់ការទិញមួយលើក។ សូមពិនិត្យឈ្មោះផលិតផល និងតម្លៃមុនចុច Pay Now។ ព័ត៌មានបញ្ជាទិញ និងអាជ្ញាបណ្ណគំរូនឹងបង្ហាញក្នុង My orders។";

  return <section className="sf-tool-detail" aria-labelledby="sf-detail-title">
    <h1 id="sf-detail-title">{product.name}</h1>
    <div className="sf-detail-layout">
      <article className="sf-detail-description">
        <div className="sf-detail-image">{product.image && !imageFailed ? <img src={product.image} alt={product.name} onError={() => setImageFailed(true)} /> : <div className="sf-detail-image-fallback"><Monitor size={40} /><span>រូបភាពមិនទាន់មាន</span></div>}</div>
        <h2>Description</h2>
        <p>{description}</p>
        {referenceGuide && <>
          <ul className="sf-detail-tutorials">{tutorialLinks.map(([id, label]) => <li key={id}><ExternalLink href={`https://youtu.be/${id}`}>🎬 {label}</ExternalLink></li>)}</ul>
          <div className="sf-detail-support">
            <h3>ព័ត៌មានជំនួយពីគេហទំព័រយោង</h3>
            <p>Reference website support: <strong>Monday–Friday, 9:00 AM–9:00 PM</strong>.</p>
            <p><ExternalLink href="https://t.me/soahoemmmo">ទំនាក់ទំនងក្រុមជំនួយរបស់ soahoem.com តាម Telegram</ExternalLink></p>
            <p className="sf-support-attribution">ម៉ោងទាំងនេះជាព័ត៌មានរបស់គេហទំព័រយោង និងមិនមែនជាការធានាសេវាកម្មសម្រាប់គេហទំព័រគំរូនេះទេ។</p>
          </div>
        </>}
      </article>
      <div className="sf-detail-sidebar">
        <aside className="sf-detail-purchase" aria-label="License purchase">
          <h2>ជ្រើសរើសរយៈពេលប្រើប្រាស់</h2>
          <fieldset className="sf-plan-options"><legend className="sf-visually-hidden">License period</legend>
            <label className="sf-plan-label"><input type="radio" name={`license-${product.id}`} value="monthly" checked={plan === "monthly"} onChange={() => setPlan("monthly")} /><span className="sf-plan-box"><span>MONTHLY</span><strong>{planPrice(product.priceCents)}</strong></span></label>
            <label className={`sf-plan-label ${lifetime === null ? "sf-plan-disabled" : ""}`}><input type="radio" name={`license-${product.id}`} value="lifetime" checked={plan === "lifetime"} disabled={lifetime === null} onChange={() => setPlan("lifetime")} /><span className="sf-plan-box"><span>LIFETIME</span><strong>{lifetime === null ? "—" : planPrice(lifetime)}</strong></span></label>
          </fieldset>
          {plan !== "lifetime" && <div className="sf-months-field"><label htmlFor={`months-${product.id}`}>Number of Months</label><div className="sf-detail-select"><select id={`months-${product.id}`} value={months} onChange={event => setMonths(Number(event.target.value))}>{[1, 2, 3, 6, 12].map(value => <option value={value} key={value}>{value} {value === 1 ? "month" : "months"}</option>)}</select><ChevronDown size={17} /></div></div>}
          {plan && <p className="sf-license-amount" aria-live="polite">Total: <strong>{money(total)}</strong> <span>Demo USD</span></p>}
          <button type="button" className="sf-pay-now" disabled={!available || !plan || (plan === "lifetime" && lifetime === null)} onClick={() => { if (plan) onBuy(product, { plan, months: plan === "lifetime" ? 1 : months }); }}>Pay Now</button>
          {!available && <p className="sf-detail-unavailable">This license is currently out of stock.</p>}
        </aside>
        <p className="sf-license-demo">ការទិញនេះប្រើ Demo credit និងផ្ដល់អាជ្ញាបណ្ណគំរូសម្រាប់សាកល្បងប្រព័ន្ធ។</p>
      </div>
    </div>
  </section>;
}
