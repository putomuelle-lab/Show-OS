const CATEGORIES = new Set(['LX','SO','VIDEO','DJ','LED','CABLE','OTHER']);
const FAMILY_HINT = /\b(familia|family|serie|series|gen[eé]ric[oa]|pendiente|por validar|por confirmar|modelo exacto|sku exacto|seg[uú]n variante|seg[uú]n modelo|configuraci[oó]n exacta|NL2\/NL4\/NL8)\b/i;
const NON_SKU_BRAND = /gen[eé]ric[oa]|equivalente|cable el[eé]ctrico|cee\s*\/\s*iec|cat\s*\/\s*equivalente/i;
const COMPONENT_HINT = /\b(conector|adaptador|terminal|plug|jack|patch panel)\b/i;

export function getEquipmentRecordKind(item = {}) {
  const explicit = item.record_kind || item.recordKind;
  if (['model','variant','family','accessory','component'].includes(explicit)) return explicit;
  const brand = String(item.brand || '');
  const identityText = [item.model,item.type,item.equipment_type,item.spec,item.description].filter(Boolean).join(' ');
  if (NON_SKU_BRAND.test(brand) || FAMILY_HINT.test(identityText)) return 'family';
  if (COMPONENT_HINT.test([item.type,item.equipment_type,item.model].filter(Boolean).join(' '))) return 'component';
  return 'model';
}

export function normalizeEquipmentCatalogItem(item = {}) {
  return {
    ...item,
    id: String(item.id || '').trim(),
    brand: String(item.brand || '').trim(),
    model: String(item.model || '').trim(),
    category: String(item.category || 'OTHER').trim().toUpperCase(),
    type: String(item.type || item.equipment_type || 'Equipo').trim(),
    source: String(item.source || item.manufacturer_url || '').trim() || null,
    recordKind: getEquipmentRecordKind(item),
  };
}

export function auditEquipmentCatalog(items = []) {
  const errors = [];
  const warnings = [];
  const ids = new Set();
  for (const [index, raw] of items.entries()) {
    const item = normalizeEquipmentCatalogItem(raw);
    const prefix = 'Registro ' + (index + 1) + (item.id ? ' [' + item.id + ']' : '');
    if (!item.id) errors.push(prefix + ': falta id estable');
    else if (ids.has(item.id)) errors.push(prefix + ': id duplicado');
    ids.add(item.id);
    if (!item.brand) errors.push(prefix + ': falta fabricante/marca');
    if (!item.model) errors.push(prefix + ': falta modelo/familia');
    if (!CATEGORIES.has(item.category)) errors.push(prefix + ': categoría no admitida');
    if (item.source && !/^https?:\/\//i.test(item.source)) errors.push(prefix + ': URL de origen no HTTP(S)');
    if (item.recordKind === 'family') warnings.push(prefix + ': familia técnica, no contar como SKU exacto');
    if (item.technical && item.technical.source_verified === true) warnings.push(prefix + ': verificación técnica declarada; requiere evidencia revisada');
  }
  return {total:items.length,uniqueIds:ids.size,errors,warnings,valid:errors.length===0};
}
