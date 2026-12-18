import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, FileSignature, CalendarDays } from 'lucide-react';
import { pmsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney, addDaysIso, todayIso } from '@/lib/money';
import { PageHeader, Modal, EmptyState, ErrorState, Spinner, toast, StatusBadge } from '@/components/ui';

export function LeasesPage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const [showNew, setShowNew] = useState(params.get('new') === '1');

  const leases = useQuery({ queryKey: ['pms', 'leases', orgId], queryFn: () => pmsApi.leases(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: !!orgId });

  const list = leases.data ?? [];

  return (
    <div>
      <PageHeader
        title="Leases"
        subtitle="Active and past lease agreements"
        actions={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> New lease</button>}
      />

      {leases.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-20" />)}</div>
      ) : leases.error ? (
        <ErrorState message="Could not load leases." onRetry={() => leases.refetch()} />
      ) : !list.length ? (
        <EmptyState icon={<FileSignature className="h-7 w-7" />} title="No leases yet"
          message="Create a lease to connect a tenant with a unit, set the rent and define the term."
          action={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> New lease</button>} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50 text-left text-xs font-bold uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3.5">Tenant</th>
                  <th className="px-5 py-3.5">Unit</th>
                  <th className="px-5 py-3.5">Term</th>
                  <th className="px-5 py-3.5">Rent</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((l) => {
                  const tenant = (tenants.data ?? []).find((t) => t.id === l.tenant_id);
                  const unit = (units.data ?? []).find((u) => u.id === l.unit_id);
                  return (
                    <tr key={l.id} className="border-b border-ink-50 transition hover:bg-brand-50/40">
                      <td className="px-5 py-3.5 font-semibold text-ink-800">{tenant?.full_name ?? 'Unknown tenant'}</td>
                      <td className="px-5 py-3.5 text-ink-600">{unit ? `${unit.label} · floor ${unit.floor}` : '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className="flex items-center gap-1.5 text-ink-600">
                          <CalendarDays className="h-3.5 w-3.5 text-accent-500" />
                          {l.start_date} → {l.end_date ?? 'open'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink-800">{formatMoney(l.rent_cents)}</td>
                      <td className="px-5 py-3.5"><StatusBadge value={l.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <NewLeaseModal open={showNew} onClose={() => setShowNew(false)} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
    </div>
  );
}

function NewLeaseModal({ open, onClose, orgId, onDone }: { open: boolean; onClose: () => void; orgId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const vacantUnits = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: open });
  const tenantList = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: open });
  const vacant = (vacantUnits.data ?? []).filter((u) => u.status === 'vacant');
  const [form, setForm] = useState({ unitId: '', tenantId: '', startDate: todayIso(), endDate: addDaysIso(365), rent: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.unitId || !form.tenantId) return;
    setBusy(true);
    try {
      const unit = vacant.find((u) => u.id === form.unitId);
      await pmsApi.createLease({
        orgId, unitId: form.unitId, tenantId: form.tenantId,
        startDate: form.startDate, endDate: form.endDate,
        rentCents: form.rent ? Math.round(Number(form.rent) * 100) : unit?.rent_cents ?? 0
      });
      toast('success', 'Lease created — unit marked occupied');
      onClose();
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not create lease');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create a lease">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Tenant</label>
          <select required value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} className="input">
            <option value="">Select tenant…</option>
            {(tenantList.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Vacant unit</label>
          <select required value={form.unitId} onChange={(e) => {
            const unit = vacant.find((u) => u.id === e.target.value);
            setForm({ ...form, unitId: e.target.value, rent: unit ? String(unit.rent_cents / 100) : form.rent });
          }} className="input">
            <option value="">Select unit…</option>
            {vacant.map((u) => <option key={u.id} value={u.id}>{u.label} · {formatMoney(u.rent_cents)}/mo</option>)}
          </select>
          {!vacant.length && <p className="mt-1.5 text-xs text-coral-600">No vacant units — free one up first by editing a unit or adding a new one.</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Start date</label>
            <input required type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">End date</label>
            <input required type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="input" />
          </div>
        </div>
        <div>
          <label className="label">Monthly rent (KSh)</label>
          <input required type="number" min={0} value={form.rent} onChange={(e) => setForm({ ...form, rent: e.target.value })} className="input" placeholder="e.g. 78000" />
        </div>
        <button type="submit" disabled={busy || !vacant.length} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <FileSignature className="h-4 w-4" />} Create lease
        </button>
      </form>
    </Modal>
  );
}
