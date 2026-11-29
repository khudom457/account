export type Product = { id: string; name: string; kind: "account" | "tool"; region: string; priceCents: number; lifetimePriceCents: number | null; description: string[]; details: string; stock: number; active: boolean; sortOrder: number; image: string | null };
export type StoreUser = { id: string; name: string; email: string; role: "admin" | "customer"; balanceCents: number; createdAt: string };
export type StoreSettings = { storeName: string; announcement: string; notice: string; supportTelegram: string; paymentName: string; paymentAccount: string; paymentQrUrl: string; demoMode: boolean };
export type Order = { id: string; userId: string; userName: string; email: string; productId: string; productName: string; productKind?: "account" | "tool"; unitPriceCents: number; quantity: number; totalCents: number; status: "completed" | "pending" | "cancelled"; delivery: string[]; createdAt: string };
export type Topup = { id: string; userId: string; userName: string; email: string; amountCents: number; reference: string; status: "pending" | "approved" | "rejected"; note: string; createdAt: string };
export type StoreTransaction = { id: string; type: string; amountCents: number; description: string; createdAt: string };
export type Ticket = { id: string; userId: string; userName: string; subject: string; message: string; status: "open" | "closed"; reply: string; createdAt: string };
export type Bootstrap = { products: Product[]; settings: StoreSettings; user: StoreUser | null; orders: Order[]; topups: Topup[]; transactions: StoreTransaction[]; tickets: Ticket[]; admin?: { users: StoreUser[]; orders: Order[]; topups: Topup[]; tickets: Ticket[] } };
export const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
