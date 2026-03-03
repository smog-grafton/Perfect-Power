'use client';

import { ReactNode, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  getNotifications,
  getNotificationsUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  notificationAction,
  type PowerNotification,
} from '@/power/lib/power-api';
import { PowerNotificationItem } from './PowerNotificationItem';

type TabValue = 'all' | 'inbox' | 'team' | 'following';

export function PowerNotificationsSheet({
  trigger,
  onUnreadCount,
}: {
  trigger: ReactNode;
  onUnreadCount?: (count: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabValue>('all');
  const [items, setItems] = useState<PowerNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    onUnreadCount?.(unreadCount);
  }, [unreadCount, onUnreadCount]);

  const fetchList = useCallback(async (tabValue: TabValue) => {
    setLoading(true);
    try {
      const res = await getNotifications({ tab: tabValue, per_page: 30 });
      setItems(res.data);
      setUnreadCount(res.unread_count);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUnread = useCallback(async () => {
    try {
      const count = await getNotificationsUnreadCount();
      setUnreadCount(count);
    } catch {}
  }, []);

  useEffect(() => {
    if (open) fetchList(tab);
    else fetchUnread();
  }, [open, tab, fetchList, fetchUnread]);

  const handleTabChange = (v: string) => {
    setTab(v as TabValue);
    fetchList(v as TabValue);
  };

  const handleMarkRead = useCallback(async (id: number) => {
    try {
      await markNotificationRead(id);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  }, []);

  const handleAction = useCallback(async (id: number, action: 'accept' | 'decline') => {
    try {
      const updated = await notificationAction(id, action);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch {}
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })));
      setUnreadCount(0);
    } catch {}
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="p-0 gap-0 sm:w-[500px] sm:max-w-none inset-5 start-auto h-auto rounded-lg p-0 sm:max-w-none [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="mb-0">
          <SheetTitle className="p-3">Notifications</SheetTitle>
        </SheetHeader>
        <SheetBody className="p-0">
          <ScrollArea className="h-[calc(100vh-10.5rem)]">
            <Tabs value={tab} onValueChange={handleTabChange} className="w-full relative">
              <TabsList variant="line" className="w-full px-5 mb-5">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="inbox" className="relative">
                  Inbox
                  {unreadCount > 0 ? (
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 absolute top-1 -end-1" />
                  ) : null}
                </TabsTrigger>
                <TabsTrigger value="team">Team</TabsTrigger>
                <TabsTrigger value="following">Following</TabsTrigger>
                <div className="grow flex items-center justify-end">
                  <Button variant="ghost" size="sm" mode="icon" className="mb-1" asChild>
                    <Link href="/power/settings">
                      <Settings className="size-4.5!" />
                    </Link>
                  </Button>
                </div>
              </TabsList>

              <TabsContent value="all" className="mt-0">
                <List items={items} loading={loading} onRead={handleMarkRead} onAction={handleAction} />
              </TabsContent>
              <TabsContent value="inbox" className="mt-0">
                <List items={items} loading={loading} onRead={handleMarkRead} onAction={handleAction} />
              </TabsContent>
              <TabsContent value="team" className="mt-0">
                <List items={items} loading={loading} onRead={handleMarkRead} onAction={handleAction} />
              </TabsContent>
              <TabsContent value="following" className="mt-0">
                <List items={items} loading={loading} onRead={handleMarkRead} onAction={handleAction} />
              </TabsContent>
            </Tabs>
          </ScrollArea>
        </SheetBody>
        <SheetFooter className="border-t border-border p-5 grid grid-cols-2 gap-2.5">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Archive all
          </Button>
          <Button variant="outline" onClick={handleMarkAllRead}>
            Mark all as read
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function List({
  items,
  loading,
  onRead,
  onAction,
}: {
  items: PowerNotification[];
  loading: boolean;
  onRead: (id: number) => void;
  onAction: (id: number, action: 'accept' | 'decline') => void;
}) {
  if (loading) {
    return (
      <div className="flex flex-col gap-5 px-5 py-4">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="flex flex-col gap-5 px-5 py-4">
        <p className="text-sm text-muted-foreground">No notifications.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {items.map((n) => (
        <div key={n.id}>
          <PowerNotificationItem
            notification={n}
            onRead={() => onRead(n.id)}
            onAction={(action) => onAction(n.id, action)}
          />
          <div className="border-b border-border" />
        </div>
      ))}
    </div>
  );
}
