import { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AuthBranding } from '@/power/components/AuthBranding';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center bg-background px-6 py-12">
        <Card className="w-full max-w-md shadow-sm">
          <CardContent className="p-6 md:p-8">{children}</CardContent>
        </Card>
      </div>

      <div className="hidden bg-primary/5 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <AuthBranding />
        <div>
          <h2 className="text-3xl font-semibold text-foreground">Manage quotations, invoices, and stock in one workspace.</h2>
          <p className="mt-4 max-w-lg text-sm text-muted-foreground">
            Built for field teams, sales, and operations with role-based access and clean document workflows.
          </p>
        </div>
      </div>
    </div>
  );
}
