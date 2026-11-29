"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, Loader2, Eye, EyeOff } from "lucide-react";
import type { Bootstrap } from "@/lib/store-types";
import { money } from "@/lib/store-types";
import { contentText, resolveStoreContent, safeContentUrl } from "@/lib/store-content";
import { useLocale } from "@/components/locale-provider";
import "@/app/reference-account-forms.css";

export type ReferenceAccountMutation = (input: Record<string, unknown>, message?: string) => Promise<unknown>;
export type ReferenceAccountFormProps = { data: Bootstrap; mutate: ReferenceAccountMutation; busy: boolean };

const depositDate = (value: string, language: "km" | "en") => {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : new Intl.DateTimeFormat(language === "km" ? "km-KH" : "en-GB", {
    year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh",
  }).format(date);
};

function useFormFeedback() {
  const { t, translateMessage } = useLocale();
  const messages: Record<string, string> = {
    "Enter an amount from $1.00 to $10,000.00, with up to two decimal places.": "សូមបញ្ចូលចំនួនទឹកប្រាក់ពី $1.00 ដល់ $10,000.00 ដោយមានខ្ទង់ទសភាគយ៉ាងច្រើនពីរ។",
    "Please open your account before submitting a demo deposit.": "សូមចូលគណនីមុនពេលដាក់សំណើបញ្ចូលទឹកប្រាក់សាកល្បង។",
    "Demo request submitted. You can check its status in Deposit History.": "បានដាក់សំណើសាកល្បងរួច។ អ្នកអាចពិនិត្យស្ថានភាពក្នុងប្រវត្តិបញ្ចូលទឹកប្រាក់។",
    "The demo request could not be submitted. Please try again.": "មិនអាចដាក់សំណើសាកល្បងបានទេ។ សូមព្យាយាមម្ដងទៀត។",
    "Sign in before editing your profile.": "សូមចូលគណនី មុនពេលកែព័ត៌មានរបស់អ្នក។",
    "Enter a name between 1 and 100 characters.": "សូមបញ្ចូលឈ្មោះពី ១ ដល់ ១០០ តួអក្សរ។",
    "Your name has been saved.": "ឈ្មោះរបស់អ្នកត្រូវបានរក្សាទុក។",
    "Unable to save. Please try again.": "មិនអាចរក្សាទុកបាន។ សូមព្យាយាមម្ដងទៀត។",
    "Enter your current password.": "សូមបញ្ចូលពាក្យសម្ងាត់បច្ចុប្បន្ន។",
    "Your new password must contain 6 to 128 characters.": "ពាក្យសម្ងាត់ថ្មីត្រូវមានពី ៦ ដល់ ១២៨ តួអក្សរ។",
    "The passwords do not match. Please check them again.": "ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។ សូមពិនិត្យម្ដងទៀត។",
    "Unable to change your password. Please try again.": "មិនអាចប្ដូរពាក្យសម្ងាត់បាន។ សូមព្យាយាមម្ដងទៀត។",
    "Your password has been changed. Sessions on other devices have been signed out.": "ពាក្យសម្ងាត់ត្រូវបានប្ដូររួចរាល់។ ការចូលគណនីលើឧបករណ៍ផ្សេងទៀតត្រូវបានបញ្ចប់។",
    "Your password has been changed. Other sessions using your store password have been signed out.": "ពាក្យសម្ងាត់បានប្ដូរ។ ការចូលគណនីផ្សេងទៀតដែលប្រើពាក្យសម្ងាត់ហាងត្រូវបានបញ្ចប់។",
    "Unable to connect. Please try again.": "មិនអាចភ្ជាប់បាន។ សូមព្យាយាមម្ដងទៀត។",
  };
  return (message: string) => messages[message] ? t(messages[message], message) : translateMessage(message);
}

