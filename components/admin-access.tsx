"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Store, UserPlus } from "lucide-react";
import { LanguageSwitcher, useLocale } from "./locale-provider";
import { resolveStoreContent, safeContentUrl } from "@/lib/store-content";
import type { StoreSettings, StoreUser } from "@/lib/store-types";
import "@/app/reference-auth.css";

function useAdminFeedback() {
  const { t, translateMessage } = useLocale();
  return (message: string) => {
    const translations: Record<string, string> = {
      "Enter a valid email address.": "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។",
      "Enter your password.": "សូមបញ្ចូលពាក្យសម្ងាត់របស់អ្នក។",
      "Enter your current password.": "សូមបញ្ចូលពាក្យសម្ងាត់បច្ចុប្បន្នរបស់អ្នក។",
      "Password must contain 6–128 characters.": "ពាក្យសម្ងាត់ត្រូវមានពី ៦ ដល់ ១២៨ តួអក្សរ។",
      "The passwords do not match. Please check them again.": "ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។ សូមពិនិត្យម្ដងទៀត។",
      "Email or password is incorrect.": "អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។",
      "The administrator setup link is invalid, expired, or already used.": "លីងកំណត់គណនីអ្នកគ្រប់គ្រងមិនត្រឹមត្រូវ ផុតកំណត់ ឬបានប្រើរួចហើយ។",
      "Sign in as administrator with your email and password before changing the password.": "សូមចូលជាអ្នកគ្រប់គ្រងដោយអ៊ីមែល និងពាក្យសម្ងាត់ មុនពេលប្ដូរពាក្យសម្ងាត់។",
      "The current password is incorrect.": "ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវ។",
      "Only the store owner can perform this action.": "មានតែម្ចាស់ហាងប៉ុណ្ណោះដែលអាចធ្វើសកម្មភាពនេះបាន។",
      "That email is already used by an administrator.": "អ៊ីមែលនេះត្រូវបានប្រើសម្រាប់គណនីអ្នកគ្រប់គ្រងរួចហើយ។",
      "Your account changed. Please sign in again.": "គណនីរបស់អ្នកបានផ្លាស់ប្ដូរ។ សូមចូលគណនីម្ដងទៀត។",
      "Too many attempts. Please try again later.": "អ្នកបានព្យាយាមច្រើនដងពេក។ សូមព្យាយាមម្ដងទៀតនៅពេលក្រោយ។",
      "Sign-in is temporarily busy. Please try again.": "ប្រព័ន្ធចូលគណនីកំពុងរវល់បន្តិច។ សូមព្យាយាមម្ដងទៀត។",
      "Sign-in is temporarily unavailable. Please try again.": "មិនអាចចូលគណនីបានជាបណ្ដោះអាសន្ន។ សូមព្យាយាមម្ដងទៀត។",
      "Account storage is unavailable. Please try again.": "មិនអាចភ្ជាប់ទិន្នន័យគណនីបាន។ សូមព្យាយាមម្ដងទៀត។",
      "Unable to connect. Please try again.": "មិនអាចភ្ជាប់បាន។ សូមព្យាយាមម្ដងទៀត។",
      "Unable to complete this account request. Please try again.": "មិនអាចបំពេញសំណើគណនីនេះបាន។ សូមព្យាយាមម្ដងទៀត។",
    };
    return translations[message] ? t(translations[message], message) : translateMessage(message);
  };
}

