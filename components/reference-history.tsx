"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Download, Eye, LockKeyhole, X } from "lucide-react";
import type { Bootstrap, Order } from "@/lib/store-types";
import { money } from "@/lib/store-types";
import { referenceDisplayName } from "@/lib/reference-ui";
import "@/app/reference-history.css";

type HistoryTab = "accounts" | "tools" | "emails";
const historyTabs: { id: HistoryTab; label: string }[] = [
  { id: "accounts", label: "Facebook Account" },
  { id: "tools", label: "My Tools" },
  { id: "emails", label: "Email History" },
];

function orderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Phnom_Penh",
  }).format(date);
}

export function ReferenceOrderHistory({ data, onOrder }: { data: Bootstrap; onOrder: (order: Order) => void }) {
  const [selected, setSelected] = useState<HistoryTab>("accounts");
  const instanceId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const orders = useMemo(() => {
    const kinds = new Map(data.products.map(product => [product.id, product.kind]));
    return {
      accounts: data.orders.filter(order => (order.productKind || kinds.get(order.productId) || "account") === "account"),
      tools: data.orders.filter(order => (order.productKind || kinds.get(order.productId)) === "tool"),
    };
  }, [data.orders, data.products]);

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % historyTabs.length;
    else if (event.key === "ArrowLeft") next = (index + historyTabs.length - 1) % historyTabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = historyTabs.length - 1;
    else return;
    event.preventDefault();
    setSelected(historyTabs[next].id);
    tabRefs.current[next]?.focus();
  }

  const title = selected === "tools" ? "My Licenses" : selected === "emails" ? "Mail Domain/Hotmail History" : "Purchase History";

  return <main className="reference-order-history">
    <div className="reference-history-tabs" role="tablist" aria-label="Purchase history categories">
      {historyTabs.map((tab, index) => <button
        type="button"
        key={tab.id}
        ref={element => { tabRefs.current[index] = element; }}
        id={`${instanceId}-tab-${tab.id}`}
        role="tab"
        aria-selected={selected === tab.id}
        aria-controls={`${instanceId}-panel`}
        tabIndex={selected === tab.id ? 0 : -1}
        className={selected === tab.id ? "is-selected" : ""}
        onClick={() => setSelected(tab.id)}
        onKeyDown={event => moveTab(event, index)}
      >{tab.label}</button>)}
    </div>

    <div className="reference-history-content" id={`${instanceId}-panel`} role="tabpanel" aria-labelledby={`${instanceId}-tab-${selected}`}>
      <section className="reference-history-card">
        <h1>{title}</h1>
        <div className="reference-history-table-scroll" role="region" aria-label={title} tabIndex={0}>
          {selected === "tools" ? <table className="reference-history-table reference-license-table">
            <thead><tr><th scope="col">Tools</th><th scope="col">Status</th><th scope="col">Key</th><th scope="col">Expired</th><th scope="col">Action</th></tr></thead>
            <tbody>{orders.tools.map(order => <tr key={order.id}>
              <td>{referenceDisplayName(order.productId, order.productName)}</td>
              <td><span className={`reference-history-status status-${order.status}`}>{order.status === "completed" ? "Completed" : order.status === "pending" ? "Pending" : "Cancelled"}</span></td>
              <td><button type="button" className="reference-history-text-action" onClick={() => onOrder(order)}>View demo key</button></td>
              <td>—</td>
              <td><button type="button" className="reference-history-row-action" onClick={() => onOrder(order)} aria-label={`View ${referenceDisplayName(order.productId, order.productName)} license`}><Eye size={15} />View</button></td>
            </tr>)}</tbody>
          </table> : <PurchaseHistoryTable orders={selected === "accounts" ? orders.accounts : []} onOrder={onOrder} />}
        </div>
      </section>
    </div>
  </main>;
}

