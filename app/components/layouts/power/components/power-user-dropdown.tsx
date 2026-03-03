'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Settings } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function PowerUserDropdownMenu({ trigger }: { trigger: ReactNode }) {
  const router = useRouter();
  const { data, logout } = useAuth();
  const roleName = data?.user.roles?.[0]?.name || 'User';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side="bottom" align="end">
        <div className="flex items-center gap-2 p-3">
          <img
            className="size-9 rounded-full border-2 border-border object-cover shrink-0"
            src={toAbsoluteUrl('/media/avatars/300-2.png')}
            alt="User"
          />
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-foreground truncate">
              {data?.user.name || 'Account'}
            </span>
            <span className="text-xs text-muted-foreground truncate">{roleName}</span>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/power/settings" className="flex items-center gap-2">
            <Settings className="size-4" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="p-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2"
            onClick={async () => {
              await logout();
              router.replace('/signin');
            }}
          >
            <LogOut className="size-4" />
            Logout
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
