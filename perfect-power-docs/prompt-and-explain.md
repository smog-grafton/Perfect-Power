Here’s what your client’s **Perfect Power quotation/invoice PDF format** actually contains (section-by-section), and what your Laravel 12 + Next.js system must store + generate to match it **exactly**.

---

## 1) What the PDF template contains (exact structure)

### A) Header

* **Left:** `PROJECT` + the project title/description (e.g., “Addition of Lights in the poultry shelter.” / “Installation of A fridge system.”)  
* **Right:** Perfect Power logo + tagline (seen visually in the PDF).

### B) Client details block (center title: “Client details”)

Fields present:

* **Name**  
* **Phone 1** and optionally **Phone 2**  
* **Location details**: District, Parish, Sub-county, Land Mark (T/C), Village  
* **Customer Number** like `AC 000832` / `AC 000645`  

### C) Order/payment meta (two-column row)

* **Order date** (formatted like `15st - 12 - 2025`, `31st - 10 - 2025`)  
* **Deposit percentage** (shown as `100%`)  
* **Client type** (New/Returning)  
* **Sales Person**  
* **Payment terms** (e.g., `Cash.` or `Cash./65% deposit`)  
* Optional **Grace Period** (appears on Mukasa PDF) 

### D) Items table (grid)

Columns: **Item | Quantity | Price | Amount**  

* Items are bold on the left in the visual PDF; quantity is often 2-digit (01, 02, 04).

### E) Totals (right aligned)

* Sub total, Interest, Taxes, Grand total  

### F) Optional “CREDIT CLIENT” line (centered)

* Appears on Mukasa PDF: down payment + monthly plan 

### G) Terms & Conditions

* Includes “Quotation valid for X days” (30 vs 90)  
* Includes “65% Advance and 35% on delivery.”  

### H) Bank details + Footer contacts

* Account Name/Number/Bank Name  
* Manager contact + WhatsApp + email  

---

## 2) What your system must model (data you must store)

To generate that PDF reliably, you need these entities:

### Core masters

* **Company profile**: name, logo, tagline, address lines, phones, WhatsApp, email (so the footer always matches).
* **Bank accounts** (can be 1+; pick “default” for PDFs).
* **Products (solar equipment & services)**: name/description, unit price, cost price (optional), SKU (optional), track_stock boolean.

### Customers & projects

* **Customer**

  * customer_no (e.g., `AC 000645`)
  * name, phone1, phone2
  * district, parish, sub_county, landmark, village
  * client_type default (new/returning) can be derived but store it
* **Project**

  * title/description (the “PROJECT …” line)
  * customer_id
  * sales_person_id (user)
  * order_date
  * deposit_percentage
  * payment_terms_text
  * grace_period_text (optional)

### Documents (Quotation / Invoice / Receipt)

You can do it 2 ways:

1. Separate tables: `quotations`, `invoices`, `receipts`
2. **One `documents` table** with `type = quotation|invoice|receipt` (cleaner long-term)

Either way, each document needs:

* document_no (internal numbering)
* customer snapshot fields (so old PDFs don’t change when customer edits phone/location)
* project title snapshot
* validity_days (for quotation)
* credit_note_text OR credit_plan fields (optional)
* totals: subtotal, interest, taxes, grand_total
* lines: item description, qty, unit_price, line_total

✅ Important: **Snapshot** company/bank/terms into the document (or store a “template_version”) so reprinting a 2025 quotation doesn’t suddenly show new bank details.

---

## 3) Inventory + billing workflow (how Perfect Power will use it)

1. Create/Select **Customer**
2. Create **Project** for that customer (title matches PDF’s top line)
3. Add items (products/services) into a **Quotation**
4. Print/export PDF (must match format)
5. Convert quotation → **Invoice** (copy lines + totals)
6. Record **Payment(s)** against invoice
7. Generate **Receipt PDF** (can reuse same layout but change the title/labels if client wants)

---

## 4) “Shift hospital system → Perfect Power” (what to drop vs keep)

### Keep (reusable infrastructure)

* Auth (users, roles/permissions)
* Settings module (for company profile, bank, terms, numbering)
* File uploads (logo storage)
* Audit logs (optional)

### Drop (hospital domain)

Anything like:

* patients, doctors, departments, triage, lab, radiology, wards, appointments
* clinical billing structures that don’t map to products/inventory
* HMS routes/pages/components

**Best practical approach** (fast + clean):

* **Stop trying to surgically delete everything**.
* Keep your “starter kit” base (auth + layout + shared UI components).
* Rebuild fresh domain modules: **Inventory, Customers, Projects, Quotations, Invoices, Receipts, Payments**.

In Laravel terms: keep your auth migrations, then replace domain migrations with new ones.

---

## 5) PDF generation note (to match the format exactly)

Because this PDF is layout-sensitive (logo position, table grid, spacing), use HTML → PDF with a renderer that supports CSS well.

Recommended:

