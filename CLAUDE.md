# PropertyHub (NestEase Realty): instructions for Claude

Rental, lease and sale platform for an Indian property-services company (Noida / Delhi NCR first). One repo, two apps:
`server/` (Express 5 + Mongoose 9, ESM, plain JavaScript) and `client/` (React 19 + Vite 8 + React Router 7, installable PWA).
"NestEase Realty" and `www.nestease.example` are placeholders: brand, logo, contacts and proposal wording come from **Settings** at runtime. Never hard-code them.

README.md is the user-facing feature list. Keep it in step with what you build.

## Commands (run from the repo root)

| Task | Command |
|---|---|
| Install everything | `npm run install:all` (needs Node 20.19+ or 22.12+ for Vite 8) |
| Config | `cp server/.env.example server/.env`, then set `MONGO_URI` and `JWT_SECRET` |
| Demo data | `npm run seed` (idempotent; 6 users, password `Demo@123`, 4 Noida properties) |
| API (port 5000, auto-reload) | `npm run dev:server` |
| Website (port 5173, proxies `/api` and `/uploads`) | `npm run dev:client` |
| Static checks (no DB, no install) | `npm run check` |
| API smoke test (server running, seeded DB) | `npm run smoke` |
| Production build / start | `npm run build` then `npm start` (API also serves `client/dist`) |

Demo logins: `admin@`, `manager@`, `telecaller@`, `field@`, `partner@`, `owner@` + `demo.in`.
The server resolves `uploads`, `private_uploads` and `../client/dist` relative to its working directory, so always start it through the npm scripts (they run inside `server/`).

## Layout

```
server/src/index.js          app setup, route mounting, error handler
server/src/middleware/auth.js authOptional (every request), requireAuth, requireRole, requireStaff, requireStaffOrPartner
server/src/utils/hierarchy.js teamIds() and scopeFilter(): who may see which leads/properties
server/src/models/           User, Property, Lead, Document (KYC), Agreement, Setting (single doc, key 'company')
server/src/routes/           auth, users, properties, leads, dashboard, settings, proposals, agreements, documents
server/src/utils/            proposal*.js / ownerProposal.js (PDFKit), agreement*.js (docx), notify.js (email + wa.me links),
                             propertyImport.js (bulk import: template columns, row checks, .xlsx/.csv reader via exceljs)
server/scripts/              check-static.mjs, smoke.mjs
client/src/api.js            api() fetch helper (JWT from localStorage 'ph_token'), formatters inr/label/fmtDate
client/src/auth.jsx          AuthProvider, isStaff, isManager
client/src/constants.js      enums copied from the server models (must stay identical)
client/src/pages/            public pages, Login, AgreementReview (/agreement/:token), DocumentUpload (/documents/:token)
client/src/pages/portal/     staff portal under /app/* (PropertyImport.jsx = /app/properties/import)
client/src/site/             marketing site; service wording in site/services.js
```

## Roles and access (the most important rule)

Roles: `superadmin` > `manager` > `employee` (telecaller / field exec), plus `partner` (can have sub-partners), and external `owner`, `renter`. Everyone except superadmin has `reportsTo`; the tree can be any depth.

