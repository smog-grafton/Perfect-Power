'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getReceipt } from '@/power/lib/power-api';
import type { Receipt } from '@/power/lib/power-api';

function formatUGX(value: number) {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export default function ReceiptPrintPage() {
  const params = useParams();
  const id = Number(params?.id);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    getReceipt(id)
      .then(setReceipt)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load receipt'));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePrint = () => {
    window.print();
  };

  if (error) {
    return (
      <div className="p-6 text-destructive">
        {error}
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="p-6 text-muted-foreground">
        Loading…
      </div>
    );
  }

  const company = (receipt.company_snapshot || {}) as Record<string, string>;
  const customer = (receipt.customer_snapshot || {}) as Record<string, string>;
  const items = receipt.items ?? [];

  return (
    <>
      <div className="no-print p-4 flex justify-center">
        <Button onClick={handlePrint}>
          Print receipt
        </Button>
      </div>

      {/* Thermal receipt: 80mm width, print-only styling */}
      <div
        className="receipt-content mx-auto bg-white text-black p-2"
        style={{
          width: '72mm',
          maxWidth: '76mm',
          fontFamily: 'Arial, sans-serif',
          fontSize: '10px',
          lineHeight: 1.3,
        }}
      >
        <style>{`
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .no-print { display: none !important; }
            .receipt-content { box-shadow: none !important; }
          }
          @page { size: 80mm auto; margin: 4mm; }
        `}</style>

        {company.logo_path ? (
          <div className="text-center mb-1">
            {/* Logo from URL if available; otherwise skip for thermal */}
          </div>
        ) : null}
        <div className="text-center font-bold text-[11px] mb-1">
          {company.brand_name || company.legal_name || 'Perfect Power'}
        </div>
        <div className="text-center text-[9px] text-gray-600 mb-1">
          {company.phone_primary ? `Tel: ${company.phone_primary}` : ''}
          {company.whatsapp ? ` | WA: ${company.whatsapp}` : ''}
          {company.email ? <br /> : ''}
          {company.email || ''}
        </div>
        <div className="border-b border-dashed border-gray-500 my-2" />

        <div className="text-[9px] mb-1">
          Receipt: <strong>{receipt.receipt_no}</strong>
        </div>
        <div className="text-[9px] mb-1">
          Date: {receipt.issued_at ? new Date(receipt.issued_at).toLocaleString() : '—'}
        </div>
        <div className="text-[9px] mb-1">
          Customer: {customer.name || '—'}
        </div>
        <div className="border-b border-dashed border-gray-500 my-2" />

        <table style={{ width: '100%', fontSize: '10px', borderCollapse: 'collapse' }}>
          <tbody>
            {items.map((item, i) => (
              <tr key={i}>
                <td style={{ padding: '2px 0', verticalAlign: 'top' }}>
                  {item.item_description}
                </td>
                <td style={{ padding: '2px 0', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  {item.qty != null
                    ? `${Number(item.qty)} x ${formatUGX(item.unit_price)} = `
                    : ''}
                  {formatUGX(item.line_total ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-b border-dashed border-gray-500 my-2" />
        <div className="text-right font-bold">
          Paid: {formatUGX(receipt.paid_amount)} UGX
        </div>
        {receipt.payment?.method ? (
          <div className="text-[9px] text-right">Method: {receipt.payment.method}</div>
        ) : null}
        {receipt.payment?.reference ? (
          <div className="text-[9px] text-right">Ref: {receipt.payment.reference}</div>
        ) : null}

        <div className="text-center font-bold mt-4">Thank you</div>
      </div>
    </>
  );
}
