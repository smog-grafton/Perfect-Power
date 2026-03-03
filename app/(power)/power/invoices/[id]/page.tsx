'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FileText, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetBody,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RequirePermission } from '@/power/guards/RequirePermission';
import { getLaravelApiUrl } from '@/lib/laravel-api';
import { getInvoice, recordPayment, issueInvoice, type Invoice, type RecordPaymentPayload } from '@/power/lib/power-api';

const TOKEN_KEY = 'caresync_token';

function formatUGX(value: number) {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

function statusVariant(status: string): 'secondary' | 'warning' | 'success' | 'destructive' {
  if (status === 'paid') return 'success';
  if (status === 'issued' || status === 'partially_paid') return 'warning';
  return 'secondary';
}

type InvoiceDetail = Invoice & {
  items?: { item_description: string; qty?: number; unit_price: number; line_total?: number }[];
  payments?: { id: number; amount: number; method: string; paid_at: string; reference?: string | null }[];
};

const PAYMENT_METHODS: { value: RecordPaymentPayload['method']; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'mobile_money', label: 'Mobile money' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'card', label: 'Card' },
  { value: 'other', label: 'Other' },
];

export default function InvoiceDetailPage() {
  const params = useParams();
  const id = Number(params?.id);
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ amount: '', method: 'cash' as RecordPaymentPayload['method'], reference: '', paid_at: new Date().toISOString().slice(0, 16) });

  const load = useCallback(() => {
    if (!id) return;
    getInvoice(id)
      .then((data) => setInvoice(data as InvoiceDetail))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load invoice'));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDownloadPdf = async () => {
    if (!id) return;
    setPdfLoading(true);
    try {
      const baseUrl = getLaravelApiUrl();
      const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
      const res = await fetch(`${baseUrl}/invoices/${id}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to load PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoice?.invoice_no ?? id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  if (error && !invoice) {
    return (
      <RequirePermission permissions={['manage_invoices', 'invoices.manage']}>
        <Container>
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
          <Button variant="outline" asChild className="mt-4">
            <Link href="/power/invoices">Back to list</Link>
          </Button>
        </Container>
      </RequirePermission>
    );
  }

  if (!invoice) {
    return (
      <RequirePermission permissions={['manage_invoices', 'invoices.manage']}>
        <Container>
          <p className="text-muted-foreground">Loading…</p>
        </Container>
      </RequirePermission>
    );
  }

  const items = invoice.items ?? [];
  const payments = invoice.payments ?? [];
  const grandTotal = Number(invoice.grand_total) || 0;
  const paidTotal = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const outstanding = grandTotal - paidTotal;
  const canRecordPayment = (invoice.status === 'issued' || invoice.status === 'partially_paid') && outstanding > 0;
  const isDraft = invoice.status === 'draft';

  const handleIssue = async () => {
    if (!id) return;
    setIssuing(true);
    try {
      await issueInvoice(id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue invoice');
    } finally {
      setIssuing(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!id || !paymentForm.amount || Number(paymentForm.amount) <= 0) return;
    const amount = Math.round(Number(paymentForm.amount));
    if (amount > outstanding) return;
    setPaymentSubmitting(true);
    try {
      await recordPayment({
        invoice_id: id,
        amount,
        method: paymentForm.method,
        reference: paymentForm.reference || undefined,
        paid_at: paymentForm.paid_at || new Date().toISOString(),
      });
      setPaymentSheetOpen(false);
      setPaymentForm({ amount: '', method: 'cash', reference: '', paid_at: new Date().toISOString().slice(0, 16) });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record payment');
    } finally {
      setPaymentSubmitting(false);
    }
  };

  return (
    <RequirePermission permissions={['manage_invoices', 'invoices.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Invoice {invoice.invoice_no}</h1>
              <p className="text-sm text-muted-foreground">
                {invoice.customer?.name ?? `Customer #${invoice.customer_id}`} · {formatUGX(invoice.grand_total ?? 0)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/power/invoices">Back to list</Link>
              </Button>
              {isDraft && (
                <Button size="sm" variant="secondary" onClick={handleIssue} disabled={issuing}>
                  {issuing ? 'Issuing…' : 'Issue invoice'}
                </Button>
              )}
              {canRecordPayment && (
                <Button size="sm" variant="secondary" onClick={() => setPaymentSheetOpen(true)}>
                  <Plus className="size-4 me-1.5" />
                  Record payment
                </Button>
              )}
              <Button size="sm" onClick={handleDownloadPdf} disabled={pdfLoading}>
                <FileText className="size-4 me-1.5" />
                {pdfLoading ? 'Downloading…' : 'Download PDF'}
              </Button>
            </div>
          </div>
        </Container>

        <Container>
          <Card className="w-full max-w-4xl">
            <CardHeader className="border-b border-border">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <CardTitle>Details</CardTitle>
                <Badge variant={statusVariant(invoice.status)} appearance="light" size="sm">
                  {invoice.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground font-medium">Invoice number</dt>
                  <dd className="font-medium">{invoice.invoice_no}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Customer</dt>
                  <dd>{invoice.customer?.name ?? `#${invoice.customer_id}`}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Due date</dt>
                  <dd>{invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : '—'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground font-medium">Grand total</dt>
                  <dd className="font-medium">{formatUGX(invoice.grand_total ?? 0)}</dd>
                </div>
                {payments.length > 0 && (
                  <>
                    <div>
                      <dt className="text-muted-foreground font-medium">Paid</dt>
                      <dd className="font-medium text-green-600 dark:text-green-400">{formatUGX(paidTotal)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground font-medium">Outstanding</dt>
                      <dd className="font-medium">{formatUGX(outstanding)}</dd>
                    </div>
                  </>
                )}
              </dl>

              {payments.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-sm font-medium mb-2">Payments</h3>
                  <div className="overflow-x-auto border rounded-md">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="text-left p-2 font-medium">Date</th>
                          <th className="text-right p-2 font-medium w-28">Amount</th>
                          <th className="text-left p-2 font-medium">Method</th>
                          <th className="text-left p-2 font-medium">Reference</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((p) => (
                          <tr key={p.id} className="border-b border-border/50">
                            <td className="p-2">{p.paid_at ? new Date(p.paid_at).toLocaleString() : '—'}</td>
                            <td className="p-2 text-right">{formatUGX(Number(p.amount))}</td>
                            <td className="p-2">{p.method ?? '—'}</td>
                            <td className="p-2">{p.reference ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {items.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-sm font-medium mb-2">Line items</h3>
                  <div className="overflow-x-auto border rounded-md">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="text-left p-2 font-medium">Description</th>
                          <th className="text-right p-2 font-medium w-20">Qty</th>
                          <th className="text-right p-2 font-medium w-28">Unit price</th>
                          <th className="text-right p-2 font-medium w-28">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, i) => (
                          <tr key={i} className="border-b border-border/50">
                            <td className="p-2">{item.item_description}</td>
                            <td className="p-2 text-right">{item.qty ?? '—'}</td>
                            <td className="p-2 text-right">{formatUGX(item.unit_price ?? 0)}</td>
                            <td className="p-2 text-right">{formatUGX(item.line_total ?? 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </Container>

        <Sheet open={paymentSheetOpen} onOpenChange={setPaymentSheetOpen}>
          <SheetContent side="right" className="flex flex-col w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Record payment</SheetTitle>
            </SheetHeader>
            <SheetBody className="flex-1 min-h-0 overflow-y-auto">
              <div className="space-y-4 pt-4">
                <div>
                  <Label>Amount (UGX)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={outstanding}
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder={String(outstanding)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">Outstanding: {formatUGX(outstanding)}</p>
                </div>
                <div>
                  <Label>Method</Label>
                  <Select
                    value={paymentForm.method}
                    onValueChange={(v) => setPaymentForm((f) => ({ ...f, method: v as RecordPaymentPayload['method'] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Reference (optional)</Label>
                  <Input
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm((f) => ({ ...f, reference: e.target.value }))}
                    placeholder="Transaction ref"
                  />
                </div>
                <div>
                  <Label>Date & time</Label>
                  <Input
                    type="datetime-local"
                    value={paymentForm.paid_at}
                    onChange={(e) => setPaymentForm((f) => ({ ...f, paid_at: e.target.value }))}
                  />
                </div>
              </div>
            </SheetBody>
            <SheetFooter>
              <Button variant="outline" onClick={() => setPaymentSheetOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleRecordPayment}
                disabled={paymentSubmitting || !paymentForm.amount || Number(paymentForm.amount) <= 0 || Number(paymentForm.amount) > outstanding}
              >
                {paymentSubmitting ? 'Recording…' : 'Record payment'}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </RequirePermission>
  );
}
