'use client';

import { ReactNode } from 'react';
import { RequireAuth } from '@/power/guards/RequireAuth';
import { PowerLayout } from '@/power/layouts/PowerLayout';

export default function PowerRouteLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <PowerLayout>{children}</PowerLayout>
    </RequireAuth>
  );
}
