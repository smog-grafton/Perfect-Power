'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const segmentLabels: Record<string, string> = {
  dashboard: 'Dashboard',
  customers: 'Customers',
  projects: 'Projects',
  products: 'Products',
  quotations: 'Quotations',
  invoices: 'Invoices',
  payments: 'Payments',
  receipts: 'Receipts',
  settings: 'Settings',
  users: 'Users',
  new: 'New',
};

function getBreadcrumbItems(pathname: string): { path: string; label: string }[] {
  if (!pathname.startsWith('/power')) return [];
  const segments = pathname.replace(/^\/power\/?/, '').split('/').filter(Boolean);
  const items: { path: string; label: string }[] = [];
  items.push({ path: '/power/dashboard', label: 'Perfect Power' });
  let acc = '/power';
  for (const seg of segments) {
    acc += `/${seg}`;
    items.push({ path: acc, label: segmentLabels[seg] ?? seg });
  }
  return items;
}

export function PowerBreadcrumb() {
  const pathname = usePathname();
  const items = getBreadcrumbItems(pathname);

  if (items.length <= 1) return null;

  return (
    <div className="flex items-center gap-1.25 text-xs lg:text-sm font-medium mb-2.5 lg:mb-0">
      {items.map((item, index) => {
        const last = index === items.length - 1;
        const active = item.path === pathname;

        return (
          <Fragment key={`breadcrumb-${index}-${item.path}`}>
            {last ? (
              <span className={cn(active ? 'text-mono' : 'text-secondary-foreground')}>
                {item.label}
              </span>
            ) : (
              <Link
                href={item.path}
                className={cn(
                  active ? 'text-mono' : 'text-secondary-foreground hover:text-primary',
                )}
              >
                {item.label}
              </Link>
            )}
            {!last && (
              <ChevronRight className="size-3.5 text-muted-foreground" />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
