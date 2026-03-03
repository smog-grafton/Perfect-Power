'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Plus, Settings2, UserPlus } from 'lucide-react';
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
import {
  createCustomer,
  deleteCustomer,
  getCustomers,
  updateCustomer,
  type Customer,
} from '@/power/lib/power-api';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { CustomerFormDialog } from './customer-form-dialog';

export default function PowerCustomersPage() {
  const [items, setItems] = useState<Customer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await getCustomers({ search: globalFilter || undefined, per_page: 200 });
      setItems(res.data ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customers');
    }
  }, [globalFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (payload: Omit<Customer, 'id' | 'customer_no'>) => {
    await createCustomer(payload);
    setFormOpen(false);
    load();
  };

  const handleUpdate = async (id: number, payload: Partial<Customer>) => {
    await updateCustomer(id, payload);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this customer?')) {
      await deleteCustomer(id);
      load();
    }
  };

  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
      {
        id: 'customer_no',
        accessorFn: (row) => row.customer_no,
        header: ({ column }) => (
          <DataGridColumnHeader title="No." column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.customer_no}</span>
        ),
        enableSorting: true,
        size: 120,
      },
      {
        id: 'name',
        accessorFn: (row) => row.name,
        header: ({ column }) => (
          <DataGridColumnHeader title="Name" column={column} />
        ),
        cell: ({ row }) => row.original.name,
        enableSorting: true,
        size: 200,
      },
      {
        id: 'phone1',
        accessorFn: (row) => `${row.phone1 ?? ''} ${row.phone2 ?? ''}`.trim(),
        header: ({ column }) => (
          <DataGridColumnHeader title="Phone" column={column} />
        ),
        cell: ({ row }) =>
          [row.original.phone1, row.original.phone2].filter(Boolean).join(' / ') || '—',
        enableSorting: true,
        size: 160,
      },
      {
        id: 'client_type',
        accessorFn: (row) => row.client_type,
        header: ({ column }) => (
          <DataGridColumnHeader title="Type" column={column} />
        ),
        cell: ({ row }) => (row.original.client_type ?? '—'),
        enableSorting: true,
        size: 100,
      },
      {
        id: 'actions',
        header: () => '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              mode="link"
              underlined="dashed"
              onClick={() => setEditing(row.original)}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              mode="link"
              underlined="dashed"
              className="text-destructive"
              onClick={() => handleDelete(row.original.id)}
            >
              Delete
            </Button>
          </div>
        ),
        size: 160,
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
        <Input
          placeholder="Search customers..."
          value={globalFilter}
          onChange={(e) => { setGlobalFilter(e.target.value); }}
          className="max-w-[220px] h-9"
        />
        <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="size-4 me-1.5" />
          Add customer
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
    <RequirePermission permissions={['manage_customers', 'customers.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Customers</h1>
              <p className="text-sm text-muted-foreground">
                Manage customer records for quotations and invoices.
              </p>
            </div>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <UserPlus className="size-4 me-1.5" />
              New customer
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
            emptyMessage="No customers yet. Add one to get started."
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
                <CardTitle>All customers</CardTitle>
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

        <CustomerFormDialog
          open={formOpen || !!editing}
          onOpenChange={(open) => { if (!open) { setFormOpen(false); setEditing(null); } }}
          customer={editing}
          onSubmit={editing ? (payload) => handleUpdate(editing.id, payload) : handleCreate}
        />
      </div>
    </RequirePermission>
  );
}
