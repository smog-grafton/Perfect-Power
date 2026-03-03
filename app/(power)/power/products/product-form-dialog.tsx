'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@/components/ui/sheet';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { Product } from '@/power/lib/power-api';

const FORM_ID = 'product-form';

type FormValues = {
  type: string;
  name: string;
  sku: string;
  description: string;
  unit_name: string;
  unit_price: number;
  cost_price: number;
  tax_rate: number;
  track_stock: boolean;
  is_active: boolean;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onSubmit: (payload: Omit<Product, 'id'> | Partial<Product>) => Promise<void>;
};

export function ProductFormDialog({ open, onOpenChange, product, onSubmit }: Props) {
  const form = useForm<FormValues>({
    defaultValues: {
      type: 'product',
      name: '',
      sku: '',
      description: '',
      unit_name: '',
      unit_price: 0,
      cost_price: 0,
      tax_rate: 0,
      track_stock: false,
      is_active: true,
    },
  });

  useEffect(() => {
    if (product) {
      form.reset({
        type: product.type,
        name: product.name,
        sku: product.sku ?? '',
        description: (product as Product & { description?: string }).description ?? '',
        unit_name: product.unit_name ?? '',
        unit_price: product.unit_price ?? 0,
        cost_price: product.cost_price ?? 0,
        tax_rate: product.tax_rate ?? 0,
        track_stock: product.track_stock ?? false,
        is_active: product.is_active ?? true,
      });
    } else {
      form.reset({
        type: 'product',
        name: '',
        sku: '',
        description: '',
        unit_name: '',
        unit_price: 0,
        cost_price: 0,
        tax_rate: 0,
        track_stock: false,
        is_active: true,
      });
    }
  }, [product, open, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const payload = {
      type: values.type as 'product' | 'service',
      name: values.name,
      // Leave SKU empty to allow automatic generation on the backend
      sku: values.sku?.trim() ? values.sku : null,
      description: values.description || null,
      unit_name: values.unit_name || null,
      unit_price: values.unit_price,
      cost_price: values.cost_price || null,
      // Always send a concrete number; backend will normalise to 0 when needed
      tax_rate: values.tax_rate ?? 0,
      track_stock: values.track_stock,
      is_active: values.is_active,
    };
    await onSubmit(product ? payload : { ...payload } as Omit<Product, 'id'>);
    onOpenChange(false);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col h-full overflow-hidden w-full sm:max-w-md p-0 gap-0">
        <SheetHeader className="shrink-0 border-b border-border px-6 py-4 pe-12">
          <SheetTitle>{product ? 'Edit product' : 'New product'}</SheetTitle>
        </SheetHeader>
        <Form {...form}>
          <form id={FORM_ID} onSubmit={handleSubmit} className="contents">
            <SheetBody className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
              <div className="space-y-4">
            <FormField
              control={form.control}
              name="type"
              rules={{ required: 'Required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <FormControl>
                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" {...field}>
                      <option value="product">Product</option>
                      <option value="service">Service</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              rules={{ required: 'Required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Product or service name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sku"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>SKU</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Optional" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unit_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Unit name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. pcs, unit" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unit_price"
              rules={{ required: 'Required', min: { value: 0, message: 'Min 0' } }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Unit price</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} {...field} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cost_price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cost price</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} {...field} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tax_rate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tax rate %</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} step={0.01} {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="track_stock"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="rounded" />
                  </FormControl>
                  <FormLabel className="!mt-0">Track stock</FormLabel>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="rounded" />
                  </FormControl>
                  <FormLabel className="!mt-0">Active</FormLabel>
                  <FormMessage />
                </FormItem>
              )}
            />
              </div>
            </SheetBody>
            <SheetFooter className="shrink-0 border-t border-border gap-2 px-6 py-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" form={FORM_ID}>Save</Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
