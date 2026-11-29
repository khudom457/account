# SOAHOEM Store — version 11 administrator email/password access

## សេចក្ដីណែនាំ

កំណែទី១១ នេះបង្កើតរូបរាងហាងតាមទំព័រសាធារណៈ និងទំព័រគណនីអតិថិជនរបស់ **soahoem.com** ដែលបានចូលពិនិត្យដោយមានសិទ្ធិ។ ទំព័រដែលបានពិនិត្យរួមមាន Home, Deposit, Gmail OTP, Order History ទាំងបីផ្ទាំង, My Profile និង API។ មិនបានចូលមើល Admin ឬទទួលបាន source code របស់គេហទំព័រដើមទេ ដូច្នេះផ្នែក Admin និងប្រព័ន្ធខាងក្រោយនៅក្នុងគម្រោងនេះជាការអនុវត្តដែលបង្កើតថ្មី។

ប្រព័ន្ធនេះសម្រាប់សាកល្បង៖ គណនីថ្មីចាប់ផ្ដើមមានសមតុល្យ **$0.00** ហើយទំនិញដែលប្រគល់ជូនមានតែទិន្នន័យ **DEMO-NOT-REAL**។ ការទិញ ការបញ្ចូលសមតុល្យ និងការអនុម័តទាំងអស់មិនមែនជាប្រតិបត្តិការប្រាក់ពិតទេ។ ការភ្ជាប់ ABA/KHQR និងការផ្គូផ្គងផ្នែក Admin ឬដំណាក់កាលដែលមិនទាន់បានឃើញ ត្រូវការការកំណត់បន្ថែម និងឯកសារ ឬរូបភាពយោងពីម្ចាស់គម្រោង។

## Version 11 — administrator email/password access

The public `/admin` entry now accepts an **administrator email and a password for this store**, without a ChatGPT sign-in button. A Gmail address can be used as the email identifier; this is a store account, not a Google password or Gmail mailbox integration. Once activated, the same administrator credential works from other browsers and devices. Customer sign-in stays at `/login`, registration stays at `/register`, and new customer balances remain **$0.00**.

### First activation

The existing Site owner receives a private, one-use activation link to `/admin/setup`. On that page the owner chooses an email and a new store password of **6–128 characters**, confirms the password, and submits. The link expires at the configured deadline; successful activation consumes it and signs in the owner. Opening `/admin/setup` without its private token cannot create an administrator. Existing administrator credentials cannot be replaced by replaying or reissuing an initial activation token.

The activation token is generated outside the source repository and only its SHA-256 digest is configured through the Site's runtime secret `SOAHOEM_ADMIN_SETUP_TOKEN_HASH`. `SOAHOEM_ADMIN_SETUP_EXPIRES_AT` contains its expiry as an ISO timestamp. Production values belong in the Sites environment settings, never this repository, a frontend bundle, or the hosting manifest. Both settings must be present and valid. The token arrives in the URL fragment, is removed from browser history immediately, remains only in component memory, and is submitted in the same-origin request body. It is not stored in localStorage or put in a query string.

### Version 11 verification

TypeScript, the production build and whitespace checks passed. The isolated built-Worker administrator-authentication suite passed all 12 groups, including one-winner concurrent enrollment, replay/expiry rejection, preserved owner records, fresh-device administrator writes without platform headers, same-email customer separation, hashed credentials/sessions, exact password handling, revocation, realm switching, owner binding and persistent throttling. The existing nine-group customer-authentication suite and seven-group store-administration suite also passed. All credential and record mutations in those suites used disposable Miniflare D1 databases.

Browser QA checked the real login and activation pages in Khmer and English, blank-form validation and language changes, immediate removal of the sample activation fragment, missing-link guidance, and responsive layouts at 390px and 320px frame widths without horizontal overflow. The temporary mobile QA file was removed before packaging. No production password was entered or created by the agent; the owner completes the final secure activation.

Run the new suite after building with `node scripts/verification/admin-auth-worker.mjs`.

