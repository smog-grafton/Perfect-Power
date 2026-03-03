'use client';

import { JSX, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PowerNavItem, powerNavigation } from '@/power/config/navigation';
import { hasAnyPermission, hasAnyRole, normalizeRoles } from '@/power/lib/authz';
import { useAuth } from '@/providers/auth-provider';
import {
  AccordionMenu,
  AccordionMenuClassNames,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuSub,
  AccordionMenuSubContent,
  AccordionMenuSubTrigger,
} from '@/components/ui/accordion-menu';

function filterItems(
  items: PowerNavItem[],
  userRoles: string[],
  userPermissions: string[],
): PowerNavItem[] {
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

export function PowerSidebarMenu() {
  const pathname = usePathname();
  const { data } = useAuth();
  const userRoles = normalizeRoles(data?.user.roles);
  const userPermissions = data?.user.permissions ?? [];

  const items = useMemo(
    () => filterItems(powerNavigation, userRoles, userPermissions),
    [userPermissions, userRoles],
  );

  const matchPath = useCallback(
    (path: string): boolean =>
      path === pathname || (path.length > 1 && pathname.startsWith(path)),
    [pathname],
  );

  const classNames: AccordionMenuClassNames = {
    root: 'lg:ps-1 space-y-3',
    group: 'gap-px',
    label:
      'uppercase text-xs font-medium text-muted-foreground/70 pt-2.25 pb-px',
    separator: '',
    item:
      'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    sub: '',
    subTrigger:
      'h-8 hover:bg-transparent text-accent-foreground hover:text-primary data-[selected=true]:text-primary data-[selected=true]:bg-muted data-[selected=true]:font-medium',
    subContent: 'py-0',
    indicator: '',
  };

  function buildMenuChildren(children: PowerNavItem[], level: number): JSX.Element[] {
    return children.filter((child) => child.href || child.children?.length).map((child, index) => {
      if (child.children?.length) {
        return (
          <AccordionMenuSub
            key={`${child.label}-${index}`}
            value={child.href || `group-${level}-${index}`}
          >
            <AccordionMenuSubTrigger className="text-sm font-medium">
              {child.icon && <child.icon data-slot="accordion-menu-icon" />}
              <span data-slot="accordion-menu-title">{child.label}</span>
            </AccordionMenuSubTrigger>
            <AccordionMenuSubContent
              type="single"
              collapsible
              parentValue={child.href || `group-${level}-${index}`}
              className="ps-6"
            >
              <AccordionMenuGroup>
                {buildMenuChildren(child.children!, level + 1)}
              </AccordionMenuGroup>
            </AccordionMenuSubContent>
          </AccordionMenuSub>
        );
      }
      if (!child.href) return null;
      return (
        <AccordionMenuItem
          key={`${child.label}-${index}`}
          value={child.href}
          className="text-[13px]"
        >
          <Link href={child.href} className="flex items-center gap-2">
            {child.icon && <child.icon data-slot="accordion-menu-icon" />}
            <span data-slot="accordion-menu-title">{child.label}</span>
          </Link>
        </AccordionMenuItem>
      );
    }).filter((el): el is JSX.Element => el !== null);
  }

  const menuElements = items.map((item, index) => {
    if (item.children?.length) {
      return (
        <AccordionMenuSub
          key={item.label}
          value={item.href || `root-${index}`}
        >
          <AccordionMenuSubTrigger className="text-sm font-medium">
            {item.icon && <item.icon data-slot="accordion-menu-icon" />}
            <span data-slot="accordion-menu-title">{item.label}</span>
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent
            type="single"
            collapsible
            parentValue={item.href || `root-${index}`}
            className="ps-6"
          >
            <AccordionMenuGroup>
              {buildMenuChildren(item.children, 1)}
            </AccordionMenuGroup>
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      );
    }
    if (item.href) {
      return (
        <AccordionMenuItem
          key={item.label}
          value={item.href}
          className="text-sm font-medium"
        >
          <Link
            href={item.href}
            className="flex items-center justify-between grow gap-2"
          >
            {item.icon && <item.icon data-slot="accordion-menu-icon" />}
            <span data-slot="accordion-menu-title">{item.label}</span>
          </Link>
        </AccordionMenuItem>
      );
    }
    return null;
  }).filter((el): el is JSX.Element => el !== null);

  return (
    <div className="kt-scrollable-y-hover flex grow shrink-0 py-5 px-5 lg:max-h-[calc(100vh-5.5rem)]">
      <AccordionMenu
        selectedValue={pathname}
        matchPath={matchPath}
        type="single"
        collapsible
        classNames={classNames}
      >
        {menuElements}
      </AccordionMenu>
    </div>
  );
}
