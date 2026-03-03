'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { Bell, Menu, Moon, Sun } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useScrollPosition } from '@/hooks/use-scroll-position';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Container } from '@/components/common/container';
import { PowerNotificationsSheet } from '@/power/components/notifications/PowerNotificationsSheet';
import { PowerBreadcrumb } from './breadcrumb';
import { PowerSidebarMenu } from './sidebar-menu';
import { PowerUserDropdownMenu } from './power-user-dropdown';
import { quickActions } from '@/power/config/navigation';

export function PowerLayoutHeader() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false);
  const [notificationUnread, setNotificationUnread] = useState(0);
  const pathname = usePathname();
  const mobileMode = useIsMobile();
  const scrollPosition = useScrollPosition();
  const headerSticky = scrollPosition > 0;
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setIsSidebarSheetOpen(false);
  }, [pathname]);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border',
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        <div className="flex gap-1 lg:hidden items-center gap-2.5">
          <Link href="/power/dashboard" className="shrink-0 font-semibold text-foreground">
            Perfect Power
          </Link>
          {mobileMode && (
            <Sheet open={isSidebarSheetOpen} onOpenChange={setIsSidebarSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" mode="icon">
                  <Menu className="text-muted-foreground/70" />
                </Button>
              </SheetTrigger>
              <SheetContent className="p-0 gap-0 w-[275px]" side="left" close={false}>
                <SheetHeader className="sr-only">
                  <VisuallyHidden>
                    <SheetTitle>Navigation menu</SheetTitle>
                  </VisuallyHidden>
                </SheetHeader>
                <SheetBody className="p-0 overflow-y-auto">
                  <PowerSidebarMenu />
                </SheetBody>
              </SheetContent>
            </Sheet>
          )}
        </div>

        {!mobileMode && (
          <div className="flex flex-col justify-center min-w-0">
            <PowerBreadcrumb />
          </div>
        )}

        {/* HeaderTopbar – Metronic style: theme toggle, quick actions, notifications, user dropdown */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            mode="icon"
            shape="circle"
            className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
          >
            {theme === 'dark' ? <Sun className="size-4.5!" /> : <Moon className="size-4.5!" />}
          </Button>
          {!mobileMode && (
            <div className="flex items-center gap-2">
              {quickActions.slice(0, 3).map((action) => (
                <Link key={action.href} href={action.href}>
                  <Button variant="outline" size="sm">
                    <action.icon className="size-4 me-1.5" />
                    {action.label}
                  </Button>
                </Link>
              ))}
            </div>
          )}
          <PowerNotificationsSheet
            onUnreadCount={setNotificationUnread}
            trigger={
              <Button
                variant="ghost"
                mode="icon"
                shape="circle"
                className="relative size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
              >
                <Bell className="size-4.5!" />
                {notificationUnread > 0 ? (
                  <span className="absolute top-1 end-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
                    {notificationUnread > 9 ? '9+' : notificationUnread}
                  </span>
                ) : null}
              </Button>
            }
          />
          <PowerUserDropdownMenu
            trigger={
              <img
                className="size-9 rounded-full border-2 border-green-500 shrink-0 cursor-pointer object-cover"
                src={toAbsoluteUrl('/media/avatars/300-2.png')}
                alt="User Avatar"
              />
            }
          />
        </div>
      </Container>
    </header>
  );
}
