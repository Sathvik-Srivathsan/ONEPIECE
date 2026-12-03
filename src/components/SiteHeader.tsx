import { Link, NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore/adaptation', label: 'Explore', end: false },
  { to: '/research', label: 'Research', end: false },
  { to: '/about', label: 'About', end: false },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell site-header__inner">
        <Link className="site-header__brand" to="/">
          <span className="site-header__mark" aria-hidden="true">
            ◈
          </span>
          <span className="site-header__name">The Grand Line Archive</span>
        </Link>
        <nav className="site-nav" aria-label="Primary">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => (isActive ? 'is-active' : undefined)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
