import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, Bath, Ruler, Heart, MapPin, ChevronLeft, ChevronRight, ShieldCheck, Sparkles, Flame } from 'lucide-react';
import type { Property } from '@/lib/types';
import { formatMoney } from '@/lib/money';
import { toast } from '@/components/ui';

interface Props {
  property: Property;
  saved: boolean;
  onToggleSave: (id: string, next: boolean) => void;
  variant?: 'default' | 'compact';
}

const TYPE_LABELS: Record<string, string> = {
  apartment: 'Apartment', cottage: 'Cottage', studio: 'Studio', townhouse: 'Townhouse',
  penthouse: 'Penthouse', guesthouse: 'Guesthouse', bedsitter: 'Bedsitter'
};

export function PropertyCard({ property, saved, onToggleSave, variant = 'default' }: Props) {
  const images = property.images.length ? property.images : ['https://via.placeholder.com/600x400?text=Brathamatu'];
  const [idx, setIdx] = useState(0);

  const step = (dir: number) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((i) => (i + dir + images.length) % images.length);
  };

  return (
    <Link
      to={`/property/${property.id}`}
      className="card group relative flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className={`relative overflow-hidden ${variant === 'compact' ? 'h-40' : 'h-52'}`}>
        <img
          src={images[idx]}
          alt={property.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <div className="flex flex-wrap gap-1.5">
            {property.featured && <span className="badge bg-gold-500/95 text-white shadow-soft"><Sparkles className="h-3 w-3" /> Featured</span>}
            {property.promoted && <span className="badge bg-accent-500/95 text-white shadow-soft"><Flame className="h-3 w-3" /> Promoted</span>}
          </div>
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleSave(property.id, !saved); }}
            aria-label={saved ? 'Remove from saved' : 'Save property'}
            className={`rounded-full p-2 shadow-soft backdrop-blur transition ${saved ? 'bg-coral-500 text-white' : 'bg-white/90 text-ink-600 hover:text-coral-500'}`}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>
        {images.length > 1 && (
          <>
            <button onClick={step(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1.5 text-ink-700 opacity-0 shadow-soft transition group-hover:opacity-100 hover:bg-white">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={step(1)} aria-label="Next photo" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1.5 text-ink-700 opacity-0 shadow-soft transition group-hover:opacity-100 hover:bg-white">
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {images.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`} />
              ))}
            </div>
          </>
        )}
        {property.listing_kind === 'shortstay' && (
          <span className="absolute bottom-3 left-3 badge bg-teal-500/95 text-white shadow-soft">Short stay / night</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-lg font-bold text-ink-900">
            {formatMoney(property.price_monthly)}
            <span className="text-xs font-semibold text-ink-400">/{property.listing_kind === 'shortstay' ? 'night' : 'month'}</span>
          </p>
          {property.verified && (
            <span className="badge bg-teal-50 text-teal-700 border border-teal-200">
              <ShieldCheck className="h-3 w-3" /> Verified
            </span>
          )}
        </div>
        <h3 className="mt-1 line-clamp-1 font-semibold text-ink-900 group-hover:text-brand-700 transition">{property.title}</h3>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-500">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-1">{property.area ? `${property.area}, ` : ''}{property.city}</span>
        </p>

        <div className="mt-3 flex items-center gap-4 border-t border-ink-100 pt-3 text-xs font-medium text-ink-600">
          <span className="flex items-center gap-1.5"><BedDouble className="h-4 w-4 text-brand-500" /> {property.bedrooms}</span>
          <span className="flex items-center gap-1.5"><Bath className="h-4 w-4 text-teal-500" /> {property.bathrooms}</span>
          {property.square_meters && <span className="flex items-center gap-1.5"><Ruler className="h-4 w-4 text-accent-500" /> {property.square_meters} m²</span>}
          <span className="ml-auto rounded-md bg-lavender-50 px-2 py-0.5 font-semibold text-lavender-700">
            {TYPE_LABELS[property.property_type] ?? property.property_type}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-ink-500">
          <span className="line-clamp-1">{property.owner_name ?? 'Independent landlord'}</span>
          <span>{property.views_count.toLocaleString()} views</span>
        </div>
      </div>
    </Link>
  );
}

export function useSavedProperties(initial: string[] = []) {
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set(initial));
  const toggle = (id: string, next: boolean) => {
    setSavedIds((prev) => {
      const nextSet = new Set(prev);
      if (next) nextSet.add(id); else nextSet.delete(id);
      return nextSet;
    });
    toast('success', next ? 'Property saved to favourites' : 'Removed from favourites');
  };
  return { savedIds, toggle };
}