### Existing ownership and session guarantees

Activation adds administrator credentials for the **existing** `owner_user_id` and administrator record. It cannot create a new owner, promote a customer, or attach privileges by matching an email address. The owner ID, display name, original profile email, balance, creation date, orders and audit history are preserved. The new native sign-in email is stored separately. Administrator and customer credentials are separate, so a customer with the same email cannot enter Admin.

Administrator sessions are validated against both the current owner binding and administrator role on every request. Native sessions take precedence over a platform session; an invalid native cookie cannot silently switch to the platform owner. Switching between a customer and administrator login replaces the active native session. Existing trusted platform integration remains compatible with the same durable owner binding.

The **Account security** section lets a password-signed-in administrator change their password using the current password and a confirmed new password. A successful change revokes older sessions and issues a new current session. Logout revokes the active native session. Passwords and session tokens are never exposed in bootstrap data, audit details, or browser storage. Administrator login and activation are protected by persistent attempt limits, same-origin JSON checks, HTTPS and the existing request-size limit.

Email verification and email-based forgotten-password recovery are not connected. The activation page is for first enrollment only; it is not an email-based administrator reset. Existing store payment and demonstration limits remain as described below.

## Version 10 — store administration and content editor

Open `/admin` and use the **administrator email and store password** after first activation. This administrative entry retains the bound owner identity; ordinary customer registration never grants administrator access. Customers continue using their store email/password. After signing in, the owner can also choose **Manage store** from the storefront account menu.

The administrator workspace includes:

| Section | Available management |
| --- | --- |
| Overview | Demo sales, loaded orders/customers, pending top-ups, stock checks and quick links. |
| Products | Create, edit, archive and restore; general and Khmer/English names/descriptions; price and lifetime price; image and tutorial URLs; hide images/tutorials; kind, region, visibility and display order. |
| Inventory | Import 1–500 `DEMO-` lines, count duplicates, page through available/allocated stock and remove an unallocated item. Allocated delivery records cannot be removed or resold. |
| Orders | Search/filter, view delivery, export CSV, and cancel/refund a completed demo order with a required reason. Refunds require a recorded purchase debit and credit at most once. |
| Customers | Search accounts, export CSV, edit customer display names, and add/deduct demo wallet credit with a required reason. No email, password or role reassignment is exposed. |
| Top-ups | Approve or reject pending requests with a note. Approval credits at most once. |
| Support | Read customer requests, reply, and choose open/closed status. |
| Store editor | Store identity/contact/payment display; appearance; announcements; menu visibility; footer/social links; About/Terms/Privacy pages; searchable bilingual interface wording. |
| Activity log | Most recent 200 administrator actions, actor, target and timestamp. Delivered payloads, passwords and private retry metadata are excluded. |

### Editing the storefront

The Store editor saves content to D1. Saved settings are reflected in customer pages after refresh/navigation and remain available across browsers. **Save changes** applies the draft; **Discard** returns to saved content. Switching language or editor sections retains the draft. Navigating away through the administrator sidebar warns about unsaved content.

Appearance controls include the logo URL, primary color, page background, text color, content width and card corner radius. Announcement sections have independent visibility, Khmer/English copy and editable/reorderable links. Navigation controls hide links while preserving account history. Footer controls include copyright text, payment-logo display and social links. Information pages appear in the footer when content is entered. The Deposit page can show store account/QR details and bilingual instructions, while retaining the notice that bank payments are not connected.

The searchable interface text editor contains **279** public UI entries after the version 11 administrator entry update. Blank text overrides use the original wording. Application safety/status disclosures and authentication requirements remain tied to actual behavior. Custom content is rendered as plain React text; no custom HTML or scripts are accepted. Product translation fields can override the imported reference presentation or fall back to general product content when cleared. Image and tutorial controls can also hide imported reference assets.

Images are configured through HTTPS URLs or existing local asset paths. File uploads and live banking integration are not included in this change. Currency remains USD; customer accounts still start at **$0.00** and use a minimum six-character store password.

