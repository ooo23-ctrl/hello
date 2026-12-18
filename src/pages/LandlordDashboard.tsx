import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Wallet, TrendingUp, Building2, AlertTriangle, ArrowRight,
  CalendarClock, Receipt, Percent, Wrench
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, AreaChart, Area, Legend
} from 'recharts';
import { pmsApi, marketplaceApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney, formatCompactMoney } from '@/lib/money';
import { Stat, PageHeader, StatusBadge, ErrorState, Skeleton } from '@/components/ui';

const PIE_COLORS = ['#245be0', '#04c3ac', '#f97316', '#8e72e5', '#f3ad23', '#f3464a'];

const tooltipStyle = {
  borderRadius: 12, border: '1px solid #eceef1', fontSize: 12,
  boxShadow: '0 10px 30px -12px rgba(16,24,40,.18)'
};

export function LandlordDashboard() {
  const { profile, organization } = useAuth();
  const orgId = profile?.org_id ?? '';

  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: !!orgId });
  const leases = useQuery({ queryKey: ['pms', 'leases', orgId], queryFn: () => pmsApi.leases(orgId), enabled: !!orgId });
  const invoices = useQuery({ queryKey: ['pms', 'invoices', orgId], queryFn: () => pmsApi.invoices(orgId), enabled: !!orgId });
  const payments = useQuery({ queryKey: ['pms', 'payments', orgId], queryFn: () => pmsApi.payments(orgId), enabled: !!orgId });
  const maintenance = useQuery({ queryKey: ['pms', 'maintenance', orgId], queryFn: () => pmsApi.maintenance(orgId), enabled: !!orgId });
  const expenses = useQuery({ queryKey: ['pms', 'expenses', orgId], queryFn: () => pmsApi.expenses(orgId), enabled: !!orgId });
  const listings = useQuery({ queryKey: ['mp', 'org-listings'], queryFn: () => marketplaceApi.search({ perPage: 50 }) });

  if (!orgId) {
    return (
      <div className="rounded-xl2 border border-gold-200 bg-gold-50 p-6 text-sm text-gold-800">
        Your account is not linked to an organization yet. Sign up again choosing "Landlord" to create one, or contact support.
      </div>
    );
  }

  const loading = units.isLoading || invoices.isLoading;
  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (units.error || invoices.error) {
    return <ErrorState message="Could not load dashboard data." onRetry={() => window.location.reload()} />;
  }

  const unitList = units.data ?? [];
  const invoiceList = invoices.data ?? [];
  const leaseList = leases.data ?? [];
  const paymentList = payments.data ?? [];
  const expenseList = expenses.data ?? [];
  const maintenanceList = maintenance.data ?? [];

  const occupied = unitList.filter((u) => u.status === 'occupied').length;
  const occupancyRate = unitList.length ? Math.round((occupied / unitList.length) * 100) : 0;
  const monthlyPotential = unitList.reduce((s, u) => s + u.rent_cents, 0);
  const collected = paymentList.reduce((s, p) => s + p.amount_cents, 0);
  const outstanding = invoiceList.reduce((s, i) => s + (i.amount_cents - i.amount_paid_cents), 0);
  const overdueCount = invoiceList.filter((i) => i.status === 'overdue' || (i.status !== 'paid' && i.due_date < new Date().toISOString().slice(0, 10))).length;
  const openTickets = maintenanceList.filter((m) => m.status !== 'resolved').length;
  const spent = expenseList.reduce((s, e) => s + e.amount_cents, 0);

  // Collections trend: last 6 months from payment dates
  const trend = buildTrend(paymentList);
  // Occupancy pie
  const occupancyPie = [
    { name: 'Occupied', value: occupied },
    { name: 'Vacant', value: unitList.filter((u) => u.status === 'vacant').length },
    { name: 'Maintenance', value: unitList.filter((u) => u.status === 'maintenance').length }
  ].filter((d) => d.value > 0);
  // Property performance
  const byProperty = buildByProperty(unitList);
  // Expense breakdown
  const expensePie = Object.entries(
    expenseList.reduce<Record<string, number>>((acc, e) => { acc[e.category] = (acc[e.category] ?? 0) + e.amount_cents; return acc; }, {})
  ).map(([name, value]) => ({ name, value }));

  const expiringLeases = leaseList
    .filter((l) => l.end_date && l.end_date <= new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good ${greeting()}, ${firstName(profile?.full_name)}`}
        subtitle={`${organization?.name ?? 'Your portfolio'} · ${unitList.length} units · ${tenants.data?.length ?? 0} tenants`}
        actions={
          <>
            <Link to="/app/invoices?new=1" className="btn-primary"><Receipt className="h-4 w-4" /> New invoice</Link>
            <Link to="/app/maintenance?new=1" className="btn-outline"><AlertTriangle className="h-4 w-4" /> Log issue</Link>
          </>
        }
      />

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Collected (all time)" value={formatCompactMoney(collected)} delta={`${paymentList.length} payments`} accent="teal" icon={<Wallet className="h-5 w-5" />} />
        <Stat label="Outstanding rent" value={formatCompactMoney(outstanding)} delta={overdueCount ? `${overdueCount} overdue invoice${overdueCount > 1 ? 's' : ''}` : 'All on schedule'} accent={overdueCount ? 'coral' : 'brand'} icon={<TrendingUp className="h-5 w-5" />} />
        <Stat label="Occupancy" value={`${occupancyRate}%`} delta={`${occupied} of ${unitList.length} units occupied`} accent="brand" icon={<Percent className="h-5 w-5" />} />
        <Stat label="Monthly rent roll" value={formatCompactMoney(monthlyPotential)} delta={`${openTickets} open maintenance`} accent="accent" icon={<Building2 className="h-5 w-5" />} />
      </div>

      {/* Charts row */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-ink-900">Collections trend</h3>
              <p className="text-xs text-ink-500">Monthly rent received over the last 6 months</p>
            </div>
            <span className="badge bg-teal-50 text-teal-700">{formatCompactMoney(collected)} total</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={trend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="collGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#245be0" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#245be0" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eceef1" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v: number) => `${Math.round(v / 100000) / 10}M`} tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} width={44} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(Number(v))} />
              <Area type="monotone" dataKey="amount" stroke="#245be0" strokeWidth={2.5} fill="url(#collGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900">Occupancy mix</h3>
          <p className="text-xs text-ink-500">Current unit status</p>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={occupancyPie} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3} strokeWidth={0}>
                {occupancyPie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Property performance */}
        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900">Property performance</h3>
          <p className="text-xs text-ink-500">Monthly rent roll by property</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byProperty} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eceef1" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v: number) => `${Math.round(v / 1000000)}M`} tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(Number(v))} cursor={{ fill: 'rgba(36,91,224,.06)' }} />
              <Bar dataKey="rent" radius={[6, 6, 0, 0]}>
                {byProperty.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Expense breakdown */}
        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900">Expenses by category</h3>
          <p className="text-xs text-ink-500">{formatCompactMoney(spent)} recorded spend</p>
          {expensePie.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={expensePie} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3} strokeWidth={0}>
                  {expensePie.map((_, i) => <Cell key={i} fill={PIE_COLORS[(i + 2) % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(Number(v))} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="py-12 text-center text-sm text-ink-400">No expenses recorded yet.</p>}
        </div>
      </div>

      {/* Lists row */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink-900">Leases expiring soon</h3>
            <CalendarClock className="h-4 w-4 text-gold-500" />
          </div>
          <div className="space-y-2.5">
            {expiringLeases.length ? expiringLeases.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-ink-800">Unit {unitList.find((u) => u.id === l.unit_id)?.label ?? '—'}</p>
                  <p className="text-xs text-ink-500">Ends {l.end_date}</p>
                </div>
                <StatusBadge value={l.status} />
              </div>
            )) : <p className="py-6 text-center text-sm text-ink-400">No leases expiring in the next 60 days.</p>}
            <Link to="/app/leases" className="flex items-center gap-1 pt-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
              Manage leases <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink-900">Recent payments</h3>
            <Wallet className="h-4 w-4 text-teal-500" />
          </div>
          <div className="space-y-2.5">
            {paymentList.slice(0, 4).map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-ink-800">{formatMoney(p.amount_cents)}</p>
                  <p className="text-xs uppercase text-ink-500">{p.method} · {p.reference ?? '—'}</p>
                </div>
                <span className="text-xs text-ink-500">{p.paid_on}</span>
              </div>
            ))}
            {!paymentList.length && <p className="py-6 text-center text-sm text-ink-400">No payments yet.</p>}
            <Link to="/app/payments" className="flex items-center gap-1 pt-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
              All payments <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink-900">Open maintenance</h3>
            <Wrench className="h-4 w-4 text-lavender-500" />
          </div>
          <div className="space-y-2.5">
            {maintenanceList.filter((m) => m.status !== 'resolved').slice(0, 4).map((m) => (
              <div key={m.id} className="rounded-lg bg-ink-50 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-ink-800">{m.title}</p>
                  <StatusBadge value={m.priority} />
                </div>
                <p className="mt-0.5 text-xs text-ink-500">Unit {unitList.find((u) => u.id === m.unit_id)?.label ?? '—'} · {m.status.replace('_', ' ')}</p>
              </div>
            ))}
            {!openTickets && <p className="py-6 text-center text-sm text-ink-400">Nothing needs attention. Well done!</p>}
            <Link to="/app/maintenance" className="flex items-center gap-1 pt-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
              Maintenance board <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Public listings snapshot */}
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-ink-900">Marketplace listings</h3>
            <p className="text-xs text-ink-500">Your public listings performance snapshot</p>
          </div>
          <Link to="/search" className="btn-outline !py-2">View marketplace</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {(listings.data?.items ?? []).slice(0, 3).map((p) => (
            <Link key={p.id} to={`/property/${p.id}`} className="group rounded-xl2 border border-ink-100 p-4 transition hover:border-brand-300 hover:shadow-card">
              <p className="truncate font-semibold text-ink-800 group-hover:text-brand-700">{p.title}</p>
              <p className="mt-1 text-sm text-ink-500">{formatMoney(p.price_monthly)}/mo · {p.views_count.toLocaleString()} views</p>
              <div className="mt-2 flex gap-1.5">
                {p.verified && <StatusBadge value="verified" />}
                {p.featured && <StatusBadge value="featured" />}
              </div>
            </Link>
          ))}
          {!listings.data?.items.length && <p className="text-sm text-ink-400">No public listings linked to your account yet.</p>}
        </div>
      </div>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

function firstName(name: string | null | undefined) {
  return name?.split(' ')[0] ?? 'there';
}

function buildTrend(payments: { amount_cents: number; paid_on: string }[]) {
  const months: { key: string; month: string; amount: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: d.toISOString().slice(0, 7), month: d.toLocaleString('en', { month: 'short' }), amount: 0 });
  }
  payments.forEach((p) => {
    const m = months.find((x) => x.key === p.paid_on.slice(0, 7));
    if (m) m.amount += p.amount_cents;
  });
  return months;
}

function buildByProperty(units: { property_id: string; rent_cents: number }[]) {
  const map: Record<string, number> = {};
  units.forEach((u) => { map[u.property_id] = (map[u.property_id] ?? 0) + u.rent_cents; });
  return Object.entries(map).map(([pid, rent], i) => ({ name: `Prop ${i + 1}`, rent }));
}
