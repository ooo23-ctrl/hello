import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Percent, TrendingUp, ClipboardList } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { pmsApi, marketplaceApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney } from '@/lib/money';
import { PageHeader, Stat, EmptyState, ErrorState } from '@/components/ui';

const COLORS = ['#245be0', '#04c3ac', '#f97316', '#8e72e5', '#f3ad23'];

/** Occupancy / analytics — for landlord it shows unit-level occupancy; the same
 *  visual doubles as caretaker inspections and superadmin marketplace analytics. */
export function OccupancyPage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const role = profile?.role;

  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });
  const properties = useQuery({ queryKey: ['pms', 'properties', orgId], queryFn: () => pmsApi.properties(orgId), enabled: !!orgId });

  const list = units.data ?? [];
  const occupied = list.filter((u) => u.status === 'occupied').length;
  const rate = list.length ? Math.round((occupied / list.length) * 100) : 0;

  const byProperty = (properties.data ?? []).map((p) => {
    const here = list.filter((u) => u.property_id === p.id);
    return {
      name: p.name.length > 14 ? p.name.slice(0, 14) + '…' : p.name,
      occupied: here.filter((u) => u.status === 'occupied').length,
      vacant: here.filter((u) => u.status === 'vacant').length,
      maintenance: here.filter((u) => u.status === 'maintenance').length
    };
  });

  const titleByRole: Record<string, [string, string]> = {
    landlord: ['Occupancy', 'Unit-level occupancy across your buildings'],
    caretaker: ['Inspections', 'Unit status on your assigned properties'],
    owner: ['Portfolio performance', 'Occupancy across properties you own'],
    superadmin: ['Marketplace analytics', 'Platform-wide property and demand signals']
  };
  const [title, subtitle] = titleByRole[role ?? 'landlord'] ?? titleByRole.landlord;

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />

      {role === 'superadmin' ? (
        <SuperAdminAnalytics />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Occupancy rate" value={`${rate}%`} accent="brand" icon={<Percent className="h-5 w-5" />} />
            <Stat label="Occupied units" value={`${occupied} / ${list.length}`} accent="teal" icon={<Building2 className="h-5 w-5" />} />
            <Stat label="Vacant units" value={String(list.filter((u) => u.status === 'vacant').length)} accent="accent" icon={<TrendingUp className="h-5 w-5" />} />
          </div>

          {units.isLoading ? (
            <div className="skeleton mt-6 h-72" />
          ) : units.error ? (
            <div className="mt-6"><ErrorState message="Could not load occupancy data." onRetry={() => units.refetch()} /></div>
          ) : !list.length ? (
            <div className="mt-6">
              <EmptyState icon={<Building2 className="h-7 w-7" />} title="No units to analyse"
                message="Add properties and units first — occupancy updates in real time as leases start and end." />
            </div>
          ) : (
            <>
              <div className="card mt-6 p-5">
                <h3 className="font-display font-bold text-ink-900">Units by status per property</h3>
                <p className="text-xs text-ink-500">Stacked view of occupied, vacant and maintenance units</p>
                <div className="mt-4">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={byProperty} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eceef1" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} width={32} />
                      <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: '1px solid #eceef1' }} cursor={{ fill: 'rgba(36,91,224,.06)' }} />
                      <Bar dataKey="occupied" stackId="a" fill="#245be0" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="vacant" stackId="a" fill="#04c3ac" />
                      <Bar dataKey="maintenance" stackId="a" fill="#f3ad23" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {list.map((u) => {
                  const prop = (properties.data ?? []).find((p) => p.id === u.property_id);
                  return (
                    <div key={u.id} className="card p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-display font-bold text-ink-900">Unit {u.label}</p>
                        <span className={`badge ${u.status === 'occupied' ? 'bg-teal-100 text-teal-800' : u.status === 'vacant' ? 'bg-brand-100 text-brand-800' : 'bg-gold-100 text-gold-800'}`}>
                          {u.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink-500">{prop?.name ?? '—'} · floor {u.floor}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100">
                        <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-400"
                          style={{ width: `${Math.min(100, Math.round((u.rent_cents / Math.max(...list.map((x) => x.rent_cents), 1)) * 100))}%` }} />
                      </div>
                      <p className="mt-2 text-sm font-semibold text-ink-700">{formatMoney(u.rent_cents)}/mo</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Superadmin marketplace analytics — real listing data (public read). */
function SuperAdminAnalytics() {
  const listings = useQuery({ queryKey: ['mp', 'analytics'], queryFn: () => marketplaceApi.search({ perPage: 200 }) });
  const items = listings.data?.items ?? [];

  const byCity = Object.entries(
    items.reduce<Record<string, { count: number; views: number }>>((acc, p) => {
      acc[p.city] = acc[p.city] ?? { count: 0, views: 0 };
      acc[p.city].count += 1;
      acc[p.city].views += p.views_count;
      return acc;
    }, {})
  ).map(([city, v]) => ({ city, listings: v.count, views: v.views }));

  const avgPrice = items.length ? Math.round(items.reduce((s, p) => s + p.price_monthly, 0) / items.length / 100) : 0;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Active listings" value={String(items.length)} accent="brand" icon={<Building2 className="h-5 w-5" />} />
        <Stat label="Avg. listed rent" value={`KSh ${avgPrice.toLocaleString()}`} accent="teal" icon={<TrendingUp className="h-5 w-5" />} />
        <Stat label="Total listing views" value={items.reduce((s, p) => s + p.views_count, 0).toLocaleString()} accent="accent" icon={<ClipboardList className="h-5 w-5" />} />
      </div>
      <div className="card mt-6 p-5">
        <h3 className="font-display font-bold text-ink-900">Listings & demand by city</h3>
        <p className="text-xs text-ink-500">Where supply and search interest concentrate</p>
        <div className="mt-4">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byCity} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eceef1" vertical={false} />
              <XAxis dataKey="city" tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#65778c' }} axisLine={false} tickLine={false} width={36} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12, border: '1px solid #eceef1' }} cursor={{ fill: 'rgba(36,91,224,.06)' }} />
              <Bar dataKey="views" name="Views" radius={[6, 6, 0, 0]}>
                {byCity.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
              <Bar dataKey="listings" name="Listings" radius={[6, 6, 0, 0]} fill="#04c3ac" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      {listings.isLoading && <div className="skeleton mt-5 h-20" />}
    </>
  );
}