### Persistence and write guarantees

The additive migration `0002_perfect_agent_brand.sql` creates the administrative audit table and adds `content_json` to products. Existing migrations, account bindings, saved balances and order history are retained. `StoreSettings.content` holds explicitly validated configuration; absent content receives defaults for compatibility with versions 1–9.

Every administrator endpoint requires an authenticated administrator on the server. Wallet adjustments, purchase refunds and their ledger/audit records are atomic D1 batches. Repeated operation IDs replay safely; reusing an ID for different input is rejected. Adjustments are limited to ±$10,000 per operation and cannot produce a negative balance. Refunds leave delivered stock allocated. Customer name updates cannot smuggle email, role, password or balance changes. CSV exports escape formula prefixes.

Products and administrative history use the existing bounded bootstrap lists (up to 500 products/orders/top-ups/tickets and 1,000 accounts); inventory listing has explicit pagination. Overview values summarize the loaded history rather than claiming lifetime totals for data beyond those bounds.

### Version 10 verification

Browser QA with temporary synthetic fixtures covered the desktop administrator dashboard, Store editor, dirty-navigation confirmation, retained drafts across Khmer/English switching, product translation fields and customer adjustment dialog. Saving an appearance/announcement/text draft visibly updated the synthetic storefront: the new primary color, renamed store, edited heading, hidden sharing section and changed purchase button all rendered. At 390px and 320px frames, English and Khmer editor/product-dialog content stayed within the document width. Temporary fixture routes were removed before the deployment build; no hosted customer or balance was changed during UI QA.

The production build, TypeScript and whitespace checks passed. The isolated built-Worker admin suite passed authorization/payload spoofing, persisted bilingual content and validation, product/inventory management, concurrent/idempotent wallet adjustments, exactly-once refunds, allocation preservation, top-up/support compatibility and audit privacy. The existing customer-auth Worker suite also passed all nine checks plus platform-balance preservation and credential-storage assertions against the new migration. Both suites used disposable D1 databases, not the hosted store. Run them with `node scripts/verification/admin-worker.mjs` and `node scripts/verification/customer-auth-worker.mjs`. A hosted owner-session mutation was not performed during QA; publication status and the owner-entry page are checked at delivery.

## Scope and implemented features

Version 3 extends the public storefront work with customer pages observed during an authorized secure-browser sign-in to the reference. The inspected routes were `/home`, `/deposit`, `/purchase`, `/tools` (all three history tabs), `/profile` and `/api`. The signed-in customer home now remains the catalog and uses the reference-style top navigation, balance display and user dropdown. The earlier statistics dashboard and sidebar are no longer the customer journey; the separately designed Admin dashboard remains.

The presentation follows those observed layouts, while the backend is this project's own implementation. No reference-site personal name, email, password or API key is copied into project files or sample data. Source Admin pages were not accessible, and the observed customer pages do not establish the appearance of populated orders or unvisited payment steps. **A 100% match to every outside and inside state is not claimed.**

| Area | Included |
| --- | --- |
| Storefront | Account/tool catalog, monthly/lifetime selection, quantity and total calculation, dismissible announcements, reference tutorial/footer links, responsive layout, and light/dark theme selection. No storefront search/filter toolbar. |
| Customer entry | Public `/register` and `/login` pages with real store-specific email/password accounts. Registration signs the customer in automatically. Returning customers use the same email/password without ChatGPT. The guest header retains its Login/Register link; customer navigation appears after authentication. An optional isolated demo remains available. |
| Customer | Catalog home with top navigation; reference-style Deposit, three-tab Order History and Profile screens; demo purchases, order detail/TXT delivery, deposit requests/history and display-name editing. Support remains available through the app. |
| Mail and API presentation | Gmail OTP service/history UI and API documentation layout. The mail service and external API-key authentication are not connected; the displayed API key is an explicit demo placeholder. |
| Administrator | Custom dashboard, product creation/editing/archiving, demo inventory import, order/customer views, top-up approval or rejection, support replies, and store/settings editing. This is not a reproduction of the unseen source Admin interface. |
| Persistent backend | Cloudflare D1 tables for users, password credentials, expiring sessions, authentication throttling, products, inventory, orders, wallet transactions, top-ups, tickets and settings. Authenticated changes persist across reloads. |
| Write safeguards | Server-side customer/admin authorization, customer record scoping, same-origin JSON mutations, integer-cent balances, atomic purchase batches, stock reservation, idempotent order requests and single-credit top-up review. |

