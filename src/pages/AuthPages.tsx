import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Mail, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth, ROLE_LABELS } from '@/lib/auth';
import type { PortalRole } from '@/lib/types';
import { Spinner } from '@/components/ui';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

function AuthShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Imagery side */}
      <div className="relative hidden overflow-hidden bg-navy-950 lg:block">
        <img src="https://images.pexels.com/photos/1571468/pexels-photo-1571468.jpeg?auto=compress&cs=tinysrgb&w=1400"
          alt="Beautiful apartment interior" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950/80 via-brand-900/60 to-teal-900/70" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-teal-500 shadow-brand">
              <Building2 className="h-5.5 w-5.5 text-white" />
            </span>
            <span className="font-display text-2xl font-bold text-white">Bratha<span className="text-accent-400">matu</span></span>
          </Link>
          <div>
            <h2 className="max-w-md font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
              One platform for every part of your property journey.
            </h2>
            <div className="mt-8 space-y-4">
              {[
                ['Verified listings and landlords', 'Browse with confidence — every listing is checked.'],
                ['Pay rent with M-Pesa', 'Instant payments and automatic receipts.'],
                ['Full property management', 'Leases, invoices, maintenance and reporting in one place.']
              ].map(([title, body]) => (
                <div key={title} className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" />
                  <div>
                    <p className="font-semibold text-white">{title}</p>
                    <p className="text-sm text-ink-300">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-ink-400">© {new Date().getFullYear()} Brathamatu</p>
        </div>
      </div>

      {/* Form side */}
      <div className="flex flex-col justify-center bg-white px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-teal-500">
              <Building2 className="h-5 w-5 text-white" />
            </span>
            <span className="font-display text-xl font-bold text-navy-900">Bratha<span className="text-accent-500">matu</span></span>
          </Link>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-navy-950">{title}</h1>
          <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

function GoogleButton({ onClick, busy, label }: { onClick: () => void; busy: boolean; label: string }) {
  return (
    <button type="button" onClick={onClick} disabled={busy}
      className="btn w-full border border-ink-200 bg-white text-ink-800 shadow-soft transition hover:border-brand-300 hover:bg-brand-50">
      {busy ? <Spinner className="h-4 w-4" /> : <GoogleIcon />} {label}
    </button>
  );
}

function Divider() {
  return (
    <div className="my-5 flex items-center gap-3">
      <span className="h-px flex-1 bg-ink-200" />
      <span className="text-xs font-medium uppercase tracking-wide text-ink-400">or</span>
      <span className="h-px flex-1 bg-ink-200" />
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder = '••••••••' }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input
        type={show ? 'text' : 'password'} required minLength={6} value={value}
        onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-10 pr-11"
      />
      <button type="button" onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 transition hover:text-ink-700"
        aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-sm text-coral-700 animate-fade-in">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {message}
    </div>
  );
}

export function SignInPage() {
  const { signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await signIn(email, password);
      navigate('/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setGoogleBusy(true); setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
      setGoogleBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your Brathamatu account.">
      <GoogleButton onClick={google} busy={googleBusy} label="Continue with Google" />
      <Divider />
      <form onSubmit={submit} className="space-y-4">
        <FormError message={error} />
        <div>
          <label className="label">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com" className="input pl-10" />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-xs font-semibold text-brand-600 hover:text-brand-800">Forgot password?</Link>
          </div>
          <PasswordInput value={password} onChange={setPassword} />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : null} Sign in
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-500">
        New to Brathamatu?{' '}
        <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-800">Create an account <ArrowRight className="inline h-3.5 w-3.5" /></Link>
      </p>
    </AuthShell>
  );
}

export function SignUpPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState<PortalRole>((params.get('role') as PortalRole) || 'landlord');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const result = await signUp({
        email, password, fullName, role,
        organizationName: role === 'landlord' || role === 'guesthouse' ? orgName || `${fullName}'s Portfolio` : undefined
      });
      if (result.needsEmailConfirm) {
        setInfo('Account created. Please check your email to confirm your address before signing in.');
      } else {
        navigate('/app');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setGoogleBusy(true); setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-up failed');
      setGoogleBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Join Brathamatu as a tenant, landlord or operator.">
      <GoogleButton onClick={google} busy={googleBusy} label="Sign up with Google" />
      <Divider />
      <form onSubmit={submit} className="space-y-4">
        <FormError message={error} />
        {info && (
          <div className="rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-sm text-teal-800">{info}</div>
        )}
        <div>
          <label className="label">I am joining as</label>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-ink-50 p-1.5 sm:grid-cols-3">
            {(Object.keys(ROLE_LABELS) as PortalRole[]).map((r) => (
              <button key={r} type="button" onClick={() => setRole(r)}
                className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${role === r ? 'bg-white text-brand-700 shadow-soft' : 'text-ink-500 hover:text-ink-700'}`}>
                {ROLE_LABELS[r].split(' / ')[0].split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Full name</label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Wanjiku" className="input" />
        </div>
        {(role === 'landlord' || role === 'guesthouse') && (
          <div>
            <label className="label">Company or portfolio name</label>
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Brathamatu Homes Ltd" className="input" />
          </div>
        )}
        <div>
          <label className="label">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input pl-10" />
          </div>
        </div>
        <div>
          <label className="label">Password</label>
          <PasswordInput value={password} onChange={setPassword} placeholder="At least 6 characters" />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? <Spinner className="h-4 w-4" /> : null} Create account
        </button>
        <p className="text-center text-[11px] leading-relaxed text-ink-400">
          By creating an account you agree to Brathamatu's terms of service and privacy policy.
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-ink-500">
        Already have an account? <Link to="/signin" className="font-semibold text-brand-600 hover:text-brand-800">Sign in</Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a secure link to set a new password.">
      {sent ? (
        <div className="rounded-xl2 border border-teal-200 bg-teal-50 p-5 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-teal-600" />
          <p className="mt-2 font-semibold text-teal-900">Check your inbox</p>
          <p className="mt-1 text-sm text-teal-700">A password reset link was sent to {email}.</p>
          <Link to="/signin" className="btn-primary mt-4 w-full">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <FormError message={error} />
          <div>
            <label className="label">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input pl-10" />
            </div>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Spinner className="h-4 w-4" /> : null} Send reset link
          </button>
          <p className="text-center text-sm text-ink-500">
            <Link to="/signin" className="font-semibold text-brand-600 hover:text-brand-800">Back to sign in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export function AuthCallbackPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="text-center">
        <Spinner className="mx-auto h-8 w-8 text-brand-600" />
        <p className="mt-3 text-sm text-ink-500">Completing sign-in…</p>
      </div>
    </div>
  );
}
