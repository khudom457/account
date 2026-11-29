"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, Loader2 } from "lucide-react";
import type { Bootstrap } from "@/lib/store-types";
import { money } from "@/lib/store-types";
import "@/app/reference-account-forms.css";

export type ReferenceAccountMutation = (input: Record<string, unknown>, message?: string) => Promise<unknown>;
export type ReferenceAccountFormProps = { data: Bootstrap; mutate: ReferenceAccountMutation; busy: boolean };

const depositDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat("en-GB", {
    year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh",
  }).format(date);
};

function PaymentBrand() {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className="raf-bank-fallback" aria-label="ABA KHQR">ABA<span>KHQR</span></span>
    : <img className="raf-bank-image" src="https://soahoem.com/assets/img/icons/aba-khqr.png" width={40} height={40} alt="ABA KHQR" onError={() => setFailed(true)} />;
}

export function ReferenceDeposit({ data, mutate, busy }: ReferenceAccountFormProps) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const requestReference = useRef<string | null>(null);
  const locked = busy || submitting;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;
    setError(""); setSuccess("");
    const number = Number(amount);
    const cents = Math.round(number * 100);
    if (!amount.trim() || !Number.isFinite(number) || !Number.isSafeInteger(cents) || cents < 100 || cents > 1000000 || Math.abs(number * 100 - cents) > 0.000001) {
      setError("Enter an amount from $1.00 to $10,000.00, with up to two decimal places.");
      return;
    }
    if (!data.user) { setError("Please open your account before submitting a demo deposit."); return; }
    if (!requestReference.current) requestReference.current = `DEMO-${crypto.randomUUID()}`;
    setSubmitting(true);
    try {
      await mutate({ action: "topup.create", amountCents: cents, reference: requestReference.current }, "Demo deposit request submitted. Waiting for administrator approval.");
      requestReference.current = null;
      setAmount("");
      setSuccess("Demo request submitted. You can check its status in Deposit History.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The demo request could not be submitted. Please try again.");
    } finally { setSubmitting(false); }
  };

  return <div className="reference-account-forms reference-deposit">
    <section className="raf-deposit-panel" aria-labelledby="raf-topup-title">
      <form className="raf-deposit-form" onSubmit={submit}>
        <h2 id="raf-topup-title">Top Up Wallet</h2>
        <div className="raf-deposit-controls">
          <label className="raf-label" htmlFor="raf-topup-amount">Amount (USD) <span className="raf-required">*</span></label>
          <input className="raf-input" id="raf-topup-amount" type="number" inputMode="decimal" min="1" max="10000" step="0.01" placeholder="Top Up Amount" value={amount} onChange={event => { setAmount(event.target.value); setError(""); setSuccess(""); }} required disabled={locked} />
          <h3 className="raf-method-title">Payment Methods</h3>
          <div className="raf-payment-method" aria-label="ABA KHQR payment method visual preview">
            <PaymentBrand />
            <div><strong>Scan to pay with any banking app.</strong><span>Supports Cambodian banks only</span></div>
          </div>
          <div className="raf-pay-row"><button className="raf-primary raf-pay-button" type="submit" disabled={locked}>{locked && <Loader2 className="raf-spin" size={15} />}Pay Now</button><small>Demo credit only · No real payment</small></div>
          {error && <p className="raf-feedback raf-feedback-error" role="alert">{error}</p>}
          {success && <p className="raf-feedback raf-feedback-success" role="status">{success}</p>}
        </div>
      </form>
      <aside className="raf-important-notice" aria-labelledby="raf-notice-title">
        <h3 id="raf-notice-title">Important Notice</h3>
        <div className="raf-notice-content">
          <ul>
            <li>ទំព័រនេះសម្រាប់សាកល្បងការបញ្ចូលសមតុល្យប៉ុណ្ណោះ។</li>
            <li>សូមកុំផ្ទេរប្រាក់ពិត។ ប្រព័ន្ធមិនបានភ្ជាប់ការទូទាត់ធនាគារទេ។</li>
            <li>ចុច Pay Now ដើម្បីស្នើសុំ Demo credit ហើយរង់ចាំ Admin អនុម័ត។</li>
            <li>ការដាក់ប្រាក់អប្បបរមា៖ USD 1</li>
          </ul>
          <div className="raf-contact-support"><strong>Contact Support</strong><div className="raf-contact-links"><p><svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12c0-5.523-4.477-10-10-10z" /></svg><span>Facebook: <a href="https://www.facebook.com/soahoemkh/" target="_blank" rel="noopener noreferrer">Soa Hoem</a></span></p><p><Send size={20} fill="currentColor" /><span>Telegram: <a href="https://t.me/soahoemmmo" target="_blank" rel="noopener noreferrer">Soa Hoem</a></span></p></div></div>
        </div>
      </aside>
    </section>
    <section className="raf-deposit-history" aria-labelledby="raf-history-title">
      <div className="raf-history-heading"><h2 id="raf-history-title">Deposit History</h2><span>Total deposits: {data.topups.length}</span></div>
      <div className="raf-table-scroll"><table>
        <thead><tr><th>PAYMENT TYPE</th><th>TYPE</th><th>STATUS</th><th>AMOUNT</th><th>REMARK</th><th>CREATED AT</th></tr></thead>
        <tbody>{data.topups.length ? data.topups.map(topup => <tr key={topup.id}>
          <td>Demo credit</td><td>Deposit</td><td><span className={`raf-status raf-status-${topup.status}`}>{topup.status === "approved" ? "Approved" : topup.status === "rejected" ? "Rejected" : "Pending"}</span></td><td>{money(topup.amountCents)}</td><td className="raf-remark"><span>{topup.note || topup.reference}</span></td><td className="raf-date">{depositDate(topup.createdAt)}</td>
        </tr>) : <tr><td colSpan={6} className="raf-empty">No deposit found</td></tr>}</tbody>
      </table></div>
    </section>
  </div>;
}

