import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FileText, Download, ShieldCheck, Info, Heart } from 'lucide-react';
import { pmsApi, marketplaceApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney } from '@/lib/money';
import { PageHeader, EmptyState, ErrorState, StatusBadge, toast } from '@/components/ui';
import { PropertyCard } from '@/components/PropertyCard';
import type { Property } from '@/lib/types';

/** Documents & statements — shows real lease and payment documents from the database. */
export function DocumentsPage() {
  const { profile, organization } = useAuth();
  const orgId = profile?.org_id ?? '';
  const role = profile?.role;

  const leases = useQuery({ queryKey: ['pms', 'leases', orgId], queryFn: () => pmsApi.leases(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: !!orgId });
  const invoices = useQuery({ queryKey: ['pms', 'invoices', orgId], queryFn: () => pmsApi.invoices(orgId), enabled: !!orgId });

  const leaseList = leases.data ?? [];
  const invoiceList = invoices.data ?? [];

  const isOwner = role === 'owner';

  return (
    <div>
      <PageHeader title={isOwner ? 'Statements' : 'Documents'} subtitle={isOwner ? 'Collections and performance statements' : 'Leases, receipts and records'} />

      {leases.isLoading || invoices.isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-20" />)}</div>
      ) : leases.error ? (
        <ErrorState message="Could not load documents." onRetry={() => leases.refetch()} />
      ) : !leaseList.length && !invoiceList.length ? (
        <EmptyState icon={<FileText className="h-7 w-7" />} title="No documents yet"
          message="Documents appear here automatically as leases are signed and invoices are issued." />
      ) : (
        <div className="space-y-6">
          {/* Lease documents */}
          <section>
            <h2 className="mb-3 font-display text-lg font-bold text-ink-900">Lease agreements</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {leaseList.map((l) => {
                const tenant = (tenants.data ?? []).find((t) => t.id === l.tenant_id);
                const unit = (units.data ?? []).find((u) => u.id === l.unit_id);
                return (
                  <div key={l.id} className="card flex items-center gap-4 p-5">
                    <span className="rounded-xl bg-brand-50 p-3 text-brand-600"><FileText className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink-900">Lease — {tenant?.full_name ?? 'Tenant'}</p>
                      <p className="text-xs text-ink-500">Unit {unit?.label ?? '—'} · {l.start_date} → {l.end_date ?? 'open'} · {formatMoney(l.rent_cents)}/mo</p>
                    </div>
                    <StatusBadge value={l.status} />
                    <button onClick={() => toast('info', 'Signed PDF generation connects to the backend document API.')} className="btn-ghost !p-2" title="Download">
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Receipts / payment history */}
          <section>
            <h2 className="mb-3 font-display text-lg font-bold text-ink-900">{isOwner ? 'Collection statement' : 'Receipts'}</h2>
            {isOwner ? (
              <div className="card p-5">
                <div className="space-y-2.5">
                  {invoiceList.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-ink-800">{inv.number} — {inv.title}</p>
                        <p className="text-xs text-ink-500">Issued {inv.issue_date}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-ink-900">{formatMoney(inv.amount_cents)}</p>
                        <p className="text-xs text-teal-600">{formatMoney(inv.amount_paid_cents)} collected</p>
                      </div>
                    </div>
                  ))}
                  <p className="pt-2 text-sm text-ink-500">
                    Total invoiced <span className="font-bold text-ink-900">{formatMoney(invoiceList.reduce((s, i) => s + i.amount_cents, 0))}</span> ·
                    collected <span className="font-bold text-teal-700">{formatMoney(invoiceList.reduce((s, i) => s + i.amount_paid_cents, 0))}</span> from {organization?.name}
                  </p>
                </div>
              </div>
            ) : (
              <div className="card divide-y divide-ink-50">
                {invoiceList.filter((i) => i.amount_paid_cents > 0).map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between px-5 py-4">
                    <div>
                      <p className="font-semibold text-ink-800">Receipt — {inv.number}</p>
                      <p className="text-xs text-ink-500">{inv.title} · {inv.issue_date}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="font-display font-bold text-teal-700">{formatMoney(inv.amount_paid_cents)}</p>
                      <button onClick={() => toast('info', 'PDF receipt download connects to the backend document API.')} className="btn-ghost !p-2">
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                {!invoiceList.some((i) => i.amount_paid_cents > 0) && (
                  <p className="px-5 py-8 text-center text-sm text-ink-400">No receipts yet — they appear once payments are recorded.</p>
                )}
              </div>
            )}
          </section>

          <div className="rounded-xl2 border border-brand-100 bg-brand-50 p-4">
            <p className="flex items-start gap-2 text-sm text-brand-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              All documents are stored securely. Signed lease PDFs and official receipts will generate once the backend document service is connected.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/** Tenant favourites page */
export function FavouritesPage() {
  const { profile } = useAuth();
  const [ids, setIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!profile) return;
    void (async () => {
      const idsNow = await marketplaceApi.savedIds();
      setIds(idsNow);
      setLoaded(true);
    })();
  }, [profile]);

  const properties = useQuery({
    queryKey: ['mp', 'favourites', ids.join(',')],
    queryFn: async () => {
      const { supabase } = await import('@/lib/supabase');
      if (!ids.length) return [];
      const { data } = await supabase.from('properties').select('*').in('id', ids);
      return (data ?? []) as Property[];
    },
    enabled: loaded
  });

  const toggle = async (id: string, isSaved: boolean) => {
    await marketplaceApi.toggleSaved(id, isSaved);
    setIds((prev) => prev.filter((x) => x !== id));
    toast('success', 'Removed from favourites');
  };

  return (
    <div>
      <PageHeader title="Saved properties" subtitle="Your shortlist from the marketplace" />
      {!loaded || properties.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-72" />)}
        </div>
      ) : !properties.data?.length ? (
        <EmptyState icon={<Heart className="h-7 w-7" />} title="Nothing saved yet"
          message="Tap the heart on any listing in the marketplace to keep it here."
          action={<Link to="/search" className="btn-primary">Browse properties</Link>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {properties.data.map((p) => (
            <PropertyCard key={p.id} property={p} saved onToggleSave={toggle} />
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { profile, organization } = useAuth();
  return (
    <div>
      <PageHeader title="Settings" subtitle="Account and organization preferences" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display font-bold text-ink-900">Your profile</h3>
          <div className="mt-4 space-y-3 text-sm">
            <Row label="Full name" value={profile?.full_name ?? '—'} />
            <Row label="Email" value={profile?.email ?? '—'} />
            <Row label="Role" value={profile?.role ?? '—'} />
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-display font-bold text-ink-900">Organization</h3>
          <div className="mt-4 space-y-3 text-sm">
            <Row label="Name" value={organization?.name ?? '—'} />
            <Row label="Plan" value={organization?.plan ?? '—'} />
            <Row label="Members" value="1 (more arrive with the team API)" />
          </div>
        </div>
        <div className="card p-6 lg:col-span-2">
          <h3 className="flex items-center gap-2 font-display font-bold text-ink-900">
            <ShieldCheck className="h-5 w-5 text-teal-500" /> Security
          </h3>
          <p className="mt-2 text-sm text-ink-500">
            Sessions are protected with secure tokens. Password changes and two-factor authentication are managed by the authentication service —
            contact support to update them.
          </p>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-ink-50 pb-2.5">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-800">{value}</span>
    </div>
  );
}
