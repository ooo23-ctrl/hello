import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { SlidersHorizontal, X, Search, MapPin, List, Map as MapIcon, LayoutGrid } from 'lucide-react';
import { marketplaceApi } from '@/lib/api';
import { PropertyCard, useSavedProperties } from '@/components/PropertyCard';
import { CardSkeletonGrid, ErrorState, EmptyState, Dropdown, Chevron, StatusBadge } from '@/components/ui';
import type { PropertyFilters } from '@/lib/types';

const SORTS: [string, string][] = [
  ['newest', 'Newest first'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['popular', 'Most viewed']
];
const AMENITIES = ['Parking', 'Balcony', 'Security', 'Fibre Internet', 'Garden', 'Pool', 'Gym', 'Borehole', 'Lift'];
const CITIES = ['Nairobi', 'Mombasa', 'Nakuru', 'Diani', 'Kisumu', 'Eldoret'];

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const { savedIds, toggle } = useSavedProperties();
  const [view, setView] = useState<'grid' | 'map'>('grid');

  const filters: PropertyFilters = useMemo(() => ({
    q: params.get('q') ?? undefined,
    city: params.get('city') ?? undefined,
    propertyType: params.get('type') ?? (params.get('kind') === 'shortstay' ? 'guesthouse' : undefined),
    maxPrice: params.get('maxPrice') ? Number(params.get('maxPrice')) : undefined,
    minPrice: params.get('minPrice') ? Number(params.get('minPrice')) : undefined,
    bedrooms: params.get('bedrooms') ? Number(params.get('bedrooms')) : undefined,
    amenity: params.get('amenity') ?? undefined,
    sort: (params.get('sort') as PropertyFilters['sort']) ?? 'newest',
    page: params.get('page') ? Number(params.get('page')) : 1,
    perPage: 9
  }), [params]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['mp', 'search', filters],
    queryFn: () => marketplaceApi.search(filters),
    placeholderData: keepPreviousData
  });

  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  const activeChips: [string, string][] = [
    filters.q && ['q', `"${filters.q}"`],
    filters.city && ['city', filters.city],
    filters.propertyType && ['type', filters.propertyType],
    filters.maxPrice && ['maxPrice', `≤ KSh ${filters.maxPrice.toLocaleString()}`],
    filters.minPrice && ['minPrice', `≥ KSh ${filters.minPrice.toLocaleString()}`],
    filters.bedrooms && ['bedrooms', `${filters.bedrooms}+ beds`],
    filters.amenity && ['amenity', filters.amenity]
  ].filter(Boolean) as [string, string][];

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / (filters.perPage ?? 9)));
  const page = filters.page ?? 1;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Search bar */}
      <form
        onSubmit={(e) => { e.preventDefault(); }}
        className="flex flex-col gap-3 rounded-xl2 border border-ink-100 bg-white p-3 shadow-card sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            value={filters.q ?? ''}
            onChange={(e) => setParam('q', e.target.value || undefined)}
            placeholder="Search by area, estate or keyword…"
            className="input pl-10"
          />
        </div>
        <select value={filters.city ?? ''} onChange={(e) => setParam('city', e.target.value || undefined)} className="input sm:w-44">
          <option value="">Any location</option>
          {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button type="button" onClick={() => setShowFilters((s) => !s)}
          className={`btn ${showFilters ? 'btn-primary' : 'btn-outline'}`}>
          <SlidersHorizontal className="h-4 w-4" /> Filters
        </button>
      </form>

      {/* Active chips */}
      {activeChips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {activeChips.map(([key, label]) => (
            <button key={key} onClick={() => setParam(key, undefined)}
              className="badge bg-brand-50 text-brand-800 border border-brand-200 hover:bg-brand-100 transition">
              {label} <X className="h-3 w-3" />
            </button>
          ))}
          <button onClick={() => setParams(new URLSearchParams(), { replace: true })} className="text-xs font-semibold text-coral-600 hover:text-coral-800">
            Clear all
          </button>
        </div>
      )}

      {/* Filter panel */}
      {showFilters && (
        <div className="mt-4 grid gap-5 rounded-xl2 border border-ink-100 bg-white p-5 shadow-card animate-fade-up md:grid-cols-4">
          <FilterGroup label="Price range (KSh / month)">
            <div className="flex gap-2">
              <input type="number" placeholder="Min" className="input" defaultValue={filters.minPrice ?? ''}
                onBlur={(e) => setParam('minPrice', e.target.value || undefined)} />
              <input type="number" placeholder="Max" className="input" defaultValue={filters.maxPrice ?? ''}
                onBlur={(e) => setParam('maxPrice', e.target.value || undefined)} />
            </div>
          </FilterGroup>
          <FilterGroup label="Bedrooms">
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4].map((n) => (
                <button key={n} onClick={() => setParam('bedrooms', filters.bedrooms === n ? undefined : String(n))}
                  className={`h-9 w-11 rounded-lg text-sm font-semibold border transition ${filters.bedrooms === n ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600 hover:border-brand-300'}`}>
                  {n}+
                </button>
              ))}
            </div>
          </FilterGroup>
          <FilterGroup label="Property type">
            <select value={filters.propertyType ?? ''} onChange={(e) => setParam('type', e.target.value || undefined)} className="input">
              <option value="">Any type</option>
              {['apartment', 'studio', 'cottage', 'townhouse', 'penthouse', 'bedsitter', 'guesthouse'].map((t) => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </FilterGroup>
          <FilterGroup label="Amenities">
            <div className="flex flex-wrap gap-1.5">
              {AMENITIES.map((a) => (
                <button key={a} onClick={() => setParam('amenity', filters.amenity === a ? undefined : a)}
                  className={`badge border transition ${filters.amenity === a ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-ink-200 bg-white text-ink-600 hover:border-teal-300'}`}>
                  {a}
                </button>
              ))}
            </div>
          </FilterGroup>
        </div>
      )}

      {/* Results header */}
      <div className="mt-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-lg md:text-xl font-bold text-ink-900">
            {isLoading ? 'Searching…' : `${data?.total ?? 0} propert${data?.total === 1 ? 'y' : 'ies'} found`}
          </h1>
          {filters.city && <p className="flex items-center gap-1 text-sm text-ink-500"><MapPin className="h-3.5 w-3.5" /> {filters.city}</p>}
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden rounded-lg border border-ink-200 bg-white p-0.5 sm:flex">
            <button onClick={() => setView('grid')} className={`rounded-md p-1.5 ${view === 'grid' ? 'bg-brand-50 text-brand-700' : 'text-ink-400'}`} aria-label="Grid view">
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button onClick={() => setView('map')} className={`rounded-md p-1.5 ${view === 'map' ? 'bg-brand-50 text-brand-700' : 'text-ink-400'}`} aria-label="Map view">
              <MapIcon className="h-4 w-4" />
            </button>
          </div>
          <Dropdown trigger={
            <span className="btn-outline">
              <List className="h-4 w-4" />
              {SORTS.find(([v]) => v === filters.sort)?.[1]}
              <Chevron open={false} />
            </span>
          }>
            {(close) => (
              <>
                {SORTS.map(([value, label]) => (
                  <button key={value} onClick={() => { setParam('sort', value); close(); }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition hover:bg-brand-50 ${filters.sort === value ? 'font-semibold text-brand-700' : 'text-ink-700'}`}>
                    {label}
                    {filters.sort === value && <StatusBadge value="active" className="!px-1 !text-[10px]" />}
                  </button>
                ))}
              </>
            )}
          </Dropdown>
        </div>
      </div>

      {/* Results */}
      <div className="mt-6">
        {view === 'map' ? (
          <MapPanel items={data?.items ?? []} />
        ) : isLoading ? <CardSkeletonGrid count={6} />
          : error ? <ErrorState message="Search failed. Please try again." onRetry={() => refetch()} />
          : !data?.items.length ? (
            <EmptyState
              icon={<Search className="h-7 w-7" />}
              title="No properties match your search"
              message="Try widening your price range, removing filters, or searching a nearby area."
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {data.items.map((p) => (
                  <PropertyCard key={p.id} property={p} saved={savedIds.has(p.id)} onToggleSave={toggle} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-1.5">
                  <button disabled={page <= 1} onClick={() => setParam('page', String(page - 1))} className="btn-outline !py-2 disabled:opacity-40">Previous</button>
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button key={i} onClick={() => setParam('page', String(i + 1))}
                      className={`h-9 w-9 rounded-lg text-sm font-semibold transition ${page === i + 1 ? 'bg-brand-600 text-white shadow-brand' : 'text-ink-600 hover:bg-ink-100'}`}>
                      {i + 1}
                    </button>
                  ))}
                  <button disabled={page >= totalPages} onClick={() => setParam('page', String(page + 1))} className="btn-outline !py-2 disabled:opacity-40">Next</button>
                </div>
              )}
            </>
          )}
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="label">{label}</p>
      {children}
    </div>
  );
}

/** Map placeholder — a real map SDK integration (Google Maps / Mapbox) needs a billing-enabled key,
 *  which is an isolated integration requirement pending the backend brief. */
function MapPanel({ items }: { items: import('@/lib/types').Property[] }) {
  return (
    <div className="relative h-[520px] overflow-hidden rounded-xl2 border border-ink-100 bg-gradient-to-br from-brand-50 via-teal-50 to-accent-50">
      <div className="absolute inset-0 opacity-40" style={{
        backgroundImage: 'radial-gradient(circle at 30% 40%, rgba(36,91,224,.18) 0 120px, transparent 120px), radial-gradient(circle at 70% 60%, rgba(4,195,172,.15) 0 90px, transparent 90px), linear-gradient(rgba(16,24,40,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(16,24,40,.04) 1px, transparent 1px)',
        backgroundSize: 'auto, auto, 48px 48px, 48px 48px'
      }} />
      {items.slice(0, 8).map((p, i) => {
        const left = 12 + ((i * 137) % 74);
        const top = 14 + ((i * 89) % 62);
        return (
          <a key={p.id} href={`/property/${p.id}`}
            className="absolute flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink-900 shadow-lift transition hover:scale-105 hover:bg-brand-50"
            style={{ left: `${left}%`, top: `${top}%` }}>
            <MapPin className="h-3 w-3 text-accent-500" />
            KSh {(p.price_monthly / 1000).toFixed(0)}K
          </a>
        );
      })}
      <div className="absolute bottom-4 left-4 rounded-lg bg-white/90 px-3.5 py-2.5 text-xs text-ink-600 shadow-card backdrop-blur">
        <p className="font-semibold text-ink-900">Map preview</p>
        <p>Full map view requires a mapping API key — pending backend integration.</p>
      </div>
    </div>
  );
}
