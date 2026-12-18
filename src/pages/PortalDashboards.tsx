import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Home, Wallet, CalendarClock, Wrench, ArrowRight, LogIn, LogOut, Receipt, Building2, ShieldCheck, ClipboardList } from 'lucide-react';
import { pmsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney, formatCompactMoney, todayIso } from '@/lib/money';
import { PageHeader, Stat, StatusBadge, EmptyState, Skeleton } from '@/components/ui';

/** Tenant portal — my home, balance, lease and quick actions. */
export function TenantDashboard() {
  const { profile, organization } = useAuth();
  const orgId = profile?.org_id ?? '';

  const leases = useQuery({ queryKey: ['pms', 'leases', orgId], queryFn: () => pmsApi.leases(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: !!orgId });
  const invoices = useQuery({ queryKey: ['pms', 'invoices', orgId], queryFn: () => pmsApi.invoices(orgId), enabled: !!orgId });

  if (leases.isLoading || units.isLoading) return <Skeleton className="h-96" />;

  const myLease = (leases.data ?? []).find((l) => l.tenant_id === (tenants.data ?? []).find((t) => t.full_name === profile?.full_name)?.id)
    ?? (leases.data ?? [])[0];
  const myUnit = myLease ? (units.data ?? []).find((u) => u.id === myLease.unit_id) : undefined;
  const balance = (invoices.data ?? []).reduce((s, i) => s + (i.amount_cents - i.amount_paid_cents), 0);
  const nextDue = (invoices.data ?? []).filter((i) => i.amount_cents > i.amount_paid_cents).sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
  const openTickets = useOpenTickets(orgId);

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome home, ${firstName(profile?.full_name)}`}
        subtitle={myUnit ? `Unit ${myUnit.label} · your lease runs to ${myLease?.end_date ?? '—'}` : 'Your rental home at a glance'} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Rent balance" value={formatMoney(balance)} accent={balance > 0 ? 'coral' : 'teal'} icon={<Wallet className="h-5 w-5" />} />
        <Stat label="Monthly rent" value={myLease ? formatMoney(myLease.rent_cents) : '—'} accent="brand" icon={<Home className="h-5 w-5" />} />
        <Stat label="Lease ends" value={myLease?.end_date ?? '—'} accent="gold" icon={<CalendarClock className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink-900">Next payment</h3>
            <Wallet className="h-4 w-4 text-teal-500" />
          </div>
          {nextDue ? (
            <div className="rounded-xl2 bg-gradient-to-r from-brand-600 to-teal-600 p-5 text-white">
              <p className="text-sm opacity-90">{nextDue.title}</p>
              <p className="mt-1 font-display text-3xl font-bold">{formatMoney(nextDue.amount_cents - nextDue.amount_paid_cents)}</p>
              <p className="mt-1 text-sm opacity-90">Due {nextDue.due_date}</p>
              <button className="btn mt-4 bg-white text-brand-700 shadow-soft hover:bg-brand-50">
                Pay with M-Pesa
              </button>
              <p className="mt-2 text-[11px] opacity-75">M-Pesa checkout activates with the payments API.</p>
            </div>
          ) : (
            <div className="rounded-xl2 border border-teal-200 bg-teal-50 p-5 text-center">
              <ShieldCheck className="mx-auto h-8 w-8 text-teal-600" />
              <p className="mt-2 font-semibold text-teal-900">You're all paid up</p>
              <p className="text-sm text-teal-700">No outstanding invoices on your account.</p>
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink-900">Quick actions</h3>
            <Wrench className="h-4 w-4 text-accent-500" />
          </div>
          <div className="space-y-2.5">
            {([
              ['Report a maintenance issue', '/app/maintenance?new=1', <Wrench key="1" className="h-4 w-4" />],
              ['View receipts', '/app/documents', <Receipt key="2" className="h-4 w-4" />],
              ['Browse marketplace', '/search', <Building2 key="3" className="h-4 w-4" />]
            ] as [string, string, React.ReactNode][]).map(([label, to, icon]) => (
              <Link key={label} to={to} className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3 text-sm font-semibold text-ink-700 transition hover:bg-brand-50 hover:text-brand-800">
                <span className="flex items-center gap-2.5">{icon}{label}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ))}
            <p className="pt-1 text-xs text-ink-400">{openTickets} open maintenance request{openTickets === 1 ? '' : 's'} on your account</p>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-display font-bold text-ink-900">Notices</h3>
        <div className="mt-3 space-y-2.5">
          <Notice text="Water maintenance scheduled for Saturday 9am–1pm. Kindly store water in advance." tag="Maintenance" />
          <Notice text="Rent for this month is due on the 5th. Pay via M-Pesa to receive an instant receipt." tag="Rent" />
        </div>
      </div>
    </div>
  );
}

function Notice({ text, tag }: { text: string; tag: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-ink-50 px-4 py-3">
      <span className="badge bg-accent-100 text-accent-700 shrink-0">{tag}</span>
      <p className="text-sm text-ink-700">{text}</p>
    </div>
  );
}

/** Owner portal — portfolio performance, collections and statements. */
export function OwnerDashboard() {
  const { profile, organization } = useAuth();
  const orgId = profile?.org_id ?? '';

  const invoices = useQuery({ queryKey: ['pms', 'invoices', orgId], queryFn: () => pmsApi.invoices(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const expenses = useQuery({ queryKey: ['pms', 'expenses', orgId], queryFn: () => pmsApi.expenses(orgId), enabled: !!orgId });

  if (invoices.isLoading) return <Skeleton className="h-96" />;

  const invoiceList = invoices.data ?? [];
  const collected = invoiceList.reduce((s, i) => s + i.amount_paid_cents, 0);
  const outstanding = invoiceList.reduce((s, i) => s + (i.amount_cents - i.amount_paid_cents), 0);
  const rentRoll = (units.data ?? []).reduce((s, u) => s + u.rent_cents, 0);
  const expensesTotal = (expenses.data ?? []).reduce((s, e) => s + e.amount_cents, 0);
  const occupied = (units.data ?? []).filter((u) => u.status === 'occupied').length;

  return (
    <div className="space-y-6">
      <PageHeader title="Owner performance" subtitle={`${organization?.name ?? 'Your portfolio'} · managed by your property manager`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Collected to date" value={formatCompactMoney(collected)} accent="teal" icon={<Wallet className="h-5 w-5" />} />
        <Stat label="Outstanding" value={formatCompactMoney(outstanding)} accent="coral" icon={<Receipt className="h-5 w-5" />} />
        <Stat label="Monthly rent roll" value={formatCompactMoney(rentRoll)} accent="brand" icon={<Building2 className="h-5 w-5" />} />
        <Stat label="Occupancy" value={units.data?.length ? `${Math.round((occupied / units.data.length) * 100)}%` : '—'} accent="accent" icon={<Home className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900">Collections by invoice</h3>
          <div className="mt-4 space-y-2.5">
            {invoiceList.slice(0, 6).map((i) => {
              const pct = Math.round((i.amount_paid_cents / i.amount_cents) * 100);
              return (
                <div key={i.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink-700">{i.number} · {i.title}</span>
                    <span className="font-semibold text-ink-900">{formatMoney(i.amount_paid_cents)} / {formatMoney(i.amount_cents)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-100">
                    <div className={`h-full rounded-full transition-all ${pct === 100 ? 'bg-teal-500' : pct > 0 ? 'bg-gold-400' : 'bg-ink-200'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {!invoiceList.length && <p className="py-6 text-center text-sm text-ink-400">No invoices yet.</p>}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900">Net performance</h3>
          <div className="mt-4 space-y-3 text-sm">
            <Line label="Gross collections" value={formatMoney(collected)} color="text-teal-700" />
            <Line label="Operating expenses" value={`−${formatMoney(expensesTotal)}`} color="text-coral-600" />
            <div className="border-t border-ink-100 pt-3">
              <Line label="Net to owner" value={formatMoney(collected - expensesTotal)} color="text-ink-900 font-bold" />
            </div>
          </div>
          <Link to="/app/documents" className="btn-outline mt-5 w-full">View full statement</Link>
        </div>
      </div>
    </div>
  );
}

function Line({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-500">{label}</span>
      <span className={`font-semibold ${color}`}>{value}</span>
    </div>
  );
}

/** Caretaker portal — assigned properties, daily tasks and incidents. */
export function CaretakerDashboard() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';

  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const properties = useQuery({ queryKey: ['pms', 'properties', orgId], queryFn: () => pmsApi.properties(orgId), enabled: !!orgId });
  const maintenance = useQuery({ queryKey: ['pms', 'maintenance', orgId], queryFn: () => pmsApi.maintenance(orgId), enabled: !!orgId });

  if (units.isLoading) return <Skeleton className="h-96" />;

  const unitList = units.data ?? [];
  const tasks = (maintenance.data ?? []).filter((m) => m.status !== 'resolved');

  return (
    <div className="space-y-6">
      <PageHeader title={`On duty — ${firstName(profile?.full_name)}`} subtitle="Your assigned properties and today's tasks" />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Assigned properties" value={String(properties.data?.length ?? 0)} accent="brand" icon={<Building2 className="h-5 w-5" />} />
        <Stat label="Units on site" value={String(unitList.length)} accent="teal" icon={<Home className="h-5 w-5" />} />
        <Stat label="Open tasks" value={String(tasks.length)} accent="accent" icon={<ClipboardList className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink-900">Daily inspection checklist</h3>
            <CalendarClock className="h-4 w-4 text-gold-500" />
          </div>
          <div className="space-y-2">
            {['Gate log reviewed and signed', 'Corridors and common areas checked', 'Water tanks and pumps inspected', 'Meter readings captured', 'Vacant units locked and verified'].map((task, i) => (
              <label key={task} className="flex cursor-pointer items-center gap-3 rounded-lg bg-ink-50 px-4 py-3 text-sm transition hover:bg-teal-50">
                <input type="checkbox" defaultChecked={i < 2} className="h-4 w-4 rounded accent-teal-600" />
                <span className={i < 2 ? 'text-ink-400 line-through' : 'text-ink-700'}>{task}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink-900">Assigned maintenance</h3>
            <Wrench className="h-4 w-4 text-accent-500" />
          </div>
          <div className="space-y-2.5">
            {tasks.length ? tasks.slice(0, 5).map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-ink-800">{m.title}</p>
                  <p className="text-xs text-ink-500">
                    Unit {(unitList.find((u) => u.id === m.unit_id))?.label ?? 'common'} · {m.status.replace('_', ' ')}
                  </p>
                </div>
                <StatusBadge value={m.priority} />
              </div>
            )) : <p className="py-6 text-center text-sm text-ink-400">No open tasks. Great work!</p>}
            <Link to="/app/maintenance" className="flex items-center gap-1 pt-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
              Open maintenance board <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {!unitList.length && (
        <EmptyState icon={<Building2 className="h-7 w-7" />} title="No assignments yet"
          message="Once your manager assigns you to properties, they'll show up here with daily tasks." />
      )}
    </div>
  );
}

function useOpenTickets(orgId: string) {
  const maintenance = useQuery({ queryKey: ['pms', 'maintenance', orgId], queryFn: () => pmsApi.maintenance(orgId), enabled: !!orgId });
  return (maintenance.data ?? []).filter((m) => m.status !== 'resolved').length;
}

function firstName(name: string | null | undefined) {
  return name?.split(' ')[0] ?? 'there';
}
