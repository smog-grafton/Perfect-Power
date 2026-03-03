Below is a **complete backend blueprint** (schema + models + controllers + services) that will let your Next.js frontend fully control **Customers → Projects → Quotations/Invoices/Receipts → Inventory → Payments**, and generate PDFs in the **exact style/fields** shown in your PDFs (PROJECT, Client details, order date, deposit %, client type, sales person, payment terms, grace period, items table, totals, credit client line, terms, bank details, footer contacts).

I’m designing it so:

* it matches the PDF fields (including odd cases like “Install and service” having **no quantity**),
* it’s clean for Laravel 12 API + Metronic Next.js,
* it supports future growth (multiple bank accounts, multiple templates, more doc types).

---

# 1) Database schema (Laravel migrations level)

## 1.1 Core tables

### `company_profiles` (single row, but allow multiple if you want)

Used for: logo/tagline/footer contacts printed on PDFs.

* `id` (PK)
* `legal_name` (string) — “Perfect Power Services (U) Ltd”
* `brand_name` (string) — “Perfect Power”
* `tagline` (string, nullable)
* `logo_path` (string, nullable)
* `address_line1` (string, nullable) — e.g. “Katalo Road”
* `address_line2` (string, nullable) — e.g. “Kamuli Municipality”
* `phone_primary` (string, nullable)
* `phone_secondary` (string, nullable)
* `whatsapp` (string, nullable)
* `email` (string, nullable)
* `manager_title` (string, nullable) — “Sales & Marketing Manager”
* `manager_name` (string, nullable)
* `manager_phone` (string, nullable)
* `created_at`, `updated_at`

### `bank_accounts`

Printed in “Bank Details”.

* `id` (PK)
* `company_profile_id` (FK)
* `account_name` (string)
* `account_number` (string)
* `bank_name` (string)
* `is_default` (boolean, default false)
* `created_at`, `updated_at`

### `customers`

Matches “Client details + Customer Number”.

* `id` (PK)
* `customer_no` (string, unique) — format: `AC 000645`
* `name` (string)
* `phone1` (string)
* `phone2` (string, nullable)
* `district` (string, nullable)
* `parish` (string, nullable)
* `sub_county` (string, nullable)
* `landmark` (string, nullable) — (T/C)
* `village` (string, nullable)
* `client_type` (enum: `new`, `returning`) *(store; don’t guess later)*
* `notes` (text, nullable)
* `is_active` (boolean, default true)
* `created_by` (FK users, nullable)
* `created_at`, `updated_at`

### `projects`

This is your “PROJECT …” block and sales metadata holder.

* `id` (PK)
* `customer_id` (FK)
* `title` (string) — e.g. “Installation of A fridge system.”
* `description` (text, nullable)
* `order_date` (date, nullable)
* `deposit_percentage` (decimal 5,2, default 0) — prints as `100%`
* `payment_terms_text` (string, nullable) — e.g. “Cash./65% deposit”
* `grace_period_text` (string, nullable) — e.g. “1 Month”
* `sales_person_id` (FK users, nullable)
* `status` (enum: `active`, `archived`) default `active`
* `created_at`, `updated_at`

---

## 1.2 Inventory

### `product_categories` (optional but useful)

* `id`, `name`, `created_at`, `updated_at`

### `products`

Supports both “equipment” and “service” lines.

* `id` (PK)
* `product_category_id` (FK nullable)
* `type` (enum: `product`, `service`)
* `sku` (string, nullable, unique)
* `name` (string)
* `description` (text, nullable)
* `unit_name` (string, nullable) — e.g. “pcs”
* `sell_price` (bigint) — store UGX as integer
* `cost_price` (bigint, nullable)
* `tax_rate` (decimal 6,3 default 0) — keep even if currently 0
* `track_stock` (boolean default true) — false for services
* `is_active` (boolean default true)
* `created_at`, `updated_at`

### `warehouses`

Even if you start with one default warehouse.

* `id` (PK)
* `name` (string) — “Main Store”
* `location` (string, nullable)
* `is_default` (boolean default false)
* `created_at`, `updated_at`

### `inventory_movements`

Single source of truth for stock.

