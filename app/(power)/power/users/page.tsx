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
import { Plus, Settings2, Pencil, Trash2 } from 'lucide-react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { RequirePermission } from '@/power/guards/RequirePermission';
import {
  getUsers,
  getRoles,
  createUser,
  updateUser,
  deleteUser,
  type PowerUser,
  type Role,
} from '@/power/lib/power-api';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

export default function PowerUsersPage() {
  const [items, setItems] = useState<PowerUser[]>([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 10, total: 0 });
  const [roles, setRoles] = useState<Role[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState<PowerUser | null>(null);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role_ids: [] as number[] });
  const [editForm, setEditForm] = useState<{ role_ids: number[]; is_active: boolean }>({ role_ids: [], is_active: true });

  const load = useCallback(async () => {
    try {
      const res = await getUsers({
        page: pagination.pageIndex + 1,
        per_page: pagination.pageSize,
        search: search || undefined,
      });
      setItems(res.data);
      setMeta(res.meta);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    }
  }, [pagination.pageIndex, pagination.pageSize, search]);

  const loadRoles = useCallback(async () => {
    try {
      const list = await getRoles();
      setRoles(list);
    } catch {
      setRoles([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const handleCreate = async () => {
    if (!addForm.name.trim() || !addForm.email.trim() || !addForm.password) {
      toast.error('Name, email and password are required');
      return;
    }
    setSubmitting(true);
    try {
      await createUser({
        name: addForm.name.trim(),
        email: addForm.email.trim(),
        password: addForm.password,
        role_ids: addForm.role_ids.length ? addForm.role_ids : undefined,
      });
      setAddOpen(false);
      setAddForm({ name: '', email: '', password: '', role_ids: [] });
      load();
      toast.success('User created');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (user: PowerUser) => {
    setEditOpen(user);
    setEditForm({
      role_ids: user.roles?.map((r) => r.id) ?? [],
      is_active: user.is_active ?? true,
    });
  };

  const handleUpdate = async () => {
    if (!editOpen) return;
    setSubmitting(true);
    try {
      await updateUser(editOpen.id, {
        role_ids: editForm.role_ids,
        is_active: editForm.is_active,
      });
      setEditOpen(null);
      load();
      toast.success('User updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (user: PowerUser) => {
    if (!confirm(`Delete user "${user.name}"? This cannot be undone.`)) return;
    try {
      await deleteUser(user.id);
      load();
      toast.success('User deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const toggleRole = (roleId: number, form: 'add' | 'edit') => {
    if (form === 'add') {
      setAddForm((f) => ({
        ...f,
        role_ids: f.role_ids.includes(roleId) ? f.role_ids.filter((id) => id !== roleId) : [...f.role_ids, roleId],
      }));
    } else {
      setEditForm((f) => ({
        ...f,
        role_ids: f.role_ids.includes(roleId) ? f.role_ids.filter((id) => id !== roleId) : [...f.role_ids, roleId],
      }));
    }
  };

  const columns = useMemo<ColumnDef<PowerUser>[]>(
    () => [
      {
        id: 'name',
        accessorFn: (row) => row.name,
        header: ({ column }) => <DataGridColumnHeader title="Name" column={column} />,
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
        enableSorting: true,
        size: 180,
      },
      {
        id: 'email',
        accessorFn: (row) => row.email,
        header: ({ column }) => <DataGridColumnHeader title="Email" column={column} />,
        cell: ({ row }) => row.original.email,
        enableSorting: true,
        size: 220,
      },
      {
        id: 'roles',
        accessorFn: (row) => row.roles?.map((r) => r.name).join(', ') ?? '',
        header: 'Roles',
        cell: ({ row }) => (
          <span className="text-muted-foreground text-sm">
            {row.original.roles?.length ? row.original.roles.map((r) => r.name).join(', ') : '—'}
          </span>
        ),
        size: 200,
      },
      {
        id: 'is_active',
        accessorFn: (row) => row.is_active,
        header: 'Active',
        cell: ({ row }) => (row.original.is_active ? 'Yes' : 'No'),
        size: 80,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => openEdit(row.original)}>
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete(row.original)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ),
        size: 100,
      },
    ],
    []
  );

  const table = useReactTable({
    columns,
    data: items,
    pageCount: meta.last_page,
    getRowId: (row) => String(row.id),
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    manualPagination: true,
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
          placeholder={'Search users...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs h-8"
        />
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="size-4 me-1.5" />
          Add user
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
    <RequirePermission permissions={['users.view', 'users.manage']}>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-5 pb-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold leading-none text-foreground">Users</h1>
              <p className="text-sm text-muted-foreground">Manage users and assign roles.</p>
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
            recordCount={meta.total}
            emptyMessage="No users found."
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
                <CardTitle>All users</CardTitle>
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

        <Sheet open={addOpen} onOpenChange={setAddOpen}>
          <SheetContent side="right" className="flex flex-col w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Add user</SheetTitle>
            </SheetHeader>
            <SheetBody className="flex-1 min-h-0 overflow-y-auto">
              <div className="space-y-4 pt-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={addForm.name}
                    onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Full name"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={addForm.email}
                    onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="user@example.com"
                  />
                </div>
                <div>
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={addForm.password}
                    onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••"
                  />
                </div>
                <div>
                  <Label className="mb-2 block">Roles</Label>
                  <div className="space-y-2">
                    {roles.map((r) => (
                      <label key={r.id} className="flex items-center gap-2">
                        <Checkbox
                          checked={addForm.role_ids.includes(r.id)}
                          onCheckedChange={() => toggleRole(r.id, 'add')}
                        />
                        <span className="text-sm">{r.name}</span>
                      </label>
                    ))}
                    {roles.length === 0 && <p className="text-sm text-muted-foreground">No roles</p>}
                  </div>
                </div>
              </div>
            </SheetBody>
            <SheetFooter>
              <Button variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating…' : 'Create user'}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <Sheet open={!!editOpen} onOpenChange={(open) => !open && setEditOpen(null)}>
          <SheetContent side="right" className="flex flex-col w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Edit user · {editOpen?.name}</SheetTitle>
            </SheetHeader>
            <SheetBody className="flex-1 min-h-0 overflow-y-auto">
              <div className="space-y-4 pt-4">
                <div>
                  <Label className="mb-2 block">Roles</Label>
                  <div className="space-y-2">
                    {roles.map((r) => (
                      <label key={r.id} className="flex items-center gap-2">
                        <Checkbox
                          checked={editForm.role_ids.includes(r.id)}
                          onCheckedChange={() => toggleRole(r.id, 'edit')}
                        />
                        <span className="text-sm">{r.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="edit-active"
                    checked={editForm.is_active}
                    onCheckedChange={(v) => setEditForm((f) => ({ ...f, is_active: !!v }))}
                  />
                  <Label htmlFor="edit-active">Active</Label>
                </div>
              </div>
            </SheetBody>
            <SheetFooter>
              <Button variant="outline" onClick={() => setEditOpen(null)}>
                Cancel
              </Button>
              <Button onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving…' : 'Save'}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </RequirePermission>
  );
}
