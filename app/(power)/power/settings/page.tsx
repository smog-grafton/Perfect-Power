'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircleIcon, Building2, Landmark, FileText, Plus, Pencil, Trash2, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RequirePermission } from '@/power/guards/RequirePermission';
import { useSettings } from '@/providers/settings-provider';
import {
  getCompanyProfile,
  updateCompanyProfile,
  uploadCompanyLogo,
  uploadCompanyLoader,
  getCompanyLogoUrl,
  getLoaderImageUrl,
  getBankAccounts,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
  makeDefaultBankAccount,
  getDocumentTemplates,
  updateDocumentTemplate,
  type CompanyProfile,
  type BankAccount,
  type DocumentTemplate,
} from '@/power/lib/power-api';
import { useForm } from 'react-hook-form';
import { BankAccountFormDialog } from './bank-account-form-dialog';

type CompanyProfileFormValues = {
  legal_name: string;
  brand_name: string;
  tagline: string;
  loading_text: string;
  address_line1: string;
  address_line2: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp: string;
  email: string;
  manager_title: string;
  manager_name: string;
  manager_phone: string;
};

const defaultCompanyForm: CompanyProfileFormValues = {
  legal_name: '',
  brand_name: '',
  tagline: '',
  loading_text: '',
  address_line1: '',
  address_line2: '',
  phone_primary: '',
  phone_secondary: '',
  whatsapp: '',
  email: '',
  manager_title: '',
  manager_name: '',
  manager_phone: '',
};

function toCompanyForm(p: CompanyProfile | null): CompanyProfileFormValues {
  if (!p) return defaultCompanyForm;
  return {
    legal_name: p.legal_name ?? '',
    brand_name: p.brand_name ?? '',
    tagline: p.tagline ?? '',
    loading_text: p.loading_text ?? '',
    address_line1: p.address_line1 ?? '',
    address_line2: p.address_line2 ?? '',
    phone_primary: p.phone_primary ?? '',
    phone_secondary: p.phone_secondary ?? '',
    whatsapp: p.whatsapp ?? '',
    email: p.email ?? '',
    manager_title: p.manager_title ?? '',
    manager_name: p.manager_name ?? '',
    manager_phone: p.manager_phone ?? '',
  };
}