No external Facebook account creation, engagement automation, OTP extraction, or other executable account tools are shipped. Tool entries demonstrate catalog and license-purchase UI only. No real account credentials are included.

## Version 3 customer routes and observed layouts

| Local route | Reference structure and implemented behavior |
| --- | --- |
| `/home` | Signed-in catalog with **Deposit**, **Gmail OTP**, **Order History** and **API** navigation, balance display and user dropdown. It uses the same storefront shell rather than the previous customer sidebar/statistics dashboard. |
| `/deposit` | Top Up Wallet form beside an Important Notice area, payment-method presentation, Pay Now and a Deposit History table. Pay Now submits a **demo credit request** that requires Admin approval; it does not open or verify a real bank payment. |
| `/purchase` | Service Availability heading, a compact Gmail OTP service card and a full-width Purchase History panel. The card follows the observed presentation, but Buy Now opens an explanation that the mail service is not connected. It creates no mailbox, OTP, order or charge. |
| `/tools` | **Facebook Account**, **My Tools** and **Email History** tabs. Account and email history use a dark table header; My Tools uses a plain header and the My Licenses title. Existing local account/tool orders populate their corresponding tabs; email history remains empty because no mail-purchase service exists. Delivery buttons open this app's existing demo order details/download. |
| `/profile` | Centered My Profile card with saved display-name editing. Password-account customers can change their password by supplying the current password and confirming a new one. Changing it revokes previous sessions. Existing platform accounts keep their original identity provider. |
| `/api` | API documentation with a key strip and request/response sections. The strip shows a clearly fake placeholder. Examples target this site's **`/api/store`** endpoint using the signed-in browser session. They are displayed text, not automatic purchase requests, and do not reproduce or connect the original site's API credentials. |

The inspected desktop customer content spans approximately **1,092px**. Order History uses a 38px tab row and an inset white history panel. The Gmail OTP reference has a roughly **350 × 196px** service card above a full-width history panel. These measurements describe observed desktop geometry; responsive tables scroll horizontally within their panels on narrow screens.

The version 3 tool-detail reference specification is a **two-thirds image/description column and one-third purchase column**, with vertically arranged Monthly and Lifetime plans. No plan is selected initially. Monthly duration choices are **1, 2, 3, 6 and 12 months**. The public routes remain `/product/details/1` and `/product/details/2`. Prices, totals and delivery in this implementation still use demo inventory and credit.


## Version 5 guest and customer storefront states

The supplied reference screenshot shows the **anonymous** homepage: the catalog and notices are visible, and the header contains the brand, display/theme control and a single purple **Login/Register** link. Version 5 restores that combined entry at `/login`; the separate `/register` page remains available from the account card.

After successful sign-in, or in the clearly labeled customer demo, the same catalog remains the homepage. Its header replaces Login/Register with **Deposit**, **Gmail OTP**, **Order History**, **API**, the current user's balance and account menu. A registered person who is signed out sees the guest state again. No account or balance is hard-coded merely to make the screenshot appear signed in.

At the supplied wide desktop size, content and navbar use a **1392px** maximum width, three approximately **453px** product columns and **16px** grid gaps. The header remains 64px high for guests; the main content begins at 112px. The two announcements retain the screenshot's 164px and 176px minimum heights only at the wide breakpoint. The smaller single-row guest header remains usable on mobile.