function PaymentBrand({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return failed || !safeContentUrl(src, false)
    ? <span className="raf-bank-fallback" aria-label="ABA KHQR">ABA<span>KHQR</span></span>
    : <img className="raf-bank-image" src={src} width={40} height={40} alt="ABA KHQR" onError={() => setFailed(true)} />;
}

export function ReferenceDeposit({ data, mutate, busy }: ReferenceAccountFormProps) {
  const { language, t, translateMessage } = useLocale();
  const content = resolveStoreContent(data.settings.content);
  const help = contentText(content.pages.depositHelp, language);
  const telegram = data.settings.supportTelegram ? (data.settings.supportTelegram.startsWith("https://") ? data.settings.supportTelegram : `https://t.me/${data.settings.supportTelegram.replace(/^@/, "")}`) : "";
  const contactLinks = content.footer.links.filter(link => link.id === "facebook" || (link.id === "telegram" && !telegram));
  const [qrFailed, setQrFailed] = useState(false);
  useEffect(() => setQrFailed(false), [data.settings.paymentQrUrl]);
  const feedback = useFormFeedback();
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
      await mutate({ action: "topup.create", amountCents: cents, reference: requestReference.current }, t("បានដាក់សំណើបញ្ចូលទឹកប្រាក់សាកល្បង។ កំពុងរង់ចាំអ្នកគ្រប់គ្រងអនុម័ត។", "Demo deposit request submitted. Waiting for administrator approval."));
      requestReference.current = null;
      setAmount("");
      setSuccess("Demo request submitted. You can check its status in Deposit History.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The demo request could not be submitted. Please try again.");
    } finally { setSubmitting(false); }
  };

  return <div className="reference-account-forms reference-deposit">
    <section className="raf-deposit-panel" aria-labelledby="raf-topup-title">
      <form className="raf-deposit-form" onSubmit={submit} noValidate>
        <h2 id="raf-topup-title">{t("បញ្ចូលទឹកប្រាក់ទៅកាបូប", "Top Up Wallet")}</h2>
        <div className="raf-deposit-controls">
          <label className="raf-label" htmlFor="raf-topup-amount">{t("ចំនួនទឹកប្រាក់ (USD)", "Amount (USD)")} <span className="raf-required">*</span></label>
          <input className="raf-input" id="raf-topup-amount" type="number" inputMode="decimal" min="1" max="10000" step="0.01" placeholder={t("ចំនួនទឹកប្រាក់ដែលត្រូវបញ្ចូល", "Top Up Amount")} value={amount} onChange={event => { setAmount(event.target.value); setError(""); setSuccess(""); }} required disabled={locked} />
          <h3 className="raf-method-title">{t("វិធីទូទាត់", "Payment Methods")}</h3>
          <div className="raf-payment-method" aria-label={t("រូបភាពសាកល្បងវិធីទូទាត់ ABA KHQR", "ABA KHQR payment method visual preview")}>
            <PaymentBrand src={content.footer.bankImageUrl} />
            <div><strong>{t("ស្កេនដើម្បីទូទាត់តាមកម្មវិធីធនាគារ។", "Scan to pay with any banking app.")}</strong><span>{t("គាំទ្រតែធនាគារនៅកម្ពុជា", "Supports Cambodian banks only")}</span></div>
          </div>
          {(data.settings.paymentName || data.settings.paymentAccount || data.settings.paymentQrUrl) && <div className="raf-payment-details"><strong>{t("ព័ត៌មានទូទាត់របស់ហាង", "Store payment details")}</strong><dl>{data.settings.paymentName && <div><dt>{t("ឈ្មោះគណនី", "Account name")}</dt><dd>{data.settings.paymentName}</dd></div>}{data.settings.paymentAccount && <div><dt>{t("លេខគណនី", "Account number")}</dt><dd>{data.settings.paymentAccount}</dd></div>}</dl>{data.settings.paymentQrUrl && safeContentUrl(data.settings.paymentQrUrl, false) && !qrFailed && <img src={data.settings.paymentQrUrl} alt={t("រូបភាព QR របស់ហាង", "Store QR image")} onError={() => setQrFailed(true)} />}<p>{t("បង្ហាញព័ត៌មានប៉ុណ្ណោះ។ មិនមានការទទួល ឬផ្ទៀងផ្ទាត់ការទូទាត់ប្រាក់ពិតទេ។", "For display only. Real payments are not received or verified.")}</p></div>}
          <div className="raf-pay-row"><button className="raf-primary raf-pay-button" type="submit" disabled={locked}>{locked && <Loader2 className="raf-spin" size={15} />}{t("ទូទាត់ឥឡូវ", "Pay Now")}</button><small>{t("សមតុល្យសាកល្បងប៉ុណ្ណោះ · មិនមានការទូទាត់ប្រាក់ពិត", "Demo credit only · No real payment")}</small></div>
          {error && <p className="raf-feedback raf-feedback-error" role="alert">{feedback(error)}</p>}
          {success && <p className="raf-feedback raf-feedback-success" role="status">{feedback(success)}</p>}
        </div>
      </form>
      <aside className="raf-important-notice" aria-labelledby="raf-notice-title">
        <h3 id="raf-notice-title">{t("សេចក្ដីជូនដំណឹងសំខាន់", "Important Notice")}</h3>
        <div className="raf-notice-content">
          <ul>
            <li>{t("ទំព័រនេះសម្រាប់សាកល្បងការបញ្ចូលសមតុល្យប៉ុណ្ណោះ។", "This page is for testing wallet top-ups only.")}</li>
            <li>{t("សូមកុំផ្ទេរប្រាក់ពិត។ ប្រព័ន្ធមិនបានភ្ជាប់ការទូទាត់ធនាគារទេ។", "Do not transfer real money. Bank payments are not connected.")}</li>
            <li>{t("ចុច «ទូទាត់ឥឡូវ» ដើម្បីស្នើសុំសមតុល្យសាកល្បង ហើយរង់ចាំអ្នកគ្រប់គ្រងអនុម័ត។", "Select Pay Now to request demo credit, then wait for administrator approval.")}</li>
            <li>{t("ការដាក់ប្រាក់អប្បបរមា៖ USD 1", "Minimum deposit: USD 1")}</li>
          </ul>
          {help && <p className="raf-custom-help">{help}</p>}
          {(contactLinks.length > 0 || telegram) && <div className="raf-contact-support"><strong>{t("ទាក់ទងផ្នែកជំនួយ", "Contact Support")}</strong><div className="raf-contact-links">{contactLinks.map(link => safeContentUrl(link.url, false) && <p key={link.id}><Send size={20} /><a href={link.url} target="_blank" rel="noopener noreferrer">{contentText(link.label, language)}</a></p>)}{telegram && safeContentUrl(telegram, false) && <p><Send size={20} /><a href={telegram} target="_blank" rel="noopener noreferrer">{t("ទំនាក់ទំនងតាម Telegram", "Contact us on Telegram")}</a></p>}</div></div>}
        </div>
      </aside>
    </section>
    <section className="raf-deposit-history" aria-labelledby="raf-history-title">
      <div className="raf-history-heading"><h2 id="raf-history-title">{t("ប្រវត្តិបញ្ចូលទឹកប្រាក់", "Deposit History")}</h2><span>{t("ចំនួនសំណើសរុប៖", "Total deposits:")} {data.topups.length}</span></div>
      <div className="raf-table-scroll"><table>
        <thead><tr><th>{t("ប្រភេទទូទាត់", "PAYMENT TYPE")}</th><th>{t("ប្រភេទ", "TYPE")}</th><th>{t("ស្ថានភាព", "STATUS")}</th><th>{t("ចំនួនទឹកប្រាក់", "AMOUNT")}</th><th>{t("កំណត់សម្គាល់", "REMARK")}</th><th>{t("កាលបរិច្ឆេទ", "CREATED AT")}</th></tr></thead>
        <tbody>{data.topups.length ? data.topups.map(topup => <tr key={topup.id}>
          <td>{t("សមតុល្យសាកល្បង", "Demo credit")}</td><td>{t("បញ្ចូលទឹកប្រាក់", "Deposit")}</td><td><span className={`raf-status raf-status-${topup.status}`}>{topup.status === "approved" ? t("បានអនុម័ត", "Approved") : topup.status === "rejected" ? t("បានបដិសេធ", "Rejected") : t("កំពុងរង់ចាំ", "Pending")}</span></td><td>{money(topup.amountCents)}</td><td className="raf-remark"><span>{topup.note ? translateMessage(topup.note) : topup.reference}</span></td><td className="raf-date">{depositDate(topup.createdAt, language)}</td>
        </tr>) : <tr><td colSpan={6} className="raf-empty">{t("មិនទាន់មានការបញ្ចូលទឹកប្រាក់", "No deposit found")}</td></tr>}</tbody>
      </table></div>
    </section>
  </div>;
}

