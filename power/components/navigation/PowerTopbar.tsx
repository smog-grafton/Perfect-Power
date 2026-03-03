'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, LogOut, Menu } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { quickActions } from '@/power/config/navigation';

type Props = {
  onToggleMobile: () => void;
};

const titleMap: Record<string, string> = {
  '/power/dashboard': 'Dashboard',
  '/power/customers': 'Customers',
  '/power/projects': 'Projects',
  '/power/products': 'Products',
  '/power/quotations': 'Quotations',
  '/power/invoices': 'Invoices',
  '/power/payments': 'Payments',
  '/power/settings': 'Settings',
};

export function PowerTopbar({ onToggleMobile }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, logout } = useAuth();

  const currentTitle = useMemo(() => {
    const direct = titleMap[pathname];
    if (direct) return direct;
    if (pathname.startsWith('/power/quotations')) return 'Quotations';
    if (pathname.startsWith('/power/invoices')) return 'Invoices';
    return 'Perfect Power';
  }, [pathname]);

  const roleName = data?.user.roles?.[0]?.name || 'User';

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={onToggleMobile}>
            <Menu className="h-5 w-5" />
          </Button>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Perfect Power</p>
            <h1 className="text-lg font-semibold text-foreground">{currentTitle}</h1>
          </div>
        </div>

        <div className="hidden items-center gap-2 xl:flex">
          {quickActions.slice(0, 3).map((action) => (
            <Link key={action.href} href={action.href}>
              <Button variant="outline" size="sm">
                <action.icon className="mr-1.5 h-4 w-4" />
                {action.label}
              </Button>
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="Notifications">
            <Bell className="h-4 w-4" />
          </Button>
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium text-foreground">{data?.user.name || 'Account'}</p>
            <p className="text-xs text-muted-foreground">{roleName}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={async () => {
              await logout();
              router.replace('/signin');
            }}
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