Version 5 was a presentation revision retaining the version 4 authentication flow. Version 6 keeps the guest/customer layouts and replaces the public customer entry with direct store email/password accounts, as explicitly requested by the owner.

## Customer registration, sign-in and access

**Version 6 removes ChatGPT from the customer registration and login journey.** `/register` creates a saved customer account from a name, email and store-specific password; `/login` signs into that account. A successful registration or login sets a server-managed cookie and opens `/home`. Customers need no ChatGPT account. Passwords are validated and hashed on the server; credentials and sessions are never kept in localStorage. The Sites integration remains compatible with existing platform identities. Version 11 adds a separate native administrator credential for the existing owner.

Email is a normalized sign-in identifier; this release does not send verification or password-recovery emails. Registration never attaches a password to an existing platform user by matching their email. Every password registration gets a separate customer identity and cannot obtain the administrator role. The profile page supports authenticated password changes with the current password.

The homepage and account-entry pages are intended to be public for customer testing. Account records and administrative operations remain authenticated and authorized on the server. Public access does not grant access to customer orders, balances or the Admin panel.

### Administrator binding

Before enabling public access, the deployed database was inspected. It already contained the initialized owner binding and its matching administrator record. Version 4 removes the automatic first-visitor ownership claim: `ensureUser` never writes `owner_user_id`. The existing bound owner keeps administrator access, and new visitors become customers. A missing owner binding also creates customers only; an uninitialized database cannot grant Admin to its first public visitor. Do not restore first-visitor claiming on a public deployment. Password registration always creates a customer in a distinct identity namespace. The unauthenticated `/admin` page provides administrator email/password sign-in. First enrollment requires the private one-use activation token; public registration always remains customer-only.

### Saved customer account

Select **Login/Register** on the homepage, then **បង្កើតគណនី** to register. Enter a name, email and a new password for this store, confirm it, and submit. The account opens automatically and remains available after logout or reload; login uses the same email and store password. New authenticated customers start with **$0.00** and no automatic welcome credit. Purchases, profiles and permitted requests are stored in D1, but the balance and inventory remain demonstrations rather than real money or account credentials.

### Initial balance update (version 8)

New email/password accounts and new platform-backed profiles start with **0 cents ($0.00)**. The automatic $25 welcome balance and its transaction have been removed. The customer-only browser demonstration also starts at $0.00 with an empty transaction history. Reloading or signing in does not add credit. Existing saved account balances and transaction histories remain intact; there is no balance-reset migration. A pending top-up does not change the balance until an administrator approves it.

### Password length update (version 7)

At the owner’s request, registration and password changes now accept a minimum of **6 characters**, with the existing 128-character maximum. Frontend validation, confirmation fields, Khmer instructions, the customer guide and server validation use the same minimum. Existing passwords continue to work. The authentication smoke test now uses six-character passwords for registration and password changes and rejects five-character input.

### Khmer and English (version 9)

Use the language selector in the storefront header or account-entry toolbar to choose **ខ្មែរ** or **English**. Khmer is the default. Selection updates the interface immediately and is remembered in this browser across page navigation and reloads. The page language attribute follows the selection for assistive technology. If browser storage is unavailable, switching still works for the current page.

Both languages cover the public catalog, exact imported product descriptions, login/registration, customer navigation, deposit/profile/history, mail-service notice, API explanations, purchase and delivery dialogs, support, customer guide and administrator controls. Form values, selected plans, requests and account sessions are preserved during a language switch. Application validation and server errors are localized; customer-entered names, messages, custom catalog content, technical identifiers, delivered data and executable API examples retain their original values. Prices remain in USD. Language preference does not change the six-character password minimum or the $0.00 initial wallet balance.

The shared `LocaleProvider` owns language preference and `LanguageSwitcher`; `lib/i18n.ts` localizes application feedback. Components render explicit Khmer/English copy without replacing DOM text or modifying stored business data. No translation service or new dependency is used.

### Authentication implementation

