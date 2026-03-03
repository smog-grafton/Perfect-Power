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
import type { Customer } from '@/power/lib/power-api';

const FORM_ID = 'customer-form';

type FormValues = {
  name: string;
  phone1: string;
  phone2: string;
  district: string;
  parish: string;
  sub_county: string;
  landmark: string;
  village: string;
  client_type: 'new' | 'returning';
  notes: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: Customer | null;
  onSubmit: (payload: FormValues) => Promise<void>;
};

export function CustomerFormDialog({ open, onOpenChange, customer, onSubmit }: Props) {
  const form = useForm<FormValues>({
    defaultValues: {
      name: '',
      phone1: '',
      phone2: '',
      district: '',
      parish: '',
      sub_county: '',
      landmark: '',
      village: '',
      client_type: 'new',
      notes: '',
    },
  });

  useEffect(() => {
    if (customer) {
      form.reset({
        name: customer.name,
        phone1: customer.phone1,
        phone2: customer.phone2 ?? '',
        district: customer.district ?? '',
        parish: customer.parish ?? '',
        sub_county: customer.sub_county ?? '',
        landmark: customer.landmark ?? '',
        village: customer.village ?? '',
        client_type: (customer.client_type === 'returning' ? 'returning' : 'new') as 'new' | 'returning',
        notes: customer.notes ?? '',
      });
    } else {
      form.reset({
        name: '',
        phone1: '',
        phone2: '',
        district: '',
        parish: '',
        sub_county: '',
        landmark: '',
        village: '',
        client_type: 'new',
        notes: '',
      });
    }
  }, [customer, open, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    await onSubmit(values);
    onOpenChange(false);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col h-full overflow-hidden w-full sm:max-w-md p-0 gap-0">
        <SheetHeader className="shrink-0 border-b border-border px-6 py-4 pe-12">
          <SheetTitle>{customer ? 'Edit customer' : 'New customer'}</SheetTitle>
        </SheetHeader>
        <Form {...form}>
          <form id={FORM_ID} onSubmit={handleSubmit} className="contents">
            <SheetBody className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
              <div className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              rules={{ required: 'Required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone1"
              rules={{ required: 'Required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone 1</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone2"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone 2</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="district"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>District</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="parish"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parish</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sub_county"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sub-county</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="landmark"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Landmark (T/C)</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="village"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Village</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="client_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client type</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                      {...field}
                    >
                      <option value="new">New</option>
                      <option value="returning">Returning</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
              </div>
            </SheetBody>
            <SheetFooter className="shrink-0 border-t border-border gap-2 px-6 py-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" form={FORM_ID}>Save</Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