* `id` (PK)
* `warehouse_id` (FK)
* `product_id` (FK)
* `movement_date` (datetime)
* `direction` (enum: `in`, `out`, `adjust`)
* `quantity` (decimal 12,3)
* `unit_cost` (bigint, nullable)
* `reason` (string, nullable) — “purchase”, “sale”, “adjustment”
* `reference_type` (string, nullable) — e.g. `document`
* `reference_id` (bigint, nullable)
* `notes` (text, nullable)
* `created_by` (FK users nullable)
* `created_at`, `updated_at`

> Stock is computed as SUM(in) - SUM(out) with adjusts.

---

## 1.3 Quotations / Invoices / Receipts (Documents)

### `documents`

**One table for all**: quotation/invoice/receipt (clean + consistent APIs).

* `id` (PK)
* `type` (enum: `quotation`, `invoice`, `receipt`)
* `status` (enum: `draft`, `issued`, `void`, `paid`)
* `document_no` (string, unique) — internal numbering (even if you don’t print it)
* `customer_id` (FK)
* `project_id` (FK nullable)
* `sales_person_id` (FK users nullable)

**Snapshot fields (very important):**

* `customer_snapshot` (json) — name/phones/location/customer_no at the time
* `company_snapshot` (json) — brand + footer contacts at the time
* `bank_snapshot` (json) — selected bank at the time
* `order_meta` (json) — order_date, deposit_percentage, payment_terms_text, grace_period_text, client_type
* `credit_meta` (json, nullable) — down payment + monthly plan OR credit text

**Terms + totals:**

* `terms_text` (longtext, nullable) — Terms & Conditions block
* `validity_days` (int, nullable) — e.g. 30 / 90 for quotations
* `subtotal` (bigint default 0)
* `interest` (bigint default 0)
* `taxes` (bigint default 0)
* `grand_total` (bigint default 0)

**Lifecycle:**

* `issued_at` (datetime nullable)
* `due_date` (date nullable) — mainly for invoices
* `source_document_id` (FK documents nullable) — e.g. invoice created from quotation
* `created_by` (FK users nullable)
* `created_at`, `updated_at`

### `document_items`

Matches the PDF “Item | Quantity | Price | Amount”.

* `id` (PK)
* `document_id` (FK)
* `line_no` (int) — ordering
* `product_id` (FK nullable) — allow free-text items
* `description` (string) — print exactly as typed
* `quantity` (decimal 12,3 nullable)

  * nullable supports PDF cases where quantity is missing (treat as 1 in totals, but display blank)
* `unit_price` (bigint default 0)
* `line_total` (bigint default 0)
* `created_at`, `updated_at`

### `payments`

Used for invoices; receipts can be generated per payment.

* `id` (PK)
* `payment_no` (string unique)
* `customer_id` (FK)
* `invoice_id` (FK documents nullable) — usually required when paying an invoice
* `amount` (bigint)
* `method` (enum: `cash`, `mobile_money`, `bank_transfer`, `card`, `other`)
* `reference` (string nullable) — txn id / MoMo ref
* `paid_at` (datetime)
* `received_by` (FK users nullable)
* `notes` (text nullable)
* `created_at`, `updated_at`

### `payment_allocations` (optional but powerful)

If one payment can pay multiple invoices.

* `id`
* `payment_id` (FK)
* `document_id` (FK documents) — invoice
* `amount` (bigint)
* `created_at`, `updated_at`

---

## 1.4 Templates / default terms (so admin can edit without code)

### `document_templates`

* `id`
* `type` (enum: `quotation`, `invoice`, `receipt`)
* `default_validity_days` (int nullable)
* `default_terms_text` (longtext nullable)
* `footer_note` (string nullable)
* `created_at`, `updated_at`

---

# 2) Eloquent models (with relationships)

## Core

* `CompanyProfile`

  * hasMany `BankAccount`
* `BankAccount`

  * belongsTo `CompanyProfile`
* `Customer`

  * hasMany `Project`
  * hasMany `Document`
  * hasMany `Payment`

## Projects

* `Project`

  * belongsTo `Customer`
  * belongsTo `User` as `salesPerson`
  * hasMany `Document`

