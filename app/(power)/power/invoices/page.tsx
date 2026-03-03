'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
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
import { FileSpreadsheet, Plus, Settings2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import { getInvoices, Invoice } from '@/power/lib/power-api';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

function formatUGX(value: number) {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

function statusVariant(status: string): 'secondary' | 'warning' | 'success' | 'destructive' {
  if (status === 'paid') return 'success';
  if (status === 'issued' || status === 'sent') return 'warning';
  return 'secondary';
}

export default function PowerInvoicesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  useEffect(() => {
    const view = searchParams.get('view');
    if (view) {
      const id = parseInt(view, 10);
      if (!Number.isNaN(id) && id > 0) {
        router.replace(`/power/invoices/${id}`);
        return;
      }
    }
  }, [searchParams, router]);

  useEffect(() => {
    getInvoices({ per_page: 100 })
      .then((res) => setItems(res.data ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load invoices'));
  }, []);

  const columns = useMemo<ColumnDef<Invoice>[]>(
    () => [
      {
        id: 'invoice_no',
        accessorFn: (row) => row.invoice_no,
        header: ({ column }) => (
          <DataGridColumnHeader title="Invoice No" column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.invoice_no}</span>
        ),
        enableSorting: true,
        size: 160,
      },
      {
        id: 'customer',
        accessorFn: (row) => row.customer?.name ?? row.customer_id,
        header: ({ column }) => (
          <DataGridColumnHeader title="Customer" column={column} />
        ),
        cell: ({ row }) => row.original.customer?.name ?? '—',
        enableSorting: true,
        size: 200,
      },
      {
        id: 'status',
        accessorFn: (row) => row.status,
        header: ({ column }) => (
          <DataGridColumnHeader title="Status" column={column} />
        ),
        cell: ({ row }) => (
          <Badge variant={statusVariant(row.original.status)} appearance="light" size="sm">
            {row.original.status}
          </Badge>
        ),
        enableSorting: true,
        size: 120,
      },
      {
        id: 'grand_total',
        accessorFn: (row) => row.grand_total,
        header: ({ column }) => (
          <DataGridColumnHeader title="Grand Total" column={column} />
        ),
        cell: ({ row }) => formatUGX(row.original.grand_total ?? 0),
        enableSorting: true,
        size: 140,
      },
      {
        id: 'due_date',
        accessorFn: (row) => row.due_date,
        header: ({ column }) => (
          <DataGridColumnHeader title="Due Date" column={column} />
        ),
        cell: ({ row }) =>
          row.original.due_date
            ? new Date(row.original.due_date).toLocaleDateString()
            : '—',
        enableSorting: true,
        size: 120,
      },
      {
        id: 'actions',
        header: () => '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" mode="link" underlined="dashed" asChild>
              <Link href={`/power/invoices/${row.original.id}`}>View</Link>
            </Button>
          </div>
        ),
        size: 100,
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
        <Button variant="outline" size="sm" asChild>
          <Link href="/power/invoices/new">
            <Plus className="size-4 me-1.5" />
            Create invoice
          </Link>
        </Button>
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
    <RequirePermission permissions={['manage_invoices', 'invoices.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Invoices</h1>
              <p className="text-sm text-muted-foreground">
                Manage invoices. Create from scratch or convert from a quotation.
              </p>
            </div>
            <Button asChild>
              <Link href="/power/invoices/new">
                <FileSpreadsheet className="size-4 me-1.5" />
                New invoice
              </Link>
            </Button>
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
            emptyMessage="No invoices yet. Create one or convert a quotation."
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
                <CardTitle>All invoices</CardTitle>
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
