# SOAHOEM Store — version 3 implementation handover

## សេចក្ដីណែនាំ

កំណែទី៣ នេះបង្កើតរូបរាងហាងតាមទំព័រសាធារណៈ និងទំព័រគណនីអតិថិជនរបស់ **soahoem.com** ដែលបានចូលពិនិត្យដោយមានសិទ្ធិ។ ទំព័រដែលបានពិនិត្យរួមមាន Home, Deposit, Gmail OTP, Order History ទាំងបីផ្ទាំង, My Profile និង API។ មិនបានចូលមើល Admin ឬទទួលបាន source code របស់គេហទំព័រដើមទេ ដូច្នេះផ្នែក Admin និងប្រព័ន្ធខាងក្រោយនៅក្នុងគម្រោងនេះជាការអនុវត្តដែលបង្កើតថ្មី។

ប្រព័ន្ធនេះសម្រាប់សាកល្បង៖ គណនីទទួលបានសមតុល្យគំរូ **$25** ហើយទំនិញដែលប្រគល់ជូនមានតែទិន្នន័យ **DEMO-NOT-REAL**។ ការទិញ ការបញ្ចូលសមតុល្យ និងការអនុម័តទាំងអស់មិនមែនជាប្រតិបត្តិការប្រាក់ពិតទេ។ ការភ្ជាប់ ABA/KHQR និងការផ្គូផ្គងផ្នែក Admin ឬដំណាក់កាលដែលមិនទាន់បានឃើញ ត្រូវការការកំណត់បន្ថែម និងឯកសារ ឬរូបភាពយោងពីម្ចាស់គម្រោង។

## Scope and implemented features

Version 3 extends the public storefront work with customer pages observed during an authorized secure-browser sign-in to the reference. The inspected routes were `/home`, `/deposit`, `/purchase`, `/tools` (all three history tabs), `/profile` and `/api`. The signed-in customer home now remains the catalog and uses the reference-style top navigation, balance display and user dropdown. The earlier statistics dashboard and sidebar are no longer the customer journey; the separately designed Admin dashboard remains.

The presentation follows those observed layouts, while the backend is this project's own implementation. No reference-site personal name, email, password or API key is copied into project files or sample data. Source Admin pages were not accessible, and the observed customer pages do not establish the appearance of populated orders or unvisited payment steps. **A 100% match to every outside and inside state is not claimed.**

| Area | Included |
| --- | --- |
| Storefront | Account/tool catalog, monthly/lifetime selection, quantity and total calculation, dismissible announcements, reference tutorial/footer links, responsive layout, and light/dark theme selection. No storefront search/filter toolbar. |
| Login/register presentation | Reference-style sample forms with password visibility controls and local confirmation matching. These forms preview the interface; the separate ChatGPT link opens the persistent account flow. |
| Customer | Catalog home with top navigation; reference-style Deposit, three-tab Order History and Profile screens; demo purchases, order detail/TXT delivery, deposit requests/history and display-name editing. Support remains available through the app. |
| Mail and API presentation | Gmail OTP service/history UI and API documentation layout. The mail service and external API-key authentication are not connected; the displayed API key is an explicit demo placeholder. |
| Administrator | Custom dashboard, product creation/editing/archiving, demo inventory import, order/customer views, top-up approval or rejection, support replies, and store/settings editing. This is not a reproduction of the unseen source Admin interface. |
| Persistent backend | Cloudflare D1 tables for users, products, inventory, orders, wallet transactions, top-ups, tickets and settings. Authenticated changes persist across reloads. |
| Write safeguards | Server-side customer/admin authorization, customer record scoping, same-origin JSON mutations, integer-cent balances, atomic purchase batches, stock reservation, idempotent order requests and single-credit top-up review. |

No external Facebook account creation, engagement automation, OTP extraction, or other executable account tools are shipped. Tool entries demonstrate catalog and license-purchase UI only. No real account credentials are included.

## Version 3 customer routes and observed layouts

