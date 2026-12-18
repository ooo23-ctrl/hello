import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ShieldCheck, TrendingUp, Sparkles, Wallet, Clock, MapPin, ArrowRight, Star } from 'lucide-react';
import { marketplaceApi } from '@/lib/api';
import { PropertyCard, useSavedProperties } from '@/components/PropertyCard';
import { HeroSearch } from '@/components/HeroSearch';
import { CardSkeletonGrid, ErrorState } from '@/components/ui';

function useMarketplaceData() {
  return {
    featured: useQuery({ queryKey: ['mp', 'featured'], queryFn: () => marketplaceApi.search({ sort: 'popular', perPage: 3 }) }),
    affordable: useQuery({ queryKey: ['mp', 'affordable'], queryFn: () => marketplaceApi.search({ maxPrice: 50000, sort: 'price_asc', perPage: 3 }) }),
    premium: useQuery({ queryKey: ['mp', 'premium'], queryFn: () => marketplaceApi.search({ minPrice: 100000, sort: 'price_desc', perPage: 3 }) }),
    shortstay: useQuery({ queryKey: ['mp', 'shortstay'], queryFn: () => marketplaceApi.search({ propertyType: 'guesthouse', perPage: 3 }) }),
    newest: useQuery({ queryKey: ['mp', 'newest'], queryFn: () => marketplaceApi.search({ sort: 'newest', perPage: 3 }) }),
    cities: useQuery({ queryKey: ['mp', 'cities'], queryFn: () => marketplaceApi.cities() })
  };
}

const TRENDING = [
  { city: 'Nairobi', area: 'Westlands', note: 'Most searched this month' },
  { city: 'Nairobi', area: 'Kilimani', note: 'Best value near the CBD' },
  { city: 'Mombasa', area: 'Nyali', note: 'Coastal favourite' },
  { city: 'Diani', area: 'Galu Beach', note: 'Short-stay hotspot' },
  { city: 'Nakuru', area: 'Milimani', note: 'Fast-growing demand' },
  { city: 'Nairobi', area: 'Karen', note: 'Premium family living' }
];

const NEIGHBOURHOOD_IMAGES: Record<string, string> = {
  Westlands: 'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg?auto=compress&cs=tinysrgb&w=800',
  Kilimani: 'https://images.pexels.com/photos/1502292/pexels-photo-1502292.jpeg?auto=compress&cs=tinysrgb&w=800',
  Nyali: 'https://images.pexels.com/photos/2725675/pexels-photo-2725675.jpeg?auto=compress&cs=tinysrgb&w=800',
  'Galu Beach': 'https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=800',
  Milimani: 'https://images.pexels.com/photos/3237806/pexels-photo-3237806.jpeg?auto=compress&cs=tinysrgb&w=800',
  Karen: 'https://images.pexels.com/photos/1029599/pexels-photo-1029599.jpeg?auto=compress&cs=tinysrgb&w=800'
};

