'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { Printer, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardTitle,
  CardToolbar,
} from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { DataGrid, useDataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { Input } from '@/components/ui/input';
import { RequirePermission } from '@/power/guards/RequirePermission';
import { getReceipts, type Receipt } from '@/power/lib/power-api';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

function formatUGX(value: number) {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export default function PowerReceiptsPage() {
  const [items, setItems] = useState<Receipt[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([{ id: 'issued_at', desc: true }]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const load = useCallback(() => {
    getReceipts({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      per_page: 100,
    })
      .then((res) => setItems(res.data ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load receipts'));
  }, [dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = useMemo<ColumnDef<Receipt>[]>(
    () => [
      {
        id: 'receipt_no',
        accessorFn: (row) => row.receipt_no,
        header: ({ column }) => (
          <DataGridColumnHeader title="Receipt No" column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.receipt_no}</span>
        ),
        enableSorting: true,
        size: 140,
      },
      {
        id: 'customer',
        accessorFn: (row) => row.customer?.name ?? row.customer_snapshot?.name,
        header: ({ column }) => (
          <DataGridColumnHeader title="Customer" column={column} />
        ),
        cell: ({ row }) =>
          row.original.customer?.name ??
          (row.original.customer_snapshot as { name?: string } | undefined)?.name ??
          '—',
        enableSorting: true,
        size: 200,
      },
      {
        id: 'paid_amount',
        accessorFn: (row) => row.paid_amount,
        header: ({ column }) => (
          <DataGridColumnHeader title="Amount" column={column} />
        ),
        cell: ({ row }) => formatUGX(row.original.paid_amount ?? 0),
        enableSorting: true,
        size: 140,
      },
      {
        id: 'issued_at',
        accessorFn: (row) => row.issued_at,
        header: ({ column }) => (
          <DataGridColumnHeader title="Date" column={column} />
        ),
        cell: ({ row }) =>
          row.original.issued_at
            ? new Date(row.original.issued_at).toLocaleString()
            : '—',
        enableSorting: true,
        size: 180,
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/power/receipts/${row.original.id}/print`} target="_blank" rel="noopener noreferrer">
                <Printer className="size-4 me-1" />
                Print
              </Link>
            </Button>
          </div>
        ),
        size: 120,
      },
    ],
    [],
  );

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(items.length / pagination.pageSize),
    getRowId: (row) => String(row.id),
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const ToolbarContent = () => {
    const { table } = useDataGrid();
    return (
      <CardToolbar>
        <DataGridColumnVisibility
          table={table}
          trigger={
            <Button variant="outline" size="sm">
              <Settings2 className="size-4 me-1.5" />
              Columns
            </Button>
          }
        />
      </CardToolbar>
    );
  };

  return (
    <RequirePermission permissions={['receipts.view']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Receipts</h1>
              <p className="text-sm text-muted-foreground">
                View and print payment receipts.
              </p>
            </div>
          </div>
        </Container>

        <Container>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Input
              type="date"
              placeholder="From"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-40"
            />
            <Input
              type="date"
              placeholder="To"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-40"
            />
            <Button variant="outline" size="sm" onClick={load}>
              Apply
            </Button>
          </div>
          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive mb-5">
              {error}
            </div>
          ) : null}
        </Container>

        <Container>
          <DataGrid
            table={table}
            recordCount={items.length}
            emptyMessage="No receipts found."
            tableLayout={{
              cellBorder: true,
              headerBackground: true,
              headerBorder: true,
              rowBorder: true,
              columnsVisibility: true,
            }}
          >
            <Card>
              <CardHeader>
                <CardTitle>All receipts</CardTitle>
                <ToolbarContent />
              </CardHeader>
              <CardTable>
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>
              <CardFooter>
                <DataGridPagination />
              </CardFooter>
            </Card>
          </DataGrid>
        </Container>
      </div>
    </RequirePermission>
  );
}
