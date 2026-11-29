"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { Bootstrap } from "@/lib/store-types";
import "@/app/reference-auth.css";

type ReferenceAuthCardProps = {
  data: Bootstrap;
  view: string;
  navigate: (view: string) => void;
  explore: () => void;
};

/** Visual preview only. Authentication remains exclusively owned by the Sites sign-in flow. */
export default function ReferenceAuthCard({ data, view, navigate, explore }: ReferenceAuthCardProps) {
  const register = view === "register";
  const formRef = useRef<HTMLFormElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    formRef.current?.reset();
    setShowPassword(false);
    setShowConfirm(false);
    setError("");
  }, [register]);

  const submitPreview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (register && passwordRef.current?.value !== confirmRef.current?.value) {
      setError("Passwords do not match. Please confirm your sample password.");
      confirmRef.current?.focus();
      return;
    }
    // Clear the DOM inputs without collecting or transmitting their contents.
    event.currentTarget.reset();
    setShowPassword(false);
    setShowConfirm(false);
    if (data.user) navigate("dashboard");
    else explore();
  };

  return <main className="reference-auth-screen">
    <div className="reference-auth-layout">
      <div className="reference-auth-decoration reference-auth-decoration-top" aria-hidden="true" />
      <div className="reference-auth-decoration reference-auth-decoration-bottom" aria-hidden="true" />
      <section className="reference-auth-card" aria-label={register ? "Registration preview" : "Login preview"}>
        <button type="button" className="reference-auth-brand" onClick={() => navigate("store")} aria-label="SOAHOEM storefront">
          <img src="/assets/soahoem-logo.png" width={40} height={40} alt="" />
          <span>SOAHOEM</span>
        </button>
        <p className="reference-auth-intro">Join our platform and start using the services</p>
        <form ref={formRef} className="reference-auth-form" autoComplete="off" onSubmit={submitPreview} aria-describedby="reference-auth-preview-note">
          {register && <div className="reference-auth-field">
            <label htmlFor="reference-auth-name">Name</label>
            <input id="reference-auth-name" type="text" placeholder="Enter your name" autoComplete="off" autoFocus required maxLength={100} />
          </div>}
          <div className="reference-auth-field">
            <label htmlFor="reference-auth-email">Email</label>
            <input id="reference-auth-email" type="email" placeholder="Enter your email" autoComplete="off" autoFocus={!register} required maxLength={200} />
          </div>
          <div className="reference-auth-field">
            <label htmlFor="reference-auth-password">Password</label>
            <div className="reference-auth-password-wrap">
              <input ref={passwordRef} id="reference-auth-password" type={showPassword ? "text" : "password"} placeholder="············" autoComplete="off" required maxLength={200} />
              <button type="button" className="reference-auth-eye" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide sample password" : "Show sample password"} aria-pressed={showPassword}>
                {showPassword ? <Eye size={20} strokeWidth={1.7} /> : <EyeOff size={20} strokeWidth={1.7} />}
              </button>
            </div>
          </div>
          {register && <div className="reference-auth-field">
            <label htmlFor="reference-auth-confirm">Confirm Password</label>
            <div className="reference-auth-password-wrap">
              <input ref={confirmRef} id="reference-auth-confirm" type={showConfirm ? "text" : "password"} placeholder="············" autoComplete="off" required maxLength={200} aria-invalid={!!error} aria-describedby={error ? "reference-auth-error" : undefined} />
              <button type="button" className="reference-auth-eye" onClick={() => setShowConfirm(value => !value)} aria-label={showConfirm ? "Hide sample password confirmation" : "Show sample password confirmation"} aria-pressed={showConfirm}>
                {showConfirm ? <Eye size={20} strokeWidth={1.7} /> : <EyeOff size={20} strokeWidth={1.7} />}
              </button>
            </div>
          </div>}
          {error && <p id="reference-auth-error" className="reference-auth-error" role="alert">{error}</p>}
          <button type="submit" className="reference-auth-primary">{register ? "Create Account" : "Login"}</button>
        </form>
        <button type="button" className={`reference-auth-secondary ${register ? "reference-auth-already" : "reference-auth-register"}`} onClick={() => navigate(register ? "login" : "register")}>
          {register ? "Have Already" : "Create New Account"}
        </button>
      </section>
      <div className="reference-auth-disclosure">
        <p id="reference-auth-preview-note">UI preview · ប្រើព័ត៌មានគំរូប៉ុណ្ណោះ។<br />Sample passwords are never sent or saved.</p>
        {data.user
          ? <button type="button" onClick={() => navigate("dashboard")}>Open your existing account</button>
          : <a href="/signin-with-chatgpt?return_to=%2Fdashboard" target="_top">Continue with ChatGPT for your saved account</a>}
      </div>
    </div>
  </main>;
}
