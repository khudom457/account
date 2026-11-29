"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, Monitor } from "lucide-react";
import { money, type Product } from "../lib/store-types";
import { isReferenceProductDetails } from "../lib/reference-ui";
import { safeContentUrl } from "../lib/store-content";
import { useLocale } from "./locale-provider";
import "../app/reference-tool-detail.css";

export type ToolPlanSelection = { plan: "monthly" | "lifetime"; months: number };
type Props = { product: Product; onBuy: (product: Product, options?: ToolPlanSelection) => void; onBack: () => void; supportUrl?: string };
const tutorialLinks = [
  ["EsxW4koJY-g", "ទិញ និងទាញយកកម្មវិធី", "Buy and download the software"],
  ["D5lf9YfIMpI", "ដំឡើងកម្មវិធីលើកុំព្យូទ័រ", "Install the software on your computer"],
  ["MErXnmr2jdA", "រៀបចំការតភ្ជាប់ ADB", "Set up the ADB connection"],
  ["QxLWNxeVtG4", "បើកដំណើរការអាជ្ញាបណ្ណ", "Activate the license"],
  ["ZJzkEQULQKE", "ភ្ជាប់កម្មវិធីជាមួយ LDPlayer", "Connect the software to LDPlayer"],
  ["Al-4cbB-rjI", "ស្វែងយល់ពីការប្រើ LDPlayer", "Learn how to use LDPlayer"],
  ["Pe9cTsFxuiw", "ការរៀបចំឧបករណ៍ Phone Farm", "Set up Phone Farm devices"],
  ["REMnska7trg", "ការកំណត់ឈ្មោះជាភាសាអង់គ្លេស", "Configure English names"],
  ["KO7D8BCgzd0", "ការរៀបចំអ៊ីមែល", "Set up email"],
  ["_XqIEiB08HA", "ជម្រើសនៃការកំណត់អ៊ីមែល", "Email configuration options"],
  ["oruZ-unJh4Y", "ធ្វើបច្ចុប្បន្នភាពកម្មវិធី", "Update the software"],
] as const;
const planPrice = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(cents / 100);
function ExternalLink({ href, children }: { href: string; children: ReactNode }) { return safeContentUrl(href, false) ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <span>{children}</span>; }

