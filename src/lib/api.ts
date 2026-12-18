/*
 * Isolated backend integration layer.
 *
 * The platform is specified against a FastAPI backend brief (VITE_API_BASE_URL).
 * The brief document was not supplied, so NO endpoint contracts are invented here.
 * All server reads/writes currently go through the provisioned Supabase database.
 * When the real backend brief arrives, replace the implementations in this file
 * with HTTP calls — no page or component needs to change.
 */
import { supabase } from './supabase';
import type {
  Expense,
  GuestReservation,
  Invoice,
  Lease,
  MaintenanceRequest,
  Organization,
  Payment,
  PmProperty,
  PortalRole,
  Profile,
  Property,
  PropertyFilters,
  Tenant,
  Unit
} from './types';

// ---------- auth ----------

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: PortalRole;
  organizationName?: string;
}

export const authApi = {
  async signUp(input: SignUpInput): Promise<{ needsEmailConfirm: boolean }> {
    let orgId: string | null = null;
    if (input.organizationName) {
      const { data, error } = await supabase
        .from('organizations')
        .insert({ name: input.organizationName })
        .select('id')
        .single();
      if (error) throw new Error(friendly(error.message));
      orgId = data.id as string;
    }

    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password
    });
    if (error) throw new Error(friendly(error.message));

    if (data.user) {
      const { error: profileError } = await supabase.from('profiles').insert({
        email: input.email,
        full_name: input.fullName,
        role: input.role,
        org_id: orgId
      });
      if (profileError) throw new Error(friendly(profileError.message));
    }
    return { needsEmailConfirm: !data.session };
  },

  async signIn(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(friendly(error.message));
  },

  /**
   * Google sign-in. Supabase OAuth handles the full redirect dance; the redirect
   * returns to the app and the session is picked up by onAuthStateChange.
   * Requires the Google provider to be enabled in the auth settings.
   */
  async signInWithGoogle(): Promise<void> {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/auth/callback' }
    });
    if (error) throw new Error(friendly(error.message));
  },

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  },

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/auth/reset'
    });
    if (error) throw new Error(friendly(error.message));
  }
};

function friendly(message: string): string {
  if (message.includes('Invalid login credentials')) return 'Incorrect email or password.';
  if (message.includes('already registered')) return 'An account with this email already exists.';
  if (message.includes('Password should be at least')) return 'Password must be at least 6 characters.';
  if (message.includes('Email not confirmed')) return 'Please confirm your email before signing in.';
  return message;
}

// ---------- session + profile ----------

export const sessionApi = {
  async current(): Promise<{ profile: Profile; organization: Organization | null } | null> {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!profile) return null;
    let organization: Organization | null = null;
    if (profile.org_id) {
      const { data: org } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', profile.org_id)
        .maybeSingle();
      organization = org ?? null;
    }
    return { profile: profile as Profile, organization };
  },

  onAuthChange(cb: () => void) {
    const { data } = supabase.auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  }
};

// ---------- marketplace ----------

