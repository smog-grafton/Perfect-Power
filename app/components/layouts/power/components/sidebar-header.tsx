'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronFirst } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSettings } from '@/providers/settings-provider';
import { Button } from '@/components/ui/button';
import { getCompanyProfile, getCompanyLogoUrl } from '@/power/lib/power-api';

export function PowerSidebarHeader() {
  const { settings, storeOption } = useSettings();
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

  const handleToggleClick = () => {
    storeOption(
      'layouts.demo1.sidebarCollapse',
      !settings.layouts.demo1.sidebarCollapse,
    );
  };

  return (
    <div className="sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
      <Link href="/power/dashboard" className="flex items-center gap-2.5 overflow-hidden">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary shrink-0 overflow-hidden">
          {logoPath ? (
            <img src={getCompanyLogoUrl(logoPath) ?? ''} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="text-sm font-bold text-primary">PP</span>
          )}
        </div>
        <div className="min-w-0 flex flex-col">
          <span className="default-logo text-[15px] font-semibold text-foreground block truncate">{brandName}</span>
          <span className="small-logo text-[15px] font-semibold text-foreground truncate">PP</span>
          <span className="text-xs text-muted-foreground block default-logo truncate">Powering Your Feature</span>
        </div>
      </Link>
      <Button
        onClick={handleToggleClick}
        size="sm"
        mode="icon"
        variant="outline"
        className={cn(
          'size-7 absolute start-full top-2/4 rtl:translate-x-2/4 -translate-x-2/4 -translate-y-2/4',
          settings.layouts.demo1.sidebarCollapse
            ? 'ltr:rotate-180'
            : 'rtl:rotate-180',
        )}
      >
        <ChevronFirst className="size-4!" />
      </Button>
    </div>
  );
}
