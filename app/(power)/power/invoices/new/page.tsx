'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Container } from '@/components/common/container';
import { RequirePermission } from '@/power/guards/RequirePermission';
import {
  convertQuotationToInvoice,
  createInvoice,
  getCustomers,
  getProducts,
  getProjects,
  getQuotations,
  type CreateInvoicePayload,
  type Customer,
  type Product,
  type Project,
  type Quotation,
} from '@/power/lib/power-api';
import { useForm } from 'react-hook-form';

type LineRow = { item_description: string; product_id: number | null; qty: number; unit_price: number };

type FormValues = {
  customer_id: number;
  project_id: number | null;
  due_date: string;
  terms_text: string;
  interest: number;
  taxes: number;
  lines: LineRow[];
};

const defaultLine: LineRow = { item_description: '', product_id: null, qty: 1, unit_price: 0 };

export default function NewInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromQuotationId = searchParams.get('from');
  const [mode, setMode] = useState<'scratch' | 'quotation'>(fromQuotationId ? 'quotation' : 'scratch');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    defaultValues: {
      customer_id: 0,
      project_id: null,
      due_date: '',
      terms_text: '',
      interest: 0,
      taxes: 0,
      lines: [{ ...defaultLine }],
    },
  });

  const customerId = form.watch('customer_id');

  const loadOptions = useCallback(async () => {
    try {
      const [custRes, projRes, prodRes, quotRes] = await Promise.all([
        getCustomers({ per_page: 200 }),
        getProjects({ per_page: 200 }),
        getProducts({ per_page: 200 }),
        getQuotations({ per_page: 100 }),
      ]);
      setCustomers(custRes.data ?? []);
      setProjects(projRes.data ?? []);
      setProducts(prodRes.data ?? []);
      setQuotations(quotRes.data ?? []);
    } catch {
      setError('Failed to load options');
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    if (customerId && mode === 'scratch') {
      getProjects({ customer_id: customerId, per_page: 100 }).then((r) =>
        setProjects(r.data ?? [])
      ).catch(() => setProjects([]));
    } else if (!customerId) {
      getProjects({ per_page: 200 }).then((r) => setProjects(r.data ?? [])).catch(() => []);
    }
  }, [customerId, mode]);

  const lines = form.watch('lines');

  const addLine = () => {
    form.setValue('lines', [...lines, { ...defaultLine }]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 1) return;
    form.setValue('lines', lines.filter((_, i) => i !== index));
  };

  const onSubmitScratch = form.handleSubmit(async (values) => {
    setError(null);
    const items = values.lines
      .filter((l) => l.item_description.trim() && l.unit_price >= 0)
      .map((l) => ({
        item_description: l.item_description.trim(),
        product_id: l.product_id || null,
        qty: l.qty || 1,
        unit_price: l.unit_price,
      }));
    if (items.length === 0) {
      setError('Add at least one line with description and unit price.');
      return;
    }
    const payload: CreateInvoicePayload = {
      customer_id: values.customer_id,
      project_id: values.project_id || null,
      terms_text: values.terms_text || null,
      due_date: values.due_date || null,
      interest: values.interest || 0,
      taxes: values.taxes || 0,
      items,
    };
    try {
      const created = await createInvoice(payload);
      router.push(`/power/invoices?created=${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invoice');
    }
  });

  const [convertQuotationId, setConvertQuotationId] = useState<number | ''>(
    fromQuotationId ? parseInt(fromQuotationId, 10) : ''
  );

  const onSubmitConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const id = typeof convertQuotationId === 'number' ? convertQuotationId : parseInt(String(convertQuotationId), 10);
    if (!id) {
      setError('Select a quotation.');
      return;
    }
    try {
      const invoice = await convertQuotationToInvoice(id);
      router.push(`/power/invoices?created=${invoice.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert quotation to invoice');
    }
  };

  const convertibleQuotations = quotations.filter((q) => q.status === 'draft' || q.status === 'issued');

  return (
    <RequirePermission permissions={['manage_invoices', 'invoices.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <Card className="w-full max-w-4xl">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>New invoice</CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link href="/power/invoices">Back to list</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Button
              type="button"
              variant={mode === 'scratch' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setMode('scratch')}
            >
              Create from scratch
            </Button>
            <Button
              type="button"
              variant={mode === 'quotation' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setMode('quotation')}
            >
              Convert from quotation
            </Button>
          </div>

          {error ? <p className="text-sm text-destructive mb-3">{error}</p> : null}

          {mode === 'quotation' ? (
            <form onSubmit={onSubmitConvert} className="space-y-4 max-w-lg">
              <p className="text-sm text-muted-foreground">
                Select an issued or draft quotation to turn it into an invoice. Customer, project, line items and totals will be copied.
              </p>
              <div>
                <label className="text-sm font-medium mb-1 block">Quotation</label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                  value={convertQuotationId === '' ? '' : convertQuotationId}
                  onChange={(e) => setConvertQuotationId(e.target.value ? parseInt(e.target.value, 10) : '')}
                >
                  <option value="">Select quotation...</option>
                  {convertibleQuotations.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.quotation_no} – {q.customer?.name ?? q.customer_id} – {(q.grand_total ?? 0).toLocaleString()} UGX
                    </option>
                  ))}
                </select>
              </div>
              {convertQuotationId ? (() => {
                const q = convertibleQuotations.find((x) => x.id === convertQuotationId);
                return q ? (
                  <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
                    <p className="font-medium">{q.quotation_no}</p>
                    <p className="text-muted-foreground">Customer: {q.customer?.name ?? `#${q.customer_id}`}</p>
                    <p className="text-muted-foreground">Total: {(q.grand_total ?? 0).toLocaleString()} UGX</p>
                    {q.project?.title ? <p className="text-muted-foreground">Project: {q.project.title}</p> : null}
                  </div>
                ) : null;
              })() : null}
              <Button type="submit" disabled={!convertQuotationId}>Convert to invoice</Button>
            </form>
          ) : (
            <Form {...form}>
              <form onSubmit={onSubmitScratch} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="customer_id"
                    rules={{ required: 'Required', min: { value: 1, message: 'Select customer' } }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                            {...field}
                            onChange={(e) => {
                              field.onChange(parseInt(e.target.value, 10));
                              form.setValue('project_id', null);
                            }}
                            value={field.value || ''}
                          >
                            <option value="">Select customer...</option>
                            {customers.map((c) => (
                              <option key={c.id} value={c.id}>{c.name} ({c.customer_no})</option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="project_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project (optional)</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value, 10) : null)}
                          >
                            <option value="">None</option>
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>{p.title}</option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="due_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Due date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="interest"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Interest</FormLabel>
                        <FormControl>
                          <Input type="number" min={0} {...field} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="taxes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Taxes</FormLabel>
                        <FormControl>
                          <Input type="number" min={0} {...field} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="terms_text"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Terms</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Payment terms..." />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <FormLabel>Line items</FormLabel>
                    <Button type="button" variant="outline" size="sm" onClick={addLine}>Add line</Button>
                  </div>
                  <div className="overflow-x-auto border rounded-md">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="text-left p-2 font-medium w-32">Product</th>
                          <th className="text-left p-2 font-medium">Description</th>
                          <th className="text-right p-2 font-medium w-20">Qty</th>
                          <th className="text-right p-2 font-medium w-28">Unit price</th>
                          <th className="w-16" />
                        </tr>
                      </thead>
                      <tbody>
                        {lines.map((_, index) => (
                          <tr key={index} className="border-b border-border/50">
                            <td className="p-2">
                              <FormField
                                control={form.control}
                                name={`lines.${index}.product_id`}
                                render={({ field }) => (
                                  <FormItem className="mb-0">
                                    <FormControl>
                                      <select
                                        className="flex h-8 w-full rounded border border-input bg-transparent px-2 text-sm"
                                        value={field.value ?? ''}
                                        onChange={(e) => {
                                          const val = e.target.value ? parseInt(e.target.value, 10) : null;
                                          field.onChange(val);
                                          if (val) {
                                            const p = products.find((x) => x.id === val);
                                            if (p) {
                                              form.setValue(`lines.${index}.unit_price`, p.unit_price ?? 0);
                                              const desc = form.getValues(`lines.${index}.item_description`);
                                              if (!desc?.trim()) form.setValue(`lines.${index}.item_description`, p.name ?? '');
                                            }
                                          }
                                        }}
                                      >
                                        <option value="">— (Custom / service)</option>
                                        {products.map((p) => (
                                          <option key={p.id} value={p.id}>{p.name} ({p.unit_price})</option>
                                        ))}
                                      </select>
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </td>
                            <td className="p-2">
                              <FormField
                                control={form.control}
                                name={`lines.${index}.item_description`}
                                rules={{ required: 'Required' }}
                                render={({ field }) => (
                                  <FormItem className="mb-0">
                                    <FormControl>
                                      <Input {...field} placeholder="Item description" className="h-8" />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </td>
                            <td className="p-2 text-right">
                              <FormField
                                control={form.control}
                                name={`lines.${index}.qty`}
                                render={({ field }) => (
                                  <FormItem className="mb-0">
                                    <FormControl>
                                      <Input type="number" min={0} className="h-8 text-right" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </td>
                            <td className="p-2 text-right">
                              <FormField
                                control={form.control}
                                name={`lines.${index}.unit_price`}
                                rules={{ required: 'Required', min: { value: 0, message: 'Min 0' } }}
                                render={({ field }) => (
                                  <FormItem className="mb-0">
                                    <FormControl>
                                      <Input type="number" min={0} className="h-8 text-right" {...field} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </td>
                            <td className="p-2">
                              <Button type="button" variant="ghost" size="sm" onClick={() => removeLine(index)} disabled={lines.length <= 1}>Remove</Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button type="submit">Create invoice</Button>
                  <Button type="button" variant="outline" asChild>
                    <Link href="/power/invoices">Cancel</Link>
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
        </Container>
      </div>
    </RequirePermission>
  );
}
