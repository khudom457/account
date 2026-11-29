"use client";

import { CheckCircle2, LogIn, Store, UserRound } from "lucide-react";
import type { Bootstrap } from "@/lib/store-types";
import "@/app/reference-auth.css";

type ReferenceAuthCardProps = {
  data: Bootstrap;
  view: string;
  navigate: (view: string) => void;
  explore: () => void;
};

export default function ReferenceAuthCard({ data, view, navigate, explore }: ReferenceAuthCardProps) {
  const register = view === "register";
  const title = register ? "បង្កើតគណនីអតិថិជន" : "ចូលគណនី";
  return <main className="reference-auth-screen">
    <a className="reference-auth-back" href="/" target="_top"><Store size={17} />ត្រឡប់ទៅហាង</a>
    <div className="reference-auth-layout">
      <div className="reference-auth-decoration reference-auth-decoration-top" aria-hidden="true" />
      <div className="reference-auth-decoration reference-auth-decoration-bottom" aria-hidden="true" />
      <section className="reference-auth-card" aria-labelledby="reference-auth-title">
        <a className="reference-auth-brand" href="/" target="_top" aria-label="SOAHOEM storefront"><img src="/assets/soahoem-logo.png" width={40} height={40} alt="" /><span>{data.settings.storeName === "SOAHOEM.COM" ? "SOAHOEM" : data.settings.storeName || "SOAHOEM"}</span></a>
        <h1 id="reference-auth-title">{title}</h1>
        <p className="reference-auth-intro">ចូលតាម ChatGPT ដើម្បីបង្កើតគណនីអតិថិជនដែលរក្សាទុក និងមើលប្រវត្តិការបញ្ជាទិញរបស់អ្នកនៅហាងនេះ។</p>
        {data.user ? <>
          <div className="reference-auth-signed-in"><CheckCircle2 size={19} /><div><strong>{data.user.name}</strong><span>{data.user.email}</span></div></div>
          <button type="button" className="reference-auth-primary" onClick={() => navigate("profile")}><UserRound size={18} />បើកគណនីរបស់ខ្ញុំ</button>
        </> : <a className="reference-auth-primary" href="/signin-with-chatgpt?return_to=%2Fhome" target="_top"><LogIn size={18} />{register ? "បង្កើតគណនីតាម ChatGPT" : "ចូលតាម ChatGPT"}</a>}
        <p className="reference-auth-saved-note">ChatGPT ផ្ដល់អត្តសញ្ញាណគណនីរបស់អ្នក។ មិនចាំបាច់បញ្ចូល Password នៅទំព័រនេះទេ។</p>
        <div className="reference-auth-divider"><span>ឬសាកល្បងមុន</span></div>
        <button type="button" className="reference-auth-secondary" onClick={explore}>សាកល្បងជាអតិថិជន</button>
        <p className="reference-auth-preview-note">ការសាកល្បងប្រើទិន្នន័យបណ្ដោះអាសន្ន ហើយចាប់ផ្ដើមឡើងវិញពេល Refresh ទំព័រ។ គណនីដែលចូលតាម ChatGPT ត្រូវបានរក្សាទុក។</p>
        <div className="reference-auth-switch"><span>{register ? "មានគណនីរួចហើយ?" : "មិនទាន់មានគណនី?"}</span><a href={register ? "/login" : "/register"} target="_top">{register ? "ចូលគណនី" : "បង្កើតគណនី"}</a></div>
      </section>
    </div>
  </main>;
}
