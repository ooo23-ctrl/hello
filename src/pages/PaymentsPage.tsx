import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Wallet, TrendingDown, PieChart as PieIcon, CreditCard } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { pmsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney, formatCompactMoney } from '@/lib/money';
import { PageHeader, Modal, EmptyState, ErrorState, Spinner, toast, Stat } from '@/components/ui';

const PIE_COLORS = ['#245be0', '#04c3ac', '#f97316', '#8e72e5', '#f3ad23'];

export function PaymentsPage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [showRecord, setShowRecord] = useState(false);

  const payments = useQuery({ queryKey: ['pms', 'payments', orgId], queryFn: () => pmsApi.payments(orgId), enabled: !!orgId });
  const invoices = useQuery({ queryKey: ['pms', 'invoices', orgId], queryFn: () => pmsApi.invoices(orgId), enabled: !!orgId });

  const list = payments.data ?? [];
  const total = list.reduce((s, p) => s + p.amount_cents, 0);
  const unpaidInvoices = (invoices.data ?? []).filter((i) => i.amount_cents > i.amount_paid_cents);

  const byMethod = Object.entries(
    list.reduce<Record<string, number>>((acc, p) => { acc[p.method] = (acc[p.method] ?? 0) + p.amount_cents; return acc; }, {})
  ).map(([name, value]) => ({ name, value }));

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle="M-Pesa, bank and cash collections against invoices"
        actions={<button className="btn-primary" onClick={() => setShowRecord(true)}><Plus className="h-4 w-4" /> Record payment</button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total collected" value={formatCompactMoney(total)} accent="teal" icon={<Wallet className="h-5 w-5" />} />
        <Stat label="Payments" value={String(list.length)} accent="brand" icon={<CreditCard className="h-5 w-5" />} />
        <Stat label="Invoices awaiting payment" value={String(unpaidInvoices.length)} accent="coral" icon={<TrendingDown className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden">
          {payments.isLoading ? (
            <div className="space-y-2 p-5">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-12" />)}</div>
          ) : payments.error ? (
            <div className="p-5"><ErrorState message="Could not load payments." onRetry={() => payments.refetch()} /></div>
          ) : !list.length ? (
            <div className="p-5">
              <EmptyState icon={<Wallet className="h-7 w-7" />} title="No payments recorded"
                message="Record an M-Pesa or bank payment against an invoice to keep balances accurate." />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50 text-left text-xs font-bold uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Invoice</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const inv = (invoices.data ?? []).find((i) => i.id === p.invoice_id);
                  return (
                    <tr key={p.id} className="border-b border-ink-50 transition hover:bg-brand-50/40">
                      <td className="px-5 py-3.5 text-ink-600">{p.paid_on}</td>
                      <td className="px-5 py-3.5">
                        <span className={`badge ${p.method === 'mpesa' ? 'bg-teal-100 text-teal-800' : p.method === 'bank' ? 'bg-brand-100 text-brand-800' : 'bg-gold-100 text-gold-800'}`}>
                          {p.method.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-ink-600">{p.reference ?? '—'}</td>
                      <td className="px-5 py-3.5 text-ink-600">{inv?.number ?? '—'}</td>
                      <td className="px-5 py-3.5 text-right font-semibold text-ink-800">{formatMoney(p.amount_cents)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="card p-5 h-fit">
          <div className="mb-2 flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-lavender-500" />
            <h3 className="font-display font-bold text-ink-900">By payment method</h3>
          </div>
          {byMethod.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={byMethod} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82} paddingAngle={3} strokeWidth={0}>
                  {byMethod.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatMoney(Number(v))} contentStyle={{ borderRadius: 12, fontSize: 12, border: '1px solid #eceef1' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="py-10 text-center text-sm text-ink-400">No data yet.</p>}
        </div>
      </div>

      <RecordPaymentModal open={showRecord} onClose={() => setShowRecord(false)} orgId={orgId} unpaid={unpaidInvoices} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
    </div>
  );
}

function RecordPaymentModal({ open, onClose, orgId, unpaid, onDone }: {
  open: boolean; onClose: () => void; orgId: string;
  unpaid: { id: string; number: string; amount_cents: number; amount_paid_cents: number; title: string }[];
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ invoiceId: '', method: 'mpesa', reference: '', amount: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await pmsApi.recordPayment({
        orgId, invoiceId: form.invoiceId, method: form.method, reference: form.reference,
        amountCents: Math.round(Number(form.amount) * 100)
      });
      toast('success', 'Payment recorded and receipt updated');
      onClose();
      setForm({ invoiceId: '', method: 'mpesa', reference: '', amount: '' });
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not record payment');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record a payment">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Invoice</label>
          <select required value={form.invoiceId} onChange={(e) => {
            const inv = unpaid.find((i) => i.id === e.target.value);
            const balance = inv ? (inv.amount_cents - inv.amount_paid_cents) / 100 : '';
            setForm({ ...form, invoiceId: e.target.value, amount: balance !== '' ? String(balance) : form.amount });
          }} className="input">
            <option value="">Select invoice…</option>
            {unpaid.map((i) => (
              <option key={i.id} value={i.id}>{i.number} · {i.title} · balance {formatMoney(i.amount_cents - i.amount_paid_cents)}</option>
            ))}
          </select>
          {!unpaid.length && <p className="mt-1.5 text-xs text-teal-700">Every invoice is fully paid. Nothing to collect right now.</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Method</label>
            <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="input">
              <option value="mpesa">M-Pesa</option>
              <option value="bank">Bank transfer</option>
              <option value="cash">Cash</option>
            </select>
          </div>
          <div>
            <label className="label">Reference</label>
            <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className="input" placeholder="QJ72KD81NZ" />
          </div>
        </div>
        <div>
          <label className="label">Amount (KSh)</label>
          <input required type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="input" />
        </div>
        <button type="submit" disabled={busy || !unpaid.length} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Wallet className="h-4 w-4" />} Record payment
        </button>
      </form>
    </Modal>
  );
}
