"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import type { Bootstrap } from "../lib/store-types";
import { referenceDisplayName } from "../lib/reference-ui";
import { useLocale } from "@/components/locale-provider";
import "../app/reference-api.css";

type Props = { data: Bootstrap };
const DEMO_KEY = "DEMO-NOT-A-REAL-KEY";

function CopyControl({ value, label }: { value: string; label?: string }) {
  const { t } = useLocale();
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch { setState("failed"); }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  };
  const feedback = state === "copied" ? t("បានចម្លង", "Copied") : state === "failed" ? t("មិនអាចចម្លងបាន សូមជ្រើសអត្ថបទដើម្បីចម្លង", "Copy failed; select the text to copy") : label || t("ចម្លងកូដ", "Copy code");
  return <button type="button" className={`ra-copy ${state === "copied" ? "ra-copied" : ""}`} onClick={copy} aria-label={feedback} title={feedback}>{state === "copied" ? <Check size={17} /> : <Copy size={17} />}{state !== "idle" && <span role="status">{state === "copied" ? t("បានចម្លង!", "Copied!") : t("មិនអាចចម្លងបាន", "Copy failed")}</span>}</button>;
}
function CodeBlock({ code, label }: { code: string; label?: string }) { return <div className="ra-code-block"><pre><code>{code}</code></pre><CopyControl value={code} label={label} /></div>; }

