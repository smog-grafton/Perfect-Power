'use client';

import { useMemo, useState, useEffect } from 'react';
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
import { Settings2 } from 'lucide-react';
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
import { RequirePermission } from '@/power/guards/RequirePermission';
import { getPayments, Payment } from '@/power/lib/power-api';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

function formatUGX(value: number) {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export default function PowerPaymentsPage() {
  const [items, setItems] = useState<Payment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([{ id: 'paid_at', desc: true }]);

  useEffect(() => {
    getPayments({})
      .then((res) => setItems(res.data ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load payments'));
  }, []);

  const columns = useMemo<ColumnDef<Payment>[]>(
    () => [
      {
        id: 'id',
        accessorFn: (row) => row.id,
        header: ({ column }) => (
          <DataGridColumnHeader title="ID" column={column} />
        ),
        cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        enableSorting: true,
        size: 80,
      },
      {
        id: 'customer',
        accessorFn: (row) => row.customer?.name,
        header: ({ column }) => (
          <DataGridColumnHeader title="Customer" column={column} />
        ),
        cell: ({ row }) => row.original.customer?.name ?? '—',
        enableSorting: true,
        size: 200,
      },
      {
        id: 'amount',
        accessorFn: (row) => row.amount,
        header: ({ column }) => (
          <DataGridColumnHeader title="Amount" column={column} />
        ),
        cell: ({ row }) => formatUGX(row.original.amount ?? 0),
        enableSorting: true,
        size: 140,
      },
      {
        id: 'paid_at',
        accessorFn: (row) => row.paid_at,
        header: ({ column }) => (
          <DataGridColumnHeader title="Date" column={column} />
        ),
        cell: ({ row }) =>
          row.original.paid_at
            ? new Date(row.original.paid_at).toLocaleString()
            : '—',
        enableSorting: true,
        size: 180,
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
    <RequirePermission permissions={['record_payments', 'payments.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Payments</h1>
              <p className="text-sm text-muted-foreground">
                Recorded payments against invoices.
              </p>
            </div>
          </div>
        </Container>

        <Container>
          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive mb-5">
              {error}
            </div>
          ) : null}

          <DataGrid
            table={table}
            recordCount={items.length}
            emptyMessage="No payments recorded yet."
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
                <CardTitle>All payments</CardTitle>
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
