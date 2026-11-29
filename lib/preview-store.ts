import type { Bootstrap, Order, Product, StoreSettings, StoreUser, Ticket, Topup } from "./store-types";

type PreviewOrder = Order & { previewRequestId?: string };

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const now = () => new Date().toISOString();
const identifier = (prefix: string) => `${prefix}-preview-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

function text(value: unknown, label: string, maximum: number, minimum = 1): string {
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length < minimum || result.length > maximum) throw new Error(`${label} must contain ${minimum}–${maximum} characters.`);
  return result;
}

function integer(value: unknown, label: string, minimum: number, maximum = 100000000): number {
  const result = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(result) || result < minimum || result > maximum) throw new Error(`${label} must be a whole number between ${minimum} and ${maximum}.`);
  return result;
}

function synchronizeUser(data: Bootstrap): void {
  if (!data.user || !data.admin) return;
  const current = data.user;
  data.admin.users = data.admin.users.map(user => user.id === current.id ? { ...current } : user);
}

function requireAdmin(data: Bootstrap): void {
  if (!data.user || data.user.role !== "admin" || !data.admin) throw new Error("Administrator actions are unavailable in the customer preview.");
}

/** Creates an isolated browser-only demonstration. No server identity is retained. */
export function makePreview(data: Bootstrap): Bootstrap {
  const user: StoreUser = {
    id: "preview-customer",
    name: "Demo Customer",
    email: "demo@example.test",
    role: "customer",
    balanceCents: 2500,
    createdAt: now(),
  };
  return {
    products: copy(data.products.filter(product => product.active)),
    settings: { ...copy(data.settings), demoMode: true },
    user,
    orders: [],
    topups: [],
    transactions: [{ id: "preview-welcome", type: "credit", amountCents: 2500, description: "Preview credit · demonstration only, no real money", createdAt: user.createdAt }],
    tickets: [],
  };
}

/** Applies the storefront action contract to memory only; it never calls a server. */
export function applyPreview(source: Bootstrap, input: any): { data: Bootstrap; result?: any } {
  if (!source.user || source.user.id !== "preview-customer" || source.user.role !== "customer") throw new Error("Start the customer preview before making changes.");
  if (!input || typeof input.action !== "string") throw new Error("Choose a valid preview action.");
  if (input.action.startsWith("admin.")) throw new Error("Administrator actions are unavailable in the customer preview.");
  const data = copy(source);
  delete data.admin;
  const user = data.user!;
  data.settings.demoMode = true;
  let result: unknown;

  switch (input.action) {
    case "profile.save": {
      user.name = text(input.name, "Name", 80, 2);
      synchronizeUser(data);
      result = user;
      break;
    }

    case "order.create": {
      const requestId = typeof input.requestId === "string" ? input.requestId.trim().slice(0, 200) : "";
      const previous = requestId && (data.orders as PreviewOrder[]).find(order => order.previewRequestId === requestId);
      if (previous) return { data, result: previous };
      const product = data.products.find(item => item.id === input.productId && item.active);
      if (!product) throw new Error("This product is unavailable.");
      const quantity = integer(input.quantity ?? 1, "Quantity", 1, 10000);
      let unitPriceCents = product.priceCents;
      if (product.kind === "tool") {
        const license = input.license ?? "monthly";
        if (license === "lifetime") {
          if (product.lifetimePriceCents === null) throw new Error("A lifetime license is unavailable for this product.");
          unitPriceCents = product.lifetimePriceCents;
        } else if (license === "monthly") {
          const months = integer(input.months ?? 1, "Number of months", 1, 120);
          unitPriceCents *= months;
        } else {
          throw new Error("Choose a monthly or lifetime license.");
        }
      }
      if (product.stock < quantity) {
        throw new Error(`Only ${product.stock} items remain in preview stock.`);
      }
      const totalCents = integer(unitPriceCents * quantity, "Order total", 0);
      if (user.balanceCents < totalCents) throw new Error("Insufficient demo balance. Try a smaller order or start a new customer preview for fresh demo credit.");
      const orderId = identifier("order");
      const order: PreviewOrder = {
        id: orderId,
        userId: user.id,
        userName: user.name,
        email: user.email,
        productId: product.id,
        productName: product.name,
        productKind: product.kind,
        unitPriceCents,
        quantity,
        totalCents,
        status: "completed",
        delivery: Array.from({ length: quantity }, (_, index) => `DEMO-NOT-REAL|${product.kind === "tool" ? "LICENSE" : "ITEM"}|${orderId}|${index + 1}`),
        createdAt: now(),
        ...(requestId ? { previewRequestId: requestId } : {}),
      };
      user.balanceCents -= totalCents;
      product.stock -= quantity;
      data.orders.unshift(order);
      data.transactions.unshift({ id: identifier("transaction"), type: "purchase", amountCents: -totalCents, description: `Preview purchase · ${product.name} × ${quantity}`, createdAt: order.createdAt });
      synchronizeUser(data);
      result = order;
      break;
    }

    case "topup.create": {
      const amountCents = integer(input.amountCents, "Top-up amount in cents", 100, 10000000);
      const reference = text(input.reference, "Payment reference", 200);
      if (data.topups.some(item => item.reference.toLowerCase() === reference.toLowerCase())) throw new Error("This payment reference has already been submitted in the preview.");
      const topup: Topup = { id: identifier("topup"), userId: user.id, userName: user.name, email: user.email, amountCents, reference, status: "pending", note: "Preview only · no real payment has been received", createdAt: now() };
      data.topups.unshift(topup);
      result = topup;
      break;
    }

    case "ticket.create": {
      const ticket: Ticket = { id: identifier("ticket"), userId: user.id, userName: user.name, subject: text(input.subject, "Subject", 140, 3), message: text(input.message, "Message", 5000, 3), status: "open", reply: "", createdAt: now() };
      data.tickets.unshift(ticket);
      result = ticket;
      break;
    }

    case "admin.product.save": {
      requireAdmin(data);
      const inputProduct = input.product;
      if (!inputProduct || typeof inputProduct !== "object") throw new Error("Enter the product details.");
      const current = inputProduct.id ? data.products.find(item => item.id === inputProduct.id) : undefined;
      if (inputProduct.id && !current) throw new Error("This product no longer exists.");
      const kind = inputProduct.kind ?? current?.kind ?? "account";
      if (kind !== "account" && kind !== "tool") throw new Error("Choose an account or tool product.");
      const descriptionInput = inputProduct.description ?? current?.description ?? [];
      const description: string[] = (Array.isArray(descriptionInput) ? descriptionInput : String(descriptionInput).split("\n")).map((line: unknown) => String(line).trim()).filter(Boolean).slice(0, 40);
      const product: Product = {
        id: current?.id ?? identifier("product"),
        name: text(inputProduct.name ?? current?.name, "Product name", 160, 2),
        kind,
        region: typeof inputProduct.region === "string" ? inputProduct.region.trim().slice(0, 80) : current?.region ?? "KH",
        priceCents: integer(inputProduct.priceCents ?? current?.priceCents, "Price in cents", 0),
        lifetimePriceCents: inputProduct.lifetimePriceCents === null || inputProduct.lifetimePriceCents === "" ? null : inputProduct.lifetimePriceCents === undefined ? current?.lifetimePriceCents ?? null : integer(inputProduct.lifetimePriceCents, "Lifetime price in cents", 0),
        description,
        details: typeof inputProduct.details === "string" ? inputProduct.details.slice(0, 20000) : current?.details ?? "",
        stock: integer(inputProduct.stock ?? current?.stock ?? 0, "Stock", 0),
        active: typeof inputProduct.active === "boolean" ? inputProduct.active : current?.active ?? true,
        sortOrder: integer(inputProduct.sortOrder ?? current?.sortOrder ?? data.products.length, "Display order", 0),
        image: typeof inputProduct.image === "string" && inputProduct.image.trim() ? inputProduct.image.trim().slice(0, 2000) : null,
      };
      if (current) data.products = data.products.map(item => item.id === current.id ? product : item);
      else data.products.push(product);
      data.products.sort((left, right) => left.sortOrder - right.sortOrder);
      result = product;
      break;
    }

    case "admin.product.archive": {
      requireAdmin(data);
      const product = data.products.find(item => item.id === input.productId);
      if (!product) throw new Error("This product no longer exists.");
      product.active = false;
      result = product;
      break;
    }

    case "admin.inventory.add": {
      requireAdmin(data);
      const product = data.products.find(item => item.id === input.productId);
      if (!product) throw new Error("Select an existing product.");
      const rows = (Array.isArray(input.items) ? input.items : typeof input.items === "string" ? input.items.split(/\r?\n/) : []).map((item: unknown) => String(item).trim()).filter(Boolean);
      if (!rows.length) throw new Error("Enter at least one preview inventory item.");
      if (rows.length > 10000) throw new Error("Add no more than 10,000 preview items at once.");
      product.stock = integer(product.stock + rows.length, "Stock", 0);
      // Deliberately discard supplied payloads: preview orders only deliver placeholders.
      result = { added: rows.length, stock: product.stock, productId: product.id };
      break;
    }

    case "admin.topup.review": {
      requireAdmin(data);
      if (input.status !== "approved" && input.status !== "rejected") throw new Error("Approve or reject this top-up.");
      const topup = data.admin!.topups.find(item => item.id === input.id);
      if (!topup) throw new Error("This top-up no longer exists.");
      if (topup.status !== "pending") throw new Error("This top-up has already been reviewed.");
      topup.status = input.status;
      topup.note = typeof input.note === "string" ? input.note.trim().slice(0, 1000) : "";
      data.topups = data.topups.map(item => item.id === topup.id ? copy(topup) : item);
      if (topup.status === "approved") {
        const recipient = data.admin!.users.find(item => item.id === topup.userId);
        if (!recipient) throw new Error("The preview customer no longer exists.");
        recipient.balanceCents += topup.amountCents;
        if (topup.userId === user.id) {
          user.balanceCents += topup.amountCents;
          data.transactions.unshift({ id: identifier("transaction"), type: "credit", amountCents: topup.amountCents, description: `Preview top-up approved · ${topup.reference}`, createdAt: now() });
        }
        synchronizeUser(data);
      }
      result = topup;
      break;
    }

    case "admin.ticket.reply": {
      requireAdmin(data);
      const ticket = data.admin!.tickets.find(item => item.id === input.id);
      if (!ticket) throw new Error("This support ticket no longer exists.");
      if (input.status !== undefined && input.status !== "open" && input.status !== "closed") throw new Error("Choose an open or closed ticket status.");
      ticket.reply = text(input.reply, "Reply", 5000);
      ticket.status = input.status ?? ticket.status;
      data.tickets = data.tickets.map(item => item.id === ticket.id ? copy(ticket) : item);
      result = ticket;
      break;
    }

    case "admin.settings.save": {
      requireAdmin(data);
      const settings = input.settings;
      if (!settings || typeof settings !== "object") throw new Error("Enter the store settings.");
      const editable: (keyof Omit<StoreSettings, "demoMode">)[] = ["storeName", "announcement", "notice", "supportTelegram", "paymentName", "paymentAccount", "paymentQrUrl"];
      for (const key of editable) {
        if (settings[key] !== undefined) {
          if (typeof settings[key] !== "string") throw new Error("Store settings must be text.");
          data.settings[key] = settings[key].trim().slice(0, key === "announcement" || key === "notice" ? 5000 : 2000);
        }
      }
      if (!data.settings.storeName) throw new Error("Enter a store name.");
      data.settings.demoMode = true;
      result = data.settings;
      break;
    }

    default:
      throw new Error("This action is unavailable in the browser preview.");
  }

  return { data, result };
}