async function adminRequest(input: Record<string, string>): Promise<void> {
  const response = await fetch("/api/admin-auth", {
    method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
  if (!response.ok || !body?.ok) throw new Error(body?.error || "Unable to complete this account request. Please try again.");
}

function PasswordField({ id, name, label, value, onChange, fresh = false, disabled, invalid, describedBy }: {
  id: string; name: string; label: string; value: string; onChange: (value: string) => void;
  fresh?: boolean; disabled?: boolean; invalid?: boolean; describedBy?: string;
}) {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);
  return <div className="reference-auth-field">
    <label htmlFor={id}>{label}</label>
    <div className="reference-auth-password">
      <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={fresh ? "new-password" : "current-password"} value={value} onChange={event => onChange(event.target.value)} required minLength={fresh ? 6 : undefined} maxLength={128} disabled={disabled} aria-invalid={invalid} aria-describedby={describedBy} placeholder={fresh ? t("យ៉ាងតិច ៦ តួអក្សរ", "At least 6 characters") : t("ពាក្យសម្ងាត់ហាងរបស់អ្នក", "Your store password")} />
      <button type="button" aria-label={visible ? t("លាក់ពាក្យសម្ងាត់", "Hide password") : t("បង្ហាញពាក្យសម្ងាត់", "Show password")} aria-pressed={visible} onClick={() => setVisible(value => !value)} disabled={disabled}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button>
    </div>
  </div>;
}

function AdminCredentialsForm({ token, onActivated }: { token?: string; onActivated?: () => void }) {
  const { t } = useLocale();
  const feedback = useAdminFeedback();
  const setup = token !== undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const clearError = () => { setError(""); setInvalidField(""); };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked.current) return;
    clearError();
    const form = event.currentTarget;
    const invalid = (field: string, message: string) => {
      setError(message); setInvalidField(field);
      (form.elements.namedItem(field) as HTMLInputElement | null)?.focus();
    };
    const emailField = form.elements.namedItem("email") as HTMLInputElement;
    if (!email.trim() || email.trim().length > 254 || !emailField.validity.valid) { invalid("email", "Enter a valid email address."); return; }
    if (!password || password.length > 128 || (setup && password.length < 6)) { invalid("password", setup ? "Password must contain 6–128 characters." : "Enter your password."); return; }
    if (setup && password !== confirmation) { invalid("confirmation", "The passwords do not match. Please check them again."); return; }
    locked.current = true; setPending(true);
    try {
      await adminRequest(setup ? { action: "setup", token, email: email.trim(), password } : { action: "login", email: email.trim(), password });
      setPassword(""); setConfirmation(""); onActivated?.();
      window.location.assign("/admin");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to connect. Please try again.");
      locked.current = false; setPending(false);
    }
  };
  return <form className="reference-auth-form admin-access-form" onSubmit={submit} noValidate aria-busy={pending}>
    <div className="reference-auth-field">
      <label htmlFor="admin-access-email">{t("អ៊ីមែល / Gmail", "Email / Gmail")}</label>
      <input id="admin-access-email" name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={event => { setEmail(event.target.value); clearError(); }} required maxLength={254} disabled={pending} aria-invalid={invalidField === "email"} aria-describedby={invalidField === "email" ? "admin-access-error" : undefined} placeholder="you@gmail.com" />
    </div>
    <PasswordField id="admin-access-password" name="password" label={setup ? t("បង្កើតពាក្យសម្ងាត់សម្រាប់ហាង", "Create a store password") : t("ពាក្យសម្ងាត់សម្រាប់ហាង", "Store password")} value={password} onChange={value => { setPassword(value); clearError(); }} fresh={setup} disabled={pending} invalid={invalidField === "password"} describedBy={invalidField === "password" ? "admin-access-error" : "admin-access-password-help"} />
    {setup && <PasswordField id="admin-access-confirmation" name="confirmation" label={t("បញ្ជាក់ពាក្យសម្ងាត់", "Confirm password")} value={confirmation} onChange={value => { setConfirmation(value); clearError(); }} fresh disabled={pending} invalid={invalidField === "confirmation"} describedBy={invalidField === "confirmation" ? "admin-access-error" : undefined} />}
    <p className="reference-auth-field-help admin-access-help" id="admin-access-password-help">{setup ? t("ប្រើអាសយដ្ឋាន Gmail ជាអ៊ីមែលចូល ហើយបង្កើតពាក្យសម្ងាត់ថ្មីសម្រាប់ហាងនេះ ពី ៦ ដល់ ១២៨ តួអក្សរ។", "Use your Gmail address as your sign-in email and create a separate store password with 6 to 128 characters.") : t("ប្រើពាក្យសម្ងាត់ដែលអ្នកបានបង្កើតសម្រាប់ហាងនេះ។", "Use the password you created for this store.")}</p>
    {error && <p className="reference-auth-error" id="admin-access-error" role="alert">{feedback(error)}</p>}
    <button className="reference-auth-primary" type="submit" disabled={pending}>{pending ? <Loader2 className="reference-auth-spin" size={18} /> : <ShieldCheck size={18} />}{pending ? setup ? t("កំពុងកំណត់គណនី…", "Activating account…") : t("កំពុងចូលគណនី…", "Signing in…") : setup ? t("រក្សាទុក និងចូលគ្រប់គ្រង", "Save and open administration") : t("ចូលគ្រប់គ្រងហាង", "Sign in to administration")}</button>
  </form>;
}

