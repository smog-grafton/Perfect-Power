'use client';

import { useEffect } from 'react';
import { useSettings } from '@/providers/settings-provider';

export function DynamicFavicon() {
  const { settings } = useSettings();
  const dataUrl = settings.theme?.faviconDataUrl;

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const head = document.head;
    if (!head) return;

    // Remove any custom favicon link we previously injected
    const existingCustom = head.querySelector<HTMLLinkElement>(
      'link[data-pp-favicon="true"]',
    );
    if (existingCustom) {
      head.removeChild(existingCustom);
    }

    if (!dataUrl) {
      // Fall back to default app/favicon.ico handled by Next/Metronic
      return;
    }

    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.href = dataUrl;
    link.setAttribute('data-pp-favicon', 'true');
    head.appendChild(link);
  }, [dataUrl]);

  return null;
}

