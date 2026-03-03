'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { getInvoices, getPayments, getQuotations, getStock, Invoice, Payment, ProductStock, Quotation } from '@/power/lib/power-api';
import { RequirePermission } from '@/power/guards/RequirePermission';
import { quickActions } from '@/power/config/navigation';

function formatUGX(value: number) {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function PowerDashboardPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stock, setStock] = useState<ProductStock[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [q, i, p, s] = await Promise.all([
          getQuotations({ per_page: 100 }),
          getInvoices({ per_page: 100 }),
          getPayments({}),
          getStock(),
        ]);
        setQuotations(q.data ?? []);
        setInvoices(i.data ?? []);
        setPayments(p.data ?? []);
        setStock(Array.isArray(s) ? s : []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
      }
    };

    load();
  }, []);

  const paymentTotal = useMemo(
    () => payments.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [payments]
  );

  const outstandingInvoices = useMemo(
    () => invoices.filter((item) => item.status !== 'paid').slice(0, 5),
    [invoices]
  );

  const lowStock = useMemo(
    () => stock.filter((item) => Number(item.stock_qty) <= 5).slice(0, 5),
    [stock]
  );

  const activities = useMemo(() => {
    const quotationActivities = quotations.slice(0, 4).map((item) => ({
      id: `q-${item.id}`,
      label: `Quotation ${item.quotation_no} created`,
      meta: item.customer?.name || 'Customer',
    }));

    const invoiceActivities = invoices.slice(0, 4).map((item) => ({
      id: `i-${item.id}`,
      label: `Invoice ${item.invoice_no} is ${item.status}`,
      meta: item.customer?.name || 'Customer',
    }));

    return [...quotationActivities, ...invoiceActivities].slice(0, 6);
  }, [invoices, quotations]);

  return (
    <RequirePermission permissions={['view_dashboard']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        {/* Toolbar – Metronic style */}
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col justify-center gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Dashboard</h1>
              <p className="text-sm text-muted-foreground">Sales, quotations, invoices and activity overview</p>
            </div>
            <div className="flex items-center gap-2.5">
              {quickActions.slice(0, 3).map((action) => (
                <Button key={action.href} variant="outline" size="sm" asChild>
                  <Link href={action.href}>
                    <action.icon className="size-4 me-1.5" />
                    {action.label}
                  </Link>
                </Button>
              ))}
            </div>
          </div>
        </Container>

        <Container>
          {error ? (
            <Card className="border-destructive/30 mb-5">
              <CardContent className="py-4 text-sm text-destructive">{error}</CardContent>
            </Card>
          ) : null}

          {/* Widget grid – same pattern as store-admin dashboard */}
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total quotations</CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-semibold">{quotations.length}</span>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total invoices</CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-semibold">{invoices.length}</span>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total payments</CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-semibold">{payments.length}</span>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 mt-5 lg:mt-7.5">
            <Card className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Outstanding invoices</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {outstandingInvoices.length === 0 ? (
                  <p className="text-muted-foreground">No outstanding invoices.</p>
                ) : (
                  outstandingInvoices.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="font-medium text-foreground">{item.invoice_no}</p>
                        <p className="text-xs text-muted-foreground">{item.customer?.name || 'Customer'}</p>
                      </div>
                      <p className="font-medium">{formatUGX(item.grand_total)}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Amount paid</CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-semibold">{formatUGX(paymentTotal)}</span>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 mt-5 lg:mt-7.5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Low stock products</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {lowStock.length === 0 ? (
                  <p className="text-muted-foreground">All tracked items are above threshold.</p>
                ) : (
                  lowStock.map((item, index) => (
                    <div key={`${item.product?.id ?? index}`} className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="font-medium text-foreground">{item.product?.name || 'Unnamed product'}</p>
                        <p className="text-xs text-muted-foreground">{item.product?.sku || 'No SKU'}</p>
                      </div>
                      <p className="font-medium">{Number(item.stock_qty)}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Recent activities</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {activities.length === 0 ? (
                  <p className="text-muted-foreground">No recent activity.</p>
                ) : (
                  activities.map((activity) => (
                    <div key={activity.id} className="rounded-lg border border-border p-3">
                      <p className="font-medium text-foreground">{activity.label}</p>
                      <p className="text-xs text-muted-foreground">{activity.meta}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </Container>
      </div>
    </RequirePermission>
  );
}
