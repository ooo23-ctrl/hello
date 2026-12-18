import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Mail, Phone, Search, Users } from 'lucide-react';
import { pmsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { PageHeader, Modal, EmptyState, ErrorState, Spinner, toast, StatusBadge } from '@/components/ui';

export function TenantsPage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [q, setQ] = useState('');

  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: !!orgId });
  const leases = useQuery({ queryKey: ['pms', 'leases', orgId], queryFn: () => pmsApi.leases(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });

  const list = (tenants.data ?? []).filter((t) =>
    !q || t.full_name.toLowerCase().includes(q.toLowerCase()) || (t.email ?? '').toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Tenants"
        subtitle="Everyone renting from your organization"
        actions={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> Add tenant</button>}
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tenants by name or email…" className="input pl-10" />
      </div>

      {tenants.isLoading ? (
        <div className="mt-6 space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16" />)}</div>
      ) : tenants.error ? (
        <div className="mt-6"><ErrorState message="Could not load tenants." onRetry={() => tenants.refetch()} /></div>
      ) : !list.length ? (
        <div className="mt-6">
          <EmptyState icon={<Users className="h-7 w-7" />} title={q ? 'No matches' : 'No tenants yet'}
            message={q ? 'Try a different name or email.' : 'Add your first tenant, then attach them to a unit with a lease.'}
            action={!q ? <button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> Add tenant</button> : undefined} />
        </div>
      ) : (
        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => {
            const lease = (leases.data ?? []).find((l) => l.tenant_id === t.id);
            const unit = lease ? (units.data ?? []).find((u) => u.id === lease.unit_id) : undefined;
            return (
              <div key={t.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-teal-500 font-display font-bold text-white">
                    {t.full_name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink-900">{t.full_name}</p>
                    <p className="text-xs text-ink-500">{unit ? `Unit ${unit.label}` : 'No active unit'}</p>
                  </div>
                  <StatusBadge value={t.status} />
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-ink-600">
                  {t.email && <p className="flex items-center gap-2 truncate"><Mail className="h-3.5 w-3.5 text-brand-500" /> {t.email}</p>}
                  {t.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-teal-500" /> {t.phone}</p>}
                  {lease && <p className="text-xs text-ink-500">Rent {Math.round(lease.rent_cents / 100).toLocaleString()} · lease from {lease.start_date}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <NewTenantModal open={showNew} onClose={() => setShowNew(false)} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
    </div>
  );
}

function NewTenantModal({ open, onClose, orgId, onDone }: { open: boolean; onClose: () => void; orgId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await pmsApi.createTenant({ orgId, fullName: form.fullName, email: form.email, phone: form.phone });
      toast('success', `${form.fullName} added`);
      onClose();
      setForm({ fullName: '', email: '', phone: '' });
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not add tenant');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add a tenant">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Full name</label>
          <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input" placeholder="Jane Wanjiku" />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" placeholder="jane@example.com" />
        </div>
        <div>
          <label className="label">Phone</label>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" placeholder="+254 7… " />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Add tenant
        </button>
      </form>
    </Modal>
  );
}
