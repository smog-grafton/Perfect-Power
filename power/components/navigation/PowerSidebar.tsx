'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { PowerNavItem, powerNavigation } from '@/power/config/navigation';
import { hasAnyPermission, hasAnyRole, normalizeRoles } from '@/power/lib/authz';
import { getCompanyProfile, getCompanyLogoUrl } from '@/power/lib/power-api';
import { cn } from '@/lib/utils';

type Props = {
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

function filterItems(items: PowerNavItem[], userRoles: string[], userPermissions: string[]): PowerNavItem[] {
  return items.reduce<PowerNavItem[]>((acc, item) => {
    const children = item.children
      ? filterItems(item.children, userRoles, userPermissions)
      : undefined;

    const allowed =
      hasAnyRole(userRoles, item.roles) &&
      hasAnyPermission(userPermissions, item.permissions);

    if (!allowed) return acc;
    if (item.children && (!children || children.length === 0)) return acc;

    acc.push({ ...item, children });
    return acc;
  }, []);
}

export function PowerSidebar({ mobileOpen, onCloseMobile }: Props) {
  const pathname = usePathname();
  const { data } = useAuth();
  const userRoles = normalizeRoles(data?.user.roles);
  const userPermissions = data?.user.permissions ?? [];
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [brandName, setBrandName] = useState('Perfect Power');

  useEffect(() => {
    getCompanyProfile()
      .then((p) => {
        if (p) {
          setLogoPath(p.logo_path ?? null);
          setBrandName(p.brand_name || 'Perfect Power');
        }
      })
      .catch(() => {});
  }, []);

  const items = useMemo(
    () => filterItems(powerNavigation, userRoles, userPermissions),
    [userPermissions, userRoles]
  );

  const toggle = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-black/40 lg:hidden',
          mobileOpen ? 'block' : 'hidden'
        )}
        onClick={onCloseMobile}
      />
      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-screen w-72 border-r border-border bg-card transition-transform lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary overflow-hidden shrink-0">
            {logoPath ? (
              <img src={getCompanyLogoUrl(logoPath) ?? ''} alt="" className="h-full w-full object-contain" />
            ) : (
              <span className="text-sm font-bold text-primary">PP</span>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{brandName}</p>
            <p className="text-xs text-muted-foreground">Powering Your Feature</p>
          </div>
        </div>

        <nav className="h-[calc(100vh-4rem)] overflow-y-auto px-3 py-4">
          <ul className="space-y-1.5">
            {items.map((item) => {
              const hasChildren = !!item.children?.length;
              const key = item.href || item.label;
              const expanded = openGroups[key] ?? true;
              const active = item.href ? pathname.startsWith(item.href) : false;

              if (!hasChildren && item.href) {
                return (
                  <li key={key}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-foreground hover:bg-muted'
                      )}
                      onClick={onCloseMobile}
                    >
                      {item.icon ? <item.icon className="h-4 w-4" /> : null}
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li key={key} className="rounded-lg">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-muted"
                    onClick={() => toggle(key)}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon ? <item.icon className="h-4 w-4" /> : null}
                      {item.label}
                    </span>
                    <ChevronDown
                      className={cn('h-4 w-4 transition-transform', expanded ? 'rotate-180' : '')}
                    />
                  </button>
                  {expanded ? (
                    <ul className="mt-1 space-y-1 pl-9 pr-2">
                      {item.children?.map((child) => {
                        if (!child.href) return null;
                        const childActive = pathname.startsWith(child.href);
                        return (
                          <li key={`${item.label}-${child.label}`}>
                            <Link
                              href={child.href}
                              className={cn(
                                'block rounded-md px-2 py-1.5 text-sm transition-colors',
                                childActive
                                  ? 'bg-primary/10 text-primary'
                                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                              )}
                              onClick={onCloseMobile}
                            >
                              {child.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}
