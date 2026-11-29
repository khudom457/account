# SOAHOEM Store — version 2 implementation handover

## សេចក្ដីណែនាំ

គម្រោងនេះបង្កើតរូបរាងហាងតាមទំព័រសាធារណៈរបស់ **soahoem.com** ដែលអាចចូលមើលបាន។ ផ្នែកគណនីអតិថិជន និងផ្ទាំងគ្រប់គ្រង Admin ត្រូវបានរចនានិងបង្កើតថ្មី ព្រោះមិនមាន source code ឬសិទ្ធិចូលមើលផ្នែកខាងក្នុងនៃគេហទំព័រដើមទេ។

ប្រព័ន្ធនេះសម្រាប់សាកល្បង៖ គណនីទទួលបានសមតុល្យគំរូ **$25** ហើយទំនិញដែលប្រគល់ជូនមានតែទិន្នន័យ **DEMO-NOT-REAL**។ ការទិញ ការបញ្ចូលសមតុល្យ និងការអនុម័តទាំងអស់មិនមែនជាប្រតិបត្តិការប្រាក់ពិតទេ។ ការភ្ជាប់ ABA/KHQR និងការធ្វើឱ្យផ្នែកខាងក្នុងដូចគេហទំព័រដើម ត្រូវការការកំណត់បន្ថែម និងឯកសារ ឬរូបភាពយោងពីម្ចាស់គម្រោង។

## Scope and implemented features

Version 2 follows the visible reference storefront more closely: Khmer/English copy, the original-style navigation, announcement panels, product cards, price and stock states, quantity confirmation, tool details and license selection, footer links, and centered login/registration cards. The storefront search/filter toolbar from version 1 has been removed. The internal workflows are a new implementation, not the original site's source code or a verified replica of its private pages.

| Area | Included |
| --- | --- |
| Storefront | Account/tool catalog, monthly/lifetime selection, quantity and total calculation, dismissible announcements, reference tutorial/footer links, responsive layout, and light/dark theme selection. No storefront search/filter toolbar. |
| Login/register presentation | Reference-style sample forms with password visibility controls and local confirmation matching. These forms preview the interface; the separate ChatGPT link opens the persistent account flow. |
| Customer | Dashboard, demo wallet and transaction history, purchases, order detail and TXT delivery download, searchable orders and CSV export, top-up requests, profile display-name editing, support tickets. |
| Administrator | Product creation/editing/archiving, demo inventory import, order/customer views, top-up approval or rejection, support replies, and store/settings editing. |
| Persistent backend | Cloudflare D1 tables for users, products, inventory, orders, wallet transactions, top-ups, tickets and settings. Authenticated changes persist across reloads. |
| Write safeguards | Server-side customer/admin authorization, customer record scoping, same-origin JSON mutations, integer-cent balances, atomic purchase batches, stock reservation, idempotent order requests and single-credit top-up review. |

No external Facebook account creation, engagement automation, OTP extraction, or other executable account tools are shipped. Tool entries demonstrate catalog and license-purchase UI only. No real account credentials are included.

## Authentication and first administrator

The persistent hosted application uses **Sites “Continue with ChatGPT” authentication**. It does not reproduce the reference site's email/password backend. The app uses the Sites-provided stable user identity to associate saved records; it never asks for a ChatGPT password.

In version 2, `/login` and `/register` visually reproduce the reference's email/password forms. They are explicitly **UI previews**, with a visible disclosure below the card asking for sample details. The primary **Login** or **Create Account** action prevents normal form submission. Registration checks the two sample passwords for a local match, then clears the form. Sample names, email addresses and passwords are not saved, sent to the server, or passed to the demo state. Password controls have no `name` attributes, the forms request autocomplete off, and password values are not held in application state.

For a visitor without an existing app identity, submitting a valid sample form opens the isolated in-memory demonstration. If an app identity is already present, the action opens that account's dashboard. Neither action authenticates the submitted sample credentials or creates an email/password account. The real **“Continue with ChatGPT for your saved account”** link is outside the card and uses top-level navigation; an existing app identity instead sees **“Open your existing account.”**

