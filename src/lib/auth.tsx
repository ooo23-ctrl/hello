import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, sessionApi } from './api';
import type { Organization, PortalRole, Profile } from './types';

interface AuthState {
  loading: boolean;
  profile: Profile | null;
  organization: Organization | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: Parameters<typeof authApi.signUp>[0]) => Promise<{ needsEmailConfirm: boolean }>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);

  const refresh = async () => {
    const current = await sessionApi.current();
    setProfile(current?.profile ?? null);
    setOrganization(current?.organization ?? null);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
    return sessionApi.onAuthChange(() => {
      void refresh();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const state: AuthState = {
    loading,
    profile,
    organization,
    signIn: (email, password) => authApi.signIn(email, password),
    signUp: (input) => authApi.signUp(input),
    signInWithGoogle: () => authApi.signInWithGoogle(),
    resetPassword: (email) => authApi.requestPasswordReset(email),
    signOut: async () => {
      await authApi.signOut();
      setProfile(null);
      setOrganization(null);
    }
  };

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export const ROLE_LABELS: Record<PortalRole, string> = {
  landlord: 'Landlord / Property Manager',
  tenant: 'Tenant',
  owner: 'Property Owner',
  caretaker: 'Caretaker',
  guesthouse: 'Guesthouse Operator',
  superadmin: 'Platform Admin'
};
