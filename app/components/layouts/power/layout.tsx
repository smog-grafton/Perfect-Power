'use client';

import { ReactNode, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSettings } from '@/providers/settings-provider';
import { PowerLayoutFooter } from './components/footer';
import { PowerLayoutHeader } from './components/header';
import { PowerLayoutSidebar } from './components/sidebar';

export function PowerLayoutMetronic({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile();
  const { settings, setOption } = useSettings();

  // Apply brand primary color from settings to CSS variables
  useEffect(() => {
    const color = settings.theme?.primaryColor;
    if (!color) return;
    const root = document.documentElement;
    root.style.setProperty('--primary', color);
    root.style.setProperty('--color-primary', color);
  }, [settings.theme?.primaryColor]);

  useEffect(() => {
    const bodyClass = document.body.classList;
    if (settings.layouts.demo1.sidebarCollapse) {
      bodyClass.add('sidebar-collapse');
    } else {
      bodyClass.remove('sidebar-collapse');
    }
  }, [settings]);

  useEffect(() => {
    setOption('layout', 'demo1');
  }, [setOption]);

  useEffect(() => {
    const bodyClass = document.body.classList;
    bodyClass.add('demo1');
    bodyClass.add('sidebar-fixed');
    bodyClass.add('header-fixed');

    const timer = setTimeout(() => {
      bodyClass.add('layout-initialized');
    }, 1000);

    return () => {
      bodyClass.remove('demo1');
      bodyClass.remove('sidebar-fixed');
      bodyClass.remove('sidebar-collapse');
      bodyClass.remove('header-fixed');
      bodyClass.remove('layout-initialized');
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {!isMobile && <PowerLayoutSidebar />}

      <div className="wrapper flex grow flex-col">
        <PowerLayoutHeader />

        <main className="grow pt-5 px-4 lg:px-6" role="content">
          {children}
        </main>

        <PowerLayoutFooter />
      </div>
    </>
  );
}

export default PowerLayoutMetronic;