export default function ReferenceToolDetail({ product, onBuy, supportUrl }: Props) {
  const { t } = useLocale();
  const [plan, setPlan] = useState<"monthly" | "lifetime" | null>(null);
  const [months, setMonths] = useState(1);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => { setPlan(null); setMonths(1); }, [product.id]);
  useEffect(() => setImageFailed(false), [product.image]);
  const lifetime = product.lifetimePriceCents;
  const total = plan === "lifetime" ? (lifetime ?? 0) : product.priceCents * months;
  const available = product.active && product.stock > 0;
  const hasEditedDetails = !!product.details && !isReferenceProductDetails(product.details);
  const referenceGuide = !product.hideTutorial && product.id === "tool-01" && !hasEditedDetails && !product.tutorialUrl;
  const description = hasEditedDetails
    ? product.details
    : referenceGuide
      ? t("ជ្រើសរើសរយៈពេលប្រើប្រាស់តាមតម្រូវការរបស់អ្នក។ វីដេអូខាងក្រោមគ្របដណ្តប់លើការទិញ ការដំឡើង ការបើកអាជ្ញាបណ្ណ និងការកំណត់ឧបករណ៍ពីគេហទំព័រយោង។ សូមអានព័ត៌មានផលិតផល និងពិនិត្យជម្រើសអាជ្ញាបណ្ណមុនបន្តការបញ្ជាទិញ។", "Choose the license period that suits your needs. The videos below cover purchases, installation, license activation, and device configuration on the reference website. Read the product information and review your license selection before ordering.")
      : t("ជ្រើសរើសអាជ្ញាបណ្ណតាមរយៈពេលដែលអ្នកត្រូវការ។ អាជ្ញាបណ្ណប្រចាំខែគិតថ្លៃតាមចំនួនខែដែលបានជ្រើសរើស ហើយអាជ្ញាបណ្ណពេញមួយជីវិតបង្ហាញតម្លៃសម្រាប់ការទិញមួយលើក។ សូមពិនិត្យឈ្មោះផលិតផល និងតម្លៃមុនចុចបង់ប្រាក់ឥឡូវនេះ។ ព័ត៌មានបញ្ជាទិញ និងអាជ្ញាបណ្ណគំរូនឹងបង្ហាញក្នុងការបញ្ជាទិញរបស់ខ្ញុំ។", "Choose your license period. Monthly pricing is based on the number of months selected, while Lifetime shows a one-time purchase price. Check the product name and price before selecting Pay Now. Your order and sample license will appear in My Orders.");

  return <section className="sf-tool-detail" aria-labelledby="sf-detail-title">
    <h1 id="sf-detail-title">{product.name}</h1>
    <div className="sf-detail-layout">
      <article className="sf-detail-description">
        {!product.hideImage && <div className="sf-detail-image">{product.image && safeContentUrl(product.image, false) && !imageFailed ? <img src={product.image} alt={product.name} onError={() => setImageFailed(true)} /> : <div className="sf-detail-image-fallback"><Monitor size={40} /><span>{t("រូបភាពមិនទាន់មាន", "Image unavailable")}</span></div>}</div>}
        <h2>{t("ការពិពណ៌នា", "Description")}</h2>
        <p className="sf-editable-description">{description}</p>
        {!product.hideTutorial && product.tutorialUrl && <p className="sf-custom-tutorial"><ExternalLink href={product.tutorialUrl}>{t("មើលវីដេអូណែនាំ", "Watch tutorial")}</ExternalLink></p>}
        {referenceGuide && <>
          <ul className="sf-detail-tutorials">{tutorialLinks.map(([id, km, en]) => <li key={id}><ExternalLink href={`https://youtu.be/${id}`}>🎬 {t(km,en)}</ExternalLink></li>)}</ul>
          <div className="sf-detail-support">
            <h3>{t("ព័ត៌មានជំនួយពីគេហទំព័រយោង", "Reference website support")}</h3>
            <p>{t("ម៉ោងផ្ដល់ជំនួយរបស់គេហទំព័រយោង៖", "Reference website support hours:")} <strong>{t("ចន្ទ–សុក្រ ម៉ោង ៩ព្រឹក–៩យប់", "Monday–Friday, 9:00 AM–9:00 PM")}</strong>.</p>
            <p><ExternalLink href={supportUrl || "https://t.me/soahoemmmo"}>{supportUrl ? t("ទាក់ទងផ្នែកជំនួយ", "Contact support") : t("ទំនាក់ទំនងក្រុមជំនួយរបស់ soahoem.com តាម Telegram", "Contact soahoem.com support on Telegram")}</ExternalLink></p>
            <p className="sf-support-attribution">{t("ម៉ោងទាំងនេះជាព័ត៌មានរបស់គេហទំព័រយោង និងមិនមែនជាការធានាសេវាកម្មសម្រាប់គេហទំព័រគំរូនេះទេ។", "These hours belong to the reference website and do not represent guaranteed support for this demonstration website.")}</p>
          </div>
        </>}
        {!referenceGuide && supportUrl && <p><ExternalLink href={supportUrl}>{t("ទាក់ទងផ្នែកជំនួយ", "Contact support")}</ExternalLink></p>}
      </article>
      <div className="sf-detail-sidebar">
        <aside className="sf-detail-purchase" aria-label={t("ការទិញអាជ្ញាបណ្ណ", "License purchase")}>
          <h2>{t("ជ្រើសរើសរយៈពេលប្រើប្រាស់", "Choose your license period")}</h2>
          <fieldset className="sf-plan-options"><legend className="sf-visually-hidden">{t("រយៈពេលអាជ្ញាបណ្ណ", "License period")}</legend>
            <label className="sf-plan-label"><input type="radio" name={`license-${product.id}`} value="monthly" checked={plan === "monthly"} onChange={() => setPlan("monthly")} /><span className="sf-plan-box"><span>{t("ប្រចាំខែ", "MONTHLY")}</span><strong>{planPrice(product.priceCents)}</strong></span></label>
            <label className={`sf-plan-label ${lifetime === null ? "sf-plan-disabled" : ""}`}><input type="radio" name={`license-${product.id}`} value="lifetime" checked={plan === "lifetime"} disabled={lifetime === null} onChange={() => setPlan("lifetime")} /><span className="sf-plan-box"><span>{t("ពេញមួយជីវិត", "LIFETIME")}</span><strong>{lifetime === null ? "—" : planPrice(lifetime)}</strong></span></label>
          </fieldset>
          {plan !== "lifetime" && <div className="sf-months-field"><label htmlFor={`months-${product.id}`}>{t("ចំនួនខែ", "Number of Months")}</label><div className="sf-detail-select"><select id={`months-${product.id}`} value={months} onChange={event => setMonths(Number(event.target.value))}>{[1, 2, 3, 6, 12].map(value => <option value={value} key={value}>{value} {t("ខែ", value === 1 ? "month" : "months")}</option>)}</select><ChevronDown size={17} /></div></div>}
          {plan && <p className="sf-license-amount" aria-live="polite">{t("សរុប៖", "Total:")} <strong>{money(total)}</strong> <span>{t("ដុល្លារសាកល្បង", "Demo USD")}</span></p>}
          <button type="button" className="sf-pay-now" disabled={!available || !plan || (plan === "lifetime" && lifetime === null)} onClick={() => { if (plan) onBuy(product, { plan, months: plan === "lifetime" ? 1 : months }); }}>{t("បង់ប្រាក់ឥឡូវនេះ", "Pay Now")}</button>
          {!available && <p className="sf-detail-unavailable">{t("អាជ្ញាបណ្ណនេះអស់ស្តុកបណ្ដោះអាសន្ន។", "This license is currently out of stock.")}</p>}
        </aside>
        <p className="sf-license-demo">{t("ការទិញនេះប្រើសមតុល្យសាកល្បង និងផ្ដល់អាជ្ញាបណ្ណគំរូសម្រាប់សាកល្បងប្រព័ន្ធ។", "This purchase uses demo credit and provides a sample license for testing the store.")}</p>
      </div>
    </div>
  </section>;
}