**Keep the Site owner-private until the owner has signed in and the administrator account has been initialized.** The first authenticated visitor to the private Site claims the durable owner record and receives the admin role. Later visitors become customers. The owner identity is not editable through app inputs, and server-side role checks guard every admin mutation. Opening `/admin` or using the browser demonstration does not grant server-side admin access. Do not broaden the Site audience before completing this initialization.

New authenticated users receive **2,500 demo cents ($25)** once. The seeded catalog contains demo inventory only. The backend accepts inventory lines beginning with `DEMO-` and enforces demonstration mode; changing a visible settings field cannot enable live payments.

## Two ways to explore

### Browser-only demonstration

Open **Login/Register**, enter sample details, and select **Login**; alternatively use **Create New Account** and complete the sample registration form with matching sample passwords. For a visitor without an existing app identity, this clears the form and creates a fictional administrator with $25 demo credit in browser memory, allowing both customer and admin workflows to be explored. The submitted sample values are not used as the fictional identity. The version 1 **“Explore customer & admin demo”** button is no longer part of the reference-style card.

- The preview ribbon identifies this mode.
- All preview purchases, balances, tickets, catalog edits and approvals are held in memory.
- Reloading resets those changes; leaving the demo returns to server data.
- Preview inventory input is not used to deliver real credentials. Delivery remains `DEMO-NOT-REAL` placeholders.
- This mode does not create an account on soahoem.com and does not change the hosted database.

The theme preference alone is retained in local browser storage.

### Authenticated application

Choose **“Continue with ChatGPT for your saved account”** below the login/registration card to use the D1-backed application. Customer records and permitted admin changes are saved durably. These saved records are still **demonstration transactions**: persistence does not make balances real money or constitute payment confirmation.

## Reference assets and presentation limits

Some version 2 homepage assets are loaded from their original public URLs because downloading those files into the project was denied in the build environment. The homepage logo falls back to the bundled `/assets/soahoem-logo.png`, the ABA/KHQR graphic falls back to a text treatment, and tool images fall back to an unavailable-image placeholder. The login/register cards use the bundled logo directly. Original asset availability and browser access can therefore affect the final visual match; the original source assets are not all packaged locally.

Tutorial and social links on the storefront lead to the public reference destinations. They are external links, not newly implemented account tools or channels owned by this project. The original private customer and administrator pages remain unseen; their design cannot be claimed as an exact match without authorized reference material.

## Payments and remaining work

ABA/KHQR processing is not connected. A demo top-up creates a pending request; an administrator can approve it to add fictional credit. Displaying payment settings or a QR image does not verify a bank transfer. No real payment should be sent for this demonstration.

Before any separately scoped live commerce deployment, the owner must supply the intended branding and catalog, payment-provider configuration and payment-verification requirements. Matching the original private interface also requires authorized screenshots, recordings, specifications or source code. This handover does not claim a production-ready payment or real-account trading system.

## Technical structure

- **Runtime:** React, TypeScript, Vinext/Vite and a Cloudflare Worker; Node.js 22.13 or newer for local tools.
- **Database:** Cloudflare D1 (`DB` binding), Drizzle schema and checked-in SQL migrations.
- `components/storefront.tsx`: public storefront layout.
- `components/store-app.tsx`: customer/admin screens and client interactions.
- `components/reference-auth.tsx`: reference-style sample login/register forms and separate persistent sign-in entry.
- `components/reference-tool-detail.tsx`: public tool details, license-period selection and calculated totals; entry routes are `/product/details/1` and `/product/details/2`.
- `app/storefront.css`: public storefront styling.
- `app/reference-auth.css`: reference-style login/register card styling.
- `app/reference-tool-detail.css` and `app/reference-purchase.css`: tool details and purchase confirmation styling.
- `app/globals.css`: shared controls and customer/admin workspace styling.
- `lib/reference-ui.ts`: presentation data used to match the public reference.
- `app/api/store/route.ts`: bootstrap and mutation HTTP endpoint.
- `lib/store-server.ts`: authenticated business operations, seeding and role checks.
- `lib/store-queries.ts`: transactional order/top-up SQL.
- `lib/preview-store.ts`: isolated in-memory demonstration actions.
- `lib/store-types.ts`: shared data contracts.
- `db/schema.ts` and `drizzle/`: schema and migrations.
- `app/chatgpt-auth.ts`: Sites authentication helpers; hosted sign-in remains platform-owned.

