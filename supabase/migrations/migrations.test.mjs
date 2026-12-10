import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const migrations = {
  events: read('20261209233000_showos_events.sql'),
  companies: read('20261209234000_showos_companies.sql'),
  projects: read('20261209235000_showos_projects.sql'),
  staff: read('20261209235500_showos_staff.sql'),
  staffAssignments: read('20261210005000_showos_staff_assignments.sql'),
  inventory: read('20261210000500_showos_inventory.sql'),
  inventoryMovements: read('20261210004000_showos_inventory_movements.sql'),
  inventoryReservations: read('20261210004500_showos_inventory_reservations.sql'),
  inventoryUnitLifecycle: read('20261210005500_showos_inventory_unit_lifecycle.sql'),
  incidents: read('20261210001000_showos_incidents.sql'),
  logistics: read('20261210001500_showos_logistics.sql'),
  finance: read('20261210002000_showos_finance.sql')
};
const tables = {
  events: 'showos_events',
  companies: 'showos_companies',
  projects: 'showos_projects',
  staff: 'showos_staff',
  inventory: 'showos_inventory_items',
  incidents: 'showos_incidents',
  logistics: 'showos_logistics',
  finance: 'showos_finance_entries'
};

test('all user-owned operational tables enable RLS and authenticated CRUD only', () => {
  for (const [module, table] of Object.entries(tables)) {
    const sql = migrations[module];
    assert.match(sql, new RegExp('alter table public\\.' + table + ' enable row level security', 'i'), module + ' RLS');
    for (const action of ['select', 'insert', 'update', 'delete']) {
      assert.match(sql, new RegExp('on public\\.' + table + ' for ' + action + ' to authenticated', 'i'), module + ' ' + action + ' policy');
    }
    assert.match(sql, new RegExp('grant select,\\s*insert,\\s*update,\\s*delete on public\\.' + table + ' to authenticated', 'i'), module + ' authenticated grants');
    assert.match(sql, new RegExp('revoke all on public\\.' + table + ' from anon', 'i'), module + ' anon revoke');
  }
});

test('cross-table references are validated against the same user', () => {
  assert.match(migrations.projects, /showos_projects_validate_tenant_refs/);
  assert.match(migrations.incidents, /showos_incidents_validate_tenant_refs/);
  assert.match(migrations.logistics, /showos_logistics_validate_tenant_refs/);
  assert.match(migrations.finance, /showos_finance_validate_tenant_refs/);
  assert.match(migrations.projects, /security definer[\s\S]*set search_path = ''/i);
  assert.match(migrations.incidents, /security definer[\s\S]*set search_path = ''/i);
});

test('inventory protects serialised stock and unique asset identifiers', () => {
  assert.match(migrations.inventory, /showos_inventory_serial_quantity/);
  assert.match(migrations.inventory, /showos_inventory_user_asset_tag_unique/);
  assert.match(migrations.inventory, /showos_inventory_user_serial_unique/);
});

test('incidents and finance enforce resolution/payment timestamps in PostgreSQL', () => {
  assert.match(migrations.incidents, /showos_incidents_set_resolution_time/);
  assert.match(migrations.incidents, /showos_incidents_resolution_state/);
  assert.match(migrations.finance, /generated always as/);
  assert.match(migrations.finance, /showos_finance_set_paid_at/);
  assert.match(migrations.finance, /showos_finance_paid_state/);
});

test('equipment product evidence migration is link-only and never manufacturer-certified', () => {
  const sql = read('20261210003000_equipment_verification_batch_001.sql');
  assert.match(sql, /'manufacturer'/);
  assert.match(sql, /'link_only'/);
  assert.match(sql, /then 'source_checked'/);
  assert.doesNotMatch(sql, /verification_status='manufacturer_verified'/);
});

test('spec evidence batch contains exactly 53 source-checked evidence records', () => {
  const sql = read('20261210003500_equipment_spec_verification_batch_001.sql');
  const firstEvidenceBlock = sql.split(/\)\s*update public\.equipment_specs/i)[0];
  const rows = firstEvidenceBlock.match(/\('[0-9a-f-]{36}'::uuid,'manufacturer-[^']+'/g) || [];
  assert.equal(rows.length, 53);
  assert.match(sql, /verified=true/);
  assert.match(sql, /verification_status='source_checked'/);
  assert.doesNotMatch(sql, /verification_status='manufacturer_verified'/);
});


test('inventory movement ledger is immutable and stock changes are atomic', () => {
  const sql = migrations.inventoryMovements;
  assert.match(sql, /showos_inventory_movements enable row level security/i);
  assert.match(sql, /for select to authenticated/i);
  assert.match(sql, /revoke insert,update,delete on public\.showos_inventory_movements from authenticated/i);
  assert.match(sql, /showos_inventory_record_movement/);
  assert.match(sql, /security definer[\s\S]*set search_path = ''/i);
  assert.match(sql, /for update/i);
  assert.match(sql, /next_quantity < 0/);
  assert.match(sql, /Serialised items require unit-level lifecycle tracking/);
});


test('inventory reservations prevent overlapping overbooking and protect reserved stock', () => {
  const sql = migrations.inventoryReservations;
  assert.match(sql, /showos_inventory_reservations enable row level security/i);
  assert.match(sql, /revoke insert,update,delete on public\.showos_inventory_reservations from authenticated/i);
  assert.match(sql, /showos_inventory_reserve/);
  assert.match(sql, /showos_inventory_cancel_reservation/);
  assert.match(sql, /max\(coalesce\(occupied\.units,0\)\)/);
  assert.match(sql, /starts_at > p_starts_at and starts_at < p_ends_at/);
  assert.match(sql, /already_reserved \+ p_quantity > item_row\.quantity/);
  assert.match(sql, /next_quantity<reserved_quantity/);
  assert.match(sql, /reservation_row\.ends_at<=now\(\)/);
  assert.match(sql, /status in \('reserved','cancelled','fulfilled'\)/);
  assert.match(sql, /showos_inventory_fulfill_reservation/);
  assert.match(sql, /for update/i);
  assert.match(sql, /security definer[\s\S]*set search_path = ''/i);
});


test('staff assignments enforce tenant ownership and prevent overlapping shifts', () => {
  const sql = migrations.staffAssignments;
  assert.match(sql, /showos_staff_assignments enable row level security/i);
  assert.match(sql, /revoke insert,update,delete on public\.showos_staff_assignments from authenticated/i);
  assert.match(sql, /showos_staff_assign/);
  assert.match(sql, /showos_staff_cancel_assignment/);
  assert.match(sql, /tstzrange\(starts_at,ends_at/);
  assert.match(sql, /Professional already has an overlapping assignment/);
  assert.match(sql, /for update/i);
  assert.match(sql, /security definer[\s\S]*set search_path = ''/i);
});


test('serialised asset status transitions are audited and cannot bypass the RPC', () => {
  const sql = migrations.inventoryUnitLifecycle;
  assert.match(sql, /showos_inventory_unit_events enable row level security/i);
  assert.match(sql, /revoke insert,update,delete on public\.showos_inventory_unit_events from authenticated/i);
  assert.match(sql, /showos_inventory_set_unit_status/);
  assert.match(sql, /showos_inventory_guard_unit_status/);
  assert.match(sql, /current_setting\('showos\.allow_unit_status_transition',true\)/);
  assert.match(sql, /set_config\('showos\.allow_unit_status_transition','on',true\)/);
  assert.match(sql, /Serialised asset status must be changed through the audited lifecycle RPC/);
  assert.match(sql, /security definer[\s\S]*set search_path = ''/i);
});
