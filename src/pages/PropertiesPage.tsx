import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Users, Layers, MapPin, Pencil } from 'lucide-react';
import { pmsApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney } from '@/lib/money';
import { PageHeader, StatusBadge, Modal, EmptyState, ErrorState, Spinner, toast, Stat } from '@/components/ui';

export function PropertiesPage() {
  const { profile } = useAuth();
  const orgId = profile?.org_id ?? '';
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);

  const properties = useQuery({ queryKey: ['pms', 'properties', orgId], queryFn: () => pmsApi.properties(orgId), enabled: !!orgId });
  const units = useQuery({ queryKey: ['pms', 'units', orgId], queryFn: () => pmsApi.units(orgId), enabled: !!orgId });

  const propertyList = properties.data ?? [];
  const unitList = units.data ?? [];
  const occupied = unitList.filter((u) => u.status === 'occupied').length;

  return (
    <div>
      <PageHeader
        title="Properties & Units"
        subtitle="Your buildings and every rentable unit inside them"
        actions={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> Add property</button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Properties" value={String(propertyList.length)} accent="brand" icon={<Building2 className="h-5 w-5" />} />
        <Stat label="Units" value={String(unitList.length)} accent="teal" icon={<Layers className="h-5 w-5" />} />
        <Stat label="Occupied" value={unitList.length ? `${Math.round((occupied / unitList.length) * 100)}%` : '—'} accent="accent" icon={<Users className="h-5 w-5" />} />
      </div>

      {properties.isLoading || units.isLoading ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => <div key={i} className="skeleton h-56" />)}
        </div>
      ) : properties.error ? (
        <div className="mt-6"><ErrorState message="Could not load properties." onRetry={() => properties.refetch()} /></div>
      ) : !propertyList.length ? (
        <div className="mt-6">
          <EmptyState
            icon={<Building2 className="h-7 w-7" />}
            title="No properties yet"
            message="Add your first building, then create the units inside it to start tracking occupancy and rent."
            action={<button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4" /> Add your first property</button>}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {propertyList.map((p) => {
            const unitsHere = unitList.filter((u) => u.property_id === p.id);
            const occ = unitsHere.filter((u) => u.status === 'occupied').length;
            return (
              <div key={p.id} className="card p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink-900">{p.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-500">
                      <MapPin className="h-3.5 w-3.5 text-accent-500" />
                      {p.area ? `${p.area}, ` : ''}{p.city}
                    </p>
                  </div>
                  <span className="badge bg-lavender-50 text-lavender-700">{p.kind}</span>
                </div>
                <div className="mt-3 flex gap-4 text-xs font-medium text-ink-500">
                  <span>{p.floors} floors</span>
                  {p.year_built && <span>Built {p.year_built}</span>}
                  <span>{occ}/{unitsHere.length} occupied</span>
                </div>

                <div className="mt-4 space-y-1.5">
                  {unitsHere.length ? unitsHere.map((u) => (
                    <div key={u.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2">
                      <div className="flex items-center gap-3">
                        <span className="w-10 text-sm font-bold text-ink-800">{u.label}</span>
                        <span className="text-xs text-ink-500">Floor {u.floor} · {u.bedrooms}bd/{u.bathrooms}ba</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-semibold text-ink-700">{formatMoney(u.rent_cents)}</span>
                        <StatusBadge value={u.status} />
                      </div>
                    </div>
                  )) : <p className="rounded-lg border border-dashed border-ink-200 py-4 text-center text-xs text-ink-400">No units added yet</p>}
                </div>
                <AddUnitInline propertyId={p.id} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
              </div>
            );
          })}
        </div>
      )}

      <NewPropertyModal open={showNew} onClose={() => setShowNew(false)} orgId={orgId} onDone={() => qc.invalidateQueries({ queryKey: ['pms'] })} />
    </div>
  );
}

function AddUnitInline({ propertyId, orgId, onDone }: { propertyId: string; orgId: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ label: '', floor: 1, bedrooms: 1, bathrooms: 1, rent: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await pmsApi.createUnit({
        orgId, propertyId, label: form.label, floor: Number(form.floor),
        bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms),
        rentCents: Math.round(Number(form.rent) * 100)
      });
      toast('success', `Unit ${form.label} added`);
      setOpen(false);
      setForm({ label: '', floor: 1, bedrooms: 1, bathrooms: 1, rent: '' });
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not add unit');
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-brand-300 bg-brand-50/50 py-2 text-sm font-semibold text-brand-700 transition hover:bg-brand-50">
        <Plus className="h-4 w-4" /> Add unit
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="mt-3 grid grid-cols-2 gap-2 rounded-xl2 border border-brand-100 bg-brand-50/40 p-3 sm:grid-cols-6">
      <input required placeholder="Label (A4)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="input !py-2 sm:col-span-2" />
      <input required type="number" min={0} placeholder="Floor" value={form.floor} onChange={(e) => setForm({ ...form, floor: Number(e.target.value) })} className="input !py-2" />
      <input required type="number" min={0} placeholder="Beds" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value) })} className="input !py-2" />
      <input required type="number" min={0} step="0.01" placeholder="Rent" value={form.rent} onChange={(e) => setForm({ ...form, rent: e.target.value })} className="input !py-2" />
      <button type="submit" disabled={busy} className="btn-primary !py-2">{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Add</button>
    </form>
  );
}

function NewPropertyModal({ open, onClose, orgId, onDone }: { open: boolean; onClose: () => void; orgId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', kind: 'residential', city: 'Nairobi', area: '', floors: 1, year: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await pmsApi.createProperty({ orgId, name: form.name, kind: form.kind, city: form.city, area: form.area, floors: Number(form.floors) });
      toast('success', `${form.name} added to your portfolio`);
      onClose();
      setForm({ name: '', kind: 'residential', city: 'Nairobi', area: '', floors: 1, year: '' });
      onDone();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not add property');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add a property">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Property name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rhinow Court" className="input" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Type</label>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="input">
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
              <option value="mixed">Mixed use</option>
            </select>
          </div>
          <div>
            <label className="label">Floors</label>
            <input required type="number" min={1} value={form.floors} onChange={(e) => setForm({ ...form, floors: Number(e.target.value) })} className="input" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">City</label>
            <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Area</label>
            <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="e.g. Westlands" className="input" />
          </div>
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <Pencil className="h-4 w-4" />} Create property
        </button>
      </form>
    </Modal>
  );
}
