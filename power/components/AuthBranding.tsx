'use client';

import { useEffect, useState } from 'react';
import { getPublicCompanyBrand, getCompanyLogoUrl } from '@/power/lib/power-api';

export function AuthBranding() {
  const [brand, setBrand] = useState<{ brand_name: string; tagline: string | null; logo_path: string | null } | null>(null);

  useEffect(() => {
    getPublicCompanyBrand()
      .then(setBrand)
      .catch(() => setBrand({ brand_name: 'Perfect Power', tagline: 'Powering Your Feature', logo_path: null }));
  }, []);

  const name = brand?.brand_name ?? 'Perfect Power';
  const tagline = brand?.tagline ?? 'Powering Your Feature';
  const logoUrl = brand?.logo_path ? getCompanyLogoUrl(brand.logo_path) : null;

  return (
    <div className="flex items-center gap-3 text-primary">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 overflow-hidden shrink-0">
        {logoUrl ? (
          <img src={logoUrl} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="text-sm font-bold text-primary">PP</span>
        )}
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">{tagline}</p>
      </div>
    </div>
  );
}
