import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, CreditCard, Wrench, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { pmsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney, majorToCents } from '@/lib/money';
import { PageHeader, Modal, EmptyState, ErrorState, Spinner, toast, StatusBadge, Stat } from '@/components/ui';
import type { Expense, MaintenanceRequest } from '@/lib/types';

// ---------- Expenses ----------
export function ExpensesPage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);

  const expenses = useQuery({ queryKey: ['pms', 'expenses', orgId], queryFn: () => pmsApi.expenses(orgId), enabled: !!orgId });
  const list = expenses.data ?? [];
  const total = list.reduce((s, e) => s + e.amount_cents, 0);

  return (
    <div>
      <PageHeader title="Expenses" subtitle="Operating costs across your portfolio"
        actions={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> Log expense</button>} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Total recorded" value={formatMoney(total)} accent="coral" icon={<CreditCard className="h-5 w-5" />} />
        <Stat label="Entries" value={String(list.length)} accent="brand" icon={<CreditCard className="h-5 w-5" />} />
      </div>

      {expenses.isLoading ? (
        <div className="mt-6 space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-14" />)}</div>
      ) : expenses.error ? (
        <div className="mt-6"><ErrorState message="Could not load expenses." onRetry={() => expenses.refetch()} /></div>
      ) : !list.length ? (
        <div className="mt-6">
          <EmptyState icon={<CreditCard className="h-7 w-7" />} title="No expenses logged"
            message="Track repairs, utilities and services here to understand true portfolio profitability."
            action={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> Log expense</button>} />
        </div>
      ) : (
        <div className="card mt-6 divide-y divide-ink-50">
          {list.map((e: Expense) => (
            <div key={e.id} className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-coral-50 p-2.5 text-coral-600"><CreditCard className="h-4 w-4" /></span>
                <div>
                  <p className="font-semibold text-ink-800">{e.description}</p>
                  <p className="text-xs text-ink-500">{e.category} · {e.spent_on}</p>
                </div>
              </div>
              <p className="font-display font-bold text-coral-600">−{formatMoney(e.amount_cents)}</p>
            </div>
          ))}
        </div>
      )}

      <NewExpenseModal open={showNew} onClose={() => setShowNew(false)} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
    </div>
  );
}

function NewExpenseModal({ open, onClose, orgId, onDone }: { open: boolean; onClose: () => void; orgId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ category: 'maintenance', description: '', amount: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await pmsApi.createExpense({ orgId, category: form.category, description: form.description, amountCents: majorToCents(Number(form.amount)) });
      toast('success', 'Expense logged');
      onClose();
      setForm({ category: 'maintenance', description: '', amount: '' });
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not log expense');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Log an expense">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Category</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input">
            {['maintenance', 'utilities', 'security', 'staff', 'insurance', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Description</label>
          <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" placeholder="e.g. Plumbing repairs — B2" />
        </div>
        <div>
          <label className="label">Amount (KSh)</label>
          <input required type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input" />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Log expense
        </button>
      </form>
    </Modal>
  );
}

// ---------- Maintenance (kanban board) ----------
export function MaintenancePage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [params] = useState(new URLSearchParams(window.location.search));
  const [showNew, setShowNew] = useState(params.get('new') === '1');
  const [filter, setFilter] = useState<'all' | MaintenanceRequest['priority']>('all');

  const maintenance = useQuery({ queryKey: ['pms', 'maintenance', orgId], queryFn: () => pmsApi.maintenance(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: !!orgId });

  const list = (maintenance.data ?? []).filter((m) => filter === 'all' || m.priority === filter);
  const open = list.filter((m) => m.status === 'open');
  const inProgress = list.filter((m) => m.status === 'in_progress');
  const resolved = list.filter((m) => m.status === 'resolved');

  const move = async (m: MaintenanceRequest, status: MaintenanceRequest['status']) => {
    try {
      await pmsApi.updateMaintenanceStatus(m.id, status);
      toast('success', `Moved to ${status.replace('_', ' ')}`);
      qc.invalidateQueries({ queryKey: ['pms', 'maintenance'] });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update');
    }
  };

  return (
    <div>
      <PageHeader title="Maintenance" subtitle="Track issues from report to resolution"
        actions={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> Log issue</button>} />

      <div className="mb-4 flex flex-wrap gap-1.5">
        {(['all', 'high', 'normal', 'low'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`badge border transition capitalize ${filter === f ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-ink-200 bg-white text-ink-600 hover:border-brand-300'}`}>
            {f === 'all' ? 'All priorities' : f}
          </button>
        ))}
      </div>

      {maintenance.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-64" />)}</div>
      ) : maintenance.error ? (
        <ErrorState message="Could not load maintenance." onRetry={() => maintenance.refetch()} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Column title="Open" icon={<AlertTriangle className="h-4 w-4" />} color="text-accent-600" items={open} onMove={move} units={units.data ?? []} tenants={tenants.data ?? []} />
          <Column title="In progress" icon={<Wrench className="h-4 w-4" />} color="text-brand-600" items={inProgress} onMove={move} units={units.data ?? []} tenants={tenants.data ?? []} />
          <Column title="Resolved" icon={<CheckCircle2 className="h-4 w-4" />} color="text-teal-600" items={resolved} onMove={move} units={units.data ?? []} tenants={tenants.data ?? []} />
        </div>
      )}

      <NewMaintenanceModal open={showNew} onClose={() => setShowNew(false)} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
    </div>
  );
}

