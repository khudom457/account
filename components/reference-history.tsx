"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Download, Eye, LockKeyhole, X } from "lucide-react";
import type { Bootstrap, Order } from "@/lib/store-types";
import { money } from "@/lib/store-types";
import { referenceDisplayName } from "@/lib/reference-ui";
import { useLocale } from "@/components/locale-provider";
import type { Language } from "@/lib/i18n";
import "@/app/reference-history.css";

type HistoryTab = "accounts" | "tools" | "emails";
const historyTabs: { id: HistoryTab; label: string; khmer: string }[] = [
  { id: "accounts", label: "Facebook Account", khmer: "គណនី Facebook" },
  { id: "tools", label: "My Tools", khmer: "ឧបករណ៍របស់ខ្ញុំ" },
  { id: "emails", label: "Email History", khmer: "ប្រវត្តិអ៊ីមែល" },
];

function orderDate(value: string, language: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(language === "km" ? "km-KH" : "en-GB", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Phnom_Penh",
  }).format(date);
}

export function ReferenceOrderHistory({ data, onOrder }: { data: Bootstrap; onOrder: (order: Order) => void }) {
  const { language, t } = useLocale();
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

  const title = selected === "tools" ? t("អាជ្ញាបណ្ណរបស់ខ្ញុំ", "My Licenses") : selected === "emails" ? t("ប្រវត្តិអ៊ីមែល Domain/Hotmail", "Mail Domain/Hotmail History") : t("ប្រវត្តិការទិញ", "Purchase History");

  return <main className="reference-order-history">
    <div className="reference-history-tabs" role="tablist" aria-label={t("ប្រភេទប្រវត្តិការទិញ", "Purchase history categories")}>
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
      >{t(tab.khmer, tab.label)}</button>)}
    </div>

    <div className="reference-history-content" id={`${instanceId}-panel`} role="tabpanel" aria-labelledby={`${instanceId}-tab-${selected}`}>
      <section className="reference-history-card">
        <h1>{title}</h1>
        <div className="reference-history-table-scroll" role="region" aria-label={title} tabIndex={0}>
          {selected === "tools" ? <table className="reference-history-table reference-license-table">
            <thead><tr><th scope="col">{t("ឧបករណ៍", "Tools")}</th><th scope="col">{t("ស្ថានភាព", "Status")}</th><th scope="col">{t("លេខកូដ", "Key")}</th><th scope="col">{t("ថ្ងៃផុតកំណត់", "Expired")}</th><th scope="col">{t("សកម្មភាព", "Action")}</th></tr></thead>
            <tbody>{orders.tools.map(order => <tr key={order.id}>
              <td>{referenceDisplayName(order.productId, order.productName, language)}</td>
              <td><span className={`reference-history-status status-${order.status}`}>{order.status === "completed" ? t("បានបញ្ចប់", "Completed") : order.status === "pending" ? t("កំពុងរង់ចាំ", "Pending") : t("បានបោះបង់", "Cancelled")}</span></td>
              <td><button type="button" className="reference-history-text-action" onClick={() => onOrder(order)}>{t("មើលលេខកូដសាកល្បង", "View demo key")}</button></td>
              <td>—</td>
              <td><button type="button" className="reference-history-row-action" onClick={() => onOrder(order)} aria-label={t(`មើលអាជ្ញាបណ្ណ ${referenceDisplayName(order.productId, order.productName, language)}`, `View ${referenceDisplayName(order.productId, order.productName, language)} license`)}><Eye size={15} />{t("មើល", "View")}</button></td>
            </tr>)}</tbody>
          </table> : <PurchaseHistoryTable orders={selected === "accounts" ? orders.accounts : []} onOrder={onOrder} />}
        </div>
      </section>
    </div>
  </main>;
}

function PurchaseHistoryTable({ orders, onOrder }: { orders: Order[]; onOrder: (order: Order) => void }) {
  const { language, t } = useLocale();
  return <table className="reference-history-table reference-purchase-history-table">
    <thead><tr><th scope="col">{t("លេខប្រតិបត្តិការ", "Transaction ID")}</th><th scope="col">{t("ទាញយក", "Download")}</th><th scope="col">{t("ទំនិញ", "Product")}</th><th scope="col">{t("ចំនួន", "Amount")}</th><th scope="col">{t("តម្លៃសរុប", "Total Price")}</th><th scope="col">{t("កាលបរិច្ឆេទ", "Date")}</th></tr></thead>
    <tbody>{orders.length ? orders.map(order => <tr key={order.id}>
      <td><button type="button" className="reference-history-id" onClick={() => onOrder(order)} title={order.id}>{order.id}</button></td>
      <td><button type="button" className="reference-history-row-action" onClick={() => onOrder(order)} aria-label={t(`បើកទិន្នន័យការបញ្ជាទិញ ${order.id}`, `Open delivery for order ${order.id}`)}><Download size={15} />{t("ទាញយក", "Download")}</button></td>
      <td>{referenceDisplayName(order.productId, order.productName, language)}</td>
      <td>{order.quantity}</td>
      <td className="reference-history-nowrap">{money(order.totalCents)}</td>
      <td className="reference-history-nowrap">{orderDate(order.createdAt, language)}</td>
    </tr>) : <tr><td colSpan={6} className="reference-history-empty">{t("មិនមានប្រតិបត្តិការ", "No transactions found")}</td></tr>}</tbody>
  </table>;
}

