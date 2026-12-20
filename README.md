# NestEase Realty: rental, lease and sale platform (Phase 1 MVP)

_NestEase Realty and www.nestease.example are placeholder names. Change the company name, website, logo, phone numbers and contact team in **Settings** (admin login)._

MERN stack: **MongoDB, Express, React (Vite, installable PWA), Node.js**.

## What is in Phase 1

- **Users and hierarchy:** Super admin > Manager > Employee (telecaller / field executive), plus partners/agents (with sub-agents), owners and renters. Every user has a "reports to" manager, so the tree can go deeper than 3 levels. Managers only see their own team's properties and leads.
- **Property listing:** country, state, city, pincode, sector, society, tower/block, floor, unit; flat / villa / plot / house / builder floor; 1-5 BHK; fully / semi / unfurnished; bathrooms, toilets, balconies, parking, carpet and super area; accessories (Geyser, AC, Fridge, Bed and more) with quantity and remarks; owner name, phone, email, permanent address; lease / sell / both with rent, deposit, maintenance, lease period, lock-in, bought price and sale rate; registered, possession date; key holder (owner / company / third party with contact, visit hours and advance notice).
- **Photos and videos** upload (stored in `server/uploads`).
- **Status** changed by staff: available immediately, available from a date, under furnishing, occupied, booked, closed, with full history.
- **Complete / pending info** worked out automatically, listing what is missing so telecallers know what to chase.
- **Approval and verified badge** by managers; owners and partners can list, and managers approve.
- **Marketing website:** home page with original vector illustrations, search, 10 service pages (rent, lease, buy/sell, property management, key and visit management, painting, deep cleaning, pest control, interiors, plumbing and electrical), how it works for tenants and owners, why choose us, sample testimonials, For owners page (plans and comparison read live from Settings), About, Contact, footer and a floating WhatsApp button. Every form creates a lead tagged with the interest or service. Service wording lives in `client/src/site/services.js`.
- **Property search:** search by city, sector, society, type, BHK, furnishing, rent and "need it by" date; property page with gallery, details, accessories, WhatsApp share, enquiry form and **visit booking that respects the key holder's advance notice**.
- **Tracked share links:** `/p/<code>?src=whatsapp|facebook|portal|referral` so every lead records where it came from. CSV feed for portals at `/api/properties/feed.csv`.
- **Lead management:** stages new > contacted > visit scheduled > visited > proposal sent > negotiation > agreement > closed / lost, calls and notes timeline, follow-up dates, renter background with positive / negative flag.
- **Log site visit:** staff enter only name, number and email; the **renter proposal** (property details, rent, deposit, maintenance, your service charge, why rent with us, next steps and terms) goes out instantly **in the email body** with the PDF attached, and the same full proposal opens as a ready **WhatsApp message**. It can also be re-sent from any lead.
- **Closure:** only when agreement signed + security deposit paid; credited to the employee or partner; property becomes occupied.
- **Company dashboard:** closures and brokerage by employee, partner, city, sector and society, lead funnel, lead sources, properties by status and by pending info, for any date range.
- **Owner service proposal:** a designed 3-page PDF for property owners: header with your logo, a prepared-for card (owner, flat, society, expected rent filled in automatically), why choose us, how it works, side-by-side plan cards (one-time rental, key and visit management, full property management) with a "most popular" badge, a comparison table, detailed scope, a call to action and your contact team. Send it from **Owner proposal** in the portal (new owner or a listed property): the full proposal is in the email body with the PDF attached, and in a ready WhatsApp message. Every word, plan, charge, comparison row and contact is editable in **Settings**, with a preview button.
- **Settings:** company name, website, logo, contacts, and both proposal templates (owner and renter) with preview buttons.

### Phase 2 (started): rent agreements