export function AdminLoginForm() {
  const { t } = useLocale();
  return <>
    <AdminCredentialsForm />
    <p className="reference-auth-saved-note admin-access-first-time">{t("ចូលដោយអ៊ីមែល និងពាក្យសម្ងាត់ហាងដែលម្ចាស់ហាងបានកំណត់សម្រាប់អ្នក។ ម្ចាស់ហាងក៏អាចបើកតំណកំណត់គណនីផ្ទាល់ខ្លួនបានដែរ។", "Sign in with the email and store password set for you. The store owner can also use their private activation link.")}</p>
    <div className="reference-auth-switch"><span>{t("ចង់ចូលជាអតិថិជន?", "Signing in as a customer?")}</span><a href="/login" target="_top">{t("ចូលគណនីអតិថិជន", "Customer sign-in")}</a></div>
  </>;
}

function AccessFrame({ settings, children }: { settings?: StoreSettings; children: ReactNode }) {
  const { t } = useLocale();
  const content = resolveStoreContent(settings?.content);
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [content.branding.logoUrl]);
  const logo = !logoFailed && safeContentUrl(content.branding.logoUrl, false) ? content.branding.logoUrl : "/assets/soahoem-logo.png";
  const style = { "--store-primary": content.branding.primaryColor, "--store-background": content.branding.pageBackground, "--store-text": content.branding.textColor, "--store-radius": `${content.branding.cornerRadius}px` } as CSSProperties;
  return <div className="soahoem-app"><main className="reference-auth-screen" style={style}>
    <div className="reference-auth-toolbar"><a className="reference-auth-back" href="/" target="_top"><Store size={17} />{t("ត្រឡប់ទៅហាង", "Back to store")}</a><LanguageSwitcher className="reference-auth-language" /></div>
    <div className="reference-auth-layout">
      <div className="reference-auth-decoration reference-auth-decoration-top" aria-hidden="true" />
      <div className="reference-auth-decoration reference-auth-decoration-bottom" aria-hidden="true" />
      <section className="reference-auth-card" aria-labelledby="admin-setup-title">
        <a className="reference-auth-brand" href="/" target="_top"><img src={logo} width={40} height={40} alt="" onError={() => setLogoFailed(true)} /><span>{settings?.storeName || "SOAHOEM.COM"}</span></a>
        {children}
      </section>
    </div>
  </main></div>;
}

