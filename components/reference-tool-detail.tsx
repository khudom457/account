"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Monitor, Store } from "lucide-react";
import { money, type Product } from "../lib/store-types";
import "../app/reference-tool-detail.css";

export type ToolPlanSelection = { plan: "monthly" | "lifetime"; months: number };
type Props = { product: Product; onBuy: (product: Product, options?: ToolPlanSelection) => void; onBack: () => void };
const seedDetails = "ផលិតផលគំរូសម្រាប់សាកល្បងការបញ្ជាទិញ និងការទទួលទំនិញ។ លេខកូដដែលទទួលបានមិនអាចប្រើជាមួយសេវាកម្មខាងក្រៅបានទេ។";

export default function ReferenceToolDetail({ product, onBuy, onBack }: Props) {
  const [plan, setPlan] = useState<"monthly" | "lifetime">("monthly");
  const [months, setMonths] = useState(1);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => { setPlan("monthly"); setMonths(1); setImageFailed(false); }, [product.id, product.image]);
  const lifetime = product.lifetimePriceCents;
  const total = plan === "lifetime" ? (lifetime ?? 0) : product.priceCents * months;
  const available = product.active && product.stock > 0;
  const description = product.details && product.details !== seedDetails
    ? product.details
    : "ជ្រើសរើសអាជ្ញាបណ្ណសម្រាប់កម្មវិធីនេះ តាមរយៈពេលដែលអ្នកត្រូវការ។ ជម្រើស Monthly គិតថ្លៃតាមចំនួនខែដែលបានជ្រើសរើស ខណៈជម្រើស Lifetime បង្ហាញតម្លៃសម្រាប់ការទិញមួយលើក។ សូមពិនិត្យឈ្មោះផលិតផល កំណែ និងតម្លៃសរុប មុនចុច Pay Now។";

  return <section className="sf-tool-detail" aria-labelledby="sf-detail-title">
    <button type="button" className="sf-detail-back" onClick={onBack}><Store size={17} /> Back to store</button>
    <h1 id="sf-detail-title">{product.name}</h1>
    <div className="sf-detail-layout">
      <article className="sf-detail-description">
        <div className="sf-detail-image">{product.image && !imageFailed ? <img src={product.image} alt={product.name} onError={() => setImageFailed(true)} /> : <div className="sf-detail-image-fallback"><Monitor size={40} /><span>រូបភាពមិនទាន់មាន</span></div>}</div>
        <h2>Description</h2>
        <p>{description}</p>
        <p>បន្ទាប់ពីការបញ្ជាទិញបានបញ្ចប់ ព័ត៌មានបញ្ជាទិញ និងអាជ្ញាបណ្ណគំរូនឹងមានក្នុង <strong>My orders</strong>។ អ្នកអាចបើកមើលព័ត៌មានទាំងនេះម្ដងទៀតបានពីផ្ទាំងគណនីរបស់អ្នក។</p>
      </article>
      <aside className="sf-detail-purchase" aria-label="License purchase">
        <h2>Select License Period</h2>
        <p className="sf-detail-hint">ជ្រើសរើសរយៈពេលប្រើប្រាស់</p>
        <fieldset className="sf-plan-options"><legend className="sf-visually-hidden">License period</legend>
          <label className="sf-plan-label"><input type="radio" name={`license-${product.id}`} value="monthly" checked={plan === "monthly"} onChange={() => setPlan("monthly")} /><span className="sf-plan-box"><span className="sf-plan-top"><span>Monthly</span><span className="sf-plan-radio" /></span><strong>{money(product.priceCents)}</strong><small>per month</small></span></label>
          <label className={`sf-plan-label ${lifetime === null ? "sf-plan-disabled" : ""}`}><input type="radio" name={`license-${product.id}`} value="lifetime" checked={plan === "lifetime"} disabled={lifetime === null} onChange={() => setPlan("lifetime")} /><span className="sf-plan-box"><span className="sf-plan-top"><span>Lifetime</span><span className="sf-plan-radio" /></span><strong>{lifetime === null ? "—" : money(lifetime)}</strong><small>{lifetime === null ? "Not available" : "one-time license"}</small></span></label>
        </fieldset>
        {plan === "monthly" && <div className="sf-months-field"><label htmlFor={`months-${product.id}`}>Number of Months</label><div className="sf-detail-select"><select id={`months-${product.id}`} value={months} onChange={event => setMonths(Number(event.target.value))}>{Array.from({ length: 12 }, (_, index) => index + 1).map(value => <option value={value} key={value}>{value} {value === 1 ? "month" : "months"}</option>)}</select><ChevronDown size={17} /></div></div>}
        <div className="sf-license-total"><span>Total Amount</span><strong>{money(total)}</strong></div>
        <button type="button" className="sf-button sf-full sf-pay-now" disabled={!available || (plan === "lifetime" && lifetime === null)} onClick={() => onBuy(product, { plan, months: plan === "lifetime" ? 1 : months })}>Pay Now</button>
        {!available && <p className="sf-detail-unavailable">This license is currently out of stock.</p>}
        <p className="sf-license-demo">ការទិញនេះប្រើ Demo credit និងផ្ដល់អាជ្ញាបណ្ណគំរូសម្រាប់សាកល្បងប្រព័ន្ធ។</p>
      </aside>
    </div>
  </section>;
}