function PurchaseHistoryTable({ orders, onOrder }: { orders: Order[]; onOrder: (order: Order) => void }) {
  return <table className="reference-history-table reference-purchase-history-table">
    <thead><tr><th scope="col">Transaction ID</th><th scope="col">Download</th><th scope="col">Product</th><th scope="col">Amount</th><th scope="col">Total Price</th><th scope="col">Date</th></tr></thead>
    <tbody>{orders.length ? orders.map(order => <tr key={order.id}>
      <td><button type="button" className="reference-history-id" onClick={() => onOrder(order)} title={order.id}>{order.id}</button></td>
      <td><button type="button" className="reference-history-row-action" onClick={() => onOrder(order)} aria-label={`Open delivery for order ${order.id}`}><Download size={15} />Download</button></td>
      <td>{referenceDisplayName(order.productId, order.productName)}</td>
      <td>{order.quantity}</td>
      <td className="reference-history-nowrap">{money(order.totalCents)}</td>
      <td className="reference-history-nowrap">{orderDate(order.createdAt)}</td>
    </tr>) : <tr><td colSpan={6} className="reference-history-empty">No transactions found</td></tr>}</tbody>
  </table>;
}

export function ReferenceGmailOtp({ data }: { data: Bootstrap }) {
  const [showInfo, setShowInfo] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();
  const dialogDescriptionId = useId();
  const storeName = data.settings.storeName || "this store";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showInfo && !dialog.open) dialog.showModal();
    else if (!showInfo && dialog.open) dialog.close();
  }, [showInfo]);

  return <main className="reference-gmail-otp">
    <h1 className="reference-otp-page-title">Service Availability</h1>
    <section className="reference-otp-service-card" aria-labelledby={`${dialogTitleId}-service`}>
      <div className="reference-otp-service-heading">
        <span className="reference-otp-service-icon" aria-hidden="true"><LockKeyhole size={23} strokeWidth={1.8} /></span>
        <h2 id={`${dialogTitleId}-service`}><span>FB GMAIL OTP —</span><span>STANDARD</span></h2>
      </div>
      <p className="reference-otp-service-description">📩 Rent Mail Share for Facebook<br />⏱️ Live: 15 Minutes 💰 Rate: $0.065 / Mail</p>
      <div className="reference-otp-service-bottom"><span>Stock Available</span><button type="button" onClick={() => setShowInfo(true)}>Buy Now</button></div>
    </section>

    <section className="reference-otp-history-card" aria-labelledby={`${dialogTitleId}-history`}>
      <div className="reference-otp-history-heading"><h2 id={`${dialogTitleId}-history`}>Purchase History</h2><span>Total purchases: 0</span></div>
      <div className="reference-history-table-scroll" role="region" aria-label="Gmail OTP purchase history" tabIndex={0}>
        <table className="reference-otp-table">
          <thead><tr><th scope="col">Status</th><th scope="col">Mail</th><th scope="col">Service</th><th scope="col">Amount</th><th scope="col">OTP</th><th scope="col">Created At</th><th scope="col">Action</th></tr></thead>
          <tbody><tr><td colSpan={7}>No purchase found</td></tr></tbody>
        </table>
      </div>
    </section>
    <p className="reference-otp-disclosure">Demo preview only · Mail and OTP service is not connected. No payment or mailbox is created.</p>

    <dialog
      ref={dialogRef}
      className="reference-otp-dialog"
      aria-labelledby={dialogTitleId}
      aria-describedby={dialogDescriptionId}
      onCancel={() => setShowInfo(false)}
      onClose={() => setShowInfo(false)}
      onClick={event => { if (event.target === event.currentTarget) setShowInfo(false); }}
    >
      <div className="reference-otp-dialog-content">
        <div className="reference-otp-dialog-heading"><h2 id={dialogTitleId}>Mail service is not connected</h2><button type="button" onClick={() => setShowInfo(false)} aria-label="Close mail service information"><X size={20} /></button></div>
        <p id={dialogDescriptionId}>This page previews the mail service interface for {storeName}. It does not connect to a mailbox, retrieve OTP codes, or provide a live service.</p>
        <p>No order has been created and your balance has not been charged.</p>
        <p className="reference-otp-dialog-khmer">នេះជាទំព័រសាកល្បងប៉ុណ្ណោះ។ សេវាអ៊ីមែលមិនទាន់បានភ្ជាប់ ហើយមិនមានការកាត់ទឹកប្រាក់ទេ។</p>
        <div className="reference-otp-dialog-actions"><button type="button" onClick={() => setShowInfo(false)}>Close</button></div>
      </div>
    </dialog>
  </main>;
}