* **Headless Chrome renderer** (best fidelity): Spatie Browsershot / Spatie Laravel PDF
* DomPDF can work, but you’ll fight CSS edge-cases more.

---

## 6) Cursor AI master prompt (copy/paste)

```text
You are working on a Laravel 12 + Next.js (Metronic 9 Tailwind) system refactor.

Goal:
Convert an archived Hospital Management System codebase into “Perfect Power” (solar equipment & services) quotation/invoice/receipt + inventory system. The PDF output MUST match the attached sample PDFs exactly in layout and fields.

Repositories:
- Backend: /Applications/XAMPP/xamppfiles/htdocs/perfectpower-lara
- Frontend: /Applications/XAMPP/xamppfiles/htdocs/perfectpower-next

Database:
- MySQL database name: perfectpower-lara
- Inspect current tables (may be empty):
  /Applications/XAMPP/bin/mysql -u root -e "SHOW TABLES FROM `perfectpower-lara`"
- Migrations may exist; audit database/migrations.

Step 1 — Audit and delete hospital-domain code
- Identify and REMOVE hospital-specific migrations/models/controllers/routes/services and Next.js pages/components:
  examples: patients, doctors, appointments, wards, labs, radiology, triage, HMS billing modules.
- KEEP only reusable infrastructure:
  authentication, users, roles/permissions, settings, file uploads, shared UI/layout components.

Step 2 — Implement Perfect Power domain modules (backend)
Create migrations, models, policies, controllers, requests, and REST API endpoints for:

A) Settings / Company Profile
- company name, logo, tagline, address lines, phones, whatsapp, email
- bank accounts (account name, number, bank name)
- default terms & conditions template (editable)

B) Customers
Fields:
- customer_no formatted like "AC 000001" auto-increment + padding
- name, phone1, phone2
- district, parish, sub_county, landmark, village
- client_type: new/returning

C) Projects
Fields:
- customer_id
- title/description (this becomes the PDF "PROJECT" description)
- sales_person_id (user)
- order_date
- deposit_percentage
- payment_terms_text
- grace_period_text (optional)

D) Products + Inventory
- products: name/description, sku(optional), unit_price, cost_price(optional), track_stock boolean
- warehouses(optional minimal: default warehouse)
- inventory_movements: product_id, warehouse_id, qty_change (+/-), reason, reference_type, reference_id
- stock calculation endpoint

E) Quotations, Invoices, Receipts
Implement documents in either:
- separate tables OR one documents table with type = quotation|invoice|receipt
Must support:
- lines: item_description, qty, unit_price, line_total
- totals: subtotal, interest, taxes, grand_total
- quotation validity days (30/90 etc)
- optional credit client text: "CREDIT CLIENT: Down payment ... & then ... X N months"
- convert quotation -> invoice
- payments table for invoices
- generate receipt from payment

IMPORTANT: Snapshot fields
When creating a document, snapshot customer fields, project title, company profile, bank details, and terms text into the document so reprinting is historically correct.

Step 3 — PDF generation (MUST MATCH SAMPLE)
Create a PDF template that matches the attached PDFs:
- Top left: PROJECT + project title
- Top right: logo + “Perfect Power” + tagline
- Center: “Client details”
- Name + Phones + Location + Customer Number
- Order date, Client type, Payment terms on left; Deposit percentage + Sales Person + optional Grace Period on right
- Items grid table: Item | Quantity | Price | Amount
- Totals right aligned: Sub total, Interest, Taxes, Grand total
- Optional centered CREDIT CLIENT line if present
- Terms & Conditions section
- Bank Details table (Account Name/Number/Bank Name)
- Footer left: company address lines; footer right: Sales & Marketing Manager contacts

Use a high-fidelity HTML-to-PDF approach (prefer headless Chrome via Browsershot / Spatie Laravel PDF).
Expose endpoints:
- GET /api/quotations/{id}/pdf
- GET /api/invoices/{id}/pdf
- GET /api/receipts/{id}/pdf

Step 4 — Next.js (Metronic) UI
Build pages:
- Customers list/create/edit/view
- Projects list/create/edit/view (per customer)
- Products + Inventory stock view + stock adjustments
- Quotations list/create/edit/view + “Export PDF”
- Invoices list/view + “Convert from quotation” + “Export PDF”
- Payments: record payments for invoice
- Receipts: view + export PDF

UI requirements:
- Use Metronic 9 Tailwind components
- Validate forms, show UGX formatting, and print/export buttons.
- Use clean, production-level UI (no placeholder cards).

Step 5 — Quality
- Add request validation, authorization policies
- Add tests for totals calculation and numbering format
- Ensure migrations run cleanly with migrate:fresh
- Ensure PDF generation is deterministic and matches layout

Deliverables:
- Clean codebase with only Perfect Power domain
- Working PDF exports identical to sample format
- Working CRUD + conversions + inventory movements
```

---

If you want, paste **your current migrations folder structure** (names only), and I’ll tell you exactly which ones to keep/delete and the cleanest new migration order for Perfect Power.
