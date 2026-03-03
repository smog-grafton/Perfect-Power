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
import { Input } from '@/components/ui/input';
import { RequirePermission } from '@/power/guards/RequirePermission';
import {
  createProduct,
  deleteProduct,
  getProducts,
  getStock,
  updateProduct,
  type Product,
  type ProductStock,
} from '@/power/lib/power-api';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Package, Plus, Settings2 } from 'lucide-react';
import { ProductFormDialog } from './product-form-dialog';

export default function PowerProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [stock, setStock] = useState<ProductStock[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const load = useCallback(async () => {
    try {
      const [prodsRes, stockRes] = await Promise.all([
        getProducts({
          search: search || undefined,
          type: typeFilter || undefined,
          per_page: 100,
        }),
        getStock().catch(() => []),
      ]);
      setItems(prodsRes.data ?? []);
      setStock(Array.isArray(stockRes) ? stockRes : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, [search, typeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const getStockQty = (productId: number) =>
    stock.find((s) => (s.product_id ?? s.product?.id) === productId)?.stock_qty ?? null;

  const handleCreate = async (payload: Omit<Product, 'id'> | Partial<Product>) => {
    await createProduct(payload as Omit<Product, 'id'>);
    setFormOpen(false);
    load();
  };

  const handleUpdate = async (id: number, payload: Partial<Product>) => {
    await updateProduct(id, payload);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this product?')) {
      await deleteProduct(id);
      load();
    }
  };

  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        id: 'name',
        accessorFn: (row) => row.name,
        header: ({ column }) => (
          <DataGridColumnHeader title="Name" column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.name}</span>
        ),
        enableSorting: true,
        size: 220,
      },
      {
        id: 'sku',
        accessorFn: (row) => row.sku,
        header: ({ column }) => (
          <DataGridColumnHeader title="SKU" column={column} />
        ),
        cell: ({ row }) => row.original.sku ?? '—',
        enableSorting: true,
        size: 120,
      },
      {
        id: 'type',
        accessorFn: (row) => row.type,
        header: ({ column }) => (
          <DataGridColumnHeader title="Type" column={column} />
        ),
        cell: ({ row }) => (
          <Badge variant="secondary" appearance="light" size="sm">
            {row.original.type}
          </Badge>
        ),
        enableSorting: true,
        size: 100,
      },
      {
        id: 'unit_price',
        accessorFn: (row) => row.unit_price,
        header: ({ column }) => (
          <DataGridColumnHeader title="Unit price" column={column} />
        ),
        cell: ({ row }) =>
          (row.original.unit_price ?? 0).toLocaleString(),
        enableSorting: true,
        size: 120,
      },
      {
        id: 'stock',
        header: () => 'Stock',
        enableSorting: false,
        cell: ({ row }) => {
          const p = row.original;
          if (!p.track_stock) return <span className="text-muted-foreground">N/A</span>;
          const qty = getStockQty(p.id);
          return qty != null ? String(qty) : '—';
        },
        size: 80,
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
    [stock],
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
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-[200px] h-9"
        />
        <Select value={typeFilter || 'all'} onValueChange={(v) => setTypeFilter(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-[140px] h-9">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="product">Product</SelectItem>
            <SelectItem value="service">Service</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="size-4 me-1.5" />
          Add product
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
    <RequirePermission permissions={['manage_products', 'products.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Products</h1>
              <p className="text-sm text-muted-foreground">
                Catalog and inventory. Add products and services for quotations and invoices.
              </p>
            </div>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Package className="size-4 me-1.5" />
              New product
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
            emptyMessage="No products yet. Add one to get started."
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
                <CardTitle>All products</CardTitle>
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

        <ProductFormDialog
          open={formOpen || !!editing}
          onOpenChange={(open) => { if (!open) { setFormOpen(false); setEditing(null); } }}
          product={editing}
          onSubmit={editing ? (payload) => handleUpdate(editing.id, payload) : handleCreate}
        />
      </div>
    </RequirePermission>
  );
}
