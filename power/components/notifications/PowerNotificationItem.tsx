'use client';

import { useRouter } from 'next/navigation';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { PowerNotification } from '@/power/lib/power-api';
import { cn } from '@/lib/utils';

function formatTime(createdAt: string): string {
  const d = new Date(createdAt);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} mins ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;
  return d.toLocaleDateString();
}

const categoryTagClass: Record<string, string> = {
  billing: 'bg-primary/10 text-primary border-primary/20',
  inventory: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800',
  users: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  system: 'bg-muted text-muted-foreground border-border',
  'client-request': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800',
};

export function PowerNotificationItem({
  notification,
  onRead,
  onAction,
}: {
  notification: PowerNotification;
  onRead?: () => void;
  onAction?: (action: 'accept' | 'decline') => void;
}) {
  const router = useRouter();
  const { title, message, url, tags, requires_action, action_state, read_at, created_at, actor } = notification;
  const time = formatTime(created_at);
  const tagList = Array.isArray(tags) ? tags : [notification.category];

  const handleClick = () => {
    onRead?.();
    if (url) {
      if (url.startsWith('/')) router.push(url);
      else window.open(url, '_blank');
    }
  };

  return (
    <div className="flex grow gap-2.5 px-5">
      <Avatar className="size-9 shrink-0">
        <AvatarImage src={undefined} alt="" />
        <AvatarFallback className="text-xs">
          {actor?.name?.slice(0, 2).toUpperCase() ?? 'PP'}
        </AvatarFallback>
      </Avatar>

      <div className="flex flex-col gap-3.5 min-w-0">
        <div className="flex flex-col gap-1">
          <div className="text-sm font-medium mb-px">
            {actor ? (
              <>
                <span className="text-muted-foreground font-normal">{actor.name}</span>
                <span className="text-secondary-foreground"> — </span>
              </>
            ) : null}
            <span className={cn(!read_at && 'font-semibold text-foreground')}>{title}</span>
          </div>
          <p className="text-sm text-secondary-foreground">{message}</p>
          <span className="flex items-center text-xs font-medium text-muted-foreground">
            {time}
          </span>
        </div>

        {tagList.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {tagList.slice(0, 3).map((tag) => (
              <Badge
                key={tag}
                variant="outline"
                className={cn('text-xs', categoryTagClass[tag] ?? 'bg-muted/70 border-border')}
              >
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2.5">
          {url ? (
            <Button size="sm" variant="primary" onClick={handleClick}>
              View
            </Button>
          ) : null}
          {requires_action && action_state === 'pending' && onAction ? (
            <>
              <Button size="sm" variant="outline" onClick={() => onAction('decline')}>
                Decline
              </Button>
              <Button size="sm" variant="mono" onClick={() => onAction('accept')}>
                Accept
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
