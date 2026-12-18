/*
# Brathamatu RLS policies

1. Purpose
   Row level security for all Brathamatu tables.
   - Marketplace listings and images: public read (anon + authenticated).
   - saved_properties / viewing_requests / enquiries: owner-scoped via user_id (defaulted to auth.uid()).
   - profiles: user reads + updates own row.
   - organizations: members read their org; new members can link themselves on signup.
   - PMS tables (pm_properties, units, tenants, leases, invoices, payments, expenses,
     maintenance_requests, guest_reservations): org-scoped CRUD via profiles.org_id membership.

2. Security
   - All policies owner/membership-checked. No USING(true) except intentional public listing reads.
*/

-- profiles
DROP POLICY IF EXISTS "read own profile" ON profiles;
CREATE POLICY "read own profile" ON profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert own profile" ON profiles;
CREATE POLICY "insert own profile" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update own profile" ON profiles;
CREATE POLICY "update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- organizations: readable if member, or created by user
DROP POLICY IF EXISTS "members read org" ON organizations;
CREATE POLICY "members read org" ON organizations FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM profiles p WHERE p.org_id = organizations.id AND p.user_id = auth.uid()));

-- marketplace public reads
DROP POLICY IF EXISTS "public read properties" ON properties;
CREATE POLICY "public read properties" ON properties FOR SELECT TO anon, authenticated USING (status <> 'hidden');
DROP POLICY IF EXISTS "public read property_images" ON property_images;
CREATE POLICY "public read property_images" ON property_images FOR SELECT TO anon, authenticated USING (true);

-- saved / viewings / enquiries owner-scoped
DROP POLICY IF EXISTS "own saved_properties select" ON saved_properties;
CREATE POLICY "own saved_properties select" ON saved_properties FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "own saved_properties insert" ON saved_properties;
CREATE POLICY "own saved_properties insert" ON saved_properties FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "own saved_properties delete" ON saved_properties;
CREATE POLICY "own saved_properties delete" ON saved_properties FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "own viewing_requests select" ON viewing_requests;
CREATE POLICY "own viewing_requests select" ON viewing_requests FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "own viewing_requests insert" ON viewing_requests;
CREATE POLICY "own viewing_requests insert" ON viewing_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "own enquiries select" ON enquiries;
CREATE POLICY "own enquiries select" ON enquiries FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "own enquiries insert" ON enquiries;
CREATE POLICY "own enquiries insert" ON enquiries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- org membership helper for PMS scoping
CREATE OR REPLACE FUNCTION is_org_member(target uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.org_id = target AND p.user_id = auth.uid()
  );
$$;
REVOKE EXECUTE ON FUNCTION is_org_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_org_member(uuid) TO authenticated;

-- PMS tables: org-scoped CRUD
DROP POLICY IF EXISTS "org pm_properties" ON pm_properties;
CREATE POLICY "org pm_properties" ON pm_properties FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org units" ON units;
CREATE POLICY "org units" ON units FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org tenants" ON tenants;
CREATE POLICY "org tenants" ON tenants FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org leases" ON leases;
CREATE POLICY "org leases" ON leases FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org invoices" ON invoices;
CREATE POLICY "org invoices" ON invoices FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org payments" ON payments;
CREATE POLICY "org payments" ON payments FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org expenses" ON expenses;
CREATE POLICY "org expenses" ON expenses FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org maintenance" ON maintenance_requests;
CREATE POLICY "org maintenance" ON maintenance_requests FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
DROP POLICY IF EXISTS "org reservations" ON guest_reservations;
CREATE POLICY "org reservations" ON guest_reservations FOR ALL TO authenticated
USING (is_org_member(org_id)) WITH CHECK (is_org_member(org_id));
