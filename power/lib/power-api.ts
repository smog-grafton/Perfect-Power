import { getLaravelApiUrl, getLaravelBaseUrl } from '@/lib/laravel-api';

const TOKEN_KEY = 'caresync_token';

/** URL for company logo (stored in public/uploads/company, no symlink). */
export function getCompanyLogoUrl(logoPath: string | null | undefined): string | null {
  if (!logoPath) return null;
  const base = getLaravelBaseUrl();
  return `${base}/${logoPath.replace(/^\//, '')}`;
}

/** URL for loader image (same storage as logo; SVG, PNG, GIF, etc.). */
export function getLoaderImageUrl(loaderPath: string | null | undefined): string | null {
  return getCompanyLogoUrl(loaderPath);
}

export type ApiEnvelope<T> = { data: T };

export type Paginated<T> = {
  data: T[];
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getLaravelApiUrl();
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;

  if (!baseUrl) {
    throw new Error('NEXT_PUBLIC_LARAVEL_API_URL is not set.');
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || 'Request failed');
  }

  return payload.data ?? payload;
}

function paginated<T>(path: string, params?: Record<string, string | number>): Promise<Paginated<T>> {
  const q = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) q.set(k, String(v));
    });
  }
  const query = q.toString();
  return request<Paginated<T>>(path + (query ? `?${query}` : ''));
}

export type Quotation = {
  id: number;
  quotation_no: string;
  status: string;
  grand_total: number;
  customer_id?: number;
  project_id?: number | null;
  customer?: { id: number; name?: string; customer_no?: string } | null;
  project?: { id: number; title?: string } | null;
  items?: QuotationItem[];
};

export type QuotationItem = {
  id?: number;
  item_description: string;
  product_id?: number | null;
  qty?: number | null;
  unit_price: number;
  line_total?: number;
};

export type Invoice = {
  id: number;
  invoice_no: string;
  status: string;
  grand_total: number;
  customer_id?: number;
  customer?: { id: number; name?: string } | null;
  due_date?: string | null;
};

export type Payment = {
  id: number;
  invoice_id: number;
  amount: number;
  method: string;
  reference?: string | null;
  paid_at: string;
  customer?: { name?: string } | null;
  invoice?: { invoice_no?: string; grand_total?: number } | null;
};

export type RecordPaymentPayload = {
  invoice_id: number;
  amount: number;
  method: 'cash' | 'mobile_money' | 'bank_transfer' | 'card' | 'other';
  reference?: string | null;
  paid_at?: string | null;
  notes?: string | null;
};

export type ProductStock = {
  product_id?: number;
  product?: { id: number; name: string; sku?: string | null } | null;
  stock_qty: number;
};

export type Customer = {
  id: number;
  customer_no: string;
  name: string;
  phone1: string;
  phone2?: string | null;
  district?: string | null;
  parish?: string | null;
  sub_county?: string | null;
  landmark?: string | null;
  village?: string | null;
  client_type: string;
  notes?: string | null;
};

export type Project = {
  id: number;
  customer_id: number;
  title: string;
  description?: string | null;
  order_date?: string | null;
  deposit_percentage?: number | null;
  payment_terms_text?: string | null;
  grace_period_text?: string | null;
  status?: string;
  customer?: { id: number; name?: string } | null;
};

export type Product = {
  id: number;
  name: string;
  sku?: string | null;
  type: string;
  description?: string | null;
  unit_name?: string | null;
  unit_price: number;
  cost_price?: number | null;
  tax_rate?: number | null;
  track_stock?: boolean;
  is_active?: boolean;
};

export type CreateQuotationPayload = {
  customer_id: number;
  project_id?: number | null;
  sales_person_id?: number | null;
  validity_days?: number | null;
  terms_text?: string | null;
  interest?: number;
  taxes?: number;
  credit_meta?: Record<string, unknown> | null;
  order_meta?: Record<string, unknown> | null;
  items: { item_description: string; product_id?: number | null; qty?: number | null; unit_price: number }[];
};

export type CreateInvoicePayload = {
  customer_id?: number;
  project_id?: number | null;
  source_quotation_id?: number | null;
  terms_text?: string | null;
  interest?: number;
  taxes?: number;
  due_date?: string | null;
  credit_meta?: Record<string, unknown> | null;
  order_meta?: Record<string, unknown> | null;
  items?: { item_description: string; product_id?: number | null; qty?: number | null; unit_price: number }[];
};

