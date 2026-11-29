"use client";
import { useLocale } from "./locale-provider";
import { contentText, resolveStoreContent } from "@/lib/store-content";
import type { StoreSettings } from "@/lib/store-types";

export default function StoreInformation({ settings, page, onBack }: { settings: StoreSettings; page: "about" | "terms" | "privacy"; onBack: () => void }) {
  const { language, t } = useLocale();
  const title = page === "about" ? t("អំពីហាង", "About the store") : page === "terms" ? t("លក្ខខណ្ឌប្រើប្រាស់", "Terms of use") : t("គោលការណ៍ឯកជនភាព", "Privacy policy");
  const body = contentText(resolveStoreContent(settings.content).pages[page], language);
  return <section className="panel padded store-information"><h1>{title}</h1><div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.9, margin: "24px 0" }}>{body || t("ម្ចាស់ហាងមិនទាន់បានបញ្ចូលព័ត៌មានសម្រាប់ទំព័រនេះទេ។", "The store owner has not added content for this page yet.")}</div><button className="btn secondary" onClick={onBack}>{t("ត្រឡប់ទៅហាង", "Back to store")}</button></section>;
}
