export type PortalRole = 'landlord' | 'tenant' | 'owner' | 'caretaker' | 'guesthouse' | 'superadmin';

export interface Profile {
  id: string;
  user_id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: PortalRole;
  org_id: string | null;
  avatar_url: string | null;
}

export interface Organization {
  id: string;
  name: string;
  plan: string;
}

export interface Property {
  id: string;
  title: string;
  description: string | null;
  property_type: string;
  listing_kind: string;
  city: string;
  area: string | null;
  address: string | null;
  bedrooms: number;
  bathrooms: number;
  price_monthly: number;
  deposit_amount: number | null;
  square_meters: number | null;
  amenities: string[];
  images: string[];
  featured: boolean;
  promoted: boolean;
  verified: boolean;
  available_from: string | null;
  status: string;
  views_count: number;
  org_id: string | null;
  owner_name: string | null;
  created_at: string;
}

export interface PmProperty {
  id: string;
  org_id: string;
  name: string;
  kind: string;
  city: string | null;
  area: string | null;
  address: string | null;
  floors: number;
  year_built: number | null;
}

export interface Unit {
  id: string;
  org_id: string;
  property_id: string;
  label: string;
  floor: number;
  bedrooms: number;
  bathrooms: number;
  rent_cents: number;
  deposit_cents: number;
  status: 'vacant' | 'occupied' | 'maintenance';
}

export interface Tenant {
  id: string;
  org_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  status: string;
}

export interface Lease {
  id: string;
  org_id: string;
  unit_id: string;
  tenant_id: string;
  start_date: string;
  end_date: string | null;
  rent_cents: number;
  deposit_cents: number;
  status: string;
}

export interface Invoice {
  id: string;
  org_id: string;
  lease_id: string | null;
  number: string;
  title: string;
  status: 'draft' | 'sent' | 'partial' | 'paid' | 'overdue';
  issue_date: string;
  due_date: string;
  amount_cents: number;
  amount_paid_cents: number;
  notes: string | null;
}

export interface Payment {
  id: string;
  org_id: string;
  invoice_id: string | null;
  method: string;
  reference: string | null;
  amount_cents: number;
  paid_on: string;
}

export interface Expense {
  id: string;
  org_id: string;
  category: string;
  description: string;
  amount_cents: number;
  spent_on: string;
}

export interface MaintenanceRequest {
  id: string;
  org_id: string;
  property_id: string | null;
  unit_id: string | null;
  tenant_id: string | null;
  title: string;
  detail: string | null;
  priority: 'low' | 'normal' | 'high';
  status: 'open' | 'in_progress' | 'resolved';
  created_at: string;
}

export interface GuestReservation {
  id: string;
  org_id: string;
  guest_name: string;
  room_label: string;
  check_in: string;
  check_out: string;
  rate_nightly_cents: number;
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
}

export interface PropertyFilters {
  q?: string;
  city?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  amenity?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular';
  page?: number;
  perPage?: number;
}
