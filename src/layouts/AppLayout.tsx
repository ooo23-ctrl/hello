import { useMemo, useState } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Building2, Users, FileSignature, Wallet, Receipt, Wrench,
  Settings, Bell, Search, Menu, X, ChevronDown, LogOut, HelpCircle, Plus,
  Home, Building, ShieldCheck, CalendarDays, ReceiptText, BarChart3, Globe,
  CreditCard, Tags, ClipboardList, Heart, ChevronRight
} from 'lucide-react';
import { useAuth, ROLE_LABELS } from '@/lib/auth';
import { Dropdown, DropdownItem, Chevron, Modal, toast } from '@/components/ui';
import { authApi } from '@/lib/api';
import type { PortalRole } from '@/lib/types';

interface NavItem { to: string; label: string; icon: React.ReactNode; badge?: string }
interface NavGroup { title: string; accent: string; items: NavItem[] }

function navForRole(role: PortalRole, orgName: string): NavGroup[] {
  if (role === 'landlord') {
    return [
      { title: 'Overview', accent: 'text-brand-600', items: [
        { to: '/app', label: 'Dashboard', icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
        { to: '/app/properties', label: 'Properties & Units', icon: <Building2 className="h-4.5 w-4.5" /> },
        { to: '/app/occupancy', label: 'Occupancy', icon: <BarChart3 className="h-4.5 w-4.5" /> }
      ]},
      { title: 'Leasing', accent: 'text-teal-600', items: [
        { to: '/app/tenants', label: 'Tenants', icon: <Users className="h-4.5 w-4.5" /> },
        { to: '/app/leases', label: 'Leases', icon: <FileSignature className="h-4.5 w-4.5" /> }
      ]},
      { title: 'Finance', accent: 'text-accent-600', items: [
        { to: '/app/invoices', label: 'Invoices', icon: <Receipt className="h-4.5 w-4.5" /> },
        { to: '/app/payments', label: 'Payments', icon: <Wallet className="h-4.5 w-4.5" /> },
        { to: '/app/expenses', label: 'Expenses', icon: <CreditCard className="h-4.5 w-4.5" /> }
      ]},
      { title: 'Operations', accent: 'text-lavender-600', items: [
        { to: '/app/maintenance', label: 'Maintenance', icon: <Wrench className="h-4.5 w-4.5" /> },
        { to: '/app/documents', label: 'Documents', icon: <ClipboardList className="h-4.5 w-4.5" /> },
        { to: '/app/settings', label: 'Settings', icon: <Settings className="h-4.5 w-4.5" /> }
      ]}
    ];
  }
  if (role === 'tenant') {
    return [
      {title: 'My Home', accent: 'text-teal-600', items: [
        { to: '/app', label: 'My Home', icon: <Home className="h-4.5 w-4.5" /> },
        { to: '/app/payments', label: 'Payments & Receipts', icon: <Wallet className="h-4.5 w-4.5" /> },
        { to: '/app/leases', label: 'My Lease', icon: <FileSignature className="h-4.5 w-4.5" /> },
        { to: '/app/maintenance', label: 'Maintenance', icon: <Wrench className="h-4.5 w-4.5" /> },
        { to: '/app/documents', label: 'Documents', icon: <ClipboardList className="h-4.5 w-4.5" /> }
      ]},
      { title: 'Marketplace', accent: 'text-accent-600', items: [
        { to: '/search', label: 'Browse Properties', icon: <Search className="h-4.5 w-4.5" /> },
        { to: '/app/favourites', label: 'Saved Properties', icon: <Heart className="h-4.5 w-4.5" /> }
      ]}    ];
  }
  if (role === 'owner') {
    return [
      { title: 'Portfolio', accent: 'text-brand-600', items: [
        { to: '/app', label: 'Performance', icon: <BarChart3 className="h-4.5 w-4.5" /> },
        { to: '/app/properties', label: 'Owned Properties', icon: <Building2 className="h-4.5 w-4.5" /> },
        { to: '/app/payments', label: 'Collections', icon: <Wallet className="h-4.5 w-4.5" /> },
        { to: '/app/documents', label: 'Statements', icon: <ReceiptText className="h-4.5 w-4.5" /> }
      ]}
    ];
  }
  if (role === 'caretaker') {
    return [
      { title: 'Daily Work', accent: 'text-accent-600', items: [
        { to: '/app', label: 'My Assignments', icon: <ClipboardList className="h-4.5 w-4.5" /> },
        { to: '/app/maintenance', label: 'Maintenance Tasks', icon: <Wrench className="h-4.5 w-4.5" /> },
        { to: '/app/properties', label: 'Assigned Properties', icon: <Building className="h-4.5 w-4.5" /> },
        { to: '/app/occupancy', label: 'Inspections', icon: <CalendarDays className="h-4.5 w-4.5" /> }
      ]}
    ];
  }
  if (role === 'guesthouse') {
    return [
      { title: 'Operations', accent: 'text-teal-600', items: [
        { to: '/app', label: 'Front Desk', icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
        { to: '/app/reservations', label: 'Reservations', icon: <CalendarDays className="h-4.5 w-4.5" /> },
        { to: '/app/leases', label: 'Rooms & Rates', icon: <Building className="h-4.5 w-4.5" /> },
        { to: '/app/maintenance', label: 'Housekeeping', icon: <Wrench className="h-4.5 w-4.5" /> }
      ]},
      { title: 'Marketplace', accent: 'text-accent-600', items: [
        { to: '/search?type=guesthouse', label: 'My Listings', icon: <Search className="h-4.5 w-4.5" /> }
      ]}
    ];
  }
  // superadmin
  return [
    { title: 'Platform', accent: 'text-lavender-600', items: [
      { to: '/app', label: 'Command Centre', icon: <ShieldCheck className="h-4.5 w-4.5" /> },
      { to: '/app/organizations', label: 'Organizations', icon: <Building2 className="h-4.5 w-4.5" /> },
      { to: '/app/subscriptions', label: 'Subscriptions & Billing', icon: <CreditCard className="h-4.5 w-4.5" /> }
    ]},
    { title: 'Marketplace', accent: 'text-brand-600', items: [
      { to: '/app/occupancy', label: 'Marketplace Analytics', icon: <BarChart3 className="h-4.5 w-4.5" /> },
      { to: '/search', label: 'Listing Approvals', icon: <Globe className="h-4.5 w-4.5" /> },
      { to: '/app/tenants', label: 'User Administration', icon: <Users className="h-4.5 w-4.5" /> },
      { to: '/app/expenses', label: 'Promo Codes', icon: <Tags className="h-4.5 w-4.5" /> }
    ]}
  ];
}

export function AppLayout() {
  const { profile, organization, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const role = profile?.role ?? 'landlord';
  const orgName = organization?.name ?? 'My Portfolio';
  const groups = useMemo(() => navForRole(role, orgName), [role, orgName]);

  if (!profile) return null;

  const currentGroup = groups.find((g) => g.items.some((i) => i.to === location.pathname));

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
    toast('info', 'Signed out. See you soon!');
  };

  return (
    <div className="flex min-h-screen bg-ink-50">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-navy-950 transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-navy-800 px-5">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-teal-500">
              <Building2 className="h-4.5 w-4.5 text-white" />
            </span>
            <span className="font-display text-lg font-bold text-white">Bratha<span className="text-accent-400">matu</span></span>
          </Link>
          <button className="text-ink-300 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Org switcher */}
        <div className="px-3 pt-3">
          <Dropdown align="left" trigger={
            <span className="flex w-full items-center gap-2.5 rounded-xl bg-navy-800/70 px-3 py-2.5 transition hover:bg-navy-700">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/20 text-sm font-bold text-teal-300">
                {orgName.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{orgName}</span>
                <span className="block text-[11px] text-ink-300">{ROLE_LABELS[role]}</span>
              </span>
              <Chevron open={false} />
            </span>
          }>
            {(close) => (
              <>
                <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Organization</div>
                <DropdownItem icon={<Building2 className="h-4 w-4" />} onClick={close}>{orgName}</DropdownItem>
                <div className="my-1 h-px bg-ink-100" />
                <DropdownItem icon={<Settings className="h-4 w-4" />} onClick={() => { navigate('/app/settings'); close(); }}>
                  Organization settings
                </DropdownItem>
                <DropdownItem icon={<Plus className="h-4 w-4" />} onClick={() => { toast('info', 'Multi-organization switching arrives with the backend org API.'); close(); }}>
                  Add organization
                </DropdownItem>
              </>
            )}
          </Dropdown>
        </div>

        <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-6" style={{ maxHeight: 'calc(100vh - 11rem)' }}>
          {groups.map((group) => (
            <div key={group.title}>
              <p className={`px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider ${group.accent} opacity-90`}>{group.title}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/app'}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-gradient-to-r from-brand-600/90 to-brand-600/60 text-white shadow-soft'
                          : 'text-ink-300 hover:bg-navy-800 hover:text-white'
                      }`}
                  >
                    {item.icon}
                    {item.label}
                    <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-0 transition group-hover:opacity-50" />
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-30 bg-navy-950/60 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-100 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-ink-600 hover:bg-ink-100 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>

          {/* Global search */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              placeholder="Search properties, tenants, invoices…"
              className="w-full rounded-xl border border-ink-200 bg-ink-50 py-2 pl-10 pr-14 text-sm transition focus:border-brand-400 focus:bg-white focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const v = (e.target as HTMLInputElement).value.trim();
                  navigate(v ? `/search?q=${encodeURIComponent(v)}` : '/search');
                }
              }}
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-ink-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-ink-400">↵</kbd>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <Link to="/search" className="rounded-lg p-2 text-ink-500 hover:bg-ink-100 md:hidden" aria-label="Search">
              <Search className="h-5 w-5" />
            </Link>
            <QuickAction />
            <Dropdown trigger={
              <span className="relative rounded-lg p-2 text-ink-500 transition hover:bg-ink-100">
                <Bell className="h-5 w-5" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-coral-500" />
              </span>
            }>
              {() => (
                <div className="w-80">
                  <p className="px-3 py-2 text-sm font-bold text-ink-900">Notifications</p>
                  <div className="space-y-1">
                    {[
                      ['Rent payment received', 'KSh 78,000 from Wanjiru Kamau · just now', 'text-teal-600'],
                      ['Maintenance update', 'Bathroom leak in B2 moved to in-progress', 'text-accent-600'],
                      ['Lease expiring', 'Fatuma Ali lease ends in 30 days', 'text-gold-600']
                    ].map(([t, b, c]) => (
                      <div key={t} className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 transition hover:bg-ink-50">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${c.replace('text-', 'bg-')}`} />
                        <div>
                          <p className="text-sm font-semibold text-ink-800">{t}</p>
                          <p className="text-xs text-ink-500">{b}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Dropdown>

            {/* Profile */}
            <Dropdown trigger={
              <span className="flex items-center gap-2 rounded-lg py-1.5 pl-1.5 pr-2.5 transition hover:bg-ink-100">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-teal-500 text-sm font-bold text-white">
                  {(profile.full_name ?? profile.email ?? 'U').charAt(0).toUpperCase()}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-32 truncate text-sm font-semibold text-ink-800">{profile.full_name ?? 'My account'}</span>
                  <span className="block text-[11px] text-ink-500">{ROLE_LABELS[role]}</span>
                </span>
                <ChevronDown className="hidden h-4 w-4 text-ink-400 sm:block" />
              </span>
            }>
              {(close) => (
                <>
                  <div className="px-3 py-2">
                    <p className="text-sm font-bold text-ink-900">{profile.full_name}</p>
                    <p className="text-xs text-ink-500">{profile.email}</p>
                  </div>
                  <div className="my-1 h-px bg-ink-100" />
                  <DropdownItem icon={<Settings className="h-4 w-4" />} onClick={() => { navigate('/app/settings'); close(); }}>Settings</DropdownItem>
                  <DropdownItem icon={<HelpCircle className="h-4 w-4" />} onClick={() => { toast('info', 'Support chat is coming with the backend messaging API.'); close(); }}>Help & support</DropdownItem>
                  <div className="my-1 h-px bg-ink-100" />
                  <DropdownItem icon={<LogOut className="h-4 w-4" />} onClick={handleSignOut}>Sign out</DropdownItem>
                </>
              )}
            </Dropdown>
          </div>
        </header>

        {/* Breadcrumbs */}
        <div className="flex items-center gap-1.5 border-b border-ink-100 bg-white px-4 py-2.5 text-xs sm:px-6">
          <Link to="/app" className="font-medium text-ink-500 hover:text-brand-700">Portal</Link>
          {currentGroup && (
            <>
              <ChevronRight className="h-3 w-3 text-ink-300" />
              <span className="text-ink-400">{currentGroup.title}</span>
            </>
          )}
          <ChevronRight className="h-3 w-3 text-ink-300" />
          <span className="font-semibold text-ink-800">{currentGroup?.items.find((i) => i.to === location.pathname)?.label ?? 'Dashboard'}</span>
        </div>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function QuickAction() {
  const { profile } = useAuth();
  const role = profile?.role ?? 'landlord';
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const actions: Record<PortalRole, [string, string, React.ReactNode][]> = {
    landlord: [
      ['New invoice', '/app/invoices?new=1', <Receipt key="a" className="h-4 w-4" />],
      ['Record payment', '/app/payments?record=1', <Wallet key="b" className="h-4 w-4" />],
      ['Log maintenance', '/app/maintenance?new=1', <Wrench key="c" className="h-4 w-4" />]
    ],
    tenant: [['Pay rent', '/app/payments', <Wallet key="a" className="h-4 w-4" />]],
    owner: [['View statement', '/app/documents', <ReceiptText key="a" className="h-4 w-4" />]],
    caretaker: [['Log task', '/app/maintenance?new=1', <Wrench key="a" className="h-4 w-4" />]],
    guesthouse: [['New reservation', '/app/reservations?new=1', <CalendarDays key="a" className="h-4 w-4" />]],
    superadmin: [['Manage orgs', '/app/organizations', <Building2 key="a" className="h-4 w-4" />]]
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)}
        className="hidden items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-brand transition hover:bg-brand-700 sm:flex">
        <Plus className="h-4 w-4" /> Quick action
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-52 rounded-xl2 border border-ink-100 bg-white p-1.5 shadow-lift animate-scale-in">
            {actions[role].map(([label, to, icon]) => (
              <button key={label} onClick={() => { navigate(to); setOpen(false); }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-brand-50 hover:text-brand-800">
                {icon} {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
