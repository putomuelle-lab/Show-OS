#!/usr/bin/env node
/**
 * Idempotent import of SHOW OS's own curated seed.
 * Dry-run by default. This source is link_only: only curated identity and
 * manufacturer/source links are stored; third-party source payloads are omitted.
 */
import {equipmentCatalog} from '../src/design/showDesignCatalog.js';
import {auditEquipmentCatalog,normalizeEquipmentCatalogItem} from '../src/design/equipmentCatalogQuality.js';

const apply=process.env.APPLY_IMPORT==='true';
const sourceKey='show-os-curated-seed';
const url=process.env.SUPABASE_URL;
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
const sourceLicense='SHOW OS curated identity metadata; external product source linked, not mirrored';
const audit=auditEquipmentCatalog(equipmentCatalog);
if(!audit.valid){console.error(JSON.stringify(audit.errors,null,2));process.exit(1);}
if(apply&&(!url||!key)){console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');process.exit(2);}

const records=equipmentCatalog.map(raw=>{
 const x=normalizeEquipmentCatalogItem(raw);
 return {
  brand:x.brand,model:x.model,category:x.category,record_kind:x.recordKind,
  equipment_type:x.type,release_year:raw.year??null,country_of_origin:raw.origin||null,
  description:raw.spec||null,manufacturer_url:x.source,
  source_key:sourceKey,source_record_id:x.id,source_url:x.source,
  source_license:sourceLicense,source_payload:{}
 };
});
const families=records.filter(x=>x.record_kind==='family').length;
console.log(JSON.stringify({mode:apply?'APPLY':'DRY_RUN',total:records.length,uniqueIds:audit.uniqueIds,families,exactModels:records.length-families,technicalEntries:equipmentCatalog.filter(x=>x.technical).length,source:sourceKey,batches:Math.ceil(records.length/250)},null,2));
if(!apply){console.log('Simulación completada; no se ha escrito en Supabase.');process.exit(0);}

const headers={apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation'};
async function api(path,options={}){
 const response=await fetch(url.replace(/\/$/,'')+'/rest/v1/'+path,{...options,headers:{...headers,...options.headers}});
 const body=await response.text();
 if(!response.ok)throw Error('Supabase '+response.status+': '+body.slice(0,800));
 return body?JSON.parse(body):null;
}
let run;
async function finish(status,counts,error=null){
 if(!run)return;
 await api('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({
  status,records_seen:records.length,records_inserted:counts.inserted,
  records_updated:counts.updated,records_skipped:0,
  error_message:error?String(error).slice(0,1000):null,finished_at:new Date().toISOString()
 })});
}
async function main(){
 const source=(await api('equipment_sources?source_key=eq.'+sourceKey+'&select=id,enabled,reuse_policy'))[0];
 if(!source||!source.enabled||source.reuse_policy!=='link_only')throw Error('La fuente propia debe estar habilitada con política link_only.');
 run=(await api('equipment_import_runs',{method:'POST',body:JSON.stringify({source_id:source.id,status:'running'})}))[0];
 const counts={inserted:0,updated:0,processed:0};
 try{
  for(let i=0;i<records.length;i+=250){
   const batch=records.slice(i,i+250);
   const result=await api('rpc/equipment_catalog_upsert_batch',{method:'POST',body:JSON.stringify({p_records:batch})});
   counts.inserted+=Number(result.inserted||0);
   counts.updated+=Number(result.updated||0);
   counts.processed+=Number(result.processed||0);
   console.log('Lote '+(Math.floor(i/250)+1)+': '+counts.processed+'/'+records.length);
  }
  await finish('completed',counts);
  console.log(JSON.stringify({status:'completed',runId:run.id,...counts},null,2));
 }catch(error){await finish(counts.processed?'partial':'failed',counts,error).catch(()=>{});throw error;}
}
main().catch(error=>{console.error(error.message);process.exit(1);});
