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
import type { Customer, Project } from '@/power/lib/power-api';

const FORM_ID = 'project-form';

type FormValues = {
  customer_id: number;
  title: string;
  description: string;
  order_date: string;
  deposit_percentage: number;
  payment_terms_text: string;
  grace_period_text: string;
  status: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project | null;
  customers: Customer[];
  onSubmit: (payload: FormValues | (Omit<Project, 'id'> & { customer_id: number; title: string })) => Promise<void>;
};

export function ProjectFormDialog({ open, onOpenChange, project, customers, onSubmit }: Props) {
  const form = useForm<FormValues>({
    defaultValues: {
      customer_id: 0,
      title: '',
      description: '',
      order_date: '',
      deposit_percentage: 0,
      payment_terms_text: '',
      grace_period_text: '',
      status: 'active',
    },
  });

  useEffect(() => {
    if (project) {
      form.reset({
        customer_id: project.customer_id,
        title: project.title,
        description: project.description ?? '',
        order_date: project.order_date ? project.order_date.slice(0, 10) : '',
        deposit_percentage: project.deposit_percentage ?? 0,
        payment_terms_text: project.payment_terms_text ?? '',
        grace_period_text: project.grace_period_text ?? '',
        status: project.status ?? 'active',
      });
    } else {
      form.reset({
        customer_id: customers[0]?.id ?? 0,
        title: '',
        description: '',
        order_date: '',
        deposit_percentage: 0,
        payment_terms_text: '',
        grace_period_text: '',
        status: 'active',
      });
    }
  }, [project, customers, open, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const payload = {
      ...values,
      customer_id: values.customer_id,
      title: values.title,
      description: values.description || null,
      order_date: values.order_date || null,
      deposit_percentage: values.deposit_percentage || null,
      payment_terms_text: values.payment_terms_text || null,
      grace_period_text: values.grace_period_text || null,
      status: values.status as 'active' | 'archived',
    };
    await onSubmit(project ? payload : { ...payload, customer_id: values.customer_id, title: values.title });
    onOpenChange(false);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col h-full overflow-hidden w-full sm:max-w-md p-0 gap-0">
        <SheetHeader className="shrink-0 border-b border-border px-6 py-4 pe-12">
          <SheetTitle>{project ? 'Edit project' : 'New project'}</SheetTitle>
        </SheetHeader>
        <Form {...form}>
          <form id={FORM_ID} onSubmit={handleSubmit} className="contents">
            <SheetBody className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
              <div className="space-y-4">
            <FormField
              control={form.control}
              name="customer_id"
              rules={{ required: 'Required', min: { value: 1, message: 'Select customer' } }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value, 10))}
                      value={field.value || ''}
                    >
                      <option value="">Select...</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name} ({c.customer_no})</option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="title"
              rules={{ required: 'Required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. Installation of solar system" />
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
              name="order_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Order date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="deposit_percentage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deposit %</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} max={100} {...field} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="payment_terms_text"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment terms</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. Cash / 65% deposit" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="grace_period_text"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Grace period</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. 1 Month" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <FormControl>
                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm" {...field}>
                      <option value="active">Active</option>
                      <option value="archived">Archived</option>
                    </select>
                  </FormControl>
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
