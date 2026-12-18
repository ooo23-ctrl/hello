import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Home, BedDouble, Wallet, ChevronDown } from 'lucide-react';

const CITIES = ['Nairobi', 'Mombasa', 'Nakuru', 'Diani', 'Kisumu', 'Eldoret'];
const TYPES = ['apartment', 'studio', 'cottage', 'townhouse', 'penthouse', 'bedsitter', 'guesthouse'];

const inputCls =
  'w-full rounded-lg border border-transparent bg-white/95 px-3.5 py-3 text-sm font-medium text-ink-900 placeholder:text-ink-400 shadow-soft focus:border-brand-400 focus:outline-none';

export function HeroSearch({ cities }: { cities: string[] }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [max, setMax] = useState('');
  const [beds, setBeds] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (city) params.set('city', city);
    if (type) params.set('type', type);
    if (max) params.set('maxPrice', max);
    if (beds) params.set('bedrooms', beds);
    navigate(`/search?${params.toString()}`);
  };

  const selectCls = `${inputCls} appearance-none pr-9 cursor-pointer`;

  return (
    <form onSubmit={submit} className="rounded-xl2 bg-white/10 p-2 shadow-lift backdrop-blur-md">
      <div className="grid gap-2 md:grid-cols-[1.4fr_1fr_1fr_1fr_0.8fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search area, estate, keyword…" className={`${inputCls} pl-10`} />
        </div>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-500" />
          <select value={city} onChange={(e) => setCity(e.target.value)} className={`${selectCls} pl-10`}>
            <option value="">Any location</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </div>
        <div className="relative">
          <Home className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-500" />
          <select value={type} onChange={(e) => setType(e.target.value)} className={`${selectCls} pl-10`}>
            <option value="">Any type</option>
            {TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </div>
        <div className="relative">
          <Wallet className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lavender-500" />
          <select value={max} onChange={(e) => setMax(e.target.value)} className={`${selectCls} pl-10`}>
            <option value="">Max rent</option>
            <option value="20000">KSh 20,000</option>
            <option value="50000">KSh 50,000</option>
            <option value="100000">KSh 100,000</option>
            <option value="200000">KSh 200,000</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </div>
        <div className="relative">
          <BedDouble className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-500" />
          <select value={beds} onChange={(e) => setBeds(e.target.value)} className={`${selectCls} pl-10`}>
            <option value="">Beds</option>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </div>
        <button type="submit" className="btn bg-accent-500 px-7 text-white shadow-accent transition hover:bg-accent-600">
          Search
        </button>
      </div>
    </form>
  );
}
