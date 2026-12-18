import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft, ChevronRight, BedDouble, Bath, Ruler, MapPin, ShieldCheck, Heart,
  CalendarCheck, MessageSquare, ArrowRight, Building2, Sparkles, Flame, CheckCircle2, Info
} from 'lucide-react';
import { marketplaceApi } from '@/lib/api';
import { formatMoney, formatDate } from '@/lib/money';
import { PropertyCard, useSavedProperties } from '@/components/PropertyCard';
import { Modal, ErrorState, Spinner, toast, StatusBadge } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { todayIso, addDaysIso } from '@/lib/money';

const TYPE_LABELS: Record<string, string> = {
  apartment: 'Apartment', cottage: 'Cottage', studio: 'Studio', townhouse: 'Townhouse',
  penthouse: 'Penthouse', guesthouse: 'Guesthouse', bedsitter: 'Bedsitter'
};

export function PropertyDetailPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const { profile } = useAuth();
  const [idx, setIdx] = useState(0);
  const [showViewing, setShowViewing] = useState(false);
  const [showEnquiry, setShowEnquiry] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const { data: property, isLoading, error } = useQuery({
    queryKey: ['mp', 'property', id],
    queryFn: () => marketplaceApi.byId(id),
    enabled: !!id
  });
  const { data: similar } = useQuery({
    queryKey: ['mp', 'similar', id],
    queryFn: () => marketplaceApi.similar(id, property?.city ?? ''),
    enabled: !!id && !!property
  });

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-7xl items-center justify-center py-32">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }
  if (error || !property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24">
        <ErrorState message="We could not load this property. It may have been removed." />
        <div className="mt-4 text-center">
          <Link to="/search" className="btn-primary">Browse properties</Link>
        </div>
      </div>
    );
  }

  const images = property.images.length ? property.images : ['https://via.placeholder.com/1200x700?text=Brathamatu'];
  const isSaved = savedIds.has(property.id);

  const toggleSave = () => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(property.id)) next.delete(property.id); else next.add(property.id);
      return next;
    });
    if (profile) {
      void marketplaceApi.toggleSaved(property.id, isSaved).then(() => qc.invalidateQueries({ queryKey: ['mp'] }));
    }
    toast('success', isSaved ? 'Removed from favourites' : 'Property saved');
  };

  const openAuthed = (open: () => void) => () => {
    if (!profile) {
      toast('info', 'Please sign in to continue');
      window.location.href = '/signin';
      return;
    }
    open();
  };

  return (
    <div className="bg-white pb-16">
      {/* Gallery */}
      <div className="relative h-64 md:h-[440px] overflow-hidden bg-navy-950">
        <img src={images[idx]} alt={property.title} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-navy-950/30" />
        <button
          onClick={() => setIdx((i) => (i - 1 + images.length) % images.length)}
          className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-ink-800 shadow-lift transition hover:bg-white"
          aria-label="Previous photo"><ChevronLeft className="h-5 w-5" /></button>
        <button
          onClick={() => setIdx((i) => (i + 1) % images.length)}
          className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-ink-800 shadow-lift transition hover:bg-white"
          aria-label="Next photo"><ChevronRight className="h-5 w-5" /></button>
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
          {images.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)} aria-label={`Photo ${i + 1}`}
              className={`h-2 rounded-full transition-all ${i === idx ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'}`} />
          ))}
        </div>
        <div className="absolute top-4 left-4 flex gap-1.5">
          {property.featured && <span className="badge bg-gold-500 text-white"><Sparkles className="h-3 w-3" /> Featured</span>}
          {property.promoted && <span className="badge bg-accent-500 text-white"><Flame className="h-3 w-3" /> Promoted</span>}
        </div>
        <div className="absolute bottom-4 right-4 flex gap-2">
          <button onClick={toggleSave}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold shadow-lift transition ${isSaved ? 'bg-coral-500 text-white' : 'bg-white/95 text-ink-800 hover:bg-white'}`}>
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} /> {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_360px]">
        {/* Main column */}
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold text-navy-950">{property.title}</h1>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-500">
                <MapPin className="h-4 w-4 text-accent-500" />
                {property.address ? `${property.address}, ` : ''}{property.area ? `${property.area}, ` : ''}{property.city}
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl md:text-3xl font-bold text-brand-700">
                {formatMoney(property.price_monthly)}
                <span className="text-sm font-semibold text-ink-400">/{property.listing_kind === 'shortstay' ? 'night' : 'month'}</span>
              </p>
              {property.deposit_amount ? (
                <p className="text-xs text-ink-500">Deposit {formatMoney(property.deposit_amount)}</p>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {property.verified && (
              <span className="badge bg-teal-50 border border-teal-200 text-teal-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified listing
              </span>
            )}
            <span className="badge bg-brand-50 border border-brand-200 text-brand-700">
              {TYPE_LABELS[property.property_type] ?? property.property_type}
            </span>
            <span className="badge bg-lavender-50 border border-lavender-200 text-lavender-800">
              {property.views_count.toLocaleString()} views
            </span>
            {property.available_from && (
              <span className="badge bg-gold-50 border border-gold-200 text-gold-800">
                Available from {formatDate(property.available_from)}
              </span>
            )}
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <Spec icon={<BedDouble className="h-5 w-5" />} label="Bedrooms" value={String(property.bedrooms)} color="text-brand-600 bg-brand-50" />
            <Spec icon={<Bath className="h-5 w-5" />} label="Bathrooms" value={String(property.bathrooms)} color="text-teal-600 bg-teal-50" />
            <Spec icon={<Ruler className="h-5 w-5" />} label="Size" value={property.square_meters ? `${property.square_meters} m²` : '—'} color="text-accent-600 bg-accent-50" />
          </div>

          <div className="card mt-6 p-6">
            <h2 className="font-display text-lg font-bold text-ink-900">About this property</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-600">{property.description}</p>
          </div>

          {property.amenities.length > 0 && (
            <div className="card mt-6 p-6">
              <h2 className="font-display text-lg font-bold text-ink-900">Amenities</h2>
              <div className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-3">
                {property.amenities.map((a) => (
                  <span key={a} className="flex items-center gap-2 rounded-lg bg-ink-50 px-3 py-2 text-sm font-medium text-ink-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-500" /> {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Agent card */}
          <div className="card mt-6 flex items-center gap-4 p-5">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-teal-500 font-display text-lg font-bold text-white">
              {(property.owner_name ?? 'B').charAt(0)}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900">
                {property.owner_name ?? 'Independent landlord'}
                {property.verified && <ShieldCheck className="h-4 w-4 text-teal-500" />}
              </p>
              <p className="text-xs text-ink-500">Listed by · responds within a day</p>
            </div>
            <Building2 className="ml-auto h-8 w-8 text-ink-200" />
          </div>

          <div className="mt-6 rounded-xl2 border border-brand-100 bg-brand-50 p-4">
            <p className="flex items-start gap-2 text-sm text-brand-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Exact location is shared after a viewing is confirmed, to protect the tenant and the landlord.
            </p>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="lg:sticky lg:top-24 h-fit space-y-4">
          <div className="card p-5">
            <p className="font-display text-xl font-bold text-brand-700">{formatMoney(property.price_monthly)}</p>
            <p className="text-xs text-ink-500">per {property.listing_kind === 'shortstay' ? 'night' : 'month'}{property.deposit_amount ? ` · deposit ${formatMoney(property.deposit_amount)}` : ''}</p>
            <button onClick={openAuthed(() => setShowViewing(true))} className="btn-accent mt-4 w-full">
              <CalendarCheck className="h-4 w-4" /> Request a viewing
            </button>
            <button onClick={openAuthed(() => setShowEnquiry(true))} className="btn-outline mt-2 w-full">
              <MessageSquare className="h-4 w-4" /> Message the landlord
            </button>
            <p className="mt-3 text-center text-[11px] text-ink-400">
              {profile ? 'Signed in as ' + (profile.full_name || profile.email) : 'You will be asked to sign in first'}
            </p>
          </div>

          <div className="card overflow-hidden">
            <img src="https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Neighbourhood" className="h-32 w-full object-cover" />
            <div className="p-4">
              <p className="font-semibold text-ink-900">Discover {property.city}</p>
              <p className="mt-1 text-xs text-ink-500">Compare prices, schools and transport across the area.</p>
              <Link to={`/search?city=${encodeURIComponent(property.city)}`} className="mt-3 flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
                More in {property.city} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Similar */}
      {similar && similar.length > 0 && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="section-title mb-5">Similar properties in {property.city}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((p) => (
              <PropertyCard key={p.id} property={p} saved={false} onToggleSave={() => {}} />
            ))}
          </div>
        </div>
      )}

      <ViewingModal open={showViewing} onClose={() => setShowViewing(false)} propertyId={property.id} />
      <EnquiryModal open={showEnquiry} onClose={() => setShowEnquiry(false)} propertyId={property.id} title={property.title} />
    </div>
  );
}

function Spec({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`rounded-xl p-2.5 ${color}`}>{icon}</span>
      <div>
        <p className="font-display text-lg font-bold text-ink-900">{value}</p>
        <p className="text-xs text-ink-500">{label}</p>
      </div>
    </div>
  );
}

function ViewingModal({ open, onClose, propertyId }: { open: boolean; onClose: () => void; propertyId: string }) {
  const [date, setDate] = useState(addDaysIso(1));
  const [time, setTime] = useState('10:00 AM');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await marketplaceApi.requestViewing(propertyId, date, time, message);
      toast('success', 'Viewing request sent — the landlord will confirm shortly');
      onClose();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not send request');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Request a viewing">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Preferred date</label>
          <input type="date" required min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label">Preferred time</label>
          <select value={time} onChange={(e) => setTime(e.target.value)} className="input">
            {['8:00 AM', '10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Message (optional)</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} className="input" placeholder="Anything the landlord should know?" />
        </div>
        <button type="submit" disabled={busy} className="btn-accent w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <CalendarCheck className="h-4 w-4" />} Send request
        </button>
      </form>
    </Modal>
  );
}

function EnquiryModal({ open, onClose, propertyId, title }: { open: boolean; onClose: () => void; propertyId: string; title: string }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await marketplaceApi.sendEnquiry(propertyId, message);
      toast('success', 'Message sent to the landlord');
      onClose();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not send message');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Ask about ${title}`}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Your message</label>
          <textarea required value={message} onChange={(e) => setMessage(e.target.value)} rows={4} className="input"
            placeholder="Hi, I'm interested in this property. Is it still available?" />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />} Send message
        </button>
      </form>
    </Modal>
  );
}
