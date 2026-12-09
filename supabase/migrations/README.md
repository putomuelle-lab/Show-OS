# SHOW OS Supabase migrations

Apply these migrations in timestamp order. The operational modules depend on the authenticated Supabase user and enforce row-level isolation.

## Order

1. `20261209233000_showos_events.sql` — private event agenda.
2. `20261209234000_showos_companies.sql` — private company directory.
3. `20261209235000_showos_projects.sql` — projects linked to the user's own companies and events.
4. `20261209235500_showos_staff.sql` — private crew directory with skills and certifications.
5. `20261210000500_showos_inventory.sql` — private stock register linked to the public equipment catalogue.
6. `20261210001000_showos_incidents.sql` — private incident register linked to the user's own events, projects, inventory and staff.
7. `20261210001500_showos_logistics.sql` — private transport movements linked to the user's own events and projects.
8. `20261210002000_showos_finance.sql` — private internal income/expense ledger; it is not an invoicing or tax-filing system.
9. `20261210003000_equipment_verification_batch_001.sql` — six official manufacturer sources and nine product provenance links.
10. `20261210003500_equipment_spec_verification_batch_001.sql` — 53 source-checked spec rows (20 existing rows updated, 33 new rows added); no manufacturer certification.
11. `20261210004000_showos_inventory_movements.sql` — immutable movement ledger and atomic stock update RPC. Serialised items remain excluded pending unit-level lifecycle support.
12. `20261210004500_showos_inventory_reservations.sql` — event-linked reservations, peak concurrent occupancy/stock checks, cancellation RPC and protection against moving reserved stock.
13. `20261210005000_showos_staff_assignments.sql` — event crew shifts with same-user references, overlap prevention and cancellation RPC.
14. `20261210005500_showos_inventory_unit_lifecycle.sql` — serialised-asset state transitions, append-only audit history and database guard requiring the audited RPC.

## Release procedure

1. Take a verified Supabase backup and record the current migration state.
2. Apply the migrations to a staging project first (Supabase CLI `supabase db push` after linking the staging project, or the reviewed SQL through the Supabase migration workflow).
3. Confirm each user-owned table has RLS enabled and its documented authenticated policies; the stock movement and reservation ledgers are deliberately read-only to direct clients; controlled changes go through the audited RPCs.
4. Test with two distinct authenticated users:
   - User A can create/read/update/delete their own records.
   - User B cannot read, update or delete User A's records even if a UUID is known.
   - Projects cannot reference a company or event owned by another user.
   - Anonymous role cannot read or write these tables. Movement ledger entries can only be appended through the audited stock RPC, never edited or deleted by the client. Reservations are created/cancelled through RPCs that lock the inventory item and prevent overlapping overbooking.
5. Verify constraints for dates, amounts, field lengths, unique company/project names/codes, staff status/skills, serial uniqueness, single-unit serialised assets, incident resolution state and generated finance totals.
6. Run browser E2E tests before promoting to production.
7. For production, take a fresh backup, apply the exact tested migration set, verify health and RLS again, and keep a rollback/restore plan.

## Important

- These migrations have been committed to the SHOW OS feature branch only. They have **not** been applied to the connected production Supabase project.
- Do not use a service-role key in the browser. The app uses the authenticated user's session and the public anon key with RLS.
- Project reference ownership is checked server-side by a narrowly scoped `SECURITY DEFINER` trigger with an empty search path and schema-qualified table references.
- The frontend is not a security boundary; all authorization is enforced in PostgreSQL RLS and database constraints.
