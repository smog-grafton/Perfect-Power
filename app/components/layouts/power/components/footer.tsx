'use client';

import { Container } from '@/components/common/container';

export function PowerLayoutFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <Container>
        <div className="flex flex-col md:flex-row justify-center md:justify-between items-center gap-3 py-5">
          <div className="flex order-2 md:order-1 flex-wrap items-center gap-2 font-normal text-sm text-muted-foreground">
            <span>{currentYear} &copy;</span>
            <span className="text-secondary-foreground">Perfect Power</span>
            <span>• Designed and developed by Smog Coders •</span>
            <a
              href="https://smogcoders.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-4 hover:underline hover:text-primary"
            >
              smogcoders.com
            </a>
          </div>
          <nav className="flex order-1 md:order-2 gap-4 font-normal text-sm text-muted-foreground">
            <a href="/power/settings" className="hover:text-primary">
              Settings
            </a>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
