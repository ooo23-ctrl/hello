import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X, ChevronDown, Check, AlertTriangle, Info, CheckCircle2, Loader2 } from 'lucide-react';

// ---------- Modal ----------
export function Modal({ open, onClose, title, children, wide }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={`relative w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl2 bg-white shadow-lift animate-scale-in`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-100 bg-white/95 px-5 py-4">
          <h3 className="font-display text-lg font-bold text-ink-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700 transition">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

// ---------- Confirm dialog ----------
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string;
  confirmLabel?: string; danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-ink-600">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className={danger ? 'btn bg-coral-600 text-white hover:bg-coral-700' : 'btn-primary'} onClick={() => { onConfirm(); onClose(); }}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

// ---------- Toasts ----------
interface Toast { id: number; kind: 'success' | 'error' | 'info'; message: string }
let toastId = 0;
const toastListeners = new Set<(t: Toast) => void>();

export function toast(kind: Toast['kind'], message: string) {
  const t: Toast = { id: ++toastId, kind, message };
  toastListeners.forEach((l) => l(t));
}

export function ToastHost() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  useEffect(() => {
    const listener = (t: Toast) => {
      setToasts((prev) => [...prev, t]);
      setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== t.id)), 4200);
    };
    toastListeners.add(listener);
    return () => { toastListeners.delete(listener); };
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-80 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`pointer-events-auto flex items-start gap-2.5 rounded-xl2 px-4 py-3 text-sm shadow-lift animate-fade-up ${
          t.kind === 'success' ? 'bg-teal-600 text-white' : t.kind === 'error' ? 'bg-coral-600 text-white' : 'bg-navy-800 text-white'}`}>
          {t.kind === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            : t.kind === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            : <Info className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{t.message}</span>
          <button onClick={() => setToasts((p) => p.filter((x) => x.id !== t.id))} className="ml-auto opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

// ---------- Badges ----------
const badgeStyles: Record<string, string> = {
  paid: 'bg-teal-100 text-teal-800', sent: 'bg-brand-100 text-brand-800',
  partial: 'bg-gold-100 text-gold-800', overdue: 'bg-coral-100 text-coral-700',
  draft: 'bg-ink-100 text-ink-600', occupied: 'bg-teal-100 text-teal-800',
  vacant: 'bg-brand-100 text-brand-800', maintenance: 'bg-gold-100 text-gold-800',
  active: 'bg-teal-100 text-teal-800', open: 'bg-accent-100 text-accent-700',
  in_progress: 'bg-brand-100 text-brand-800', resolved: 'bg-teal-100 text-teal-800',
  high: 'bg-coral-100 text-coral-700', normal: 'bg-brand-100 text-brand-800',
  low: 'bg-ink-100 text-ink-600', confirmed: 'bg-teal-100 text-teal-800',
  checked_in: 'bg-lavender-100 text-lavender-800', checked_out: 'bg-ink-100 text-ink-600',
  pending: 'bg-gold-100 text-gold-800', cancelled: 'bg-coral-100 text-coral-700',
  verified: 'bg-teal-100 text-teal-800', featured: 'bg-gold-100 text-gold-800',
  promoted: 'bg-accent-100 text-accent-700', landlord: 'bg-brand-100 text-brand-800',
  tenant: 'bg-teal-100 text-teal-800', superadmin: 'bg-lavender-100 text-lavender-800'
};

export function StatusBadge({ value, className = '' }: { value: string; className?: string }) {
  const style = badgeStyles[value] ?? 'bg-ink-100 text-ink-600';
  return <span className={`badge ${style} ${className}`}>{value.replace(/_/g, ' ')}</span>;
}

export function VerifiedBadge() {
  return <span className="badge bg-teal-50 text-teal-700 border border-teal-200">
    <Check className="h-3 w-3" /> Verified
  </span>;
}

// ---------- Empty & error states ----------
export function EmptyState({ icon, title, message, action }: {
  icon?: ReactNode; title: string; message: string; action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl2 border border-dashed border-ink-200 bg-white px-6 py-14 text-center">
      {icon && <div className="mb-3 rounded-full bg-brand-50 p-3 text-brand-600">{icon}</div>}
      <h4 className="font-display text-base font-bold text-ink-900">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-ink-500">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-xl2 border border-coral-100 bg-coral-50 px-6 py-10 text-center">
      <AlertTriangle className="h-6 w-6 text-coral-600" />
      <p className="mt-2 text-sm font-semibold text-coral-800">Something went wrong</p>
      <p className="mt-1 text-sm text-coral-700">{message}</p>
      {onRetry && <button className="btn-outline mt-4" onClick={onRetry}>Try again</button>}
    </div>
  );
}

// ---------- Skeletons ----------
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function CardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <Skeleton className="h-48 w-full rounded-none" />
          <div className="space-y-2.5 p-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Spinner ----------
export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

// ---------- Page header ----------
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-display text-xl md:text-2xl font-bold text-ink-900">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------- Stat ----------
export function Stat({ label, value, delta, accent = 'brand', icon }: {
  label: string; value: string; delta?: string; accent?: 'brand' | 'teal' | 'accent' | 'coral' | 'gold'; icon?: ReactNode;
}) {
  const accents: Record<string, string> = {
    brand: 'bg-brand-50 text-brand-700', teal: 'bg-teal-50 text-teal-700',
    accent: 'bg-accent-50 text-accent-700', coral: 'bg-coral-50 text-coral-700',
    gold: 'bg-gold-50 text-gold-700'
  };
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</p>
        {icon && <div className={`rounded-lg p-2 ${accents[accent]}`}>{icon}</div>}
      </div>
      <p className="mt-2 font-display text-2xl font-bold text-ink-900">{value}</p>
      {delta && <p className="mt-1 text-xs font-medium text-teal-600">{delta}</p>}
    </div>
  );
}

// ---------- Dropdown ----------
export function Dropdown({ trigger, children, align = 'right' }: {
  trigger: ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="block w-full text-left">{trigger}</button>
      {open && (
        <div className={`absolute z-40 mt-2 min-w-[13rem] rounded-xl2 border border-ink-100 bg-white p-1.5 shadow-lift animate-scale-in ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function DropdownItem({ icon, children, onClick }: { icon?: ReactNode; children: ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-brand-50 hover:text-brand-800">
      {icon}{children}
    </button>
  );
}

export function Chevron({ open }: { open: boolean }) {
  return <ChevronDown className={`h-4 w-4 text-ink-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />;
}