export function HomePage() {
  const { featured, affordable, premium, shortstay, cities } = useMarketplaceData();
  const { savedIds, toggle } = useSavedProperties();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950">
        <img
          src="https://images.pexels.com/photos/323705/pexels-photo-323705.jpeg?auto=compress&cs=tinysrgb&w=1800"
          alt="City skyline at dusk"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/70 via-navy-950/60 to-navy-950" />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 md:pb-20 md:pt-24">
          <div className="max-w-2xl animate-fade-up">
            <span className="badge bg-white/10 text-teal-300 backdrop-blur border border-white/15">
              <ShieldCheck className="h-3.5 w-3.5" /> Every listing verified by our team
            </span>
            <h1 className="mt-4 font-display text-3xl md:text-5xl font-bold leading-tight text-white">
              Find a home you will love.<br />
              <span className="bg-gradient-to-r from-teal-300 via-accent-400 to-gold-300 bg-clip-text text-transparent">
                Manage it beautifully.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base md:text-lg leading-relaxed text-ink-200">
              Brathamatu connects tenants, landlords and property professionals on one trusted platform — from first viewing to final receipt.
            </p>
          </div>
          <div className="mt-8 max-w-5xl animate-fade-up" style={{ animationDelay: '120ms' }}>
            <HeroSearch cities={cities.data ?? []} />
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-300">
            {['12,000+ listings', 'Verified agents & landlords', 'M-Pesa rent payments', 'Instant receipts'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><Star className="h-3.5 w-3.5 text-gold-400" /> {t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Trending locations */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <SectionTitle icon={<TrendingUp className="h-5 w-5 text-accent-500" />}>Trending locations</SectionTitle>
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {TRENDING.map((t, i) => (
            <Link
              key={t.area}
              to={`/search?city=${encodeURIComponent(t.city)}`}
              className="group relative h-36 overflow-hidden rounded-xl2 shadow-card"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <img src={NEIGHBOURHOOD_IMAGES[t.area]} alt={t.area} loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
              <div className="absolute bottom-0 w-full p-3">
                <p className="font-display text-sm font-bold text-white">{t.area}</p>
                <p className="text-[11px] text-ink-300">{t.city} · {t.note}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <PropertySection
        title="Featured properties"
        icon={<Sparkles className="h-5 w-5 text-gold-500" />}
        subtitle="Hand-picked homes with exceptional quality and value"
        query={featured}
        moreTo="/search?sort=popular"
        savedIds={savedIds}
        onToggleSave={toggle}
      />

      {/* Promo banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-xl2 bg-gradient-to-r from-brand-700 via-brand-600 to-teal-600 px-6 py-10 md:px-12">
          <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-20 right-40 h-56 w-56 rounded-full bg-accent-500/20 blur-2xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="badge bg-white/15 text-white border border-white/20">Moving soon?</span>
              <h2 className="mt-3 font-display text-2xl md:text-3xl font-bold text-white">
                Request a viewing in under a minute
              </h2>
              <p className="mt-2 text-sm md:text-base text-brand-100">
                Pick a date, send a request and get confirmation from the landlord directly on Brathamatu. No calls, no guesswork.
              </p>
            </div>
            <Link to="/search" className="btn bg-accent-500 px-6 py-3 text-white shadow-accent hover:bg-accent-600">
              Browse open homes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <PropertySection
        title="Affordable rentals"
        icon={<Wallet className="h-5 w-5 text-teal-500" />}
        subtitle="Quality homes under KSh 50,000 per month"
        query={affordable}
        moreTo="/search?maxPrice=50000"
        savedIds={savedIds}
        onToggleSave={toggle}
      />

      <PropertySection
        title="Premium properties"
        icon={<Sparkles className="h-5 w-5 text-lavender-500" />}
        subtitle="Executive homes and penthouses for elevated living"
        query={premium}
        moreTo="/search?minPrice=100000"
        savedIds={savedIds}
        onToggleSave={toggle}
      />

      <PropertySection
        title="Guesthouses & short stays"
        icon={<Clock className="h-5 w-5 text-accent-500" />}
        subtitle="Book by the night — ideal for work trips and getaways"
        query={shortstay}
        moreTo="/search?type=guesthouse"
        savedIds={savedIds}
        onToggleSave={toggle}
      />

      {/* Trust strip */}
      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { title: 'Verified landlords & agents', body: 'Every landlord profile is checked before listings go live, so you always know who you are dealing with.', icon: <ShieldCheck className="h-6 w-6" />, bg: 'bg-teal-50 text-teal-700' },
            { title: 'Transparent pricing', body: 'Rent and deposit are shown upfront. No hidden agency fees, no surprises on move-in day.', icon: <Wallet className="h-6 w-6" />, bg: 'bg-brand-50 text-brand-700' },
            { title: 'Real-time availability', body: 'Listings update the moment a unit is taken, so you never waste a trip on a gone home.', icon: <MapPin className="h-6 w-6" />, bg: 'bg-accent-50 text-accent-700' }
          ].map((c) => (
            <div key={c.title} className="card p-6">
              <div className={`mb-3 inline-flex rounded-xl p-2.5 ${c.bg}`}>{c.icon}</div>
              <h3 className="font-display font-bold text-ink-900">{c.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{c.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionTitle({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="rounded-xl bg-white p-2 shadow-card border border-ink-100">{icon}</span>
      <h2 className="section-title">{children}</h2>
    </div>
  );
}

function PropertySection({ title, icon, subtitle, query, moreTo, savedIds, onToggleSave }: {
  title: string; icon: React.ReactNode; subtitle: string;
  query: { data?: { items: import('@/lib/types').Property[] }; isLoading: boolean; error: unknown };
  moreTo: string; savedIds: Set<string>; onToggleSave: (id: string, next: boolean) => void;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex items-end justify-between">
        <div>
          <SectionTitle icon={icon}>{title}</SectionTitle>
          <p className="mt-1 text-sm text-ink-500">{subtitle}</p>
        </div>
        <Link to={moreTo} className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
          View all <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="mt-6">
        {query.isLoading ? <CardSkeletonGrid count={3} />
          : query.error ? <ErrorState message="Could not load properties." />
          : !query.data?.items.length ? <p className="text-sm text-ink-500">No properties available right now.</p>
          : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {query.data.items.map((p) => (
                <PropertyCard key={p.id} property={p} saved={savedIds.has(p.id)} onToggleSave={onToggleSave} />
              ))}
            </div>
          )}
      </div>
    </section>
  );
}