export const marketplaceApi = {
  async search(filters: PropertyFilters): Promise<{ items: Property[]; total: number }> {
    let query = supabase
      .from('properties')
      .select('*', { count: 'exact' })
      .eq('status', 'active');

    if (filters.q) query = query.or(`title.ilike.%${filters.q}%,area.ilike.%${filters.q}%,city.ilike.%${filters.q}%`);
    if (filters.city) query = query.eq('city', filters.city);
    if (filters.propertyType) query = query.eq('property_type', filters.propertyType);
    if (filters.minPrice) query = query.gte('price_monthly', filters.minPrice);
    if (filters.maxPrice) query = query.lte('price_monthly', filters.maxPrice);
    if (filters.bedrooms) query = query.gte('bedrooms', filters.bedrooms);
    if (filters.bathrooms) query = query.gte('bathrooms', filters.bathrooms);
    if (filters.amenity) query = query.contains('amenities', [filters.amenity]);

    switch (filters.sort) {
      case 'price_asc': query = query.order('price_monthly', { ascending: true }); break;
      case 'price_desc': query = query.order('price_monthly', { ascending: false }); break;
      case 'popular': query = query.order('views_count', { ascending: false }); break;
      default: query = query.order('created_at', { ascending: false });
    }

    const page = filters.page ?? 1;
    const perPage = filters.perPage ?? 9;
    const from = (page - 1) * perPage;
    const { data, error, count } = await query.range(from, from + perPage - 1);
    if (error) throw new Error(error.message);
    return { items: (data ?? []) as Property[], total: count ?? 0 };
  },

  async byId(id: string): Promise<Property | null> {
    const { data } = await supabase.from('properties').select('*').eq('id', id).maybeSingle();
    return (data as Property) ?? null;
  },

  async similar(id: string, city: string): Promise<Property[]> {
    const { data } = await supabase
      .from('properties')
      .select('*')
      .eq('city', city)
      .eq('status', 'active')
      .neq('id', id)
      .limit(3);
    return (data ?? []) as Property[];
  },

  async cities(): Promise<string[]> {
    const { data } = await supabase.from('properties').select('city');
    const set = new Set((data ?? []).map((r: { city: string }) => r.city));
    return [...set].sort();
  },

  async savedIds(): Promise<string[]> {
    const { data } = await supabase.from('saved_properties').select('property_id');
    return (data ?? []).map((r: { property_id: string }) => r.property_id);
  },

  async toggleSaved(propertyId: string, isSaved: boolean): Promise<void> {
    if (isSaved) {
      await supabase.from('saved_properties').delete().eq('property_id', propertyId);
    } else {
      await supabase.from('saved_properties').insert({ property_id: propertyId });
    }
  },

  async requestViewing(propertyId: string, date: string, time: string, message: string): Promise<void> {
    const { error } = await supabase.from('viewing_requests').insert({
      property_id: propertyId,
      preferred_date: date,
      preferred_time: time,
      message
    });
    if (error) throw new Error(error.message);
  },

  async sendEnquiry(propertyId: string, message: string): Promise<void> {
    const { error } = await supabase.from('enquiries').insert({ property_id: propertyId, message });
    if (error) throw new Error(error.message);
  }
};

// ---------- PMS (org-scoped) ----------

function orgScoped() {
  return supabase; // RLS scopes rows by profiles.org_id membership
}

