import type { ReactNode } from 'react';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

interface PageFrameProps {
  children: ReactNode;
  footerExtra?: ReactNode;
}

export function PageFrame({ children, footerExtra }: PageFrameProps) {
  return (
    <div className="page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter extra={footerExtra} />
    </div>
  );
}