export function ReferenceGmailOtp({ data }: { data: Bootstrap }) {
  const { t } = useLocale();
  const [showInfo, setShowInfo] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();
  const dialogDescriptionId = useId();
  const storeName = data.settings.storeName || t("ហាងនេះ", "this store");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showInfo && !dialog.open) dialog.showModal();
    else if (!showInfo && dialog.open) dialog.close();
  }, [showInfo]);

  return <main className="reference-gmail-otp">
    <h1 className="reference-otp-page-title">{t("សេវាកម្មដែលមាន", "Service Availability")}</h1>
    <section className="reference-otp-service-card" aria-labelledby={`${dialogTitleId}-service`}>
      <div className="reference-otp-service-heading">
        <span className="reference-otp-service-icon" aria-hidden="true"><LockKeyhole size={23} strokeWidth={1.8} /></span>
        <h2 id={`${dialogTitleId}-service`}><span>FB GMAIL OTP —</span><span>{t("ស្តង់ដារ", "STANDARD")}</span></h2>
      </div>
      <p className="reference-otp-service-description">{t("📩 ជួលអ៊ីមែលរួមសម្រាប់ Facebook", "📩 Rent Mail Share for Facebook")}<br />{t("⏱️ រយៈពេល៖ ១៥ នាទី 💰 តម្លៃ៖ $0.065 / អ៊ីមែល", "⏱️ Live: 15 Minutes 💰 Rate: $0.065 / Mail")}</p>
      <div className="reference-otp-service-bottom"><span>{t("មានស្តុក", "Stock Available")}</span><button type="button" onClick={() => setShowInfo(true)}>{t("ទិញឥឡូវនេះ", "Buy Now")}</button></div>
    </section>

    <section className="reference-otp-history-card" aria-labelledby={`${dialogTitleId}-history`}>
      <div className="reference-otp-history-heading"><h2 id={`${dialogTitleId}-history`}>{t("ប្រវត្តិការទិញ", "Purchase History")}</h2><span>{t("ការទិញសរុប៖ ០", "Total purchases: 0")}</span></div>
      <div className="reference-history-table-scroll" role="region" aria-label={t("ប្រវត្តិការទិញ Gmail OTP", "Gmail OTP purchase history")} tabIndex={0}>
        <table className="reference-otp-table">
          <thead><tr><th scope="col">{t("ស្ថានភាព", "Status")}</th><th scope="col">{t("អ៊ីមែល", "Mail")}</th><th scope="col">{t("សេវាកម្ម", "Service")}</th><th scope="col">{t("ចំនួន", "Amount")}</th><th scope="col">OTP</th><th scope="col">{t("ថ្ងៃបង្កើត", "Created At")}</th><th scope="col">{t("សកម្មភាព", "Action")}</th></tr></thead>
          <tbody><tr><td colSpan={7}>{t("មិនមានការទិញ", "No purchase found")}</td></tr></tbody>
        </table>
      </div>
    </section>
    <p className="reference-otp-disclosure">{t("ទំព័រសាកល្បងប៉ុណ្ណោះ · សេវាអ៊ីមែល និង OTP មិនទាន់ភ្ជាប់។ មិនមានការទូទាត់ ឬបង្កើតប្រអប់អ៊ីមែលទេ។", "Demo preview only · Mail and OTP service is not connected. No payment or mailbox is created.")}</p>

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
        <div className="reference-otp-dialog-heading"><h2 id={dialogTitleId}>{t("សេវាអ៊ីមែលមិនទាន់ភ្ជាប់", "Mail service is not connected")}</h2><button type="button" onClick={() => setShowInfo(false)} aria-label={t("បិទព័ត៌មានសេវាអ៊ីមែល", "Close mail service information")}><X size={20} /></button></div>
        <p id={dialogDescriptionId}>{t(`ទំព័រនេះបង្ហាញគំរូសេវាអ៊ីមែលសម្រាប់ ${storeName}។ វាមិនភ្ជាប់ប្រអប់អ៊ីមែល ទាញយកលេខកូដ OTP ឬផ្ដល់សេវាពិតទេ។`, `This page previews the mail service interface for ${storeName}. It does not connect to a mailbox, retrieve OTP codes, or provide a live service.`)}</p>
        <p>{t("មិនមានការបង្កើតការបញ្ជាទិញ ឬកាត់សមតុល្យរបស់អ្នកទេ។", "No order has been created and your balance has not been charged.")}</p>
        <div className="reference-otp-dialog-actions"><button type="button" onClick={() => setShowInfo(false)}>{t("បិទ", "Close")}</button></div>
      </div>
    </dialog>
  </main>;
}