export async function getQuotations(params?: { customer_id?: number; status?: string; per_page?: number }): Promise<Paginated<Quotation>> {
  return paginated<Quotation>('/quotations', params as Record<string, string | number>);
}

export async function getQuotation(id: number): Promise<Quotation> {
  return request<Quotation>(`/quotations/${id}`);
}

export async function createQuotation(payload: CreateQuotationPayload): Promise<Quotation> {
  return request<Quotation>('/quotations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function convertQuotationToInvoice(quotationId: number): Promise<Invoice> {
  return request<Invoice>(`/quotations/${quotationId}/convert-to-invoice`, { method: 'POST' });
}

export async function getInvoices(params?: { customer_id?: number; per_page?: number }): Promise<Paginated<Invoice>> {
  return paginated<Invoice>('/invoices', params as Record<string, string | number>);
}

export async function getInvoice(id: number): Promise<Invoice> {
  return request<Invoice>(`/invoices/${id}`);
}

export async function issueInvoice(id: number): Promise<Invoice> {
  return request<Invoice>(`/invoices/${id}/issue`, { method: 'POST' });
}

export async function createInvoice(payload: CreateInvoicePayload): Promise<Invoice> {
  return request<Invoice>('/invoices', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getPayments(params?: { customer_id?: number; invoice_id?: number; per_page?: number }): Promise<Paginated<Payment>> {
  return paginated<Payment>('/payments', params as Record<string, string | number>);
}

export async function recordPayment(payload: RecordPaymentPayload): Promise<{ invoice: Invoice; payment: Payment; receipt: unknown }> {
  return request('/payments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type Receipt = {
  id: number;
  receipt_no: string;
  payment_id: number;
  customer_id: number;
  invoice_id?: number | null;
  paid_amount: number;
  issued_at: string;
  customer_snapshot?: { name?: string; phone1?: string } | null;
  company_snapshot?: Record<string, unknown> | null;
  payment?: { method?: string; reference?: string } | null;
  customer?: { id: number; name?: string } | null;
  items?: { item_description: string; qty?: number | null; unit_price: number; line_total: number }[];
};

export async function getReceipts(params?: {
  customer_id?: number;
  invoice_id?: number;
  date_from?: string;
  date_to?: string;
  per_page?: number;
}): Promise<Paginated<Receipt>> {
  return paginated<Receipt>('/receipts', params as Record<string, string | number>);
}

export async function getReceipt(id: number): Promise<Receipt> {
  return request<Receipt>(`/receipts/${id}`);
}

export async function getStock(params?: { warehouse_id?: number; product_id?: number }): Promise<ProductStock[]> {
  const res = await request<ProductStock[] | { data: ProductStock[] }>('/inventory/stock' + (params ? `?${new URLSearchParams(params as Record<string, string>).toString()}` : ''));
  return Array.isArray(res) ? res : (res as { data: ProductStock[] }).data ?? [];
}

export async function getCustomers(params?: { search?: string; client_type?: string; per_page?: number }): Promise<Paginated<Customer>> {
  return paginated<Customer>('/customers', params as Record<string, string | number>);
}

export async function getCustomer(id: number): Promise<Customer> {
  return request<Customer>(`/customers/${id}`);
}

export async function createCustomer(payload: Omit<Customer, 'id' | 'customer_no'>): Promise<Customer> {
  return request<Customer>('/customers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomer(id: number, payload: Partial<Omit<Customer, 'id' | 'customer_no'>>): Promise<Customer> {
  return request<Customer>(`/customers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteCustomer(id: number): Promise<void> {
  await request(`/customers/${id}`, { method: 'DELETE' });
}

export async function getProjects(params?: { customer_id?: number; search?: string; per_page?: number }): Promise<Paginated<Project>> {
  return paginated<Project>('/projects', params as Record<string, string | number>);
}

export async function getProject(id: number): Promise<Project> {
  return request<Project>(`/projects/${id}`);
}

export async function createProject(payload: Omit<Project, 'id'> & { customer_id: number; title: string }): Promise<Project> {
  return request<Project>('/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProject(id: number, payload: Partial<Project>): Promise<Project> {
  return request<Project>(`/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(id: number): Promise<void> {
  await request(`/projects/${id}`, { method: 'DELETE' });
}

export async function getProducts(params?: { search?: string; type?: string; per_page?: number }): Promise<Paginated<Product>> {
  return paginated<Product>('/products', params as Record<string, string | number>);
}

export async function getProduct(id: number): Promise<Product> {
  return request<Product>(`/products/${id}`);
}

export async function createProduct(payload: Omit<Product, 'id'>): Promise<Product> {
  return request<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProduct(id: number, payload: Partial<Product>): Promise<Product> {
  return request<Product>(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteProduct(id: number): Promise<void> {
  await request(`/products/${id}`, { method: 'DELETE' });
}

// --- Users & roles (admin) ---

export type PowerUser = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  job_title?: string | null;
  is_active: boolean;
  roles?: { id: number; name: string; slug: string }[];
  created_at?: string;
};

export type Role = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
};

export type UsersMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

async function requestWithMeta(path: string, init?: RequestInit): Promise<{ data: unknown; meta?: UsersMeta }> {
  const baseUrl = getLaravelApiUrl();
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  if (!baseUrl) throw new Error('NEXT_PUBLIC_LARAVEL_API_URL is not set.');
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || 'Request failed');
  return { data: payload.data, meta: payload.meta };
}

export async function getUsers(params?: {
  search?: string;
  role_id?: number;
  is_active?: boolean;
  per_page?: number;
  page?: number;
}): Promise<{ data: PowerUser[]; meta: UsersMeta }> {
  const q = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) q.set(k, String(v));
    });
  }
  const query = q.toString();
  const res = await requestWithMeta('/users' + (query ? `?${query}` : ''));
  return { data: (res.data as PowerUser[]) ?? [], meta: res.meta ?? { current_page: 1, last_page: 1, per_page: 15, total: 0 } };
}

export async function getUser(id: number): Promise<PowerUser> {
  return request<PowerUser>(`/users/${id}`);
}

export async function createUser(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  job_title?: string | null;
  role_ids?: number[];
}): Promise<PowerUser> {
  return request<PowerUser>('/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateUser(
  id: number,
  payload: Partial<{
    name: string;
    email: string;
    password: string | null;
    phone: string | null;
    job_title: string | null;
    is_active: boolean;
    role_ids: number[];
  }>
): Promise<PowerUser> {
  return request<PowerUser>(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteUser(id: number): Promise<void> {
  await request(`/users/${id}`, { method: 'DELETE' });
}

export async function getRoles(): Promise<Role[]> {
  const res = await request<Role[] | { data: Role[] }>('/roles');
  return Array.isArray(res) ? res : (res as { data: Role[] })?.data ?? [];
}

// --- Notifications ---

export type PowerNotification = {
  id: number;
  type: string;
  category: string;
  title: string;
  message: string;
  data: Record<string, unknown>;
  entity_type: string | null;
  entity_id: number | null;
  url: string | null;
  tags: string[];
  requires_action: boolean;
  action_state: string | null;
  read_at: string | null;
  created_at: string;
  actor: { id: number; name: string } | null;
};

export type NotificationsMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export async function getNotifications(params: {
  tab?: 'all' | 'inbox' | 'team' | 'following';
  unread?: boolean;
  per_page?: number;
  page?: number;
}): Promise<{ data: PowerNotification[]; meta: NotificationsMeta; unread_count: number }> {
  const baseUrl = getLaravelApiUrl();
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  if (!baseUrl) throw new Error('NEXT_PUBLIC_LARAVEL_API_URL is not set.');
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${baseUrl}/notifications` + (q.toString() ? `?${q.toString()}` : ''), {
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || 'Request failed');
  return {
    data: body.data ?? [],
    meta: body.meta ?? { current_page: 1, last_page: 1, per_page: 20, total: 0 },
    unread_count: body.unread_count ?? 0,
  };
}

export async function getNotificationsUnreadCount(): Promise<number> {
  const res = await request<{ count: number }>('/notifications/unread-count');
  return (res as { count: number })?.count ?? 0;
}

export async function markNotificationRead(id: number): Promise<PowerNotification> {
  return request<PowerNotification>(`/notifications/${id}/read`, { method: 'POST' });
}

export async function markAllNotificationsRead(): Promise<void> {
  await request('/notifications/read-all', { method: 'POST' });
}

export async function notificationAction(id: number, action: 'accept' | 'decline'): Promise<PowerNotification> {
  return request<PowerNotification>(`/notifications/${id}/action`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}

// --- Settings (company profile, bank accounts, document templates) ---

export type CompanyProfile = {
  id: number;
  legal_name: string;
  brand_name: string;
  tagline?: string | null;
  logo_path?: string | null;
  loader_image_path?: string | null;
  loading_text?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  phone_primary?: string | null;
  phone_secondary?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  manager_title?: string | null;
  manager_name?: string | null;
  manager_phone?: string | null;
};

export type BankAccount = {
  id: number;
  company_profile_id?: number;
  account_name: string;
  account_number: string;
  bank_name: string;
  is_default?: boolean;
};

export type DocumentTemplate = {
  id: number;
  type: string;
  default_validity_days?: number | null;
  default_terms_text?: string | null;
  footer_note?: string | null;
};

export type CompanyBrand = {
  brand_name: string;
  tagline: string | null;
  logo_path: string | null;
  loader_image_path?: string | null;
  loading_text?: string | null;
};

export async function getCompanyProfile(): Promise<CompanyProfile | null> {
  return request<CompanyProfile | null>('/company-profile');
}

/** Public endpoint for sign-in page (no auth). */
export async function getPublicCompanyBrand(): Promise<CompanyBrand> {
  const baseUrl = getLaravelApiUrl();
  if (!baseUrl) return { brand_name: 'Perfect Power', tagline: 'Powering Your Feature', logo_path: null };
  const res = await fetch(`${baseUrl}/public/company-brand`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  const data = json.data ?? json;
  return {
    brand_name: data.brand_name ?? 'Perfect Power',
    tagline: data.tagline ?? 'Powering Your Feature',
    logo_path: data.logo_path ?? null,
    loader_image_path: data.loader_image_path ?? null,
    loading_text: data.loading_text ?? null,
  };
}

export async function updateCompanyProfile(payload: Partial<CompanyProfile>): Promise<CompanyProfile> {
  return request<CompanyProfile>('/company-profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** Upload company logo (multipart). Logo is stored in public/uploads/company/ so it works without symlink. */
export async function uploadCompanyLogo(file: File): Promise<CompanyProfile> {
  const baseUrl = getLaravelApiUrl();
  if (!baseUrl) throw new Error('NEXT_PUBLIC_LARAVEL_API_URL is not set.');
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  const form = new FormData();
  form.append('logo', file);
  const res = await fetch(`${baseUrl}/company-profile/logo`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.message || 'Upload failed');
  return (payload.data ?? payload) as CompanyProfile;
}

/** Upload loader image (SVG, PNG, GIF, WebP, JPEG) for the loading screen. */
export async function uploadCompanyLoader(file: File): Promise<CompanyProfile> {
  const baseUrl = getLaravelApiUrl();
  if (!baseUrl) throw new Error('NEXT_PUBLIC_LARAVEL_API_URL is not set.');
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  const form = new FormData();
  form.append('loader', file);
  const res = await fetch(`${baseUrl}/company-profile/loader`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.message || 'Upload failed');
  return (payload.data ?? payload) as CompanyProfile;
}

export async function getBankAccounts(): Promise<BankAccount[]> {
  const res = await request<BankAccount[] | { data: BankAccount[] }>('/bank-accounts');
  return Array.isArray(res) ? res : (res as { data: BankAccount[] }).data ?? [];
}

export async function createBankAccount(payload: Omit<BankAccount, 'id'>): Promise<BankAccount> {
  return request<BankAccount>('/bank-accounts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateBankAccount(id: number, payload: Partial<BankAccount>): Promise<BankAccount> {
  return request<BankAccount>(`/bank-accounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteBankAccount(id: number): Promise<void> {
  return request(`/bank-accounts/${id}`, { method: 'DELETE' });
}

export async function makeDefaultBankAccount(id: number): Promise<BankAccount> {
  return request<BankAccount>(`/bank-accounts/${id}/make-default`, { method: 'POST' });
}

export async function getDocumentTemplates(): Promise<DocumentTemplate[]> {
  const res = await request<DocumentTemplate[] | { data: DocumentTemplate[] }>('/document-templates');
  return Array.isArray(res) ? res : (res as { data: DocumentTemplate[] }).data ?? [];
}

export async function updateDocumentTemplate(type: string, payload: Partial<DocumentTemplate>): Promise<DocumentTemplate> {
  return request<DocumentTemplate>(`/document-templates/${type}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
