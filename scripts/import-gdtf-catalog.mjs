#!/usr/bin/env node
/**
 * Import GDTF Lights public fixture metadata into SHOW OS Supabase.
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
 * The source is opt-in: enable it in equipment_sources only after confirming
 * current redistribution terms with the source operator.
 */
const base = process.env.GDTF_API_BASE || 'https://gdtf-lights.com/api/catalog/list';
const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const pageSize = Math.min(100, Math.max(1, Number(process.env.PAGE_SIZE || 100)));
const maxPages = Math.max(1, Number(process.env.MAX_PAGES || 200));

if (!supabaseUrl || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const headers = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  'Content-Type': 'application/json'
};
const supabase = async (path, options={}) => {
  const response = await fetch(`${supabaseUrl.replace(/\/$/,'')}/rest/v1/${path}`, { ...options, headers: {...headers,...options.headers} });
  const body = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${body.slice(0,500)}`);
  return body ? JSON.parse(body) : null;
};
const pick = (obj, keys) => keys.map(k=>obj?.[k]).find(v=>v!==undefined && v!==null && v!=='');
const normalize = (raw) => {
  const brand = String(pick(raw,['manufacturer','brand','vendor','manufacturerName']) || '').trim();
  const model = String(pick(raw,['name','model','product','fixtureName']) || '').trim();
  const id = String(pick(raw,['id','slug','uuid']) || `${brand}-${model}`);
  if (!brand || !model) return null;
  const categoryText = String(pick(raw,['category','type','kind']) || '').toLowerCase();
  return {
    brand, model,
    category: /led|display|panel|processor|video/.test(categoryText) ? 'VIDEO' : 'LX',
    equipment_type: String(pick(raw,['type','category','kind']) || 'Fixture'),
    product_family: String(pick(raw,['family','series']) || ''),
    manufacturer_url: String(pick(raw,['manufacturerUrl','url','website']) || ''),
    source_key:'gdtf-lights',
    source_record_id:id,
    source_url:String(pick(raw,['url','productUrl','sourceUrl']) || ''),
    source_payload:raw
  };
};
const extractRows = (payload) => {
  if (Array.isArray(payload)) return payload;
  for (const key of ['items','results','products','fixtures','data','catalog']) {
    if (Array.isArray(payload?.[key])) return payload[key];
    if (Array.isArray(payload?.[key]?.items)) return payload[key].items;
  }
  return [];
};

async function main() {
  const source = await supabase('equipment_sources?source_key=eq.gdtf-lights&select=id,enabled');
  if (!source?.length) throw new Error('GDTF source is not registered. Apply the catalog migration first.');
  if (!source[0].enabled && process.env.FORCE_IMPORT !== 'true') {
    throw new Error('GDTF source is disabled. Confirm redistribution terms, then enable it or set FORCE_IMPORT=true for a controlled test.');
  }
  let seen=0, imported=0, skipped=0, offset=0;
  for (let page=0; page<maxPages; page++) {
    const url = new URL(base);
    url.searchParams.set('offset',String(offset));
    url.searchParams.set('limit',String(pageSize));
    const response = await fetch(url, {headers:{Accept:'application/json'}});
    if (!response.ok) throw new Error(`GDTF API ${response.status}`);
    const rows = extractRows(await response.json());
    if (!rows.length) break;
    for (const raw of rows) {
      seen++;
      const record = normalize(raw);
      if (!record) { skipped++; continue; }
      await supabase('rpc/equipment_catalog_upsert',{method:'POST',body:JSON.stringify({p:record})});
      imported++;
    }
    offset += rows.length;
    console.log(`Page ${page+1}: ${seen} records scanned, ${imported} imported, ${skipped} skipped`);
    if (rows.length < pageSize) break;
    await new Promise(resolve=>setTimeout(resolve,125));
  }
  console.log(JSON.stringify({source:'gdtf-lights',seen,imported,skipped,offset},null,2));
}
main().catch(error=>{console.error(error.message);process.exit(1);});
