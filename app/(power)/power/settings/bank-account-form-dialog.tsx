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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { BankAccount } from '@/power/lib/power-api';

const FORM_ID = 'bank-account-form';

type FormValues = {
  account_name: string;
  account_number: string;
  bank_name: string;
  is_default: boolean;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bank: BankAccount | null;
  onSubmit: (payload: FormValues) => Promise<void>;
};

export function BankAccountFormDialog({ open, onOpenChange, bank, onSubmit }: Props) {
  const form = useForm<FormValues>({
    defaultValues: {
      account_name: '',
      account_number: '',
      bank_name: '',
      is_default: false,
    },
  });

  useEffect(() => {
    if (bank) {
      form.reset({
        account_name: bank.account_name,
        account_number: bank.account_number,
        bank_name: bank.bank_name,
        is_default: !!bank.is_default,
      });
    } else {
      form.reset({
        account_name: '',
        account_number: '',
        bank_name: '',
        is_default: false,
      });
    }
  }, [bank, open, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    await onSubmit(values);
    onOpenChange(false);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col h-full overflow-hidden w-full sm:max-w-md p-0 gap-0">
        <SheetHeader className="shrink-0 border-b border-border px-6 py-4 pe-12">
          <SheetTitle>{bank ? 'Edit bank account' : 'Add bank account'}</SheetTitle>
        </SheetHeader>
        <Form {...form}>
          <form id={FORM_ID} onSubmit={handleSubmit} className="contents">
            <SheetBody className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
              <div className="space-y-4">
            <FormField
              control={form.control}
              name="account_name"
              rules={{ required: 'Account name is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Account name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. Perfect Power Ltd" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="account_number"
              rules={{ required: 'Account number is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Account number</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. 1234567890" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bank_name"
              rules={{ required: 'Bank name is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bank name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. Stanbic Bank" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="is_default"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center space-x-2 rounded-lg bg-accent/60 p-4">
                    <Switch
                      id="is_default"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                    <Label htmlFor="is_default" className="text-base font-normal cursor-pointer">
                      Use as default for payment instructions on invoices and receipts
                    </Label>
                  </div>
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