export function AdminSetupPage() {
  const { t } = useLocale();
  const [settings, setSettings] = useState<StoreSettings>();
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const captured = useRef(false);
  useEffect(() => {
    if (!captured.current) {
      captured.current = true;
      const supplied = new URLSearchParams(window.location.hash.slice(1)).get("setup");
      // A fragment never reaches the server; erase it before fetching brand data.
      // The one-use activation secret lives only in this component's memory.
      window.history.replaceState(window.history.state, "", window.location.pathname);
      setToken(supplied && /^[A-Za-z0-9_-]{43}$/.test(supplied) ? supplied : null);
      setReady(true);
    }
    const controller = new AbortController();
    void fetch("/api/store", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) return;
      const body = await response.json() as { settings?: StoreSettings };
      if (body.settings) setSettings(body.settings);
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  return <AccessFrame settings={settings}>
    <h1 id="admin-setup-title">{t("កំណត់គណនីម្ចាស់ហាង", "Activate your administrator account")}</h1>
    {!ready ? <p className="reference-auth-intro" role="status"><Loader2 className="reference-auth-spin" size={20} /> {t("កំពុងរៀបចំ…", "Preparing…")}</p> : token ? <>
      <p className="reference-auth-intro">{t("កំណត់ម្ដង រួចចូលគ្រប់គ្រងដោយអ៊ីមែល និងពាក្យសម្ងាត់ហាងពីឧបករណ៍ណាក៏បាន។", "Set this up once, then manage your store with your email and store password on any device.")}</p>
      <AdminCredentialsForm token={token} onActivated={() => setToken(null)} />
      <p className="reference-auth-saved-note">{t("លីងផ្ទាល់ខ្លួននេះអាចប្រើបានតែម្ដងសម្រាប់ម្ចាស់ហាង។", "This private activation link can be used once by the store owner.")}</p>
    </> : <>
      <div className="admin-access-required"><KeyRound size={26} /><p>{t("សូមបើកលីងកំណត់គណនីផ្ទាល់ខ្លួនដែលបានផ្ដល់ឱ្យម្ចាស់ហាង។ បើអ្នកបានកំណត់ពាក្យសម្ងាត់រួចហើយ សូមចូលគណនីខាងក្រោម។", "Open the private activation link provided to the store owner. If you have already created your password, sign in below.")}</p></div>
      <a className="reference-auth-primary" href="/admin">{t("ចូលគ្រប់គ្រងហាង", "Administrator sign-in")}</a>
    </>}
    {token && <div className="reference-auth-switch"><span>{t("មានពាក្យសម្ងាត់រួចហើយ?", "Already have a password?")}</span><a href="/admin">{t("ចូលគណនី", "Sign in")}</a></div>}
  </AccessFrame>;
}

type AccountFormMode = "activate" | "change" | "add";

function AdminAccountForm({ mode, ownerEmail, onSaved }: { mode: AccountFormMode; ownerEmail?: string; onSaved?: () => void }) {
  const { t } = useLocale();
  const feedback = useAdminFeedback();
  const [email, setEmail] = useState(ownerEmail ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState("");
  const locked = useRef(false);
  const needsEmail = mode !== "change" || ownerEmail !== undefined;
  const needsCurrentPassword = mode !== "activate";
  const prefix = `admin-account-${mode}`;
  const errorId = `${prefix}-error`;
  const helpId = `${prefix}-help`;
  const clearFeedback = () => { setError(""); setInvalidField(""); setSaved(""); };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (locked.current) return;
    clearFeedback();
    const form = event.currentTarget;
    const invalid = (field: string, message: string) => { setInvalidField(field); setError(message); (form.elements.namedItem(field) as HTMLInputElement | null)?.focus(); };
    const emailField = form.elements.namedItem("email") as HTMLInputElement | null;
    if (emailField && !emailField.validity.valid) { invalid("email", "Enter a valid email address."); return; }
    if (needsCurrentPassword && (!currentPassword || currentPassword.length > 128)) { invalid("currentPassword", "Enter your current password."); return; }
    if (newPassword.length < 6 || newPassword.length > 128) { invalid("newPassword", "Password must contain 6–128 characters."); return; }
    if (confirmation !== newPassword) { invalid("confirmation", "The passwords do not match. Please check them again."); return; }
    locked.current = true; setPending(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      if (mode === "activate") {
        await adminRequest({ action: "owner.activate", email: cleanEmail, password: newPassword });
      } else if (mode === "add") {
        await adminRequest({ action: "admin.add", email: cleanEmail, password: newPassword, currentPassword });
      } else if (needsEmail) {
        await adminRequest({ action: "credentials.change", newEmail: cleanEmail, currentPassword, newPassword });
      } else {
        await adminRequest({ action: "password.change", currentPassword, newPassword });
      }
      setCurrentPassword(""); setNewPassword(""); setConfirmation("");
      setSaved(mode === "add" ? cleanEmail : "saved");
      setEmail(mode === "add" ? "" : cleanEmail);
      onSaved?.();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to connect. Please try again.");
    } finally { locked.current = false; setPending(false); }
  };
  const actionLabel = mode === "add" ? t("បន្ថែម Admin", "Add Admin")
    : needsEmail ? t("រក្សាទុកអ៊ីមែល និងពាក្យសម្ងាត់", "Save email and password")
    : t("ប្ដូរពាក្យសម្ងាត់", "Change password");
  const successMessage = mode === "add"
    ? t(`បានបន្ថែម ${saved}។ អ្នកគ្រប់គ្រងថ្មីអាចចូលតាម /admin ពីឧបករណ៍របស់ពួកគេ។`, `${saved} was added. The new admin can sign in at /admin on their device.`)
    : mode === "activate" ? t("បានកំណត់ព័ត៌មានចូលគណនីម្ចាស់ហាង។", "Your store sign-in is ready.")
    : t("បានរក្សាទុកព័ត៌មានចូលគណនី។ ឧបករណ៍ផ្សេងដែលបានចូលដោយពាក្យសម្ងាត់ហាងត្រូវចូលម្ដងទៀត។", "Your sign-in details were saved. Other devices using your store password will need to sign in again.");
  return <form className="reference-auth-form admin-access-form" onSubmit={submit} noValidate aria-busy={pending}>
    {needsEmail && <div className="reference-auth-field">
      <label htmlFor={`${prefix}-email`}>{mode === "add" ? t("អ៊ីមែល / Gmail របស់ Admin ថ្មី", "New admin email / Gmail") : t("អ៊ីមែល / Gmail សម្រាប់ចូលគ្រប់គ្រង", "Administrator sign-in email / Gmail")}</label>
      <input id={`${prefix}-email`} name="email" type="email" inputMode="email" autoComplete={mode === "add" ? "off" : "username"} autoCapitalize="none" spellCheck={false} value={email} onChange={event => { setEmail(event.target.value); clearFeedback(); }} required maxLength={254} disabled={pending} aria-invalid={invalidField === "email"} aria-describedby={invalidField === "email" ? errorId : undefined} placeholder="you@gmail.com" />
    </div>}
    {needsCurrentPassword && <PasswordField id={`${prefix}-current-password`} name="currentPassword" label={mode === "add" ? t("ពាក្យសម្ងាត់បច្ចុប្បន្នរបស់ម្ចាស់ហាង", "Your current owner password") : t("ពាក្យសម្ងាត់បច្ចុប្បន្ន", "Current password")} value={currentPassword} onChange={value => { setCurrentPassword(value); clearFeedback(); }} disabled={pending} invalid={invalidField === "currentPassword"} describedBy={invalidField === "currentPassword" ? errorId : undefined} />}
    <PasswordField id={`${prefix}-new-password`} name="newPassword" label={mode === "add" ? t("ពាក្យសម្ងាត់សម្រាប់ Admin ថ្មី", "New admin's store password") : t("ពាក្យសម្ងាត់ហាងថ្មី", "New store password")} value={newPassword} onChange={value => { setNewPassword(value); clearFeedback(); }} fresh disabled={pending} invalid={invalidField === "newPassword"} describedBy={invalidField === "newPassword" ? errorId : helpId} />
    <PasswordField id={`${prefix}-confirm-password`} name="confirmation" label={t("បញ្ជាក់ពាក្យសម្ងាត់ថ្មី", "Confirm new password")} value={confirmation} onChange={value => { setConfirmation(value); clearFeedback(); }} fresh disabled={pending} invalid={invalidField === "confirmation"} describedBy={invalidField === "confirmation" ? errorId : undefined} />
    <p className="reference-auth-field-help admin-access-help" id={helpId}>{mode === "change"
      ? t("ពាក្យសម្ងាត់ហាងត្រូវមានពី ៦ ដល់ ១២៨ តួអក្សរ។ ការរក្សាទុកនឹងបញ្ចប់ការចូលគណនីដោយពាក្យសម្ងាត់ហាងនៅលើឧបករណ៍ផ្សេង។", "Use a store password with 6 to 128 characters. Saving signs out other devices using your store password.")
      : t("បង្កើតពាក្យសម្ងាត់សម្រាប់ហាងដែលមានពី ៦ ដល់ ១២៨ តួអក្សរ។", "Create a password for this store with 6 to 128 characters.")}</p>
    {error && <p className="reference-auth-error" id={errorId} role="alert">{feedback(error)}</p>}
    {saved && <p className="admin-access-success" role="status"><CheckCircle2 size={20} /><span>{successMessage}</span></p>}
    <button className="reference-auth-primary" type="submit" disabled={pending}>
      {pending ? <Loader2 className="reference-auth-spin" size={18} /> : mode === "add" ? <UserPlus size={18} /> : <KeyRound size={18} />}
      {pending ? t("កំពុងរក្សាទុក…", "Saving…") : actionLabel}
    </button>
  </form>;
}

export function AdminPasswordPanel({ user, onAccountChanged }: { user: StoreUser; onAccountChanged: () => void }) {
  const { t } = useLocale();
  const native = user.authProvider === "password";
  return <div className="admin-access-panels">
  <section className="ad-panel admin-access-security" aria-labelledby="admin-password-title">
    <header><ShieldCheck size={24} /><div><h2 id="admin-password-title">{t("គណនី និងពាក្យសម្ងាត់អ្នកគ្រប់គ្រង", "Administrator account and password")}</h2><p>{t("ចូលគ្រប់គ្រងពីឧបករណ៍ផ្សេងដោយប្រើគណនីហាងដដែល។", "Use the same store account to manage your store on another device.")}</p></div></header>
    <div className="admin-access-security-body">
      {native ? <>
        <dl className="admin-access-identity"><dt>{t("អ៊ីមែលចូលគ្រប់គ្រង", "Administrator email")}</dt><dd>{user.email}</dd></dl>
        <AdminAccountForm mode="change" ownerEmail={user.isStoreOwner ? user.email : undefined} onSaved={onAccountChanged} />
      </> : user.isStoreOwner && !user.hasAdminCredentials
        ? <AdminAccountForm mode="activate" onSaved={onAccountChanged} />
        : <div className="admin-access-required"><KeyRound size={26} /><p>{t("សូមចាកចេញ ហើយចូលដោយអ៊ីមែល និងពាក្យសម្ងាត់ហាង ដើម្បីកែគណនី ឬបន្ថែម Admin។", "Sign out and sign in with your store email and password to edit the account or add an admin.")}</p></div>}
      <p className="admin-access-address"><a href="/admin">{t("ទំព័រចូលគ្រប់គ្រង", "Administrator sign-in page")}</a></p>
    </div>
  </section>
  {native && user.isStoreOwner && <section className="ad-panel admin-access-security" aria-labelledby="admin-add-title">
    <header><UserPlus size={24} /><div><h2 id="admin-add-title">{t("បន្ថែម Admin", "Add Admin")}</h2><p>{t("បង្កើតគណនីដាច់ដោយឡែកសម្រាប់អ្នកគ្រប់គ្រងម្នាក់ទៀត។ ពួកគេអាចចូលគ្រប់គ្រងហាងតាម /admin។", "Create a separate account for another administrator. They can manage the store by signing in at /admin.")}</p></div></header>
    <div className="admin-access-security-body"><AdminAccountForm mode="add" onSaved={onAccountChanged} /></div>
  </section>}
  </div>;
}