## Development and builds

Run from the project root:

```sh
npm run install:ci
npm run dev
```

Use the development URL printed by the runtime. When running through the Sites plugin, use its managed preview and publishing workflow; the commands below also support standalone local work.

```sh
npm run build
npm start
```

The build produces the Worker bundle and `dist/server/wrangler.json`. `npm start` previews that built Worker locally using `.wrangler/state`; it does not deploy the Site. Local preview availability and sign-in behavior depend on the selected Sites execution profile. Do not treat a development identity simulation as hosted authentication.

### Database migrations

After changing `db/schema.ts`, generate a new migration:

```sh
npm run db:generate
npm run build
```

For a fresh local database, apply the checked-in initial migration:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_foamy_wasp.sql
```

Apply later pending migration files in order, substituting their paths. Do not replay a migration already applied. The `--local` command affects only the local preview database. Hosted migrations are applied through the Sites publication workflow. Do not commit local runtime state, generated credentials or environment secrets.

## Verification and limits

**Version 2 browser verification** covered the revised storefront, login/register cards, account purchase confirmation and dedicated tool detail page. All four external reference images (homepage logo, two tool images and bank image) loaded successfully in the browser during review. At a 390px frame size, the storefront, login and tool detail pages had no horizontal document overflow. Selecting three monthly periods carried the expected **$36.00** total into confirmation; choosing Lifetime carried **$250.00**. Submitting fictional sample values on the local login preview opened the in-memory demo dashboard, and exiting returned to the public storefront. These checks do not establish an exact visual match to unseen private source pages, and no real credentials or payment were used.

**Eight SQLite tests passed** against the checked-in migration and the actual mutation SQL. They cover exact stock reservation/debit, duplicate request idempotency, insufficient funds/stock, stale pricing, single-credit approval, rejected top-ups, rollback on failure and concurrent buyers competing for the last item.

```sh
python3 scripts/verification/check-store.py
```

**Historical version 1 browser verification** exercised the in-memory front end: a purchase of **3 × $0.25** reduced the initial **$25.00** balance to **$24.25**; approving a **$10.00** demo top-up increased it to **$34.25**. TXT download and dark mode were also checked. Catalog search was checked in version 1 only; that storefront feature has been removed in version 2. These historical checks verify the demonstrated version 1 UI flow, not a live banking integration, a hosted authenticated session, or a new verification of the version 2 auth-card presentation.

A local HTTP integration smoke script is included:

```sh
node scripts/verification/api-smoke.mjs http://127.0.0.1:4173
```

That script is restricted to a plain HTTP localhost origin, uses synthetic local identities, and writes sample records to the local database. Use a fresh local database for its first-owner assertions. **Its execution was blocked by access to the executor's preview endpoint, so it has not been counted as a passing HTTP integration test.** Hosted authenticated API behavior still needs an owner-session check after publication.

## Public reference pages

These public pages informed the visible storefront and account-entry presentation. They do not document the original private dashboard or backend:

- [Storefront](https://soahoem.com/)
- [Login](https://soahoem.com/login)
- [Registration](https://soahoem.com/register)
- [Tool product details 1](https://soahoem.com/product/details/1)
- [Tool product details 2](https://soahoem.com/product/details/2)

Reference prices, stock and content can change independently of this implementation.