function Column({ title, icon, color, items, onMove, units, tenants }: {
  title: string; icon: React.ReactNode; color: string; items: MaintenanceRequest[];
  onMove: (m: MaintenanceRequest, status: MaintenanceRequest['status']) => Promise<void>;
  units: { id: string; label: string }[]; tenants: { id: string; full_name: string }[];
}) {
  return (
    <div className="card flex flex-col bg-ink-50/60 p-4">
      <div className={`mb-3 flex items-center gap-2 ${color}`}>
        {icon}<h3 className="font-display font-bold text-ink-900">{title}</h3>
        <span className="ml-auto badge bg-white text-ink-500 border border-ink-200">{items.length}</span>
      </div>
      <div className="flex-1 space-y-2.5">
        {!items.length && <p className="rounded-xl2 border border-dashed border-ink-200 py-8 text-center text-xs text-ink-400">Empty</p>}
        {items.map((m) => {
          const unit = units.find((u) => u.id === m.unit_id);
          const tenant = tenants.find((t) => t.id === m.tenant_id);
          const next: Record<string, MaintenanceRequest['status']> = { open: 'in_progress', in_progress: 'resolved', resolved: 'open' };
          return (
            <div key={m.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-ink-800">{m.title}</p>
                <StatusBadge value={m.priority} />
              </div>
              {m.detail && <p className="mt-1 line-clamp-2 text-xs text-ink-500">{m.detail}</p>}
              <p className="mt-2 text-[11px] text-ink-400">
                {unit ? `Unit ${unit.label}` : 'General'}{tenant ? ` · reported by ${tenant.full_name}` : ''}
              </p>
              <div className="mt-3 flex gap-1.5">
                <button onClick={() => onMove(m, next[m.status])} className="btn-outline !px-3 !py-1.5 !text-xs">
                  {m.status === 'resolved' ? 'Reopen' : m.status === 'open' ? <><ChevronRight className="h-3.5 w-3.5" /> Start</> : <><CheckCircle2 className="h-3.5 w-3.5" /> Resolve</>}
                </button>
                {m.status === 'open' && (
                  <button onClick={() => onMove(m, 'resolved')} className="btn-ghost !px-3 !py-1.5 !text-xs">Resolve</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NewMaintenanceModal({ open, onClose, orgId, onDone }: { open: boolean; onClose: () => void; orgId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: open });
  const [form, setForm] = useState({ unitId: '', title: '', detail: '', priority: 'normal' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await pmsApi.createMaintenance({
        orgId, propertyId: null, unitId: form.unitId || null, title: form.title, detail: form.detail, priority: form.priority
      });
      toast('success', 'Issue logged');
      onClose();
      setForm({ unitId: '', title: '', detail: '', priority: 'normal' });
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not log issue');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Log a maintenance issue">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Unit (optional)</label>
          <select value={form.unitId} onChange={(e) => setForm({ ...form, unitId: e.target.value })} className="input">
            <option value="">General / common area</option>
            {(units.data ?? []).map((u) => <option key={u.id} value={u.id}>Unit {u.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Title</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" placeholder="e.g. Bathroom leak in B2" />
        </div>
        <div>
          <label className="label">Details</label>
          <textarea rows={3} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} className="input" placeholder="What exactly is wrong?" />
        </div>
        <div>
          <label className="label">Priority</label>
          <div className="grid grid-cols-3 gap-1.5">
            {(['low', 'normal', 'high'] as const).map((p) => (
              <button key={p} type="button" onClick={() => setForm({ ...form, priority: p })}
                className={`badge justify-center border py-2 capitalize transition ${form.priority === p ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600'}`}>
                {p}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Log issue
        </button>
      </form>
    </Modal>
  );
}