| Local route | Reference structure and implemented behavior |
| --- | --- |
| `/home` | Signed-in catalog with **Deposit**, **Gmail OTP**, **Order History** and **API** navigation, balance display and user dropdown. It uses the same storefront shell rather than the previous customer sidebar/statistics dashboard. |
| `/deposit` | Top Up Wallet form beside an Important Notice area, payment-method presentation, Pay Now and a Deposit History table. Pay Now submits a **demo credit request** that requires Admin approval; it does not open or verify a real bank payment. |
| `/purchase` | Service Availability heading, a compact Gmail OTP service card and a full-width Purchase History panel. The card follows the observed presentation, but Buy Now opens an explanation that the mail service is not connected. It creates no mailbox, OTP, order or charge. |
| `/tools` | **Facebook Account**, **My Tools** and **Email History** tabs. Account and email history use a dark table header; My Tools uses a plain header and the My Licenses title. Existing local account/tool orders populate their corresponding tabs; email history remains empty because no mail-purchase service exists. Delivery buttons open this app's existing demo order details/download. |
| `/profile` | Centered My Profile card with display-name editing and the observed Change Password field placement. The name update persists in the authenticated app. Password fields are disabled because authentication is managed through ChatGPT, with a visible explanation outside the card. |
| `/api` | API documentation with a key strip and request/response sections. The strip shows a clearly fake placeholder. Examples target this site's **`/api/store`** endpoint using the signed-in browser session. They are displayed text, not automatic purchase requests, and do not reproduce or connect the original site's API credentials. |

The inspected desktop customer content spans approximately **1,092px**. Order History uses a 38px tab row and an inset white history panel. The Gmail OTP reference has a roughly **350 × 196px** service card above a full-width history panel. These measurements describe observed desktop geometry; responsive tables scroll horizontally within their panels on narrow screens.

The version 3 tool-detail reference specification is a **two-thirds image/description column and one-third purchase column**, with vertically arranged Monthly and Lifetime plans. No plan is selected initially. Monthly duration choices are **1, 2, 3, 6 and 12 months**. The public routes remain `/product/details/1` and `/product/details/2`. Prices, totals and delivery in this implementation still use demo inventory and credit.


## Authentication and first administrator

The persistent hosted application uses **Sites “Continue with ChatGPT” authentication**. It does not reproduce the reference site's email/password backend. The app uses the Sites-provided stable user identity to associate saved records; it never asks for a ChatGPT password.

As introduced in version 2, `/login` and `/register` visually reproduce the reference's email/password forms. They are explicitly **UI previews**, with a visible disclosure below the card asking for sample details. The primary **Login** or **Create Account** action prevents normal form submission. Registration checks the two sample passwords for a local match, then clears the form. Sample names, email addresses and passwords are not saved, sent to the server, or passed to the demo state. Password controls have no `name` attributes, the forms request autocomplete off, and password values are not held in application state.

For a visitor without an existing app identity, submitting a valid sample form opens the isolated in-memory demonstration. If an app identity is already present, the action opens that account's catalog home. Neither action authenticates the submitted sample credentials or creates an email/password account. The real **“Continue with ChatGPT for your saved account”** link is outside the card and uses top-level navigation; an existing app identity instead sees **“Open your existing account.”**

**Keep the Site owner-private until the owner has signed in and the administrator account has been initialized.** The first authenticated visitor to the private Site claims the durable owner record and receives the admin role. Later visitors become customers. The owner identity is not editable through app inputs, and server-side role checks guard every admin mutation. Opening `/admin` or using the browser demonstration does not grant server-side admin access. Do not broaden the Site audience before completing this initialization.

New authenticated users receive **2,500 demo cents ($25)** once. The seeded catalog contains demo inventory only. The backend accepts inventory lines beginning with `DEMO-` and enforces demonstration mode; changing a visible settings field cannot enable live payments.

## Two ways to explore

### Browser-only demonstration

