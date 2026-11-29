import type { Product } from "./store-types";

// Public presentation defaults for the first imported catalog. An administrator's
// changed product fields always take precedence over these reference labels.
const warranty = "💜 ប្ដូរ Account ជូនវិញ ប្រសិនបើមានបញ្ហា Password ឬ Disabled តាមលក្ខខណ្ឌ។";
const check = "⚠️ (សូម Check Live មុន Login) សូមពិនិត្យស្ថានភាព Account ក្នុង ១០នាទីបន្ទាប់ពីទិញ។ សំណើក្រោយរយៈពេលនេះ ឬមិនបានពិនិត្យជាមុន នឹងមិនអាចធានាប្ដូរបានឡើយ។";
const age = "ទើបបង្កើតបាន : ១ថ្ងៃ ទៅ ១ខែឡើង";
const reference: Record<string, { originalName?: string; name?: string; original: string[]; description: string[]; image?: string }> = {
  "kh-01": { original: ["Format: UID | Password | 2FA | Cookie", "Email not included", "Cambodia account category", "Demo inventory for testing delivery"], description: ["Format: UID|pass|2fa|Cookie", "Mail and passmail not include", "Ads active", age, warranty, check] },
  "kh-02": { original: ["Format: UID | Password | Cookie", "Email not included", "Cambodia account category", "Currently unavailable"], description: ["Format: UID|pass|Cookie", "Mail and passmail not include", "Ads active", age, warranty, check] },
  "kh-sh1": { original: ["Format: UID | Password | Email | Cookie", "Cambodia account category", "Product information managed by the store", "Currently unavailable"], description: ["Format: UID|pass|mail|passmail| Cookie", "Ads active", `បង្កើតថ្ងៃ: ${age}`, warranty, check] },
  "kh-sh2": { original: ["Format: UID | Password | 2FA | Email | Cookie", "Cambodia account category", "Email format included in product description", "Demo inventory for testing delivery"], description: ["Format: UID|Pass|2FA|Mail|Passmail|Cookie", "Ads active", "បង្កើតថ្ងៃ: ១ថ្ងៃ ទៅ ១ខែឡើង", warranty, check] },
  "us-02": { original: ["Format: UID | Password | Email | Cookie", "United States account category", "Product information managed by the store", "Currently unavailable"], description: ["Format: UID|Pass|Mail|Passmail|Cookie", "Mail and passmail not include", "Ads active", "location: Los Angeles / United States", warranty, check] },
  "us-03": { original: ["Format: UID | Password | 2FA | Email | Cookie", "United States account category", "Digital delivery through order history", "Demo inventory for testing delivery"], description: ["Format: UID|Pass|2FA|Mail|Passmail|Cookie", "location: Los Angeles / United States", "Ads active", warranty, check] },
  "us-01": { original: ["Format: UID | Password | 2FA | Cookie", "Email not included", "United States account category", "Demo inventory for testing delivery"], description: ["Format: UID|Pass|2fa|Cookie", "Mail and passmail not include", "Ads active", "location: Los Angeles / United States", warranty, check] },
  "tool-01": { originalName: "Account Management Tool", name: "Tool Create Facebook Account 49.0.1 Update 13/09/2026", original: ["Monthly or lifetime license", "Digital license delivery", "Installation guide and support", "Demonstration license only"], description: ["Tool Create Facebook Account 49.0.1 Update 13/09/2026"], image: "https://soahoem.com/uploads/products/1788780488_6a9e9fc829ec4.png" },
  "tool-02": { originalName: "Social Media Toolkit", name: "Tool Auto Share, Like, Comments, View Videos..", original: ["Monthly or lifetime license", "Digital license delivery", "Customer support from your dashboard", "Demonstration license only"], description: ["Tool Auto Share, Like, Comments, View Videos.."], image: "https://soahoem.com/uploads/products/1795858074_6b0a9e9a344bf.png" },
};

// Translate only the two exact imported seed names. Historical/custom names
// remain attached to their original order; no current-catalog lookup or mutation.
export function referenceDisplayName(productId: string, storedName: string): string {
  const item = reference[productId];
  return item?.name && storedName === item.originalName ? item.name : storedName;
}

export function referenceProduct(product: Product): Product {
  const item = reference[product.id];
  if (!item) return product;
  const defaultDescription = JSON.stringify(product.description) === JSON.stringify(item.original);
  return {
    ...product,
    name: referenceDisplayName(product.id, product.name),
    description: defaultDescription ? item.description : product.description,
    image: product.image || item.image || null,
  };
}

export const originalAnnouncement = "សូមស្វាគមន៍មកកាន់ហាងរបស់យើង។ ជ្រើសរើសផលិតផល ពិនិត្យតម្លៃ និងបញ្ជាទិញបានយ៉ាងងាយស្រួល។";
export const referenceAnnouncement = "សម្រាប់ការចូលប្រើប្រាស់ងាយស្រួល សូមជ្រើសរើស account ដែលមាន email|passmail ។ ចំពោះ account ដែលមិនមាន email|passmail អាចត្រូវការផ្ទៀងផ្ទាត់ជាមួយ email។ សូមអានការណែនាំអំពី clear cache និងការកំណត់ IP មុនពេល log in ។";
