import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, Building2, LogIn, Menu, X, Search, Heart } from 'lucide-react';
import { useAuth } from '@/lib/auth';

function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 shadow-brand">
        <Building2 className="h-5 w-5 text-white" />
      </span>
      <span className={`font-display text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
        Bratha<span className="text-accent-500">matu</span>
      </span>
    </Link>
  );
}

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: '/', label: 'Home' },
    { to: '/search', label: 'Browse Properties' },
    { to: '/search?kind=shortstay', label: 'Short Stays' }
  ];

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-semibold transition ${isActive && l.to === '/' ? 'text-brand-700' : 'text-ink-600 hover:bg-brand-50 hover:text-brand-700'}`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {profile ? (
              <>
                <Link to="/app/favourites" className="btn-ghost"><Heart className="h-4 w-4" /> Saved</Link>
                <Link to="/app" className="btn-primary"><Home className="h-4 w-4" /> My Portal</Link>
              </>
            ) : (
              <>
                <Link to="/signin" className="btn-ghost">Sign in</Link>
                <Link to="/signup" className="btn-primary">Get started</Link>
              </>
            )}
          </div>
          <button className="rounded-lg p-2 text-ink-700 hover:bg-ink-100 md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {mobileOpen && (
          <div className="border-t border-ink-100 bg-white px-4 py-3 md:hidden animate-fade-in">
            <nav className="flex flex-col gap-1">
              {links.map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-700 hover:bg-brand-50">
                  {l.label}
                </Link>
              ))}
              <div className="my-2 h-px bg-ink-100" />
              {profile ? (
                <Link to="/app" onClick={() => setMobileOpen(false)} className="btn-primary w-full"><Home className="h-4 w-4" /> My Portal</Link>
              ) : (
                <>
                  <Link to="/signin" onClick={() => setMobileOpen(false)} className="btn-outline w-full"><LogIn className="h-4 w-4" /> Sign in</Link>
                  <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn-primary mt-2 w-full">Create account</Link>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      <main><Outlet /></main>

      <footer className="mt-16 bg-navy-950 text-ink-200">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-300">
              The trusted way to discover, rent and manage property. Built for tenants, landlords and operators across the region.
            </p>
            <div className="mt-5 flex gap-2">
              <span className="badge bg-navy-800 text-teal-300">Verified listings</span>
              <span className="badge bg-navy-800 text-accent-300">Secure payments</span>
            </div>
          </div>
          <FooterCol title="Marketplace" links={[['/', 'Home'], ['/search', 'Browse properties'], ['/search?kind=shortstay', 'Guesthouses & short stays'], ['/signup', 'List your property']]} />
          <FooterCol title="For professionals" links={[['/signup?role=landlord', 'Landlords'], ['/signup?role=owner', 'Property owners'], ['/signup?role=caretaker', 'Caretakers'], ['/signup?role=guesthouse', 'Guesthouse operators']]} />
          <div>
            <p className="text-sm font-bold text-white">Get the app experience</p>
            <p className="mt-3 text-sm text-ink-300">Search homes, book viewings and pay rent from one place.</p>
            <div className="mt-4 flex max-w-xs items-center gap-2 rounded-xl border border-navy-700 bg-navy-900 px-3.5 py-2.5 text-sm text-ink-300">
              <Search className="h-4 w-4 text-accent-400" />
              Find your next home
            </div>
          </div>
        </div>
        <div className="border-t border-navy-800 py-5 text-center text-xs text-ink-400">
          © {new Date().getFullYear()} Brathamatu. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  const navigate = useNavigate();
  return (
    <div>
      <p className="text-sm font-bold text-white">{title}</p>
      <ul className="mt-3 space-y-2.5">
        {links.map(([to, label]) => (
          <li key={to + label}>
            <button onClick={() => navigate(to)} className="text-sm text-ink-300 transition hover:text-white">{label}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