- **Create agreement** from any lead with a property: landlord (from the property's owner details), tenant (from the lead), rent, deposit, lease period, lock-in and inventory (from the property's accessories) are filled in automatically. Staff complete the rest: relation, age, PAN, addresses, co-landlords / co-tenants, occupants, payment account, notice, maintenance, pets, smoking, stamp duty and police station.
- **Agreement text** restructured from the Delhi NCR master template: 1 parties, 2 property and occupants, 3-16 clauses (term, rent, deposit, lock-in and notice, utilities, furnishing, use, access, police verification, liability, force majeure, notices and jurisdiction, stamping, general), 17 special conditions, 18 signatures, and Annexures A (rent summary, auto-filled), B (inventory, auto-filled), C (condition and meter readings), D (documents), E (police verification), F (handover) and G (execution checklist for the property's state only). Amounts are written in words in the Indian system (lakh / crore). Admins can edit every clause in **Agreement template**.
- **Special conditions from either side:** "Send review links" gives the landlord and the tenant each a private link (by email and WhatsApp). On it they read the draft, propose conditions, accept or reject the other side's conditions and press "I agree". Staff can also add conditions for the company or on behalf of either side and record decisions taken on a call. Any change after someone agreed bumps the version and asks both to agree again. When both agree and nothing is pending, the agreement becomes **final**.
- **Downloads:** the agreement as an editable **Word file** (marked DRAFT until final; page numbers and initials boxes in the footer) ready to print on stamp paper, and a **police verification letter** to the SHO pre-filled with tenant, owner and premises details.
- **Mark as signed** after execution on stamp paper; the lead's "agreement signed" box is then ticked automatically for closing.

### Phase 2: KYC and documents

- **Renter KYC** on every lead: identity proof (Aadhaar, PAN, passport, voter ID or driving licence), permanent address proof, photo, and employment or income proof.
- **Owner documents** on every property: identity proof, ownership proof (sale deed / registry or allotment letter) and a property tax receipt or electricity bill, plus optional society NOC or authority letter.
- **Upload from a phone without logging in:** "Send upload link" creates a private link for the renter or owner (sent by email and WhatsApp). The page shows a checklist, takes photos or PDFs (max 10 MB) and shows what was rejected and why.
- **Staff checks:** view, verify, or reject with a reason, on the lead, on the property, or in the **Document checks** queue. KYC status (not started, incomplete, submitted, verified) shows on leads, the agreement screen and the upload page.
- **Privacy:** files are stored in `server/private_uploads` (outside the public uploads folder), served only to logged-in staff in scope, and only the last 4 digits of ID numbers are kept.
- **Linked to agreements:** the agreement screen shows tenant KYC and owner document status; "Mark as signed" warns if either is not verified. The police verification letter lists the tenant's verified ID proofs.

Still to come in Phase 2: Razorpay deposit payment (test mode), ratings and feedback. Phase 3: partner commission reports, Excel export, automatic WhatsApp (Business API), native mobile app, rent reminders, maintenance requests and inspection reports.

### Bulk property import (Excel / CSV)

- Portal → Properties → **Import from Excel**. Download the template (one row per property, dropdowns for fixed values, a Help sheet for every column).
- Upload the filled file and click **Check file**: nothing is saved, every row is listed as ready or with what to fix (bad phone, unknown option, missing required field, duplicate unit, the untouched example row).
- **Import** creates the ready rows and skips the rest. Up to 1000 rows per file, .xlsx or .csv.
- Duplicates (same city + society + tower + unit as an active property, or repeated in the file) are skipped, so re-uploading a fixed sheet is safe.
- "Create owner login = yes" with an owner email creates an owner account with a temporary password, shown once after import. An existing owner account with that email is linked instead.
- Managers' imports are approved straight away; employees' imports wait for approval; partners' imports are unpublished and marked as partner-sourced.
- Photos: https links in the Photo links column, or upload them later from each property page.

## Run it on your computer

1. Install **Node.js 20+** and **MongoDB Community Server** (or create a free MongoDB Atlas cluster and copy its connection string).
2. In this folder:
   ```bash
   cp server/.env.example server/.env   # then edit server/.env (MONGO_URI, JWT_SECRET)
   npm run install:all
   npm run seed                     # demo users and 4 sample properties
   npm run dev:server               # API on http://localhost:5000
   npm run dev:client               # website on http://localhost:5173 (second terminal)
   ```
3. Open http://localhost:5173 and log in with a demo account (password `Demo@123`):
   `admin@demo.in`, `manager@demo.in`, `telecaller@demo.in`, `field@demo.in`, `partner@demo.in`, `owner@demo.in`.

**Email:** fill the SMTP lines in `server/.env` (for Gmail use an App Password). Without SMTP, proposals are still generated and the WhatsApp link works; the email is just logged.

## Checks

- `npm run check`: static checks, no database needed (every server file parses, client enums match the server).
- `npm run smoke`: end-to-end API test against a running server on a seeded, non-production database (it creates test records). Expect `0 failed`; WARN lines are known issues listed in CLAUDE.md.

## Deploy (single server)

```bash
npm run build        # builds the React app into client/dist
npm start            # the API also serves the website
```
Set `PUBLIC_SITE_URL` to your domain so proposal and feed links are correct. For hosting, a small VPS or Render/Railway plus MongoDB Atlas works; move uploads to S3 or Cloudinary before scaling to more than one server.

## Install on a phone

Open the website in Chrome (Android) or Safari (iPhone) and choose "Add to Home screen". It opens full screen like an app.

## Project layout

```
server/src/models      User, Property, Lead, Setting
server/src/routes      auth, users, properties, leads, dashboard, settings
server/src/utils       hierarchy scoping, proposal PDF, email + WhatsApp
client/src/pages       public site (Home, PropertyPublic, Login) and portal/ (Dashboard, Properties, PropertyForm, Leads, LeadDetail, LogVisit, Users, Settings)
```
