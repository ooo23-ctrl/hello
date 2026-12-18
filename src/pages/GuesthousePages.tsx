import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, CalendarDays, BedDouble, Users, TrendingUp, LogIn, LogOut, Sparkles } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { pmsApi } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { formatMoney, formatCompactMoney, addDaysIso, todayIso } from '@/lib/money';
import { PageHeader, Modal, EmptyState, ErrorState, Spinner, toast, StatusBadge, Stat } from '@/components/ui';
import type { GuestReservation } from '@/lib/types';

export function ReservationsPage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const [showNew, setShowNew] = useState(params.get('new') === '1');

  const reservations = useQuery({ queryKey: ['pms', 'reservations', orgId], queryFn: () => pmsApi.reservations(orgId), enabled: !!orgId });
  const list = reservations.data ?? [];

  const today = todayIso();
  const arrivals = list.filter((r) => r.check_in === today && ['confirmed', 'pending'].includes(r.status));
  const departures = list.filter((r) => r.check_out === today && r.status === 'checked_in');
  const inHouse = list.filter((r) => r.status === 'checked_in');
  const nightly = list.filter((r) => ['confirmed', 'checked_in'].includes(r.status)).reduce((s, r) => s + r.rate_nightly_cents, 0);

  const setStatus = async (r: GuestReservation, status: GuestReservation['status']) => {
    try {
      await pmsApi.updateReservationStatus(r.id, status);
      toast('success', `Reservation ${status.replace('_', ' ')}`);
      qc.invalidateQueries({ queryKey: ['pms', 'reservations'] });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not update reservation');
    }
  };

  return (
    <div>
      <PageHeader title="Reservations" subtitle="Front desk bookings, arrivals and departures"
        actions={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> New reservation</button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Arrivals today" value={String(arrivals.length)} accent="accent" icon={<LogIn className="h-5 w-5" />} />
        <Stat label="Departures today" value={String(departures.length)} accent="gold" icon={<LogOut className="h-5 w-5" />} />
        <Stat label="In house" value={String(inHouse.length)} accent="teal" icon={<Users className="h-5 w-5" />} />
        <Stat label="Nightly value" value={formatCompactMoney(nightly)} accent="brand" icon={<TrendingUp className="h-5 w-5" />} />
      </div>

      {reservations.isLoading ? (
        <div className="mt-6 space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16" />)}</div>
      ) : reservations.error ? (
        <div className="mt-6"><ErrorState message="Could not load reservations." onRetry={() => reservations.refetch()} /></div>
      ) : !list.length ? (
        <div className="mt-6">
          <EmptyState icon={<CalendarDays className="h-7 w-7" />} title="No reservations yet"
            message="Create your first booking — pick a room, guest and dates to start filling the calendar."
            action={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> New reservation</button>} />
        </div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50 text-left text-xs font-bold uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3.5">Guest</th>
                  <th className="px-5 py-3.5">Room</th>
                  <th className="px-5 py-3.5">Stay</th>
                  <th className="px-5 py-3.5">Nightly</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Front desk</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="border-b border-ink-50 transition hover:bg-brand-50/40">
                    <td className="px-5 py-3.5 font-semibold text-ink-800">{r.guest_name}</td>
                    <td className="px-5 py-3.5 text-ink-600">{r.room_label}</td>
                    <td className="px-5 py-3.5 text-ink-600">{r.check_in} → {r.check_out}</td>
                    <td className="px-5 py-3.5 font-semibold text-ink-800">{formatMoney(r.rate_nightly_cents)}</td>
                    <td className="px-5 py-3.5"><StatusBadge value={r.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        {['confirmed', 'pending'].includes(r.status) && (
                          <button onClick={() => setStatus(r, 'checked_in')} className="btn-teal !px-3 !py-1.5 !text-xs">Check in</button>
                        )}
                        {r.status === 'checked_in' && (
                          <button onClick={() => setStatus(r, 'checked_out')} className="btn-outline !px-3 !py-1.5 !text-xs">Check out</button>
                        )}
                        {r.status === 'pending' && (
                          <button onClick={() => setStatus(r, 'confirmed')} className="btn-ghost !px-3 !py-1.5 !text-xs">Confirm</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <NewReservationModal open={showNew} onClose={() => setShowNew(false)} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms', 'reservations'] })} />
    </div>
  );
}

export function GuesthouseDashboard() {
  const { profile, organization } = useAuth();
  const orgId = profile?.org_id ?? '';
  const reservations = useQuery({ queryKey: ['pms', 'reservations', orgId], queryFn: () => pmsApi.reservations(orgId), enabled: !!orgId });
  const list = reservations.data ?? [];

  // 14-day occupancy forecast
  const days = Array.from({ length: 14 }).map((_, i) => {
    const day = addDaysIso(i);
    const rooms = list.filter((r) => r.check_in <= day && r.check_out > day && ['confirmed', 'checked_in'].includes(r.status)).length;
    return { day: new Date(day + 'T00:00:00').toLocaleDateString('en', { day: 'numeric', month: 'short' }), rooms };
  });

  const arrivals = list.filter((r) => r.check_in === todayIso() && ['confirmed', 'pending'].includes(r.status));
  const inHouse = list.filter((r) => r.status === 'checked_in');
  const departing = list.filter((r) => r.check_out === todayIso() && r.status === 'checked_in');

  return (
    <div className="space-y-6">
      <PageHeader title={`Front desk — ${organization?.name ?? 'Guesthouse'}`}
        subtitle="Today at a glance and the next two weeks" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="In house" value={String(inHouse.length)} accent="teal" icon={<BedDouble className="h-5 w-5" />} />
        <Stat label="Arrivals today" value={String(arrivals.length)} accent="accent" icon={<LogIn className="h-5 w-5" />} />
        <Stat label="Departing today" value={String(departing.length)} accent="gold" icon={<LogOut className="h-5 w-5" />} />
        <Stat label="Bookings" value={String(list.length)} accent="brand" icon={<CalendarDays className="h-5 w-5" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold-500" />
            <h3 className="font-display font-bold text-ink-900">Occupied rooms — next 14 days</h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={days}>
              <defs>
                <linearGradient id="ghGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#04c3ac" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#04c3ac" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eceef1" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} interval={1} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} width={28} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: '1px solid #eceef1' }} />
              <Area type="monotone" dataKey="rooms" stroke="#04c3ac" strokeWidth={2.5} fill="url(#ghGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="font-display font-bold text-ink-900">Today's arrivals</h3>
          <div className="mt-3 space-y-2.5">
            {arrivals.length ? arrivals.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-ink-800">{r.guest_name}</p>
                  <p className="text-xs text-ink-500">{r.room_label} · {formatMoney(r.rate_nightly_cents)}/night</p>
                </div>
                <StatusBadge value={r.status} />
              </div>
            )) : <p className="py-6 text-center text-sm text-ink-400">No arrivals today.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function NewReservationModal({ open, onClose, orgId, onDone }: { open: boolean; onClose: () => void; orgId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [rooms, setRooms] = useState<string[]>([]);
  const [form, setForm] = useState({ guest: '', room: '', checkIn: todayIso(), checkOut: addDaysIso(2), rate: '' });

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.from('guest_reservations').select('room_label').eq('org_id', orgId);
      const unitData = await supabase.from('units').select('label').eq('org_id', orgId);
      const set = new Set<string>([...(data ?? []).map((d: { room_label: string }) => d.room_label), ...(unitData.data ?? []).map((u: { label: string }) => u.label)]);
      setRooms([...set]);
    })();
  }, [orgId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.from('guest_reservations').insert({
        org_id: orgId, guest_name: form.guest, room_label: form.room,
        check_in: form.checkIn, check_out: form.checkOut,
        rate_nightly_cents: Math.round(Number(form.rate) * 100), status: 'confirmed'
      });
      if (error) throw new Error(error.message);
      toast('success', 'Reservation created');
      onClose();
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not create reservation');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New reservation">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Guest name</label>
          <input required value={form.guest} onChange={(e) => setForm({ ...form, guest: e.target.value })} className="input" placeholder="Amina Yusuf" />
        </div>
        <div>
          <label className="label">Room</label>
          <input required list="room-list" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className="input" placeholder="Garden Suite" />
          <datalist id="room-list">
            {rooms.map((r) => <option key={r} value={r} />)}
          </datalist>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Check-in</label>
            <input required type="date" min={todayIso()} value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Check-out</label>
            <input required type="date" min={form.checkIn} value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} className="input" />
          </div>
        </div>
        <div>
          <label className="label">Nightly rate (KSh)</label>
          <input required type="number" min={0} value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} className="input" placeholder="4800" />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Create reservation
        </button>
      </form>
    </Modal>
  );
}