export default function ReferenceApi({ data }: Props) {
  const { language, t } = useLocale();
  const [origin, setOrigin] = useState("");
  const activeProducts = data.products.filter(product => product.active);
  const [productId, setProductId] = useState(activeProducts[0]?.id || "");
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => { if (!data.products.some(product => product.id === productId && product.active)) setProductId(data.products.find(product => product.active)?.id || ""); }, [data.products, productId]);
  const baseUrl = `${origin}/api/store`;
  const product = activeProducts.find(item => item.id === productId);
  const balanceExample = JSON.stringify({ user: data.user ? { balanceCents: data.user.balanceCents } : null }, null, 2);
  const stockExample = JSON.stringify({ products: activeProducts.slice(0, 2).map(item => ({ id: item.id, name: referenceDisplayName(item.id, item.name, language), priceCents: item.priceCents, stock: item.stock, active: item.active })) }, null, 2);
  const purchaseBody = { action: "order.create", productId: product?.id || "SELECT_A_PRODUCT", quantity: 1, ...(product?.kind === "tool" ? { license: "monthly", months: 1 } : {}), requestId: "YOUR_UNIQUE_REQUEST_ID" };
  const purchaseRequest = `fetch("/api/store", {\n  method: "POST",\n  credentials: "same-origin",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(${JSON.stringify(purchaseBody, null, 2).replaceAll("\n", "\n  ")})\n});`;
  const purchaseExample = JSON.stringify({ ok: true, data: { id: "demo-order-id", replayed: false, order: { id: "demo-order-id", productId: product?.id || "SELECT_A_PRODUCT", productName: product ? referenceDisplayName(product.id, product.name, language) : t("ទំនិញគំរូ", "Example product"), quantity: 1, totalCents: product?.priceCents || 0, status: "completed", delivery: ["DEMO-NOT-REAL-SAMPLE"] } } }, null, 2);

  return <article className="ra-documentation" aria-labelledby="ra-title">
    <header className="ra-heading"><h1 id="ra-title">{t("ឯកសារណែនាំ API", "API Documentation")}</h1><p>{t("ប្រើឧទាហរណ៍ទាំងនេះដើម្បីយល់ពីសំណើសមតុល្យ ស្តុក និងការទិញក្នុងហាង។", "Use these examples to understand the store’s balance, inventory, and purchase requests.")}</p></header>
    <div className="ra-key-strip"><code>{DEMO_KEY}</code><CopyControl value={DEMO_KEY} label={t("ចម្លងលេខកូដគំរូ", "Copy demo placeholder")} /></div>
    <p className="ra-preview-note"><strong>{t("ផ្ទាំងគំរូ · ផ្ទៀងផ្ទាត់តាមការចូលគណនី។", "UI preview · Session authentication.")}</strong> {t("លេខកូដនេះជាគំរូប៉ុណ្ណោះ ហើយមិនផ្ដល់សិទ្ធិចូលហាងទេ។ សំណើអតិថិជនប្រើការចូលគណនីក្នុងកម្មវិធីរុករក។ លេខកូដ API ខាងក្រៅ និងសេវា OTP មិនទាន់ភ្ជាប់។", "This is an obvious placeholder, with no access to this store. Customer requests use your signed-in browser session. External API keys and OTP services are not connected.")}</p>

    <section className="ra-endpoint"><h2>{t("តំណគោល", "Base URL")}</h2><CodeBlock code={baseUrl} label={t("ចម្លងតំណគោល", "Copy base URL")} /></section>

    <section className="ra-endpoint"><h2>{t("ការផ្ទៀងផ្ទាត់គណនី", "Authentication")}</h2><p>{t("ប្រើការចូលគណនីក្នុងកម្មវិធីរុករករបស់អ្នក។ លេខកូដគំរូមិនមែនជាលេខកូដផ្ទៀងផ្ទាត់ទេ។", "Use your signed-in browser session. The demo placeholder is not an authentication token.")}</p><CodeBlock code={'fetch("/api/store", { credentials: "same-origin" });'} label={t("ចម្លងឧទាហរណ៍ផ្ទៀងផ្ទាត់", "Copy authentication example")} /></section>

    <section className="ra-endpoint"><h2>{t("ពិនិត្យសមតុល្យ", "Check Balance")}</h2><p>{t("អានសមតុល្យបច្ចុប្បន្នរបស់អតិថិជនដែលបានចូលគណនីពី", "Read the signed-in customer’s current balance from")} <code>user.balanceCents</code>{t("។ ទឹកប្រាក់រក្សាទុកជាចំនួនសេនគត់ ចែកនឹង ១០០ ដើម្បីបង្ហាញជាដុល្លារ។", ". Money is stored as whole cents; divide by 100 to display USD.")}</p><h3>{t("សំណើ", "Request")}</h3><CodeBlock code={'const response = await fetch("/api/store", {\n  method: "GET",\n  credentials: "same-origin",\n  headers: { "Accept": "application/json" }\n});\nconst store = await response.json();\nconst balanceUSD = (store.user?.balanceCents ?? 0) / 100;'} label={t("ចម្លងឧទាហរណ៍សំណើសមតុល្យ", "Copy balance request example")} /><h3>{t("ចម្លើយតប", "Response")}</h3><CodeBlock code={balanceExample} label={t("ចម្លងចម្លើយតបសមតុល្យ", "Copy balance response excerpt")} /><p className="ra-caption">{t("ចម្លើយតបនេះដកស្រង់ពីទិន្នន័យទំព័របច្ចុប្បន្ន។ សមតុល្យក្នុងហាងនេះជាទឹកប្រាក់សាកល្បង មិនមែនជាគណនីទូទាត់ពិតទេ។", "Response excerpt from the current page data. Balances in this store are Demo credit; they do not represent a real payment account.")}</p></section>

    <section className="ra-endpoint"><h2>{t("ពិនិត្យស្តុក", "Check Stock")}</h2><p>{t("បញ្ជីទំនិញស្ថិតក្នុងអារេ", "The catalog appears in the")} <code>products</code>{t("។ ទំនិញនីមួយៗមានលេខសម្គាល់ តម្លៃជាសេន ស្តុកដែលមាន និងស្ថានភាពបង្ហាញ។", " array. Each product includes its identifier, price in cents, available stock, and active status.")}</p><h3>{t("សំណើ", "Request")}</h3><CodeBlock code={'const response = await fetch("/api/store", {\n  credentials: "same-origin"\n});\nconst store = await response.json();\nconst availableProducts = store.products.filter(\n  product => product.active && product.stock > 0\n);'} label={t("ចម្លងឧទាហរណ៍សំណើស្តុក", "Copy stock request example")} /><h3>{t("ចម្លើយតប", "Response")}</h3><CodeBlock code={stockExample} label={t("ចម្លងចម្លើយតបស្តុក", "Copy stock response excerpt")} /><p className="ra-caption">{t("ចម្លើយតបនេះបង្ហាញទំនិញសកម្មរហូតដល់ពីរ។ ស្តុក និងតម្លៃយកតាមទិន្នន័យដែលបានផ្ទុកក្នុងទំព័រនេះ។ ឈ្មោះទំនិញប្រើស្លាកបង្ហាញរបស់ហាង។", "Response excerpt showing up to two active products. Stock and prices reflect the data currently loaded on this page. Product names use the storefront display labels; stored server names are unchanged.")}</p></section>

    <section className="ra-endpoint"><h2>{t("ការទិញ", "Purchase")}</h2><p>{t("ហាងទទួលសកម្មភាព", "The store accepts an")} <code>order.create</code>{t("។ ប្រព័ន្ធពិនិត្យអ្នកចូលគណនី ស្តុក និងសមតុល្យសាកល្បង រួចគណនាតម្លៃតាមទិន្នន័យទំនិញរបស់ប្រព័ន្ធ។", " action. The server checks the signed-in user, stock, and Demo credit balance, then calculates the price from its own product record.")}</p><div className="ra-example-product"><label htmlFor="ra-product">{t("ទំនិញគំរូ", "Example product")}</label><div><select id="ra-product" value={productId} onChange={event => setProductId(event.target.value)} disabled={!activeProducts.length}>{activeProducts.length ? activeProducts.map(item => <option key={item.id} value={item.id}>{referenceDisplayName(item.id, item.name, language)}</option>) : <option value="">{t("មិនមានទំនិញសកម្ម", "No active products")}</option>}</select><ChevronDown size={17} /></div></div><h3>{t("សំណើ", "Request")}</h3><CodeBlock code={purchaseRequest} label={t("ចម្លងឧទាហរណ៍សំណើទិញ", "Copy purchase request example")} /><p className="ra-caption">{t("ជំនួស", "Replace")} <code>YOUR_UNIQUE_REQUEST_ID</code> {t("ដោយលេខសម្គាល់សំណើតែមួយគត់។ ប្រើលេខដដែលតែនៅពេលសាកល្បងការទិញដដែលម្ដងទៀត។ ឧទាហរណ៍នេះបង្ហាញជាអត្ថបទ និងមិនផ្ញើការបញ្ជាទិញទេ។", "with a unique request identifier. Reuse it only when retrying the same intended purchase. These examples are displayed as text and do not submit an order.")}</p><h3>{t("ចម្លើយតប", "Response")}</h3><CodeBlock code={purchaseExample} label={t("ចម្លងចម្លើយតបការទិញគំរូ", "Copy demo purchase response")} /><p className="ra-caption">{t("ចម្លើយជោគជ័យនេះជាឧទាហរណ៍ប៉ុណ្ណោះ។ លេខបញ្ជាទិញ និងកូដទំនិញដែលបង្ហាញជាទិន្នន័យគំរូ។ ឈ្មោះទំនិញប្រើស្លាកដូចទំព័រហាង។", "Illustrative success response only. The displayed order identifier and delivery code are sample values. Product names use the same display labels as the storefront.")}</p></section>

    <section className="ra-endpoint ra-otp-section"><h2>{t("ពិនិត្យ OTP", "Check OTP")}</h2><p>{t("ការទាញយក OTP មិនទាន់ភ្ជាប់ក្នុងកំណែនេះទេ។ ផ្នែកនេះបង្ហាញតែទម្រង់ឯកសារណែនាំ ដោយមិនចូលប្រអប់អ៊ីមែល ឬបង្កើតលេខកូដផ្ទៀងផ្ទាត់ទេ។", "OTP retrieval is not connected in this version. This section preserves the documentation layout without accessing any mailbox or generating verification codes.")}</p><h3>{t("សំណើ", "Request")}</h3><CodeBlock code={'// No OTP endpoint is connected.\n// No email credentials or verification codes are requested.\n// This documentation does not submit a request.'} label={t("ចម្លងកំណត់សម្គាល់អំពី OTP", "Copy OTP availability note")} /><h3>{t("ស្ថានភាពមុខងារ", "Capability status")}</h3><CodeBlock code={JSON.stringify({ capability: "OTP", available: false, mode: "ui-preview", message: "No mailbox service is connected." }, null, 2)} label={t("ចម្លងស្ថានភាពមុខងារ OTP", "Copy OTP capability status")} /><p className="ra-caption">{t("នេះជាការពិពណ៌នាស្ថានភាពទំព័រ មិនមែនជាចម្លើយតប API ទេ។ មិនមានការបង្ហាញ ឬផ្ដល់លេខកូដ OTP ទេ។", "This is a UI status description, not an API response. No OTP is displayed or delivered.")}</p></section>
  </article>;
}
