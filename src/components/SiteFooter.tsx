import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

const REPOSITORY = 'https://github.com/Sathvik-Srivathsan/ONEPIECE';

interface SiteFooterProps {
  extra?: ReactNode;
}

export function SiteFooter({ extra }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="shell site-footer__inner">
        <p className="site-footer__mark">The Grand Line Archive</p>
        <p className="site-footer__note">
          An independent, data-driven research project about One Piece. The published exploration
          maps every anime episode to the manga chapters it adapts.
        </p>

        <nav className="site-footer__nav" aria-label="Footer">
          <Link to="/">Home</Link>
          <Link to="/explore/adaptation">Explore the chart</Link>
          <Link to="/research">Research</Link>
          <Link to="/about">About</Link>
        </nav>

        {extra}

        <p className="site-footer__fine">
          <a href={REPOSITORY} target="_blank" rel="noreferrer">
            GitHub repository
          </a>
          <span aria-hidden="true"> · </span>
          One Piece is the work of Eiichiro Oda and Toei Animation. No affiliation.
        </p>
      </div>
    </footer>
  );
}