export function ReferenceProfile({ data, mutate, busy }: ReferenceAccountFormProps) {
  const [name, setName] = useState(data.user?.name || "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const locked = busy || submitting;
  useEffect(() => { setName(data.user?.name || ""); }, [data.user?.id, data.user?.name]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;
    setError(""); setSuccess("");
    const trimmed = name.trim();
    if (!data.user) { setError("Please open your account before updating your profile."); return; }
    if (!trimmed || trimmed.length > 100) { setError("Enter a display name containing 1–100 characters."); return; }
    setSubmitting(true);
    try {
      await mutate({ action: "profile.save", name: trimmed }, "Your profile name has been updated.");
      setSuccess("Your display name has been updated.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Your profile could not be updated. Please try again.");
    } finally { setSubmitting(false); }
  };

  return <div className="reference-account-forms reference-profile">
    <section className="raf-profile-card" aria-labelledby="raf-profile-title">
      <header><h2 id="raf-profile-title">My Profile</h2></header>
      <form className="raf-profile-body" onSubmit={submit}>
        <div className="raf-profile-name"><label className="raf-label" htmlFor="raf-profile-name">Name</label><input className="raf-input" id="raf-profile-name" type="text" value={name} onChange={event => { setName(event.target.value); setError(""); setSuccess(""); }} required maxLength={100} disabled={locked} autoComplete="name" /></div>
        <hr />
        <h3>Change Password</h3>
        <div className="raf-profile-new-password"><label className="raf-label" htmlFor="raf-new-password">New Password</label><input className="raf-input raf-disabled-password" id="raf-new-password" type="password" placeholder="New password" disabled autoComplete="off" aria-describedby="raf-password-note" /></div>
        <div className="raf-profile-confirm-password"><label className="raf-label" htmlFor="raf-confirm-password">Confirm Password</label><input className="raf-input raf-disabled-password" id="raf-confirm-password" type="password" placeholder="Confirm password" disabled autoComplete="off" aria-describedby="raf-password-note" /></div>
        <button className="raf-primary raf-profile-submit" type="submit" disabled={locked}>{locked && <Loader2 className="raf-spin" size={15} />}Update Profile</button>
      </form>
    </section>
    <p id="raf-password-note" className="raf-profile-note">Passwords are managed by your ChatGPT account.<br />Only your display name is updated here.</p>
    {error && <p className="raf-feedback raf-feedback-error raf-profile-feedback" role="alert">{error}</p>}
    {success && <p className="raf-feedback raf-feedback-success raf-profile-feedback" role="status">{success}</p>}
  </div>;
}
