"use client";

import { useEffect, useState, type FormEvent, type CSSProperties } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, LogIn, ShieldCheck, Store, UserRound } from "lucide-react";
import type { Bootstrap } from "@/lib/store-types";
import { resolveStoreContent, safeContentUrl } from "@/lib/store-content";
import { LanguageSwitcher, useLocale } from "@/components/locale-provider";
import "@/app/reference-auth.css";

type ReferenceAuthCardProps = {
  data: Bootstrap;
  view: string;
  navigate: (view: string) => void;
  explore: () => void;
};
type AuthField = "name" | "email" | "password" | "confirmation" | "";

export default function ReferenceAuthCard({ data, view, navigate, explore }: ReferenceAuthCardProps) {
  const { t, translateMessage } = useLocale();
  const content = resolveStoreContent(data.settings.content);
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [content.branding.logoUrl]);
  const logo = !logoFailed && safeContentUrl(content.branding.logoUrl, false) ? content.branding.logoUrl : "/assets/soahoem-logo.png";
  const brandStyle = { "--store-primary": content.branding.primaryColor, "--store-background": content.branding.pageBackground, "--store-text": content.branding.textColor, "--store-radius": `${content.branding.cornerRadius}px` } as CSSProperties;
  const feedback = (message: string) => {
    const messages: Record<string, string> = {
      "Unable to start administrator sign-in. Please try again.": "មិនអាចចាប់ផ្ដើមការចូលជាអ្នកគ្រប់គ្រងបាន។ សូមព្យាយាមម្ដងទៀត។",
      "Unable to connect. Please try again.": "មិនអាចភ្ជាប់បាន។ សូមព្យាយាមម្ដងទៀត។",
      "Enter a name between 1 and 100 characters.": "សូមបញ្ចូលឈ្មោះពី ១ ដល់ ១០០ តួអក្សរ។",
      "Enter a valid email address.": "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។",
      "Your password must contain 6 to 128 characters.": "ពាក្យសម្ងាត់ត្រូវមានពី ៦ ដល់ ១២៨ តួអក្សរ។",
      "Enter your password.": "សូមបញ្ចូលពាក្យសម្ងាត់របស់អ្នក។",
      "The passwords do not match. Please check them again.": "ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។ សូមពិនិត្យម្ដងទៀត។",
      "Unable to sign in. Please try again.": "មិនអាចចូលគណនីបាន។ សូមព្យាយាមម្ដងទៀត។",
    };
    return messages[message] ? t(messages[message], message) : translateMessage(message);
  };
  const register = view === "register";
  const ownerEntry = view.startsWith("admin") && !data.user;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState<AuthField>("");
  const [pending, setPending] = useState(false);
  const title = ownerEntry ? t("ចូលគ្រប់គ្រងហាង", "Administrator sign-in") : register ? t("បង្កើតគណនីអតិថិជន", "Create a customer account") : t("ចូលគណនី", "Sign in");
  const clearError = () => { setError(""); setInvalidField(""); };

  const signInAsOwner = async () => {
    if (pending) return;
    clearError();
    setPending(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) throw new Error(body?.error || "Unable to start administrator sign-in. Please try again.");
      // This explicit owner sign-in clears the native session without signing out the platform identity.
      window.location.assign("/signin-with-chatgpt?return_to=%2Fadmin");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to connect. Please try again.");
      setPending(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    clearError();
    const form = event.currentTarget;
    const invalid = (field: AuthField, message: string) => {
      setError(message); setInvalidField(field);
      (form.elements.namedItem(field) as HTMLInputElement | null)?.focus();
    };
    if (register && (!name.trim() || name.trim().length > 100)) { invalid("name", "Enter a name between 1 and 100 characters."); return; }
    const emailInput = form.elements.namedItem("email") as HTMLInputElement;
    if (!email.trim() || email.trim().length > 254 || !emailInput.validity.valid) { invalid("email", "Enter a valid email address."); return; }
    if (!password || password.length > 128 || (register && password.length < 6)) { invalid("password", register ? "Your password must contain 6 to 128 characters." : "Enter your password."); return; }
    if (register && password !== confirmation) { invalid("confirmation", "The passwords do not match. Please check them again."); return; }
    setPending(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(register ? { action: "register", name: name.trim(), email: email.trim(), password } : { action: "login", email: email.trim(), password }),
      });
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) throw new Error(body?.error || "Unable to sign in. Please try again.");
      window.location.assign("/home");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to connect. Please try again.");
      setPending(false);
    }
  };

  return <main className="reference-auth-screen" style={brandStyle}>
    <div className="reference-auth-toolbar"><a className="reference-auth-back" href="/" target="_top"><Store size={17} />{t("ត្រឡប់ទៅហាង", "Back to store")}</a><LanguageSwitcher className="reference-auth-language" /></div>
    <div className="reference-auth-layout">
      <div className="reference-auth-decoration reference-auth-decoration-top" aria-hidden="true" />
      <div className="reference-auth-decoration reference-auth-decoration-bottom" aria-hidden="true" />
      <section className="reference-auth-card" aria-labelledby="reference-auth-title">
        <a className="reference-auth-brand" href="/" target="_top" aria-label={t("ទំព័រហាង", "Storefront")}><img src={logo} width={40} height={40} alt="" onError={() => setLogoFailed(true)} /><span>{data.settings.storeName || "SOAHOEM"}</span></a>
        <h1 id="reference-auth-title">{title}</h1>
        <p className="reference-auth-intro">{data.user ? t("អ្នកបានចូលគណនីរួចហើយ។ អាចបើកព័ត៌មានគណនីរបស់អ្នកបាន។", "You are already signed in. Open your profile to view your account.") : ownerEntry ? t("សម្រាប់ម្ចាស់ហាងដែលមានសិទ្ធិគ្រប់គ្រងប្រព័ន្ធ។", "For the store owner with administrator access.") : register ? t("បង្កើតគណនីជាមួយអ៊ីមែលរបស់អ្នក ដើម្បីទិញទំនិញ និងរក្សាទុកប្រវត្តិការបញ្ជាទិញ។", "Create an account with your email to shop and save your order history.") : t("សូមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់ ដើម្បីបន្តទៅគណនីរបស់អ្នក។", "Enter your email and password to continue to your account.")}</p>
        {data.user ? <>
          <div className="reference-auth-signed-in"><CheckCircle2 size={19} /><div><strong>{data.user.name}</strong><span>{data.user.email}</span></div></div>
          <button type="button" className="reference-auth-primary" onClick={() => navigate("profile")}><UserRound size={18} />{t("បើកគណនីរបស់ខ្ញុំ", "Open my account")}</button>
        </> : ownerEntry ? <>
          <button className="reference-auth-primary" type="button" onClick={signInAsOwner} disabled={pending} aria-busy={pending}>{pending ? <Loader2 className="reference-auth-spin" size={18} /> : <ShieldCheck size={18} />}{pending ? t("កំពុងបើកការចូលជាអ្នកគ្រប់គ្រង…", "Opening administrator sign-in…") : t("ចូលជាអ្នកគ្រប់គ្រងតាម ChatGPT", "Sign in as Admin with ChatGPT")}</button>
          {error && <p className="reference-auth-error" id="reference-auth-error" role="alert">{feedback(error)}</p>}
          <div className="reference-auth-switch"><span>{t("ចង់ចូលជាអតិថិជន?", "Signing in as a customer?")}</span><a href="/login" target="_top">{t("ចូលគណនីអតិថិជន", "Customer sign-in")}</a></div>
        </> : <>
          <form className="reference-auth-form" onSubmit={submit} noValidate aria-busy={pending}>
            {register && <div className="reference-auth-field"><label htmlFor="reference-auth-name">{t("ឈ្មោះ", "Name")}</label><input id="reference-auth-name" name="name" type="text" autoComplete="name" value={name} onChange={event => { setName(event.target.value); clearError(); }} required maxLength={100} disabled={pending} aria-invalid={invalidField === "name"} aria-describedby={invalidField === "name" ? "reference-auth-error" : undefined} placeholder={t("ឈ្មោះរបស់អ្នក", "Your name")} /></div>}
            <div className="reference-auth-field"><label htmlFor="reference-auth-email">{t("អ៊ីមែល", "Email")}</label><input id="reference-auth-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} onChange={event => { setEmail(event.target.value); clearError(); }} required maxLength={254} disabled={pending} aria-invalid={invalidField === "email"} aria-describedby={invalidField === "email" ? "reference-auth-error" : undefined} placeholder="you@example.com" /></div>
            <div className="reference-auth-field"><label htmlFor="reference-auth-password">{t("ពាក្យសម្ងាត់", "Password")}</label><div className="reference-auth-password"><input id="reference-auth-password" name="password" type={showPassword ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} value={password} onChange={event => { setPassword(event.target.value); clearError(); }} required minLength={register ? 6 : undefined} maxLength={128} disabled={pending} aria-invalid={invalidField === "password"} aria-describedby={invalidField === "password" ? "reference-auth-error" : register ? "reference-auth-password-help" : undefined} placeholder={register ? t("យ៉ាងតិច ៦ តួអក្សរ", "At least 6 characters") : t("ពាក្យសម្ងាត់របស់អ្នក", "Your password")} /><button type="button" aria-label={showPassword ? t("លាក់ពាក្យសម្ងាត់", "Hide password") : t("បង្ហាញពាក្យសម្ងាត់", "Show password")} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} disabled={pending}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>{register && <p className="reference-auth-field-help" id="reference-auth-password-help">{t("បង្កើតពាក្យសម្ងាត់សម្រាប់ហាងនេះ · ពី ៦ ដល់ ១២៨ តួអក្សរ។", "Create a password for this store · 6 to 128 characters.")}</p>}</div>
            {register && <div className="reference-auth-field"><label htmlFor="reference-auth-confirm">{t("បញ្ជាក់ពាក្យសម្ងាត់", "Confirm password")}</label><div className="reference-auth-password"><input id="reference-auth-confirm" name="confirmation" type={showConfirmation ? "text" : "password"} autoComplete="new-password" value={confirmation} onChange={event => { setConfirmation(event.target.value); clearError(); }} required minLength={6} maxLength={128} disabled={pending} aria-invalid={invalidField === "confirmation"} aria-describedby={invalidField === "confirmation" ? "reference-auth-error" : undefined} placeholder={t("បញ្ចូលពាក្យសម្ងាត់ម្ដងទៀត", "Enter your password again")} /><button type="button" aria-label={showConfirmation ? t("លាក់ពាក្យសម្ងាត់បញ្ជាក់", "Hide confirmation") : t("បង្ហាញពាក្យសម្ងាត់បញ្ជាក់", "Show confirmation")} aria-pressed={showConfirmation} onClick={() => setShowConfirmation(value => !value)} disabled={pending}>{showConfirmation ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></div>}
            {error && <p className="reference-auth-error" id="reference-auth-error" role="alert">{feedback(error)}</p>}
            <button className="reference-auth-primary" type="submit" disabled={pending}>{pending ? <Loader2 className="reference-auth-spin" size={18} /> : register ? <UserRound size={18} /> : <LogIn size={18} />}{pending ? register ? t("កំពុងបង្កើតគណនី…", "Creating account…") : t("កំពុងចូលគណនី…", "Signing in…") : register ? t("បង្កើតគណនី", "Create account") : t("ចូលគណនី", "Sign in")}</button>
          </form>
          {register && <p className="reference-auth-saved-note">{t("បង្កើតរួច អ្នកនឹងចូលគណនីដោយស្វ័យប្រវត្តិ។", "You will be signed in automatically after registration.")}</p>}
          <div className="reference-auth-switch"><span>{register ? t("មានគណនីរួចហើយ?", "Already have an account?") : t("មិនទាន់មានគណនី?", "New to the store?")}</span><a href={register ? "/login" : "/register"} target="_top">{register ? t("ចូលគណនី", "Sign in") : t("បង្កើតគណនី", "Create account")}</a></div>
          <div className="reference-auth-demo"><button type="button" onClick={explore} disabled={pending}>{t("សាកល្បងជាអតិថិជន", "Try the customer demo")}</button><p>{t("ការសាកល្បងចាប់ផ្ដើមឡើងវិញពេលផ្ទុកទំព័រឡើងវិញ។", "The demo resets when you refresh the page.")}</p></div>
        </>}
      </section>
    </div>
  </main>;
}