The customer and administrator endpoints use native `node:crypto` **scrypt N=32768, r=8, p=3**, a random 16-byte salt and a 32-byte hash. This parameter set follows an [OWASP scrypt alternative](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt) and was verified against the installed Workers runtime; [Cloudflare documents native crypto support](https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/). A bounded per-isolate queue permits one hashing operation at a time to control memory use. Passwords are 6–128 characters and are never trimmed or truncated.

Sessions use random 32-byte tokens; only SHA-256 token hashes are stored in D1. Production cookies are `__Host-soahoem_session`, with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no Domain, and a seven-day expiry. Exact HTTP loopback development uses `soahoem_session_dev`. Auth responses are uncached. Password changes use credential versions, revoke earlier sessions and issue a new current session. A supplied invalid or revoked native cookie does not fall back to a different platform identity. A successful native sign-in safely replaces a stale native session without requiring the platform identity flow.

Auth requests require same-origin JSON over HTTPS (except exact loopback development), with an actual streamed 8 KiB body limit. Persistent counters allow 10 login/register attempts per normalized email and 30 per IP in a 15-minute window; password changes allow 5 per user within that window, plus the IP limit. These controls are part of this application, independent of the preserved owner-only platform identity integration.

### Customer-only browser demonstration

Select **សាកល្បងជាអតិថិជន** from the registration or login page, or open `/home?preview=1`. This enters an isolated **Demo Customer** with a $0.00 balance. It does not create a saved account and cannot access Admin functions. It copies active catalog presentation only and clears all original personal records and administrator data.

- Profile edits and deposit requests remain in browser memory; reloading resets them. The empty preview wallet cannot complete a paid order.
- The customer preview never grants the administrator role or lets the customer approve top-ups.
- Demo delivery contains only `DEMO-NOT-REAL` placeholders.
- Exiting the preview restores the server account, if signed in, or the public storefront.
- The theme preference alone is retained in local browser storage.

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
- `components/reference-auth.tsx`: customer email/password registration and sign-in, server error feedback, optional customer demo and separate owner-only entry.
- `components/reference-tool-detail.tsx`: public tool details, license-period selection and calculated totals; entry routes are `/product/details/1` and `/product/details/2`.
- `app/storefront.css`: public storefront styling.
- `app/reference-auth.css`: reference-style login/register card styling.
- `app/reference-tool-detail.css` and `app/reference-purchase.css`: tool details and purchase confirmation styling.
- `app/reference-account-forms.css`, `app/reference-history.css` and `app/reference-api.css`: revised customer page styling.
- `app/globals.css`: shared controls and custom Admin workspace styling.
- `lib/reference-ui.ts`: presentation data used to match the public reference.
- `app/api/store/route.ts`: bootstrap and mutation HTTP endpoint.
- `app/api/auth/route.ts`, `lib/customer-auth.ts` and `lib/customer-auth-core.ts`: native customer credentials, password hashing, sessions, logout, password changes and authentication request guards.
- `scripts/verification/customer-auth-smoke.mjs`: local-only real-cookie registration/login, order persistence and authorization regression checks.
- `scripts/verification/customer-auth-worker.mjs`: the same API checks against the actual built Worker and isolated disposable D1 via Miniflare dispatchFetch.
- `lib/store-server.ts`: authenticated business operations, seeding and role checks.
- `lib/store-queries.ts`: transactional order/top-up SQL.
- `lib/preview-store.ts`: isolated in-memory demonstration actions.
- `lib/store-types.ts`: shared data contracts.
- `db/schema.ts` and `drizzle/`: schema and migrations.
- `app/chatgpt-auth.ts`: preserved Sites authentication helpers for existing identities; native customer and administrator access use separate store authentication endpoints.
- `app/api/admin-auth/route.ts` and `lib/admin-auth.ts`: owner-bound administrator enrollment, native login, sessions and password changes.
- `app/admin/setup/page.tsx`: private one-use administrator activation entry.
- `scripts/verification/admin-auth-worker.mjs`: isolated built-Worker administrator authentication and access-control regression checks.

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