## Inventory

* `ProductCategory`

  * hasMany `Product`
* `Product`

  * belongsTo `ProductCategory`
  * hasMany `InventoryMovement`
  * hasMany `DocumentItem`
* `Warehouse`

  * hasMany `InventoryMovement`
* `InventoryMovement`

  * belongsTo `Product`
  * belongsTo `Warehouse`

## Documents

* `Document`

  * belongsTo `Customer`
  * belongsTo `Project`
  * belongsTo `User` as `salesPerson`
  * hasMany `DocumentItem`
  * belongsTo `Document` as `sourceDocument`
  * hasMany `Payment` (if you do direct relation on `invoice_id`)
* `DocumentItem`

  * belongsTo `Document`
  * belongsTo `Product`
* `Payment`

  * belongsTo `Customer`
  * belongsTo `Document` as `invoice`
  * hasOne `Document` as `receipt` *(if you choose receipt-per-payment via service)*

**Model casts you should set**

* `Document::$casts = ['customer_snapshot'=>'array','company_snapshot'=>'array','bank_snapshot'=>'array','order_meta'=>'array','credit_meta'=>'array','issued_at'=>'datetime'];`
* Money fields as integer UGX (no decimal).

---

# 3) Controllers (API) that your Next.js will consume

### Settings / company

* `CompanyProfileController`

  * `GET /api/company-profile`
  * `PUT /api/company-profile`
* `BankAccountController`

  * `GET /api/bank-accounts`
  * `POST /api/bank-accounts`
  * `PUT /api/bank-accounts/{id}`
  * `DELETE /api/bank-accounts/{id}`
  * `POST /api/bank-accounts/{id}/make-default`
* `DocumentTemplateController`

  * `GET /api/document-templates`
  * `PUT /api/document-templates/{type}`

### Customers + Projects

* `CustomerController`

  * `GET /api/customers?search=&client_type=`
  * `POST /api/customers`
  * `GET /api/customers/{id}`
  * `PUT /api/customers/{id}`
  * `DELETE /api/customers/{id}`
* `ProjectController`

  * `GET /api/projects?customer_id=&search=`
  * `POST /api/projects`
  * `GET /api/projects/{id}`
  * `PUT /api/projects/{id}`
  * `DELETE /api/projects/{id}`

### Products + Stock

* `ProductController`

  * `GET /api/products?search=&type=&category=`
  * `POST /api/products`
  * `GET /api/products/{id}`
  * `PUT /api/products/{id}`
  * `DELETE /api/products/{id}`
* `InventoryController`

  * `POST /api/inventory/movements` (stock in/out/adjust)
  * `GET /api/inventory/stock?warehouse_id=&product_id=` (summary)
  * `GET /api/inventory/stock-low` (optional)

### Documents (Quotations/Invoices/Receipts)

Use one controller with `type` filter, OR separate controllers. One controller is easiest for frontend.

* `DocumentController`

  * `GET /api/documents?type=quotation|invoice|receipt&status=&customer_id=&project_id=&search=`
  * `POST /api/documents` *(create draft quotation/invoice/receipt)*
  * `GET /api/documents/{id}`
  * `PUT /api/documents/{id}`
  * `DELETE /api/documents/{id}` *(only drafts)*
  * `POST /api/documents/{id}/issue`
  * `POST /api/documents/{id}/void`

* `DocumentItemController`

  * `POST /api/documents/{id}/items`
  * `PUT /api/document-items/{itemId}`
  * `DELETE /api/document-items/{itemId}`
  * `POST /api/documents/{id}/items/reorder`

### Conversions + PDF export

* `DocumentWorkflowController`

  * `POST /api/quotations/{id}/convert-to-invoice`
  * `POST /api/invoices/{id}/create-receipt-from-payment` *(optional path)*

* `PdfController`

  * `GET /api/documents/{id}/pdf`  *(returns file/stream)*

### Payments

* `PaymentController`

  * `GET /api/payments?customer_id=&invoice_id=`
  * `POST /api/payments` *(records payment + updates invoice status if fully paid)*
  * `GET /api/payments/{id}`
  * `DELETE /api/payments/{id}` *(admin only)*