Open **Login/Register**, enter sample details, and select **Login**; alternatively use **Create New Account** and complete the sample registration form with matching sample passwords. For a visitor without an existing app identity, this clears the form and creates a fictional administrator with $25 demo credit in browser memory, allowing the catalog-based customer journey and separate Admin workflows to be explored. The submitted sample values are not used as the fictional identity. The version 1 **“Explore customer & admin demo”** button is no longer part of the reference-style card.

- The preview ribbon identifies this mode.
- All preview purchases, balances, tickets, catalog edits and approvals are held in memory.
- Reloading resets those changes; leaving the demo returns to server data.
- Preview inventory input is not used to deliver real credentials. Delivery remains `DEMO-NOT-REAL` placeholders.
- This mode does not create an account on soahoem.com and does not change the hosted database.

The theme preference alone is retained in local browser storage.

### Authenticated application

Choose **“Continue with ChatGPT for your saved account”** below the login/registration card to use the D1-backed application. Customer records and permitted admin changes are saved durably. These saved records are still **demonstration transactions**: persistence does not make balances real money or constitute payment confirmation.

## Reference assets and presentation limits

Some reference homepage assets are loaded from their original public URLs because downloading those files into the project was denied in the build environment. The homepage logo falls back to the bundled `/assets/soahoem-logo.png`, the ABA/KHQR graphic falls back to a text treatment, and tool images fall back to an unavailable-image placeholder. The login/register cards use the bundled logo directly. Original asset availability and browser access can therefore affect the final visual match; the original source assets are not all packaged locally.

Tutorial and social links on the storefront lead to the public reference destinations. They are external links, not newly implemented account tools or channels owned by this project. The customer routes listed above have now been inspected after authorized sign-in. The source Admin, populated order states and unvisited payment steps remain unverified; additional authorized reference material is needed to match those states. No original backend source or customer database has been copied.

## Payments and remaining work

ABA/KHQR processing is not connected. A demo top-up creates a pending request; an administrator can approve it to add fictional credit. Displaying payment settings or a QR image does not verify a bank transfer. No real payment should be sent for this demonstration.

Before any separately scoped live commerce deployment, the owner must supply the intended branding and catalog, payment-provider configuration and payment-verification requirements. Matching the remaining unobserved Admin, populated-order and payment interfaces requires authorized screenshots, recordings, specifications or source code. This handover does not claim a production-ready payment or real-account trading system.

## Technical structure

- **Runtime:** React, TypeScript, Vinext/Vite and a Cloudflare Worker; Node.js 22.13 or newer for local tools.
- **Database:** Cloudflare D1 (`DB` binding), Drizzle schema and checked-in SQL migrations.
- `components/storefront.tsx`: shared public/signed-in storefront shell, catalog, customer top navigation and user dropdown.
- `components/store-app.tsx`: customer/admin route-view integration, client interactions and shared purchase/delivery dialogs.
- `components/reference-account-forms.tsx`: observed Deposit and Profile presentation, demo deposit requests and saved display-name updates.
- `components/reference-history.tsx`: three-tab order history and unconnected Gmail OTP interface.
- `components/reference-api.tsx`: reference-style documentation for this app's session-authenticated `/api/store` endpoint, with explicit demo-key and OTP limitations.
- `components/reference-auth.tsx`: reference-style sample login/register forms and separate persistent sign-in entry.
- `components/reference-tool-detail.tsx`: public tool details, license-period selection and calculated totals; entry routes are `/product/details/1` and `/product/details/2`.
- `app/storefront.css`: public storefront styling.
- `app/reference-auth.css`: reference-style login/register card styling.
- `app/reference-tool-detail.css` and `app/reference-purchase.css`: tool details and purchase confirmation styling.
- `app/reference-account-forms.css`, `app/reference-history.css` and `app/reference-api.css`: revised customer page styling.
- `app/globals.css`: shared controls and custom Admin workspace styling.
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

**Version 3 integrated preview and focused database checks passed on 29 November 2026.** The browser review covered the customer catalog and horizontal navigation, the account dropdown, Deposit, Profile, all three Order History tabs, Gmail OTP, API documentation and the revised tool detail page.

