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
import { FolderKanban, Plus, Settings2 } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataGrid, useDataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { RequirePermission } from '@/power/guards/RequirePermission';
import {
  createProject,
  deleteProject,
  getCustomers,
  getProjects,
  updateProject,
  type Customer,
  type Project,
} from '@/power/lib/power-api';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { ProjectFormDialog } from './project-form-dialog';

export default function PowerProjectsPage() {
  const [items, setItems] = useState<Project[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerFilter, setCustomerFilter] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const load = useCallback(async () => {
    try {
      const [projRes, custRes] = await Promise.all([
        getProjects({
          customer_id: customerFilter ? parseInt(customerFilter, 10) : undefined,
          per_page: 100,
        }),
        getCustomers({ per_page: 200 }),
      ]);
      setItems(projRes.data ?? []);
      setCustomers(custRes.data ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, [customerFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (payload: Omit<Project, 'id'> & { customer_id: number; title: string }) => {
    await createProject(payload);
    setFormOpen(false);
    load();
  };

  const handleUpdate = async (id: number, payload: Partial<Project>) => {
    await updateProject(id, payload);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this project?')) {
      await deleteProject(id);
      load();
    }
  };

  const columns = useMemo<ColumnDef<Project>[]>(
    () => [
      {
        id: 'title',
        accessorFn: (row) => row.title,
        header: ({ column }) => (
          <DataGridColumnHeader title="Title" column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.title}</span>
        ),
        enableSorting: true,
        size: 220,
      },
      {
        id: 'customer',
        accessorFn: (row) => row.customer?.name ?? row.customer_id,
        header: ({ column }) => (
          <DataGridColumnHeader title="Customer" column={column} />
        ),
        cell: ({ row }) => row.original.customer?.name ?? '—',
        enableSorting: true,
        size: 180,
      },
      {
        id: 'status',
        accessorFn: (row) => row.status ?? 'active',
        header: ({ column }) => (
          <DataGridColumnHeader title="Status" column={column} />
        ),
        cell: ({ row }) => {
          const status = row.original.status ?? 'active';
          return (
            <Badge
              variant={status === 'active' ? 'success' : 'secondary'}
              appearance="light"
              size="sm"
            >
              {status}
            </Badge>
          );
        },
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
        <Select value={customerFilter || 'all'} onValueChange={(v) => setCustomerFilter(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-[200px] h-9">
            <SelectValue placeholder="All customers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All customers</SelectItem>
            {customers.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="size-4 me-1.5" />
          Add project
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
    <RequirePermission permissions={['manage_projects', 'projects.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Projects</h1>
              <p className="text-sm text-muted-foreground">
                Link projects to customers for quotations and delivery.
              </p>
            </div>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <FolderKanban className="size-4 me-1.5" />
              New project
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
            emptyMessage="No projects yet. Add one to get started."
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
                <CardTitle>All projects</CardTitle>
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

        <ProjectFormDialog
          open={formOpen || !!editing}
          onOpenChange={(open) => { if (!open) { setFormOpen(false); setEditing(null); } }}
          project={editing}
          customers={customers}
          onSubmit={editing ? (payload) => handleUpdate(editing.id, payload) : handleCreate}
        />
      </div>
    </RequirePermission>
  );
}
