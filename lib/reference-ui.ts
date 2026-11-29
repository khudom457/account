import type { Product } from "./store-types";

type Language = "km" | "en";
type LocalizedText = { km: string; en: string };
const text = (km: string, en: string): LocalizedText => ({ km, en });

// Exact seed defaults keep their original presentation, while explicit saved
// translations always take priority over reference copy.
const warranty = text(
  "💜 ប្ដូរគណនីជូនវិញ ប្រសិនបើមានបញ្ហាពាក្យសម្ងាត់ ឬគណនីត្រូវបានបិទ តាមលក្ខខណ្ឌ។",
  "💜 Account replacements are available for password or disabled-account issues, subject to the stated terms.",
);
const check = text(
  "⚠️ (សូមពិនិត្យស្ថានភាពមុនចូលគណនី) សូមពិនិត្យស្ថានភាពគណនីក្នុង ១០នាទីបន្ទាប់ពីទិញ។ សំណើក្រោយរយៈពេលនេះ ឬមិនបានពិនិត្យជាមុន នឹងមិនអាចធានាប្ដូរបានឡើយ។",
  "⚠️ (Check account status before login) Check the account within 10 minutes of purchase. Replacement cannot be guaranteed for later requests or accounts that were not checked first.",
);
const age = text("ទើបបង្កើតបាន៖ ១ថ្ងៃ ទៅ ១ខែឡើង", "Account age: 1 day to over 1 month");
const mail = text("មិនរួមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់អ៊ីមែល", "Email and email password are not included");
const ads = text("ការផ្សាយពាណិជ្ជកម្មដំណើរការ", "Ads active");
const location = text("ទីតាំង៖ Los Angeles / សហរដ្ឋអាមេរិក", "Location: Los Angeles / United States");
type ReferenceProduct = { originalName: string; name: LocalizedText; original: string[]; description: LocalizedText[]; image?: string };
const reference: Record<string, ReferenceProduct> = {
  "kh-01": {
    originalName: "Facebook Account ខ្មែរ (KH)", name: text("គណនី Facebook ខ្មែរ (KH)", "Facebook Account Cambodia (KH)"),
    original: ["Format: UID | Password | 2FA | Cookie", "Email not included", "Cambodia account category", "Demo inventory for testing delivery"],
    description: [text("ទម្រង់៖ UID|pass|2fa|Cookie", "Format: UID|pass|2fa|Cookie"), mail, ads, age, warranty, check],
  },
  "kh-02": {
    originalName: "Facebook Account ខ្មែរ", name: text("គណនី Facebook ខ្មែរ", "Facebook Account Cambodia"),
    original: ["Format: UID | Password | Cookie", "Email not included", "Cambodia account category", "Currently unavailable"],
    description: [text("ទម្រង់៖ UID|pass|Cookie", "Format: UID|pass|Cookie"), mail, ads, age, warranty, check],
  },
  "kh-sh1": {
    originalName: "Facebook Account ខ្មែរ (SH1)", name: text("គណនី Facebook ខ្មែរ (SH1)", "Facebook Account Cambodia (SH1)"),
    original: ["Format: UID | Password | Email | Cookie", "Cambodia account category", "Product information managed by the store", "Currently unavailable"],
    description: [text("ទម្រង់៖ UID|pass|mail|passmail|Cookie", "Format: UID|pass|mail|passmail|Cookie"), ads, age, warranty, check],
  },
  "kh-sh2": {
    originalName: "Facebook Account ខ្មែរ (SH2)", name: text("គណនី Facebook ខ្មែរ (SH2)", "Facebook Account Cambodia (SH2)"),
    original: ["Format: UID | Password | 2FA | Email | Cookie", "Cambodia account category", "Email format included in product description", "Demo inventory for testing delivery"],
    description: [text("ទម្រង់៖ UID|Pass|2FA|Mail|Passmail|Cookie", "Format: UID|Pass|2FA|Mail|Passmail|Cookie"), ads, age, warranty, check],
  },
  "us-02": {
    originalName: "Facebook Account (USA) 2", name: text("គណនី Facebook (USA) 2", "Facebook Account (USA) 2"),
    original: ["Format: UID | Password | Email | Cookie", "United States account category", "Product information managed by the store", "Currently unavailable"],
    description: [text("ទម្រង់៖ UID|Pass|Mail|Passmail|Cookie", "Format: UID|Pass|Mail|Passmail|Cookie"), mail, ads, location, warranty, check],
  },
  "us-03": {
    originalName: "Facebook Account (USA) 3", name: text("គណនី Facebook (USA) 3", "Facebook Account (USA) 3"),
    original: ["Format: UID | Password | 2FA | Email | Cookie", "United States account category", "Digital delivery through order history", "Demo inventory for testing delivery"],
    description: [text("ទម្រង់៖ UID|Pass|2FA|Mail|Passmail|Cookie", "Format: UID|Pass|2FA|Mail|Passmail|Cookie"), location, ads, warranty, check],
  },
  "us-01": {
    originalName: "Facebook Account (USA) 1", name: text("គណនី Facebook (USA) 1", "Facebook Account (USA) 1"),
    original: ["Format: UID | Password | 2FA | Cookie", "Email not included", "United States account category", "Demo inventory for testing delivery"],
    description: [text("ទម្រង់៖ UID|Pass|2fa|Cookie", "Format: UID|Pass|2fa|Cookie"), mail, ads, location, warranty, check],
  },
  "tool-01": {
    originalName: "Account Management Tool",
    name: text("កម្មវិធីបង្កើតគណនី Facebook 49.0.1 — បច្ចុប្បន្នភាព 13/09/2026", "Tool Create Facebook Account 49.0.1 Update 13/09/2026"),
    original: ["Monthly or lifetime license", "Digital license delivery", "Installation guide and support", "Demonstration license only"],
    description: [text("កម្មវិធីបង្កើតគណនី Facebook 49.0.1 — បច្ចុប្បន្នភាព 13/09/2026", "Tool Create Facebook Account 49.0.1 Update 13/09/2026")],
    image: "https://soahoem.com/uploads/products/1788780488_6a9e9fc829ec4.png",
  },
  "tool-02": {
    originalName: "Social Media Toolkit",
    name: text("កម្មវិធីចែករំលែក ចូលចិត្ត បញ្ចេញមតិ និងមើលវីដេអូស្វ័យប្រវត្តិ", "Tool Auto Share, Like, Comments, View Videos.."),
    original: ["Monthly or lifetime license", "Digital license delivery", "Customer support from your dashboard", "Demonstration license only"],
    description: [text("កម្មវិធីចែករំលែក ចូលចិត្ត បញ្ចេញមតិ និងមើលវីដេអូស្វ័យប្រវត្តិ", "Tool Auto Share, Like, Comments, View Videos..")],
    image: "https://soahoem.com/uploads/products/1795858074_6b0a9e9a344bf.png",
  },
};