export const pmsApi = {
  async properties(orgId: string): Promise<PmProperty[]> {
    const { data, error } = await orgScoped().from('pm_properties').select('*').eq('org_id', orgId).order('name');
    if (error) throw new Error(error.message);
    return (data ?? []) as PmProperty[];
  },

  async createProperty(input: { orgId: string; name: string; kind: string; city: string; area: string; floors: number }) {
    const { error } = await supabase.from('pm_properties').insert({
      org_id: input.orgId, name: input.name, kind: input.kind, city: input.city, area: input.area, floors: input.floors
    });
    if (error) throw new Error(error.message);
  },

  async units(orgId: string): Promise<Unit[]> {
    const { data, error } = await orgScoped().from('units').select('*').eq('org_id', orgId).order('label');
    if (error) throw new Error(error.message);
    return (data ?? []) as Unit[];
  },

  async createUnit(input: { orgId: string; propertyId: string; label: string; floor: number; bedrooms: number; bathrooms: number; rentCents: number }) {
    const { error } = await supabase.from('units').insert({
      org_id: input.orgId, property_id: input.propertyId, label: input.label, floor: input.floor,
      bedrooms: input.bedrooms, bathrooms: input.bathrooms, rent_cents: input.rentCents,
      deposit_cents: input.rentCents
    });
    if (error) throw new Error(error.message);
  },

  async tenants(orgId: string): Promise<Tenant[]> {
    const { data, error } = await orgScoped().from('tenants').select('*').eq('org_id', orgId).order('full_name');
    if (error) throw new Error(error.message);
    return (data ?? []) as Tenant[];
  },

  async createTenant(input: { orgId: string; fullName: string; email: string; phone: string }) {
    const { error } = await supabase.from('tenants').insert({
      org_id: input.orgId, full_name: input.fullName, email: input.email, phone: input.phone
    });
    if (error) throw new Error(error.message);
  },

  async leases(orgId: string): Promise<Lease[]> {
    const { data, error } = await orgScoped().from('leases').select('*').eq('org_id', orgId).order('start_date', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Lease[];
  },

  async createLease(input: { orgId: string; unitId: string; tenantId: string; startDate: string; endDate: string; rentCents: number }) {
    const { error } = await supabase.from('leases').insert({
      org_id: input.orgId, unit_id: input.unitId, tenant_id: input.tenantId,
      start_date: input.startDate, end_date: input.endDate, rent_cents: input.rentCents, deposit_cents: input.rentCents
    });
    if (error) throw new Error(error.message);
    await supabase.from('units').update({ status: 'occupied' }).eq('id', input.unitId);
  },

  async invoices(orgId: string): Promise<Invoice[]> {
    const { data, error } = await orgScoped().from('invoices').select('*').eq('org_id', orgId).order('issue_date', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Invoice[];
  },

  async createInvoice(input: { orgId: string; leaseId: string | null; title: string; amountCents: number; dueDate: string }) {
    const number = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await supabase.from('invoices').insert({
      org_id: input.orgId, lease_id: input.leaseId, number, title: input.title,
      status: 'sent', due_date: input.dueDate, amount_cents: input.amountCents
    });
    if (error) throw new Error(error.message);
  },

  async payments(orgId: string): Promise<Payment[]> {
    const { data, error } = await orgScoped().from('payments').select('*').eq('org_id', orgId).order('paid_on', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Payment[];
  },

  async recordPayment(input: { orgId: string; invoiceId: string; method: string; reference: string; amountCents: number }) {
    const { data: inv } = await supabase.from('invoices').select('*').eq('id', input.invoiceId).maybeSingle();
    if (!inv) throw new Error('Invoice not found');
    const paid = (inv.amount_paid_cents ?? 0) + input.amountCents;
    const status = paid >= inv.amount_cents ? 'paid' : 'partial';
    const { error } = await supabase.from('payments').insert({
      org_id: input.orgId, invoice_id: input.invoiceId, method: input.method,
      reference: input.reference, amount_cents: input.amountCents
    });
    if (error) throw new Error(error.message);
    await supabase.from('invoices').update({ amount_paid_cents: paid, status }).eq('id', input.invoiceId);
  },

  async expenses(orgId: string): Promise<Expense[]> {
    const { data, error } = await orgScoped().from('expenses').select('*').eq('org_id', orgId).order('spent_on', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Expense[];
  },

  async createExpense(input: { orgId: string; category: string; description: string; amountCents: number }) {
    const { error } = await supabase.from('expenses').insert({
      org_id: input.orgId, category: input.category, description: input.description, amount_cents: input.amountCents
    });
    if (error) throw new Error(error.message);
  },

  async maintenance(orgId: string): Promise<MaintenanceRequest[]> {
    const { data, error } = await orgScoped().from('maintenance_requests').select('*').eq('org_id', orgId).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as MaintenanceRequest[];
  },

  async createMaintenance(input: { orgId: string; propertyId: string | null; unitId: string | null; title: string; detail: string; priority: string }) {
    const { error } = await supabase.from('maintenance_requests').insert({
      org_id: input.orgId, property_id: input.propertyId, unit_id: input.unitId,
      title: input.title, detail: input.detail, priority: input.priority
    });
    if (error) throw new Error(error.message);
  },

  async updateMaintenanceStatus(id: string, status: string) {
    const { error } = await supabase.from('maintenance_requests').update({ status }).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async reservations(orgId: string): Promise<GuestReservation[]> {
    const { data, error } = await orgScoped().from('guest_reservations').select('*').eq('org_id', orgId).order('check_in');
    if (error) throw new Error(error.message);
    return (data ?? []) as GuestReservation[];
  },

  async updateReservationStatus(id: string, status: string) {
    const { error } = await supabase.from('guest_reservations').update({ status }).eq('id', id);
    if (error) throw new Error(error.message);
  }
};
