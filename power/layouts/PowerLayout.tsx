'use client';

import { ReactNode } from 'react';
import { PowerLayoutMetronic } from '@/app/components/layouts/power/layout';

export function PowerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <PowerLayoutMetronic>{children}</PowerLayoutMetronic>
    </div>
  );
}
