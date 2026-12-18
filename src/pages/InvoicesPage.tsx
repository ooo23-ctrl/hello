import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Receipt, Printer, Download } from 'lucide-react';
import { pmsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney, addDaysIso, todayIso } from '@/lib/money';
import { PageHeader, Modal, EmptyState, ErrorState, Spinner, toast, StatusBadge, Stat, ConfirmDialog } from '@/components/ui';

export function InvoicesPage() {
  const { profile, organization } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [showNew, setShowNew] = useState(params.get('new') === '1');
  const [preview, setPreview] = useState<string | null>(null);
  const [showMarkPaid, setShowMarkPaid] = useState<string | null>(null);

  const invoices = useQuery({ queryKey: ['pms', 'invoices', orgId], queryFn: () => pmsApi.invoices(orgId), enabled: !!orgId });
  const leases = useQuery({ queryKey: ['pms', 'leases', orgId], queryFn: () => pmsApi.leases(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: !!orgId });

  const list = invoices.data ?? [];
  const outstanding = list.reduce((s, i) => s + (i.amount_cents - i.amount_paid_cents), 0);
  const paid = list.reduce((s, i) => s + i.amount_paid_cents, 0);
  const overdue = list.filter((i) => i.status === 'overdue').length;

  const closeNew = () => { setShowNew(false); setParams({}, { replace: true }); };
  const previewInvoice = preview ? list.find((i) => i.id === preview) : null;
  const previewContext = (inv: NonNullable<typeof previewInvoice>) => {
    const lease = (leases.data ?? []).find((l) => l.id === inv.lease_id);
    const tenant = lease ? (tenants.data ?? []).find((t) => t.id === lease.tenant_id) : undefined;
    const unit = lease ? (units.data ?? []).find((u) => u.id === lease.unit_id) : undefined;
    return { tenant, unit };
  };

  const markPaid = async (invoiceId: string) => {
    const inv = list.find((i) => i.id === invoiceId);
    if (!inv) return;
    try {
      await pmsApi.recordPayment({
        orgId, invoiceId, method: 'mpesa', reference: 'MANUAL-' + Date.now().toString().slice(-6),
        amountCents: inv.amount_cents - inv.amount_paid_cents
      });
      toast('success', 'Invoice marked as paid');
      qc.invalidateQueries({ queryKey: ['pms'] });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update invoice');
    }
  };

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle="Create, send and track rent invoices"
        actions={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> New invoice</button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Outstanding" value={formatMoney(outstanding)} accent="coral" icon={<Receipt className="h-5 w-5" />} />
        <Stat label="Collected" value={formatMoney(paid)} accent="teal" icon={<Receipt className="h-5 w-5" />} />
        <Stat label="Overdue invoices" value={String(overdue)} accent="gold" icon={<Receipt className="h-5 w-5" />} />
      </div>

      {invoices.isLoading ? (
        <div className="mt-6 space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-14" />)}</div>
      ) : invoices.error ? (
        <div className="mt-6"><ErrorState message="Could not load invoices." onRetry={() => invoices.refetch()} /></div>
      ) : !list.length ? (
        <div className="mt-6">
          <EmptyState icon={<Receipt className="h-7 w-7" />} title="No invoices yet"
            message="Create your first rent invoice — pick a lease, set the amount and send it to the tenant."
            action={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> New invoice</button>} />
        </div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50 text-left text-xs font-bold uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3.5">Invoice</th>
                  <th className="px-5 py-3.5">Tenant</th>
                  <th className="px-5 py-3.5">Due</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Paid</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((inv) => {
                  const { tenant } = previewContext(inv);
                  const balance = inv.amount_cents - inv.amount_paid_cents;
                  return (
                    <tr key={inv.id} className="border-b border-ink-50 transition hover:bg-brand-50/40">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-800">{inv.number}</p>
                        <p className="text-xs text-ink-500">{inv.title}</p>
                      </td>
                      <td className="px-5 py-3.5 text-ink-600">{tenant?.full_name ?? '—'}</td>
                      <td className="px-5 py-3.5 text-ink-600">{inv.due_date}</td>
                      <td className="px-5 py-3.5 font-semibold text-ink-800">{formatMoney(inv.amount_cents)}</td>
                      <td className="px-5 py-3.5">
                        <span className={balance > 0 ? 'text-coral-600 font-semibold' : 'text-teal-600 font-semibold'}>
                          {formatMoney(inv.amount_paid_cents)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge value={inv.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button onClick={() => setPreview(inv.id)} className="btn-ghost !px-2.5 !py-1.5" title="Preview"><Printer className="h-4 w-4" /></button>
                          {balance > 0 && (
                            <button onClick={() => setShowMarkPaid(inv.id)} className="btn-teal !px-2.5 !py-1.5" title="Mark paid"><Plus className="h-4 w-4" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable invoice preview */}
      <Modal open={!!previewInvoice} onClose={() => setPreview(null)} title="Invoice preview" wide>
        {previewInvoice && (() => {
          const { tenant, unit } = previewContext(previewInvoice);
          return (
            <div>
              <div id="invoice-doc" className="rounded-xl2 border border-ink-200 bg-white p-8 text-ink-900">
                <div className="flex items-start justify-between border-b border-ink-100 pb-6">
                  <div>
                    <p className="font-display text-2xl font-bold text-navy-950">Bratha<span className="text-accent-500">matu</span></p>
                    <p className="mt-1 text-sm text-ink-500">{organization?.name ?? 'Property management'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-xl font-bold">{previewInvoice.number}</p>
                    <p className="text-sm text-ink-500">Issued {previewInvoice.issue_date}</p>
                    <p className="text-sm text-ink-500">Due {previewInvoice.due_date}</p>
                  </div>
                </div>
                <div className="grid gap-6 py-6 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-400">Billed to</p>
                    <p className="mt-1.5 font-semibold">{tenant?.full_name ?? 'Tenant'}</p>
                    {tenant?.email && <p className="text-sm text-ink-500">{tenant.email}</p>}
                    {unit && <p className="text-sm text-ink-500">Unit {unit.label}</p>}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-400">Status</p>
                    <div className="mt-1.5"><StatusBadge value={previewInvoice.status} /></div>
                  </div>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-ink-100 bg-ink-50 text-left text-xs font-bold uppercase tracking-wide text-ink-500">
                      <th className="px-3 py-2.5">Description</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="px-3 py-3">{previewInvoice.title}{unit ? ` — Unit ${unit.label}` : ''}</td>
                      <td className="px-3 py-3 text-right font-semibold">{formatMoney(previewInvoice.amount_cents)}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="mt-5 flex flex-col items-end gap-1.5 text-sm">
                  <p className="text-ink-500">Paid to date: <span className="font-semibold text-ink-800">{formatMoney(previewInvoice.amount_paid_cents)}</span></p>
                  <p className="font-display text-lg font-bold">Balance due: <span className="text-brand-700">{formatMoney(previewInvoice.amount_cents - previewInvoice.amount_paid_cents)}</span></p>
                </div>
                {previewInvoice.notes && <p className="mt-6 rounded-lg bg-ink-50 p-3 text-sm text-ink-600">{previewInvoice.notes}</p>}
                <p className="mt-8 border-t border-ink-100 pt-4 text-center text-xs text-ink-400">
                  Thank you for choosing {organization?.name ?? 'Brathamatu'} · Pay via M-Pesa or bank transfer
                </p>
              </div>
              <div className="mt-4 flex justify-end gap-2 no-print">
                <button onClick={() => window.print()} className="btn-outline"><Printer className="h-4 w-4" /> Print / PDF</button>
                <button onClick={() => toast('info', 'PDF download and email/WhatsApp delivery connect to the backend delivery API.')} className="btn-primary">
                  <Download className="h-4 w-4" /> Send to tenant
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={!!showMarkPaid}
        onClose={() => setShowMarkPaid(null)}
        onConfirm={() => showMarkPaid && markPaid(showMarkPaid)}
        title="Mark invoice as paid"
        message="This records an M-Pesa payment for the full remaining balance and marks the invoice paid."
        confirmLabel="Record payment"
      />

      <NewInvoiceModal open={showNew} onClose={closeNew} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
    </div>
  );
}

function NewInvoiceModal({ open, onClose, orgId, onDone }: { open: boolean; onClose: () => void; orgId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const leases = useQuery({ queryKey: ['pms', 'leases', orgId], queryFn: () => pmsApi.leases(orgId), enabled: open });
  const tenants = useQuery({ queryKey: ['pms', 'tenants', orgId], queryFn: () => pmsApi.tenants(orgId), enabled: open });
  const [form, setForm] = useState({ leaseId: '', title: 'Rent — this month', amount: '', dueDate: addDaysIso(15) });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await pmsApi.createInvoice({
        orgId, leaseId: form.leaseId || null, title: form.title,
        amountCents: Math.round(Number(form.amount) * 100), dueDate: form.dueDate
      });
      toast('success', 'Invoice created and sent');
      onClose();
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not create invoice');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New invoice">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Lease (optional)</label>
          <select value={form.leaseId} onChange={(e) => {
            const lease = (leases.data ?? []).find((l) => l.id === e.target.value);
            setForm({ ...form, leaseId: e.target.value, amount: lease && !form.amount ? String(lease.rent_cents / 100) : form.amount });
          }} className="input">
            <option value="">No lease — general invoice</option>
            {(leases.data ?? []).map((l) => {
              const tenant = (tenants.data ?? []).find((t) => t.id === l.tenant_id);
              return <option key={l.id} value={l.id}>{tenant?.full_name ?? 'Tenant'} · {formatMoney(l.rent_cents)}/mo</option>;
            })}
          </select>
        </div>
        <div>
          <label className="label">Description</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" placeholder="Rent — December" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Amount (KSh)</label>
            <input required type="number" min={0} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input" placeholder="78000" />
          </div>
          <div>
            <label className="label">Due date</label>
            <input required type="date" min={todayIso()} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="input" />
          </div>
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Receipt className="h-4 w-4" />} Create invoice
        </button>
      </form>
    </Modal>
  );
}