export default function PowerSettingsPage() {
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bankDialogOpen, setBankDialogOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<BankAccount | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [loaderUploading, setLoaderUploading] = useState(false);
  const { settings, storeOption } = useSettings();
  const [brandColor, setBrandColor] = useState(
    settings.theme?.primaryColor ?? '#661615',
  );
  const [faviconPreview, setFaviconPreview] = useState<string | null>(
    settings.theme?.faviconDataUrl ?? null,
  );

  const companyForm = useForm<CompanyProfileFormValues>({
    defaultValues: defaultCompanyForm,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, banksRes, templatesRes] = await Promise.all([
        getCompanyProfile(),
        getBankAccounts(),
        getDocumentTemplates(),
      ]);
      setProfile(profileRes ?? null);
      setBanks(Array.isArray(banksRes) ? banksRes : []);
      setTemplates(Array.isArray(templatesRes) ? templatesRes : []);
      companyForm.reset(toCompanyForm(profileRes ?? null));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load settings';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [companyForm]);

  useEffect(() => {
    if (settings.theme?.primaryColor) {
      setBrandColor(settings.theme.primaryColor);
    }
  }, [settings.theme?.primaryColor]);

  useEffect(() => {
    setFaviconPreview(settings.theme?.faviconDataUrl ?? null);
  }, [settings.theme?.faviconDataUrl]);

  const handleBrandColorChange = (value: string) => {
    setBrandColor(value);
    storeOption('theme.primaryColor', value);
  };

  const handleFaviconChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (result) {
        setFaviconPreview(result);
        storeOption('theme.faviconDataUrl', result);
        toast.success('Custom favicon updated.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFaviconReset = () => {
    setFaviconPreview(null);
    storeOption('theme.faviconDataUrl', null);
    toast.success('Favicon reset to default.');
  };

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      await uploadCompanyLogo(file);
      const updated = await getCompanyProfile();
      setProfile(updated ?? null);
      toast.success('Logo updated. It will appear on invoices, quotations, and receipts.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload logo');
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  const onLoaderChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoaderUploading(true);
    try {
      await uploadCompanyLoader(file);
      const updated = await getCompanyProfile();
      setProfile(updated ?? null);
      toast.success('Loader image updated. It will appear on the loading screen.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload loader image');
    } finally {
      setLoaderUploading(false);
      e.target.value = '';
    }
  };

  const onLoaderReset = async () => {
    try {
      await updateCompanyProfile({ loader_image_path: null });
      const updated = await getCompanyProfile();
      setProfile(updated ?? null);
      toast.success('Loader reset to default.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reset loader');
    }
  };

  const onSaveCompany = companyForm.handleSubmit(async (values) => {
    try {
      await updateCompanyProfile({
        legal_name: values.legal_name || 'Company',
        brand_name: values.brand_name || 'Brand',
        tagline: values.tagline || null,
        loading_text: values.loading_text?.trim() || null,
        address_line1: values.address_line1 || null,
        address_line2: values.address_line2 || null,
        phone_primary: values.phone_primary || null,
        phone_secondary: values.phone_secondary || null,
        whatsapp: values.whatsapp || null,
        email: values.email || null,
        manager_title: values.manager_title || null,
        manager_name: values.manager_name || null,
        manager_phone: values.manager_phone || null,
      });
      const updated = await getCompanyProfile();
      setProfile(updated ?? null);
      companyForm.reset(toCompanyForm(updated ?? null));
      toast.success('Company profile saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save profile');
    }
  });

  const onBankSubmit = async (payload: { account_name: string; account_number: string; bank_name: string; is_default: boolean }) => {
    if (editingBank) {
      await updateBankAccount(editingBank.id, payload);
      setEditingBank(null);
    } else {
      await createBankAccount(payload);
    }
    setBankDialogOpen(false);
    loadAll();
    toast.success(editingBank ? 'Bank account updated.' : 'Bank account added.');
  };

  const onMakeDefault = async (id: number) => {
    try {
      await makeDefaultBankAccount(id);
      loadAll();
      toast.success('Default bank account updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update default');
    }
  };

  const onDeleteBank = async (id: number) => {
    if (!confirm('Delete this bank account?')) return;
    try {
      await deleteBankAccount(id);
      loadAll();
      toast.success('Bank account deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  const getTemplate = (type: string) => templates.find((t) => t.type === type);

  if (loading) {
    return (
      <RequirePermission permissions={['manage_settings', 'company.manage']}>
        <Container>
          <div className="flex items-center justify-center py-16">
            <LoaderCircleIcon className="size-8 animate-spin text-muted-foreground" />
          </div>
        </Container>
      </RequirePermission>
    );
  }

  return (
    <RequirePermission permissions={['manage_settings', 'company.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarTitle>Settings</ToolbarTitle>
              <p className="text-sm text-muted-foreground mt-0.5">
                Configure company profile, bank accounts, and document templates.
              </p>
            </ToolbarHeading>
          </Toolbar>
        </Container>

        {error ? (
          <Container>
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          </Container>
        ) : null}

        <Container>
          <Tabs defaultValue="company" className="space-y-5">
            <TabsList variant="line" className="gap-1">
              <TabsTrigger value="company" className="gap-2">
                <Building2 className="size-4" />
                Company profile
              </TabsTrigger>
              <TabsTrigger value="banks" className="gap-2">
                <Landmark className="size-4" />
                Bank accounts
              </TabsTrigger>
              <TabsTrigger value="templates" className="gap-2">
                <FileText className="size-4" />
                Document templates
              </TabsTrigger>
            </TabsList>

            <TabsContent value="company" className="mt-5">
              <Card>
                <CardHeader className="border-b border-border">
                  <CardTitle>Company profile</CardTitle>
                  <p className="text-sm text-muted-foreground font-normal">
                    Legal name, brand, contact details and manager information used on quotations and invoices.
                  </p>
                </CardHeader>
                <CardContent className="pt-6">
                  <Form {...companyForm}>
                    <form onSubmit={onSaveCompany} className="space-y-6 max-w-2xl">
                      <div className="space-y-2">
                        <Label>Logo (invoices, quotations, receipts)</Label>
                        <div className="flex items-center gap-4 flex-wrap">
                          {profile?.logo_path && (
                            <div className="h-16 w-16 rounded border border-border overflow-hidden bg-muted/30 flex-shrink-0">
                              <img
                                src={getCompanyLogoUrl(profile.logo_path) ?? ''}
                                alt="Company logo"
                                className="h-full w-full object-contain"
                              />
                            </div>
                          )}
                          <div className="flex flex-col gap-1">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={onLogoChange}
                              disabled={logoUploading}
                              className="max-w-xs"
                            />
                            <p className="text-xs text-muted-foreground">
                              Square logo recommended. Stored in public folder (no symlink required).
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Loading screen</Label>
                        <p className="text-xs text-muted-foreground mb-2">
                          Image and text shown while the app is loading. Supports SVG, PNG, GIF, WebP, JPEG (max 2MB).
                        </p>
                        <div className="flex items-center gap-4 flex-wrap">
                          {profile?.loader_image_path && (
                            <div className="h-12 w-12 rounded border border-border overflow-hidden bg-muted/30 flex-shrink-0 flex items-center justify-center">
                              <img
                                src={getLoaderImageUrl(profile.loader_image_path) ?? ''}
                                alt="Loader"
                                className="h-full w-full object-contain"
                              />
                            </div>
                          )}
                          <div className="flex flex-col gap-1">
                            <Input
                              type="file"
                              accept=".svg,.png,.gif,.webp,.jpg,.jpeg"
                              onChange={onLoaderChange}
                              disabled={loaderUploading}
                              className="max-w-xs"
                            />
                            {profile?.loader_image_path && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={onLoaderReset}
                                disabled={loaderUploading}
                              >
                                Use default loader
                              </Button>
                            )}
                          </div>
                        </div>
                        <FormField
                          control={companyForm.control}
                          name="loading_text"
                          render={({ field }) => (
                            <FormItem className="max-w-md">
                              <FormLabel>Loading text</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="e.g. Perfect Power…"
                                  maxLength={120}
                                />
                              </FormControl>
                              <FormMessage />
                              <p className="text-xs text-muted-foreground">
                                Shown under the loader image. Leave empty for &quot;Loading...&quot;
                              </p>
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          control={companyForm.control}
                          name="legal_name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Legal name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Company Ltd" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={companyForm.control}
                          name="brand_name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Brand name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Perfect Power" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={companyForm.control}
                        name="tagline"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tagline</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Solar operations" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)] items-start">
                        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] items-end">
                          <div>
                            <Label>Brand color</Label>
                            <p className="text-xs text-muted-foreground mb-1">
                              Used as the primary accent color in the Perfect Power UI.
                            </p>
                            <Input
                              type="text"
                              value={brandColor}
                              onChange={(e) => handleBrandColorChange(e.target.value)}
                              placeholder="#661615"
                              className="max-w-xs"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Label className="text-xs text-muted-foreground">
                              Preview
                            </Label>
                            <input
                              type="color"
                              value={brandColor}
                              onChange={(e) => handleBrandColorChange(e.target.value)}
                              className="h-9 w-9 cursor-pointer rounded border border-border bg-transparent p-0"
                              aria-label="Select brand color"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Favicon</Label>
                          <p className="text-xs text-muted-foreground">
                            Shown in the browser tab. Supports PNG, JPG, and other common image formats.
                          </p>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded border border-border bg-muted/40 flex items-center justify-center overflow-hidden">
                              {faviconPreview ? (
                                <img
                                  src={faviconPreview}
                                  alt="Favicon preview"
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <span className="text-[10px] text-muted-foreground">
                                  Default
                                </span>
                              )}
                            </div>
                            <div className="flex flex-col gap-1.5">
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={handleFaviconChange}
                                className="max-w-xs"
                              />
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={handleFaviconReset}
                                >
                                  Use default favicon
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      <FormField
                        control={companyForm.control}
                        name="address_line1"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address line 1</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Street, building" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={companyForm.control}
                        name="address_line2"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address line 2</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="City, country" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          control={companyForm.control}
                          name="phone_primary"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Primary phone</FormLabel>
                              <FormControl>
                                <Input {...field} type="tel" placeholder="+256..." />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={companyForm.control}
                          name="phone_secondary"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Secondary phone</FormLabel>
                              <FormControl>
                                <Input {...field} type="tel" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={companyForm.control}
                          name="whatsapp"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>WhatsApp</FormLabel>
                              <FormControl>
                                <Input {...field} type="tel" placeholder="+256..." />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={companyForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input {...field} type="email" placeholder="info@example.com" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="border-t pt-4 mt-4">
                        <p className="text-sm font-medium text-muted-foreground mb-3">Manager (contact person)</p>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <FormField
                            control={companyForm.control}
                            name="manager_title"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Title</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g. Sales Manager" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={companyForm.control}
                            name="manager_name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Full name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={companyForm.control}
                            name="manager_phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Phone</FormLabel>
                                <FormControl>
                                  <Input {...field} type="tel" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button type="submit" disabled={!companyForm.formState.isDirty}>
                          Save company profile
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => companyForm.reset(toCompanyForm(profile))}
                        >
                          Reset
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="banks" className="mt-5">
              <Card>
                <CardHeader className="border-b border-border flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Bank accounts</CardTitle>
                    <p className="text-sm text-muted-foreground font-normal mt-1">
                      Bank details shown on invoices and receipts. Set one as default for payment instructions.
                    </p>
                  </div>
                  <Button onClick={() => { setEditingBank(null); setBankDialogOpen(true); }}>
                    <Plus className="size-4 me-1.5" />
                    Add bank account
                  </Button>
                </CardHeader>
                <CardContent className="pt-6">
                  {banks.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-8 text-center">
                      No bank accounts yet. Add one to show on documents.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {banks.map((b) => (
                        <li key={b.id} className="py-4 first:pt-0 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-medium">{b.account_name}</p>
                            <p className="text-sm text-muted-foreground">
                              {b.bank_name} — {b.account_number}
                              {b.is_default && (
                                <span className="ml-2 inline-flex items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                  <Star className="size-3" /> Default
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {!b.is_default && (
                              <Button variant="outline" size="sm" onClick={() => onMakeDefault(b.id)}>
                                Set default
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => { setEditingBank(b); setBankDialogOpen(true); }}
                              aria-label="Edit"
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDeleteBank(b.id)}
                              aria-label="Delete"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="templates" className="mt-5 space-y-6">
              <DocumentTemplateSection
                type="quotation"
                title="Quotation"
                description="Default validity and terms for new quotations."
                template={getTemplate('quotation')}
                onSave={async (payload) => {
                  await updateDocumentTemplate('quotation', payload);
                  const list = await getDocumentTemplates();
                  setTemplates(Array.isArray(list) ? list : []);
                  toast.success('Quotation template saved.');
                }}
              />
              <DocumentTemplateSection
                type="invoice"
                title="Invoice"
                description="Default validity and terms for new invoices."
                template={getTemplate('invoice')}
                onSave={async (payload) => {
                  await updateDocumentTemplate('invoice', payload);
                  const list = await getDocumentTemplates();
                  setTemplates(Array.isArray(list) ? list : []);
                  toast.success('Invoice template saved.');
                }}
              />
              <DocumentTemplateSection
                type="receipt"
                title="Receipt"
                description="Footer note and defaults for receipts."
                template={getTemplate('receipt')}
                onSave={async (payload) => {
                  await updateDocumentTemplate('receipt', payload);
                  const list = await getDocumentTemplates();
                  setTemplates(Array.isArray(list) ? list : []);
                  toast.success('Receipt template saved.');
                }}
              />
            </TabsContent>
          </Tabs>
        </Container>
      </div>

      <BankAccountFormDialog
        open={bankDialogOpen || !!editingBank}
        onOpenChange={(open) => { if (!open) { setBankDialogOpen(false); setEditingBank(null); } }}
        bank={editingBank}
        onSubmit={onBankSubmit}
      />
    </RequirePermission>
  );
}

type DocumentTemplateSectionProps = {
  type?: string;
  title: string;
  description: string;
  template: DocumentTemplate | undefined;
  onSave: (payload: { default_validity_days?: number | null; default_terms_text?: string | null; footer_note?: string | null }) => Promise<void>;
};

function DocumentTemplateSection({ title, description, template, onSave }: DocumentTemplateSectionProps) {
  const [saving, setSaving] = useState(false);
  const [validity, setValidity] = useState<string>(() =>
    template?.default_validity_days != null ? String(template.default_validity_days) : '30'
  );
  const [terms, setTerms] = useState<string>(template?.default_terms_text ?? '');
  const [footer, setFooter] = useState<string>(template?.footer_note ?? '');

  useEffect(() => {
    setValidity(template?.default_validity_days != null ? String(template.default_validity_days) : '30');
    setTerms(template?.default_terms_text ?? '');
    setFooter(template?.footer_note ?? '');
  }, [template]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        default_validity_days: validity ? parseInt(validity, 10) || null : null,
        default_terms_text: terms || null,
        footer_note: footer || null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-border">
        <CardTitle>{title} template</CardTitle>
        <p className="text-sm text-muted-foreground font-normal">{description}</p>
      </CardHeader>
      <CardContent className="pt-6 space-y-4 max-w-2xl">
        <div className="grid gap-2">
          <label className="text-sm font-medium">Default validity (days)</label>
          <Input
            type="number"
            min={1}
            value={validity}
            onChange={(e) => setValidity(e.target.value)}
            placeholder="30"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium">Default terms</label>
          <Textarea
            rows={4}
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            placeholder="Payment terms, warranty, etc."
            className="resize-none"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium">Footer note</label>
          <Input
            value={footer}
            onChange={(e) => setFooter(e.target.value)}
            placeholder="Thank you for your business"
          />
        </div>
        <div className="pt-2">
          <Button onClick={handleSave} disabled={saving}>
            {saving && <LoaderCircleIcon className="size-4 me-2 animate-spin" />}
            Save {title.toLowerCase()} template
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