---

# 4) Services (this is where “backend controls frontend” properly)

These services keep controllers thin and make everything consistent.

## 4.1 Numbering

### `CustomerNumberService`

* `generate(): string` → `AC 000001`
* uses a DB transaction + locking (or a `sequences` table)

### `DocumentNumberService`

* `generate(DocumentType $type): string`

  * e.g. `QTN-000123`, `INV-000045`, `RCT-000301`

*(Even if PDFs don’t show it, your system needs stable internal IDs.)*

---

## 4.2 Snapshot + metadata (to preserve historical PDFs)

### `DocumentSnapshotService`

* `buildCustomerSnapshot(Customer $c): array`
* `buildCompanySnapshot(): array`
* `buildBankSnapshot(?BankAccount $b = null): array`
* `buildOrderMeta(Project|RequestData $data): array`

Called on:

* create document
* issue document (finalize snapshot)

---

## 4.3 Totals calculation (critical)

### `DocumentTotalsService`

* `recalculate(Document $doc): Document`

  * loops items:

    * `qty = item.quantity ?? 1`
    * `line_total = qty * unit_price`
  * subtotal = sum(line_total)
  * interest/taxes from doc fields (or computed rules)
  * grand_total = subtotal + interest + taxes

---

## 4.4 Workflow (issue/void/status)

### `DocumentWorkflowService`

* `issue(Document $doc): Document`

  * validates required fields
  * locks doc + recalculates totals
  * writes `issued_at`
  * sets status `issued`
* `void(Document $doc, string $reason=null): Document`

---

## 4.5 Quotation → Invoice conversion

### `DocumentConversionService`

* `convertQuotationToInvoice(Document $quotation): Document`

  * clones:

    * snapshots
    * project/customer
    * items (descriptions, qty, unit_price)
    * terms (invoice can keep same or use invoice template)
  * sets `source_document_id = quotation.id`

---

## 4.6 Inventory posting

### `InventoryPostingService`

Two modes:

* **Soft mode** (recommended first): stock is adjusted manually only.
* **Auto-post mode** (later): when invoice is issued, deduct stock for tracked products.

Methods:

* `postForInvoice(Document $invoice): void`
* Only for items with `product_id` and product.track_stock = true

---

## 4.7 Payments + receipt creation

### `PaymentService`

* `recordPayment(array $data): Payment`

  * validates invoice outstanding
  * creates payment
  * updates invoice status to `paid` if fully settled
  * optionally creates a `receipt` document from payment

### `ReceiptService` (optional but neat)

* `createReceiptFromPayment(Payment $payment): Document`

---

## 4.8 PDF generation (must match format)

### `PdfGenerationService`

* `renderDocumentPdf(Document $doc): BinaryFile|Stream`
* uses one Blade template per doc type:

  * `resources/views/pdfs/quotation.blade.php`
  * `invoice.blade.php`
  * `receipt.blade.php`

**Renderer recommendation:** use headless Chrome (best layout fidelity).

* Service wraps Browsershot/Chromium render from HTML.

---

# 5) API response shapes (what frontend needs)

### Document `GET /api/documents/{id}`

Return:

* `document` (base fields + snapshots + totals)
* `items[]`
* `customer` minimal
* `project` minimal
* `payments[]` if invoice

This lets your Next.js pages render everything without extra calls.

---

# 6) Backend “must-have” extras (don’t skip)

* **Form Requests** for all create/update endpoints:

  * `StoreCustomerRequest`, `StoreProjectRequest`, `StoreDocumentRequest`, `StorePaymentRequest`, etc.
* **Policies/permissions**:

  * Admin can void/delete, sales can issue, cashier can record payments.
* **Database transactions**:

  * issuing documents, converting docs, recording payments must be transactional.
* **Soft deletes** (recommended):

  * customers/products/documents: `softDeletes()` so you don’t lose history.

---

If you want, I can also give you the **exact Laravel migration code files** (Blueprint code) for every table above, in the correct order, plus the **exact folder structure** (`app/Models`, `app/Http/Controllers/Api`, `app/Services`, `app/Actions`, `app/Enums`).
