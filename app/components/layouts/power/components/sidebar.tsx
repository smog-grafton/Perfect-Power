'use client';

import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useSettings } from '@/providers/settings-provider';
import { PowerSidebarHeader } from './sidebar-header';
import { PowerSidebarMenu } from './sidebar-menu';

export function PowerLayoutSidebar() {
  const { settings } = useSettings();
  const pathname = usePathname();

  return (
    <div
      className={cn(
        'sidebar bg-background lg:border-e lg:border-border lg:fixed lg:top-0 lg:bottom-0 lg:z-20 lg:flex flex-col items-stretch shrink-0',
        (settings.layouts.demo1.sidebarTheme === 'dark' || pathname.includes('dark-sidebar')) &&
          'dark',
      )}
    >
      <PowerSidebarHeader />
      <div className="overflow-hidden">
        <div className="w-(--sidebar-default-width)">
          <PowerSidebarMenu />
        </div>
      </div>
    </div>
  );
}
