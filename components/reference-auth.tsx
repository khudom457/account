"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, LogIn, ShieldCheck, Store, UserRound } from "lucide-react";
import type { Bootstrap } from "@/lib/store-types";
import "@/app/reference-auth.css";

type ReferenceAuthCardProps = {
  data: Bootstrap;
  view: string;
  navigate: (view: string) => void;
  explore: () => void;
};
type AuthField = "name" | "email" | "password" | "confirmation" | "";

export default function ReferenceAuthCard({ data, view, navigate, explore }: ReferenceAuthCardProps) {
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
  const title = ownerEntry ? "ចូលគ្រប់គ្រងហាង" : register ? "បង្កើតគណនីអតិថិជន" : "ចូលគណនី";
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
      if (!response.ok || !body?.ok) throw new Error(body?.error || "មិនអាចចាប់ផ្ដើមការចូលជា Admin បាន។ សូមព្យាយាមម្ដងទៀត។");
      // This explicit owner sign-in clears the native session without signing out the platform identity.
      window.location.assign("/signin-with-chatgpt?return_to=%2Fadmin");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "មិនអាចភ្ជាប់បាន។ សូមព្យាយាមម្ដងទៀត។");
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
    if (register && (!name.trim() || name.trim().length > 100)) { invalid("name", "សូមបញ្ចូលឈ្មោះពី ១ ដល់ ១០០ តួអក្សរ។"); return; }
    const emailInput = form.elements.namedItem("email") as HTMLInputElement;
    if (!email.trim() || email.trim().length > 254 || !emailInput.validity.valid) { invalid("email", "សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលឱ្យបានត្រឹមត្រូវ។"); return; }
    if (!password || password.length > 128 || (register && password.length < 12)) { invalid("password", register ? "ពាក្យសម្ងាត់ត្រូវមានពី ១២ ដល់ ១២៨ តួអក្សរ។" : "សូមបញ្ចូលពាក្យសម្ងាត់របស់អ្នក។"); return; }
    if (register && password !== confirmation) { invalid("confirmation", "ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។ សូមពិនិត្យម្ដងទៀត។"); return; }
    setPending(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(register ? { action: "register", name: name.trim(), email: email.trim(), password } : { action: "login", email: email.trim(), password }),
      });
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) throw new Error(body?.error || "មិនអាចចូលគណនីបាន។ សូមព្យាយាមម្ដងទៀត។");
      window.location.assign("/home");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "មិនអាចភ្ជាប់បាន។ សូមព្យាយាមម្ដងទៀត។");
      setPending(false);
    }
  };

  return <main className="reference-auth-screen">
    <a className="reference-auth-back" href="/" target="_top"><Store size={17} />ត្រឡប់ទៅហាង</a>
    <div className="reference-auth-layout">
      <div className="reference-auth-decoration reference-auth-decoration-top" aria-hidden="true" />
      <div className="reference-auth-decoration reference-auth-decoration-bottom" aria-hidden="true" />
      <section className="reference-auth-card" aria-labelledby="reference-auth-title">
        <a className="reference-auth-brand" href="/" target="_top" aria-label="SOAHOEM storefront"><img src="/assets/soahoem-logo.png" width={40} height={40} alt="" /><span>{data.settings.storeName === "SOAHOEM.COM" ? "SOAHOEM" : data.settings.storeName || "SOAHOEM"}</span></a>
        <h1 id="reference-auth-title">{title}</h1>
        <p className="reference-auth-intro">{data.user ? "អ្នកបានចូលគណនីរួចហើយ។ អាចបើកព័ត៌មានគណនីរបស់អ្នកបាន។" : ownerEntry ? "សម្រាប់ម្ចាស់ហាងដែលមានសិទ្ធិគ្រប់គ្រងប្រព័ន្ធ។" : register ? "បង្កើតគណនីជាមួយអ៊ីមែលរបស់អ្នក ដើម្បីទិញទំនិញ និងរក្សាទុកប្រវត្តិការបញ្ជាទិញ។" : "សូមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់ ដើម្បីបន្តទៅគណនីរបស់អ្នក។"}</p>
        {data.user ? <>
          <div className="reference-auth-signed-in"><CheckCircle2 size={19} /><div><strong>{data.user.name}</strong><span>{data.user.email}</span></div></div>
          <button type="button" className="reference-auth-primary" onClick={() => navigate("profile")}><UserRound size={18} />បើកគណនីរបស់ខ្ញុំ</button>
        </> : ownerEntry ? <>
          <button className="reference-auth-primary" type="button" onClick={signInAsOwner} disabled={pending} aria-busy={pending}>{pending ? <Loader2 className="reference-auth-spin" size={18} /> : <ShieldCheck size={18} />}{pending ? "កំពុងបើកការចូលជា Admin…" : "ចូលជា Admin តាម ChatGPT"}</button>
          {error && <p className="reference-auth-error" id="reference-auth-error" role="alert">{error}</p>}
          <div className="reference-auth-switch"><span>ចង់ចូលជាអតិថិជន?</span><a href="/login" target="_top">ចូលគណនីអតិថិជន</a></div>
        </> : <>
          <form className="reference-auth-form" onSubmit={submit} noValidate aria-busy={pending}>
            {register && <div className="reference-auth-field"><label htmlFor="reference-auth-name">ឈ្មោះ / Name</label><input id="reference-auth-name" name="name" type="text" autoComplete="name" value={name} onChange={event => { setName(event.target.value); clearError(); }} required maxLength={100} disabled={pending} aria-invalid={invalidField === "name"} aria-describedby={invalidField === "name" ? "reference-auth-error" : undefined} placeholder="ឈ្មោះរបស់អ្នក" /></div>}
            <div className="reference-auth-field"><label htmlFor="reference-auth-email">អ៊ីមែល / Email</label><input id="reference-auth-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} onChange={event => { setEmail(event.target.value); clearError(); }} required maxLength={254} disabled={pending} aria-invalid={invalidField === "email"} aria-describedby={invalidField === "email" ? "reference-auth-error" : undefined} placeholder="you@example.com" /></div>
            <div className="reference-auth-field"><label htmlFor="reference-auth-password">ពាក្យសម្ងាត់ / Password</label><div className="reference-auth-password"><input id="reference-auth-password" name="password" type={showPassword ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} value={password} onChange={event => { setPassword(event.target.value); clearError(); }} required minLength={register ? 12 : undefined} maxLength={128} disabled={pending} aria-invalid={invalidField === "password"} aria-describedby={invalidField === "password" ? "reference-auth-error" : register ? "reference-auth-password-help" : undefined} placeholder={register ? "យ៉ាងតិច ១២ តួអក្សរ" : "ពាក្យសម្ងាត់របស់អ្នក"} /><button type="button" aria-label={showPassword ? "លាក់ពាក្យសម្ងាត់ / Hide password" : "បង្ហាញពាក្យសម្ងាត់ / Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} disabled={pending}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>{register && <p className="reference-auth-field-help" id="reference-auth-password-help">បង្កើតពាក្យសម្ងាត់សម្រាប់ហាងនេះ · ពី ១២ ដល់ ១២៨ តួអក្សរ។</p>}</div>
            {register && <div className="reference-auth-field"><label htmlFor="reference-auth-confirm">បញ្ជាក់ពាក្យសម្ងាត់ / Confirm password</label><div className="reference-auth-password"><input id="reference-auth-confirm" name="confirmation" type={showConfirmation ? "text" : "password"} autoComplete="new-password" value={confirmation} onChange={event => { setConfirmation(event.target.value); clearError(); }} required minLength={12} maxLength={128} disabled={pending} aria-invalid={invalidField === "confirmation"} aria-describedby={invalidField === "confirmation" ? "reference-auth-error" : undefined} placeholder="បញ្ចូលពាក្យសម្ងាត់ម្ដងទៀត" /><button type="button" aria-label={showConfirmation ? "លាក់ពាក្យសម្ងាត់បញ្ជាក់ / Hide confirmation" : "បង្ហាញពាក្យសម្ងាត់បញ្ជាក់ / Show confirmation"} aria-pressed={showConfirmation} onClick={() => setShowConfirmation(value => !value)} disabled={pending}>{showConfirmation ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></div>}
            {error && <p className="reference-auth-error" id="reference-auth-error" role="alert">{error}</p>}
            <button className="reference-auth-primary" type="submit" disabled={pending}>{pending ? <Loader2 className="reference-auth-spin" size={18} /> : register ? <UserRound size={18} /> : <LogIn size={18} />}{pending ? register ? "កំពុងបង្កើតគណនី…" : "កំពុងចូលគណនី…" : register ? "បង្កើតគណនី" : "ចូលគណនី"}</button>
          </form>
          {register && <p className="reference-auth-saved-note">បង្កើតរួច អ្នកនឹងចូលគណនីដោយស្វ័យប្រវត្តិ។</p>}
          <div className="reference-auth-switch"><span>{register ? "មានគណនីរួចហើយ?" : "មិនទាន់មានគណនី?"}</span><a href={register ? "/login" : "/register"} target="_top">{register ? "ចូលគណនី" : "បង្កើតគណនី"}</a></div>
          <div className="reference-auth-demo"><button type="button" onClick={explore} disabled={pending}>សាកល្បងជាអតិថិជន</button><p>ការសាកល្បងចាប់ផ្ដើមឡើងវិញពេល Refresh ទំព័រ។</p></div>
        </>}
      </section>
    </div>
  </main>;
}