export const originalProductDetails = "ផលិតផលគំរូសម្រាប់សាកល្បងការបញ្ជាទិញ និងការទទួលទំនិញ។ លេខកូដដែលទទួលបានមិនអាចប្រើជាមួយសេវាកម្មខាងក្រៅបានទេ។";
const productDetailsEnglish = "Sample product for testing orders and delivery. Delivered codes cannot be used with external services.";
export function isReferenceProductDetails(value: string): boolean {
  return value === originalProductDetails || value === productDetailsEnglish;
}

// Keep the original source attached only to in-memory presentation objects, so
// switching language never treats custom administrator text as a translated label.
const productSources = new WeakMap<Product, Product>();
export function referenceDisplayName(productId: string, storedName: string, language: Language = "km"): string {
  const item = reference[productId];
  return item && storedName === item.originalName ? item.name[language] : storedName;
}

export function referenceProduct(product: Product, language: Language = "km"): Product {
  const source = productSources.get(product) || product;
  const item = reference[source.id];
  const localized = source.translations?.[language];
  const defaultDescription = item && JSON.stringify(source.description) === JSON.stringify(item.original);
  const displayed = {
    ...source,
    name: localized?.name || referenceDisplayName(source.id, source.name, language),
    description: localized?.description ?? (defaultDescription ? item!.description.map(line => line[language]) : source.description),
    details: localized?.details ?? (source.details === originalProductDetails && language === "en" ? productDetailsEnglish : source.details),
    image: source.hideImage ? null : source.image || item?.image || null,
  };
  productSources.set(displayed, source);
  return displayed;
}

export const originalAnnouncement = "សូមស្វាគមន៍មកកាន់ហាងរបស់យើង។ ជ្រើសរើសផលិតផល ពិនិត្យតម្លៃ និងបញ្ជាទិញបានយ៉ាងងាយស្រួល។";
export const referenceAnnouncement = "សម្រាប់ការចូលប្រើប្រាស់ងាយស្រួល សូមជ្រើសរើស account ដែលមាន email|passmail ។ ចំពោះ account ដែលមិនមាន email|passmail អាចត្រូវការផ្ទៀងផ្ទាត់ជាមួយ email។ សូមអានការណែនាំអំពី clear cache និងការកំណត់ IP មុនពេល log in ។";
export const referenceAnnouncementEnglish = "For easier access, choose an account that includes email|passmail. Accounts without email|passmail may require email verification. Read the guidance on clearing your cache and configuring your IP before logging in.";
export const originalNotice = "នេះជាហាងសាកល្បង។ សមតុល្យ ស្តុក និងលេខកូដទាំងអស់សម្រាប់ការសាកល្បងប៉ុណ្ណោះ។ មិនមានការទូទាត់ប្រាក់ពិតទេ។";