**Version 9 language verification:** browser review covered Khmer/English storefronts, preference across full navigation and reload, registration validation in both languages, preserved form input and selected three-month license after switching, deposit validation, order-history tabs and API guidance. At 390px storefront and 320px registration/customer frames, both languages remained within the document width. Language changes synchronized between same-origin preview frames. No real credential or payment was submitted during these checks.

The version 8 integration suite checks zero starting balances and empty transaction histories, repeated login/reload without added credit, rejection of unfunded purchases without inventory changes, and preservation of existing platform balances and historical transactions. Purchase-history and idempotency checks receive explicit funding only in the disposable local Worker database; they no longer rely on signup credit.

**Version 6 native authentication verification passed:** the actual compiled Worker, running with disposable D1 and both schema migrations, passed seven integration groups covering registration, cookie sessions, normalized-email uniqueness, generic failed-login errors, customer-only authorization, simultaneous sign-ins, persistent demo purchases and idempotency, cross-customer order isolation, logout revocation, invalid-cookie/platform-identity precedence, password rotation and persistent throttling. A further database check confirmed the expected password hash format and no orphan registration records. Nineteen focused core validation checks and the bounded KDF queue checks also passed. TypeScript and the production build passed.

The API integration uses the installed workerd runtime directly through Miniflare dispatchFetch; it does not depend on a browser-created identity or inject a signed-in customer into client state. The managed preview was accessible in the browser, but its loopback port was unavailable from the executor, so the full API test used the built Worker in an isolated local runtime instead. Browser review confirmed the direct email/password forms, login/register navigation and required-name feedback. In a 390px mobile frame, all four registration fields and the submit button fit without horizontal document overflow, with no ChatGPT customer link. No real customer password or payment was used.

After a build, run the isolated integration check with:

```sh
node scripts/verification/customer-auth-worker.mjs
```


**Version 5 browser verification passed:** the anonymous catalog has one `Login/Register` link and no customer navigation or balance. Following that link opens `/login`; entering the customer demo replaces the link with Deposit, Gmail OTP, Order History, API, the $25 demo balance and the account menu. Logout restores the guest header. All seven account catalog cards remain available in both states.

At the supplied screenshot's 1918px browser width, the catalog and header measure 1392px wide, the header starts 16px below the content viewport, and the first notice starts at 112px. At a 390px mobile frame width, the complete Login/Register label stays in a single 64px header, with no horizontal document overflow. Selecting System displays the monitor icon and persists across navigation. This verifies the guest/customer presentation with the local customer demo; it does not claim a new hosted third-party authentication test or pixel-identical text wrapping.

**Version 4 local verification passed:** registration/login links and the primary top-level ChatGPT destination were inspected. The new demo opens as Demo Customer with $25, exposes no Admin button, completes a $0.25 sample purchase with a $24.75 remaining balance, and exits back to the public entry. A manually entered Admin route denies the customer and exposes no product editor. The registration page and anonymous header fit a 390px frame without horizontal document overflow.

Focused executable checks passed for missing/present owner binding, newcomer customer roles, preservation of the existing owner account, one-time welcome credit, fresh preview data, rejected administrator actions, customer purchases, tool stock and idempotent requests. TypeScript validation passed. The publication workflow runs the production build. A new third-party customer's complete hosted ChatGPT authentication flow was not performed by the agent; the native platform owns that identity flow.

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

That script is restricted to a plain HTTP localhost origin, uses synthetic local identities, and writes sample records to the local database. Use a fresh local database and explicitly insert the local-only fixture `owner_user_id = qa-local-owner` into `store_settings` before running. The test cannot claim ownership by visiting first. Never apply this synthetic fixture to a hosted database. **Its execution was blocked by access to the executor's preview endpoint, so it has not been counted as a passing HTTP integration test.** Hosted authenticated API behavior still needs an owner-session check after publication.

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
