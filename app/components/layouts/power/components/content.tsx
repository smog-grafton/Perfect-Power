'use client';

import { type ReactNode } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { Container } from '@/components/common/container';
import { PowerBreadcrumb } from './breadcrumb';

export function PowerLayoutContent({ children }: { children: ReactNode }) {
  const mobile = useIsMobile();

  return (
    <div className="grow content pt-5" role="content">
      {mobile && (
        <Container>
          <PowerBreadcrumb />
        </Container>
      )}
      {children}
    </div>
  );
}
