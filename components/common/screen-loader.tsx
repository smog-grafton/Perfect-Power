'use client';

import { useEffect, useState } from 'react';
import { getPublicCompanyBrand, getLoaderImageUrl } from '@/power/lib/power-api';

const DEFAULT_LOADING_TEXT = 'Loading...';

export function ScreenLoader() {
  const [loaderImageUrl, setLoaderImageUrl] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState<string>(DEFAULT_LOADING_TEXT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPublicCompanyBrand()
      .then((brand) => {
        if (cancelled) return;
        const url = brand.loader_image_path
          ? getLoaderImageUrl(brand.loader_image_path)
          : null;
        setLoaderImageUrl(url ?? null);
        setLoadingText(brand.loading_text?.trim() || DEFAULT_LOADING_TEXT);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setLoaderImageUrl(null);
          setLoadingText(DEFAULT_LOADING_TEXT);
          setReady(true);
        }
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="flex flex-col items-center gap-3 justify-center fixed inset-0 z-50 transition-opacity duration-700 ease-in-out bg-background">
      {ready && loaderImageUrl && (
        <img
          className="h-[30px] max-w-none object-contain"
          src={loaderImageUrl}
          alt=""
        />
      )}
      {!ready && (
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" aria-hidden />
      )}
      <div className="text-muted-foreground font-medium text-sm">
        {loadingText}
      </div>
    </div>
  );
}
