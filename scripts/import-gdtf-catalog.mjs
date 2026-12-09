#!/usr/bin/env node
/**
 * GDTF Lights catalog metadata collector.
 * Dry-run by default. Writes require APPLY_IMPORT=true and a source row
 * explicitly enabled with a reuse policy of open/attribution/licensed.
 * Public API access is not treated as redistribution permission.
 */
const base=process.env.GDTF_API_BASE||'https://gdtf-lights.com/api/catalog/list';
const apply=process.env.APPLY_IMPORT==='true';
const supabaseUrl=process.env.SUPABASE_URL;
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const pageSize=Math.min(100,Math.max(1,Number(process.env.PAGE_SIZE||100)));
const maxPages=Math.min(200,Math.max(1,Number(process.env.MAX_PAGES||200)));
const sourceKey='gdtf-lights';
let approvedSourceLicense='GDTF Lights — dry-run only; no redistribution permission assumed';
const allowed=new Set(['open','attribution','licensed']);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

function pick(obj,keys){return keys.map(k=>obj?.[k]).find(v=>v!==undefined&&v!==null&&v!=='');}
function urlOk(value){if(!value)return null;try{const u=new URL(String(value));return ['http:','https:'].includes(u.protocol)?u.toString():null;}catch{return null;}}
function extractRows(payload){
 if(Array.isArray(payload))return payload;
 for(const key of ['items','results','products','fixtures','data','catalog']){
  if(Array.isArray(payload?.[key]))return payload[key];
  if(Array.isArray(payload?.[key]?.items))return payload[key].items;
 }
 return [];
}
function normalize(raw){
 const brand=String(pick(raw,['manufacturer','brand','vendor','manufacturerName'])||'').trim();
 const model=String(pick(raw,['name','model','product','fixtureName'])||'').trim();
 const id=String(pick(raw,['id','slug','uuid'])||'').trim();
 if(!brand||!model||!id)return null;
 const categoryText=String(pick(raw,['category','type','kind'])||'').toLowerCase();
 const category=/led|display|panel|processor|video/.test(categoryText)?'VIDEO':'LX';
 const manufacturerUrl=urlOk(pick(raw,['manufacturerUrl','website']));
 const sourceUrl=urlOk(pick(raw,['sourceUrl','productUrl','url']));
 return {
  brand,model,category,record_kind:'model',
  equipment_type:String(pick(raw,['type','category','kind'])||'Fixture'),
  product_family:String(pick(raw,['family','series'])||'')||null,
  manufacturer_url:manufacturerUrl,
  source_key:sourceKey,source_record_id:id,source_url:sourceUrl,
  source_license:approvedSourceLicense,
  source_payload:{sourceId:id,name:model,manufacturer:brand,type:pick(raw,['type','category','kind'])||null}
 };
}
async function requestJson(url){
 let last;
 for(let attempt=0;attempt<5;attempt++){
  const response=await fetch(url,{headers:{Accept:'application/json'}});
  if(response.ok)return response.json();
  last=new Error('GDTF API '+response.status);
  if(response.status!==429&&response.status<500)throw last;
  await wait(Math.min(10000,500*2**attempt));
 }
 throw last;
}
async function supa(path,options={}){
 const h={apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json',Prefer:'return=representation'};
 const r=await fetch(supabaseUrl.replace(/\/$/,'')+'/rest/v1/'+path,{...options,headers:{...h,...options.headers}});
 const t=await r.text();if(!r.ok)throw Error('Supabase '+r.status+': '+t.slice(0,700));return t?JSON.parse(t):null;
}
async function main(){
 let source=null,run=null;
 if(apply){
  if(!supabaseUrl||!serviceKey)throw Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');
  source=(await supa('equipment_sources?source_key=eq.'+sourceKey+'&select=id,enabled,reuse_policy,license_name,license_url'))[0];
  if(!source||!source.enabled||!allowed.has(source.reuse_policy))throw Error('GDTF Lights está deshabilitado o no tiene licencia/reutilización aprobada. No se puede importar.');
  if(!source.license_name||!source.license_url)throw Error('GDTF Lights requiere licencia y URL de términos registradas antes de importar.');
  approvedSourceLicense=source.license_name+' · '+source.license_url;
 }
 const all=new Map();let seen=0,skipped=0,offset=0;
 for(let page=0;page<maxPages;page++){
  const u=new URL(base);u.searchParams.set('offset',String(offset));u.searchParams.set('limit',String(pageSize));
  const rows=extractRows(await requestJson(u));
  if(!rows.length)break;
  for(const raw of rows){seen++;const item=normalize(raw);if(!item){skipped++;continue;}all.set(item.source_record_id,item);}
  offset+=rows.length;
  console.log('Página '+(page+1)+': '+seen+' vistos, '+all.size+' IDs fuente únicos, '+skipped+' omitidos');
  if(rows.length<pageSize)break;
  await wait(250);
 }
 const records=[...all.values()];
 console.log(JSON.stringify({mode:apply?'APPLY':'DRY_RUN',source:sourceKey,seen,unique:records.length,skipped,sample:records.slice(0,8).map(x=>({brand:x.brand,model:x.model,category:x.category,source_record_id:x.source_record_id}))},null,2));
 if(!apply){console.log('Simulación terminada: no se ha escrito en Supabase.');return;}
 run=(await supa('equipment_import_runs',{method:'POST',body:JSON.stringify({source_id:source.id,status:'running'})}))[0];
 let processed=0,inserted=0,updated=0;
 try{
  for(let i=0;i<records.length;i+=250){
   const result=await supa('rpc/equipment_catalog_upsert_batch',{method:'POST',body:JSON.stringify({p_records:records.slice(i,i+250)})});
   processed+=Number(result.processed||0);inserted+=Number(result.inserted||0);updated+=Number(result.updated||0);
   console.log('Lote '+(Math.floor(i/250)+1)+': '+processed+'/'+records.length);
  }
  await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:'completed',records_seen:seen,records_inserted:inserted,records_updated:updated,records_skipped:skipped,finished_at:new Date().toISOString()})});
  console.log(JSON.stringify({status:'completed',runId:run.id,processed,inserted,updated,skipped},null,2));
 }catch(error){
  await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:processed?'partial':'failed',records_seen:seen,records_inserted:inserted,records_updated:updated,records_skipped:skipped,error_message:String(error).slice(0,1000),finished_at:new Date().toISOString()})}).catch(()=>{});
  throw error;
 }
}
main().catch(error=>{console.error(error.message);process.exit(1);});