- A **$10.00** demo deposit created one Pending history entry without changing the **$25.00** balance. Profile editing saved the fictional display name; password controls remained disabled.
- Gmail OTP Buy Now opened the unconnected-service explanation without creating an order or charging the balance. API placeholder copying displayed successful feedback.
- A **1 × $0.25** account purchase appeared in the Facebook Account history and opened demo delivery; the balance became **$24.75**. A **two-month $24.00** tool purchase appeared under My Tools and left **$0.75**. The three-month selection also carried the correct **$36.00** into confirmation and showed insufficient funds at the then-current balance.
- At a **390px frame width**, the revised Deposit, Gmail OTP, Order History, API, Profile and tool detail pages had no horizontal document overflow. Mobile navigation worked, and the tool purchase card stayed within the viewport.
- A focused SQLite check using the actual `ordersQuery` verified that an archived tool's historical order retains its tool category and delivery, customer queries remain scoped to their owner, and Admin can view both test customers' orders. Preview tool inventory now checks and deducts license quantity, independent of monthly duration.

These are browser-only demo and SQLite checks, not real banking, mail-service or hosted authenticated mutation tests. The standard publication workflow also runs TypeScript validation and the production build before packaging the source. The observed source layouts do not establish the appearance of populated reference orders, source Admin or unvisited payment steps.

### Historical checks retained for context

**Historical version 2 browser verification** covered the revised storefront, login/register cards, account purchase confirmation and dedicated tool detail page. All four external reference images (homepage logo, two tool images and bank image) loaded successfully in the browser during review. At a 390px frame size, the storefront, login and tool detail pages had no horizontal document overflow. Selecting three monthly periods carried the expected **$36.00** total into confirmation; choosing Lifetime carried **$250.00**. Submitting fictional sample values on the local login preview opened the in-memory demo dashboard, and exiting returned to the public storefront. Those checks predate the version 3 authenticated customer-page revision; they do not validate its new layouts or unobserved source states. No real payment was used in those app tests.

**Eight SQLite tests previously passed** against the checked-in migration and the actual mutation SQL. They cover exact stock reservation/debit, duplicate request idempotency, insufficient funds/stock, stale pricing, single-credit approval, rejected top-ups, rollback on failure and concurrent buyers competing for the last item.

```sh
python3 scripts/verification/check-store.py
```

**Historical version 1 browser verification** exercised the in-memory front end: a purchase of **3 × $0.25** reduced the initial **$25.00** balance to **$24.25**; approving a **$10.00** demo top-up increased it to **$34.25**. TXT download and dark mode were also checked. Catalog search was checked in version 1 only; that storefront feature has been removed in version 2. These historical checks verify the demonstrated version 1 UI flow, not a live banking integration, a hosted authenticated session, or a new verification of the version 2 auth-card presentation.

A local HTTP integration smoke script is included:

```sh
node scripts/verification/api-smoke.mjs http://127.0.0.1:4173
```

That script is restricted to a plain HTTP localhost origin, uses synthetic local identities, and writes sample records to the local database. Use a fresh local database for its first-owner assertions. **Its execution was blocked by access to the executor's preview endpoint, so it has not been counted as a passing HTTP integration test.** Hosted authenticated API behavior still needs an owner-session check after publication.

## Reference pages

Public storefront and account-entry references:

- [Storefront](https://soahoem.com/)
- [Login](https://soahoem.com/login)
- [Registration](https://soahoem.com/register)
- [Tool product details 1](https://soahoem.com/product/details/1)
- [Tool product details 2](https://soahoem.com/product/details/2)

Authenticated customer references inspected through authorized sign-in:

- [Customer home](https://soahoem.com/home)
- [Deposit](https://soahoem.com/deposit)
- [Gmail OTP](https://soahoem.com/purchase)
- [Order History and its three tabs](https://soahoem.com/tools)
- [My Profile](https://soahoem.com/profile)
- [API documentation](https://soahoem.com/api)

These links identify layouts only; no source-session credentials or private account values are included here. Source Admin was not inspected. Reference prices, stock and content can change independently of this implementation.