- **Every internal read or write of a lead, property, document or agreement must go through `scopeFilter(req.user)`** (or the route's `loadScoped`). Superadmin sees all; managers/employees see records where `assignedTo` or `createdBy` is in their team; partners where `partner` or `createdBy` is in their team; owners only `owner.user = self`. A record outside scope returns **404, not 403**, so its existence is not revealed.
- Never trust role-sensitive fields from the body. Follow `clean()` in routes/properties.js: only superadmin/manager set `approved`/`verified`; only staff set `published`/`status`/`assignedTo`. Property create/update currently strips a deny-list (`PROTECTED`) and then role-sensitive fields; prefer an allow-list for new routes.
- Self sign-up creates only `owner` or `renter`. Staff and partners are created through `/api/users` (`creatableRoles`).
- Public, no-login routes are exactly: `/api/health`, `/api/auth/register|login`, `/api/properties/public*`, `/api/properties/feed.csv`, `/api/leads/enquiry`, `/api/leads/visit-request`, `/api/settings/public`, `/api/documents/types`, `/api/documents/upload/:token`, `/api/agreements/review/:token*`. Anything new and public must hide owner details, key-holder contacts, history and internal notes (see `PUBLIC_FIELDS`).

## Business rules to preserve

- **Lead stages:** new > contacted > visit_scheduled > visited > proposal_sent > negotiation > agreement > closed / lost. `closed` is set only by `POST /api/leads/:id/close`, which requires agreement signed **and** deposit paid, credits the employee (or the partner when there is no assignee or a partner closes), and marks the property `occupied`.
- **Visits:** public visit requests must respect `keys.advanceNoticeHours` (default 24). Times shown to users are `Asia/Kolkata`, `en-IN`.
- **Property completeness** is computed on save (`computeCompleteness`); never set `infoStatus`/`missingFields` by hand. Codes are `PH-000123-XYZ`.
- **KYC:** files go to `PRIVATE_UPLOAD_DIR`, never to public `uploads`; served only by `/api/documents/:id/file` to logged-in users in scope; keep only the last 4 digits of ID numbers; only JPEG/PNG/WebP/PDF up to 10 MB; rejection needs a reason. KYC status is derived by `kycSummary()` (one verified document per required group).
- **Agreements:** any change after someone agreed calls `reopen()` (version +1, both must agree again). Status becomes `agreed` only when both sides agreed and no condition is pending. Signed agreements are read-only. Word output says DRAFT until `agreed`. Marking signed without verified KYC/owner documents needs an explicit override and is logged.
- **Messages:** WhatsApp is a `wa.me` link (10-digit numbers get +91); email goes through `sendEmail()`, which only logs when SMTP is not set. Both must keep working with no SMTP.
- Money is INR; show with `inr()`; amounts in agreements are written in words in the Indian system (lakh / crore).

## How to make changes

1. **Before coding**, read the model, the route and the page you are touching, and check how an existing feature does the same thing; copy its pattern.
2. **Server:** ESM imports with `.js` extensions; Express 5 catches async errors, so throw `Object.assign(new Error(msg), { status })` for 4xx. Error messages are shown to users: write them in plain English. New models go in `models/`, new routers are mounted in `index.js` under `/api/...`.
3. **Enums:** when you change one in a model, change `client/src/constants.js` the same way (`npm run check` catches drift).
4. **Client:** use `api()` from `api.js` (it adds the token and turns errors into `Error.message`); reuse the CSS classes in `styles.css` (`btn`, `card`, `badge`...). Pages must work on a phone screen: field staff use the PWA.
5. **No secrets or real data in git:** `.env`, `uploads/*`, `private_uploads` are ignored. Seed and test data use the `demo.in` / `smoke.test` domains.
6. Work on a branch `feature/<name>`, update README.md (feature list and "still to come"), and add the new flow to `server/scripts/smoke.mjs`.
7. Do not add a framework, TypeScript or a CSS library without asking.

## Testing: always in this order

Stop at the first failing step and fix it before going on; later steps depend on earlier ones. Use a local or throwaway database, never production (the smoke test writes records).

1. **Static:** `npm run check`. All server files parse and the enums match.
2. **Client build:** `npm run build`. Must finish with no errors (catches broken imports and JSX).
3. **Server boot:** `npm run dev:server`, then `curl localhost:5000/api/health` returns `{"ok":true}`. A missing `JWT_SECRET` or Mongo connection stops the server with a clear message.
4. **Seed:** `npm run seed` twice; the second run must not duplicate users or properties.
5. **API smoke test:** `npm run smoke`. It runs, in order: auth and roles > users and hierarchy > properties (completeness, approval, scope, status history) > public site and CSV feed > leads (enquiry, visit notice, log visit and proposal, stage rules) > renter KYC link, upload, privacy, verify > owner documents > agreement (draft, review links, conditions, re-agree after edits, Word and police letter, sign) > closure and dashboard > owner proposal and settings permissions > bulk import (CSV dry run, duplicates, partner approval) > known issues. Expect `0 failed`. WARN lines are the known issues below; when you fix one, it turns into PASS.
6. **Feature you changed:** add its checks to `smoke.mjs` in the right place in that order, including at least one "wrong role or out-of-scope user is refused" check, and run it again.
7. **Browser walkthrough** (`npm run dev:client`, phone-width window too), per role:
   - visitor: home > search with "need it by" > property page > enquiry and visit booking > a service page form;
   - telecaller / field exec: leads list, lead detail, log visit (proposal email logged, WhatsApp link opens), send KYC link;
   - manager: approve a partner/owner listing, Document checks queue, dashboard with a date range;
   - admin: Settings (logo, proposal preview buttons), Agreement template, users and org tree;
   - owner / renter links: `/documents/<token>` upload from a phone, `/agreement/<token>` add a condition and agree.
8. **Production mode:** `npm run build && npm start`, open `http://localhost:5000`, refresh a deep link like `/app/leads` (must not 404), check `/manifest.webmanifest` and that the app can be installed.

Report results as: what you ran, pass/fail counts, anything skipped and why.

## Known issues (found in review, December 2026)

- **K1** `POST /api/leads` spreads `req.body` into the new lead, so a staff member or partner can set `companyRevenue`, `agreementSigned`, `depositPaid`, `closedAt`, `closedBy` or another user's `assignedTo`. Use an allow-list of editable fields.
- **K2** `GET /api/properties/public/:code` checks `published` but not `approved`, unlike the public list and feed.
- **K3** `POST /api/leads/visit` finds an existing lead by phone with no scope filter and loads the property by id without scope, so a user can add visits to (and send proposals from) another team's lead. `POST /api/leads/:id/proposal` also loads `propertyId` without scope.
- `POST /api/leads/visit-request` (public) also matches any open lead by phone and changes its property.
- Lead close trusts `agreementSigned` from the body rather than checking the Agreement record.
- Property and agreement numbers use `countDocuments()+1`, which can collide under concurrent creates (both fields are unique, so the second save fails).

## Bulk import rules

- `GET /api/properties/import-template.xlsx` and `POST /api/properties/import[?dryRun=1]` are for superadmin, manager, employee and partner only. Max 1000 rows, 5 MB, .xlsx or .csv.
- Duplicate = same city + society + tower + unit as an active property, or repeated in the file. The template's untouched example row is refused.
- Manager/superadmin imports are approved; employee imports wait for approval; partner imports are unpublished with `source: partner`. Owner logins are created only when asked, never attached to staff accounts, and temporary passwords are returned once.
- When you add a property field, add a column to `COLUMNS` in `utils/propertyImport.js`.

## Roadmap

Phase 2 remaining: Razorpay security-deposit payment (test mode; close should then use the real payment status), ratings and feedback (`Property.ratingAvg` exists).
Phase 3: partner commission reports, Excel export, WhatsApp Business API (replace `whatsappLink`), native app, rent reminders, maintenance requests, inspection reports.
