"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import type { Bootstrap } from "../lib/store-types";
import { referenceDisplayName } from "../lib/reference-ui";
import "../app/reference-api.css";

type Props = { data: Bootstrap };
const DEMO_KEY = "DEMO-NOT-A-REAL-KEY";

function CopyControl({ value, label = "Copy code" }: { value: string; label?: string }) {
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
  return <button type="button" className={`ra-copy ${state === "copied" ? "ra-copied" : ""}`} onClick={copy} aria-label={state === "copied" ? "Copied" : state === "failed" ? "Copy failed; select the text to copy" : label} title={state === "copied" ? "Copied" : state === "failed" ? "Copy failed — select the text" : label}>{state === "copied" ? <Check size={17} /> : <Copy size={17} />}{state !== "idle" && <span role="status">{state === "copied" ? "Copied!" : "Copy failed"}</span>}</button>;
}
function CodeBlock({ code, label }: { code: string; label?: string }) { return <div className="ra-code-block"><pre><code>{code}</code></pre><CopyControl value={code} label={label} /></div>; }

export default function ReferenceApi({ data }: Props) {
  const [origin, setOrigin] = useState("");
  const activeProducts = data.products.filter(product => product.active);
  const [productId, setProductId] = useState(activeProducts[0]?.id || "");
  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => { if (!data.products.some(product => product.id === productId && product.active)) setProductId(data.products.find(product => product.active)?.id || ""); }, [data.products, productId]);
  const baseUrl = `${origin}/api/store`;
  const product = activeProducts.find(item => item.id === productId);
  const balanceExample = JSON.stringify({ user: data.user ? { balanceCents: data.user.balanceCents } : null }, null, 2);
  const stockExample = JSON.stringify({ products: activeProducts.slice(0, 2).map(item => ({ id: item.id, name: referenceDisplayName(item.id, item.name), priceCents: item.priceCents, stock: item.stock, active: item.active })) }, null, 2);
  const purchaseBody = { action: "order.create", productId: product?.id || "SELECT_A_PRODUCT", quantity: 1, ...(product?.kind === "tool" ? { license: "monthly", months: 1 } : {}), requestId: "YOUR_UNIQUE_REQUEST_ID" };
  const purchaseRequest = `fetch("/api/store", {\n  method: "POST",\n  credentials: "same-origin",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(${JSON.stringify(purchaseBody, null, 2).replaceAll("\n", "\n  ")})\n});`;
  const purchaseExample = JSON.stringify({ ok: true, data: { id: "demo-order-id", replayed: false, order: { id: "demo-order-id", productId: product?.id || "SELECT_A_PRODUCT", productName: product ? referenceDisplayName(product.id, product.name) : "Example product", quantity: 1, totalCents: product?.priceCents || 0, status: "completed", delivery: ["DEMO-NOT-REAL-SAMPLE"] } } }, null, 2);

  return <article className="ra-documentation" aria-labelledby="ra-title">
    <header className="ra-heading"><h1 id="ra-title">API Documentation</h1><p>Use these examples to understand the store’s balance, inventory, and purchase requests.</p></header>
    <div className="ra-key-strip"><code>{DEMO_KEY}</code><CopyControl value={DEMO_KEY} label="Copy demo placeholder" /></div>
    <p className="ra-preview-note"><strong>UI preview · Session authentication.</strong> This is an obvious placeholder, with no access to this store. Customer requests use your signed-in browser session. External API keys and OTP services are not connected.</p>

    <section className="ra-endpoint"><h2>Base URL</h2><CodeBlock code={baseUrl} label="Copy base URL" /></section>

    <section className="ra-endpoint"><h2>Authentication</h2><p>Use your signed-in browser session. The demo placeholder is not an authentication token.</p><CodeBlock code={'fetch("/api/store", { credentials: "same-origin" });'} label="Copy authentication example" /></section>

    <section className="ra-endpoint"><h2>Check Balance</h2><p>Read the signed-in customer’s current balance from <code>user.balanceCents</code>. Money is stored as whole cents; divide by 100 to display USD.</p><h3>Request</h3><CodeBlock code={'const response = await fetch("/api/store", {\n  method: "GET",\n  credentials: "same-origin",\n  headers: { "Accept": "application/json" }\n});\nconst store = await response.json();\nconst balanceUSD = (store.user?.balanceCents ?? 0) / 100;'} label="Copy balance request example" /><h3>Response</h3><CodeBlock code={balanceExample} label="Copy balance response excerpt" /><p className="ra-caption">Response excerpt from the current page data. Balances in this store are Demo credit; they do not represent a real payment account.</p></section>

    <section className="ra-endpoint"><h2>Check Stock</h2><p>The catalog appears in the <code>products</code> array. Each product includes its identifier, price in cents, available stock, and active status.</p><h3>Request</h3><CodeBlock code={'const response = await fetch("/api/store", {\n  credentials: "same-origin"\n});\nconst store = await response.json();\nconst availableProducts = store.products.filter(\n  product => product.active && product.stock > 0\n);'} label="Copy stock request example" /><h3>Response</h3><CodeBlock code={stockExample} label="Copy stock response excerpt" /><p className="ra-caption">Response excerpt showing up to two active products. Stock and prices reflect the data currently loaded on this page. Product names use the storefront display labels; stored server names are unchanged.</p></section>

    <section className="ra-endpoint"><h2>Purchase</h2><p>The store accepts an <code>order.create</code> action. The server checks the signed-in user, stock, and Demo credit balance, then calculates the price from its own product record.</p><div className="ra-example-product"><label htmlFor="ra-product">Example product</label><div><select id="ra-product" value={productId} onChange={event => setProductId(event.target.value)} disabled={!activeProducts.length}>{activeProducts.length ? activeProducts.map(item => <option key={item.id} value={item.id}>{referenceDisplayName(item.id, item.name)}</option>) : <option value="">No active products</option>}</select><ChevronDown size={17} /></div></div><h3>Request</h3><CodeBlock code={purchaseRequest} label="Copy purchase request example" /><p className="ra-caption">Replace <code>YOUR_UNIQUE_REQUEST_ID</code> with a unique request identifier. Reuse it only when retrying the same intended purchase. These examples are displayed as text and do not submit an order.</p><h3>Response</h3><CodeBlock code={purchaseExample} label="Copy demo purchase response" /><p className="ra-caption">Illustrative success response only. The displayed order identifier and delivery code are sample values. Product names use the same display labels as the storefront.</p></section>

    <section className="ra-endpoint ra-otp-section"><h2>Check OTP</h2><p>OTP retrieval is not connected in this version. This section preserves the documentation layout without accessing any mailbox or generating verification codes.</p><h3>Request</h3><CodeBlock code={'// No OTP endpoint is connected.\n// No email credentials or verification codes are requested.\n// This documentation does not submit a request.'} label="Copy OTP availability note" /><h3>Capability status</h3><CodeBlock code={JSON.stringify({ capability: "OTP", available: false, mode: "ui-preview", message: "No mailbox service is connected." }, null, 2)} label="Copy OTP capability status" /><p className="ra-caption">This is a UI status description, not an API response. No OTP is displayed or delivered.</p></section>
  </article>;
}