function ProfilePasswordField({ id, label, value, onChange, autoComplete, minLength, disabled, invalid, description }: { id: string; label: string; value: string; onChange: (value: string) => void; autoComplete: "current-password" | "new-password"; minLength?: number; disabled: boolean; invalid: boolean; description?: string }) {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);
  return <div className="raf-profile-password-field"><label className="raf-label" htmlFor={id}>{label}</label><div className="raf-password-input"><input className="raf-input" id={id} name={id} type={visible ? "text" : "password"} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} minLength={minLength} maxLength={128} required disabled={disabled} aria-invalid={invalid} aria-describedby={description} /><button type="button" aria-label={`${visible ? t("លាក់", "Hide") : t("បង្ហាញ", "Show")} ${label}`} aria-pressed={visible} onClick={() => setVisible(current => !current)} disabled={disabled}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>;
}

export function ReferenceProfile({ data, mutate, busy, preview = false }: ReferenceAccountFormProps & { preview?: boolean }) {
  const { t } = useLocale();
  const feedback = useFormFeedback();
  const [name, setName] = useState(data.user?.name || "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordErrorField, setPasswordErrorField] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const locked = busy || submitting || passwordSubmitting;
  const canChangePassword = !preview && data.user?.authProvider === "password";
  useEffect(() => { setName(data.user?.name || ""); }, [data.user?.id, data.user?.name]);
  useEffect(() => { setCurrentPassword(""); setNewPassword(""); setConfirmation(""); setPasswordError(""); setPasswordErrorField(""); setPasswordSuccess(""); }, [data.user?.id]);
  const clearPasswordFeedback = () => { setPasswordError(""); setPasswordErrorField(""); setPasswordSuccess(""); };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked) return;
    setError(""); setSuccess("");
    const trimmed = name.trim();
    if (!data.user) { setError("Sign in before editing your profile."); return; }
    if (!trimmed || trimmed.length > 100) { setError("Enter a name between 1 and 100 characters."); return; }
    setSubmitting(true);
    try {
      await mutate({ action: "profile.save", name: trimmed }, t("ឈ្មោះរបស់អ្នកត្រូវបានរក្សាទុក។", "Your name has been saved."));
      setSuccess("Your name has been saved.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save. Please try again.");
    } finally { setSubmitting(false); }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked || !canChangePassword) return;
    clearPasswordFeedback();
    const form = event.currentTarget;
    const invalid = (field: string, message: string) => { setPasswordErrorField(field); setPasswordError(message); (form.elements.namedItem(field) as HTMLInputElement | null)?.focus(); };
    if (!currentPassword || currentPassword.length > 128) { invalid("raf-current-password", "Enter your current password."); return; }
    if (newPassword.length < 6 || newPassword.length > 128) { invalid("raf-new-password", "Your new password must contain 6 to 128 characters."); return; }
    if (newPassword !== confirmation) { invalid("raf-confirm-password", "The passwords do not match. Please check them again."); return; }
    setPasswordSubmitting(true);
    try {
      const response = await fetch(data.user?.role === "admin" ? "/api/admin-auth" : "/api/auth", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "password.change", currentPassword, newPassword }) });
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) throw new Error(body?.error || "Unable to change your password. Please try again.");
      setCurrentPassword(""); setNewPassword(""); setConfirmation("");
      setPasswordSuccess(data.user?.role === "admin" ? "Your password has been changed. Other sessions using your store password have been signed out." : "Your password has been changed. Sessions on other devices have been signed out.");
    } catch (failure) {
      setPasswordError(failure instanceof Error ? failure.message : "Unable to connect. Please try again.");
    } finally { setPasswordSubmitting(false); }
  };

  return <div className="reference-account-forms reference-profile">
    <section className="raf-profile-card" aria-labelledby="raf-profile-title">
      <header><h2 id="raf-profile-title">{t("គណនីរបស់ខ្ញុំ", "My Profile")}</h2></header>
      <div className="raf-profile-body">
        <form className="raf-profile-details-form" onSubmit={submit} noValidate aria-busy={submitting}>
          <div className="raf-profile-name"><label className="raf-label" htmlFor="raf-profile-name">{t("ឈ្មោះ", "Name")}</label><input className="raf-input" id="raf-profile-name" type="text" value={name} onChange={event => { setName(event.target.value); setError(""); setSuccess(""); }} required maxLength={100} disabled={locked} autoComplete="name" /></div>
          <div className="raf-profile-email"><label className="raf-label" htmlFor="raf-profile-email">{t("អ៊ីមែល", "Email")}</label><input className="raf-input" id="raf-profile-email" type="email" value={data.user?.email || ""} readOnly autoComplete="email" /></div>
          <button className="raf-primary raf-profile-submit" type="submit" disabled={locked}>{submitting && <Loader2 className="raf-spin" size={15} />}{t("រក្សាទុកឈ្មោះ", "Save name")}</button>
          {error && <p className="raf-feedback raf-feedback-error" role="alert">{feedback(error)}</p>}
          {success && <p className="raf-feedback raf-feedback-success" role="status">{feedback(success)}</p>}
        </form>
        <hr />
        <h3>{t("ប្ដូរពាក្យសម្ងាត់", "Change Password")}</h3>
        {canChangePassword ? <form className="raf-password-form" onSubmit={changePassword} noValidate aria-busy={passwordSubmitting}>
          <ProfilePasswordField id="raf-current-password" label={t("ពាក្យសម្ងាត់បច្ចុប្បន្ន", "Current password")} value={currentPassword} onChange={value => { setCurrentPassword(value); clearPasswordFeedback(); }} autoComplete="current-password" disabled={locked} invalid={passwordErrorField === "raf-current-password"} description={passwordErrorField === "raf-current-password" ? "raf-password-error" : undefined} />
          <ProfilePasswordField id="raf-new-password" label={t("ពាក្យសម្ងាត់ថ្មី", "New password")} value={newPassword} onChange={value => { setNewPassword(value); clearPasswordFeedback(); }} autoComplete="new-password" minLength={6} disabled={locked} invalid={passwordErrorField === "raf-new-password"} description={passwordErrorField === "raf-new-password" ? "raf-password-error" : "raf-password-help"} />
          <ProfilePasswordField id="raf-confirm-password" label={t("បញ្ជាក់ពាក្យសម្ងាត់ថ្មី", "Confirm password")} value={confirmation} onChange={value => { setConfirmation(value); clearPasswordFeedback(); }} autoComplete="new-password" minLength={6} disabled={locked} invalid={passwordErrorField === "raf-confirm-password"} description={passwordErrorField === "raf-confirm-password" ? "raf-password-error" : undefined} />
          <p className="raf-password-help" id="raf-password-help">{t("ពាក្យសម្ងាត់ថ្មីសម្រាប់ហាងនេះត្រូវមានពី ៦ ដល់ ១២៨ តួអក្សរ។", "Your new store password must contain 6 to 128 characters.")}</p>
          {passwordError && <p className="raf-feedback raf-feedback-error" id="raf-password-error" role="alert">{feedback(passwordError)}</p>}
          {passwordSuccess && <p className="raf-feedback raf-feedback-success" role="status">{feedback(passwordSuccess)}</p>}
          <button className="raf-primary raf-profile-submit" type="submit" disabled={locked}>{passwordSubmitting && <Loader2 className="raf-spin" size={15} />}{passwordSubmitting ? t("កំពុងប្ដូរ…", "Changing password…") : t("ប្ដូរពាក្យសម្ងាត់", "Change password")}</button>
        </form> : <p className="raf-password-unavailable">{preview ? <>{t("គណនីសាកល្បងមិនមានពាក្យសម្ងាត់ទេ។", "Demo accounts do not have a password.")} <a href="/register" target="_top">{t("បង្កើតគណនី", "Create an account")}</a> {t("ដើម្បីរក្សាទុកព័ត៌មានរបស់អ្នក។", "to save your information.")}</> : t("គណនីនេះចូលដោយមិនប្រើពាក្យសម្ងាត់នៅហាង។ សូមគ្រប់គ្រងការចូលពីគណនីម្ចាស់ហាងរបស់អ្នក។", "This account signs in without a store password. Manage sign-in through your store owner account.")}</p>}
      </div>
    </section>
  </div>;
}
