#!/usr/bin/env node
/**
 * Licensed supplier/manufacturer CSV importer for SHOW OS.
 * Dry-run by default. Write only with APPLY_IMPORT=true.
 * CSV headers: brand,model,category,equipment_type,source_record_id,
 * variant,revision,product_family,release_year,country_of_origin,
 * description,manufacturer_url,source_url,source_license
 */
import fs from 'node:fs/promises';
const file=process.argv[2], apply=process.env.APPLY_IMPORT==='true';
const sourceKey=process.env.SOURCE_KEY||'licensed-catalog-csv';
const supabaseUrl=process.env.SUPABASE_URL, serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const allowed=new Set(['LX','SO','VIDEO','DJ','LED','CABLE','OTHER']);
const required=['brand','model','category','equipment_type','source_record_id'];
if(!file){console.error('Uso: node scripts/import-equipment-csv.mjs archivo.csv');process.exit(2);}
if(apply&&(!supabaseUrl||!serviceKey)){console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');process.exit(2);}
function parseCsv(s){
 const out=[];let row=[],v='',q=false;
 for(let i=0;i<s.length;i++){const c=s[i],n=s[i+1];
  if(q){if(c==='"'&&n==='"'){v+='"';i++;}else if(c==='"')q=false;else v+=c;}
  else if(c==='"'&&!v)q=true;else if(c===','){row.push(v);v='';}
  else if(c==='\n'){row.push(v.replace(/\r$/,''));out.push(row);row=[];v='';}else v+=c;
 }
 if(q)throw Error('CSV: comillas sin cerrar.');
 if(v||row.length){row.push(v.replace(/\r$/,''));out.push(row);}
 if(!out.length)return [];
 const h=out.shift().map(x=>x.trim().replace(/^\uFEFF/,''));
 if(new Set(h).size!==h.length)throw Error('CSV: cabeceras duplicadas.');
 return out.filter(r=>r.some(x=>x.trim())).map((r,i)=>{const o={};h.forEach((k,j)=>o[k]=(r[j]||'').trim());o.__line=i+2;return o;});
}
function urlOk(s){if(!s)return null;try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.toString():null;}catch{return null;}}
function normalize(r){
 const errors=[];for(const k of required)if(!r[k])errors.push(k+' vacío');
 const cat=(r.category||'').toUpperCase();if(!allowed.has(cat))errors.push('categoría inválida');
 for(const k of ['manufacturer_url','source_url'])if(r[k]&&!urlOk(r[k]))errors.push(k+' no HTTP(S)');
 if(r.release_year&&(!/^\d{4}$/.test(r.release_year)||+r.release_year<1950||+r.release_year>2100))errors.push('release_year inválido');
 if(errors.length)return {errors};
 return {record:{brand:r.brand,model:r.model,variant:r.variant||null,revision:r.revision||null,category:cat,
  equipment_type:r.equipment_type,product_family:r.product_family||null,release_year:r.release_year?+r.release_year:null,
  country_of_origin:r.country_of_origin||null,description:r.description||null,manufacturer_url:urlOk(r.manufacturer_url),
  source_key:sourceKey,source_record_id:r.source_record_id,source_url:urlOk(r.source_url),source_license:r.source_license||null,
  source_payload:Object.fromEntries(Object.entries(r).filter(([k])=>!k.startsWith('__')))}};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const rows=parseCsv(await fs.readFile(file,'utf8')),valid=[],errors=[];
 for(const row of rows){const x=normalize(row);if(x.errors)errors.push({line:row.__line,errors:x.errors});else valid.push(x.record);}
 const ids=new Set(),dupes=[];for(const x of valid){const k=x.source_record_id.toLowerCase();if(ids.has(k))dupes.push(k);ids.add(k);}
 console.log(JSON.stringify({mode:apply?'APPLY':'DRY_RUN',source:sourceKey,rows:rows.length,valid:valid.length,invalid:errors.length,duplicateSourceIds:dupes.length,sample:valid.slice(0,5).map(x=>({brand:x.brand,model:x.model,category:x.category,source_record_id:x.source_record_id})),errors:errors.slice(0,30)},null,2));
 if(!apply){console.log('Simulación. Para escribir: APPLY_IMPORT=true node scripts/import-equipment-csv.mjs archivo.csv');return;}
 if(errors.length||dupes.length)throw Error('Importación bloqueada: corrige errores y source_record_id duplicados.');
 const headers={apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json',Prefer:'return=representation'};
 async function api(path,options={}){const res=await fetch(supabaseUrl.replace(/\/$/,'')+'/rest/v1/'+path,{...options,headers:{...headers,...options.headers}});const body=await res.text();if(!res.ok)throw Error('Supabase '+res.status+': '+body.slice(0,600));return body?JSON.parse(body):null;}
 const src=await api('equipment_sources?source_key=eq.'+encodeURIComponent(sourceKey)+'&select=id,enabled,reuse_policy,license_name,license_url');
 if(!src.length||!src[0].enabled||!['open','attribution','licensed'].includes(src[0].reuse_policy))throw Error('Fuente no autorizada: debe estar habilitada y tener licencia open, attribution o licensed.');
 if(!src[0].license_name||!src[0].license_url)throw Error('La fuente debe tener nombre de licencia y URL de términos registrados.');
 for(const record of valid)record.source_license=record.source_license||src[0].license_name+' · '+src[0].license_url;
 const run=(await api('equipment_import_runs',{method:'POST',body:JSON.stringify({source_id:src[0].id,status:'running'})}))[0];
 let processed=0,inserted=0,updated=0;
 try{
  for(let i=0;i<valid.length;i+=250){
   const batch=valid.slice(i,i+250);
   const result=await api('rpc/equipment_catalog_upsert_batch',{method:'POST',body:JSON.stringify({p_records:batch})});
   processed+=Number(result.processed||0);inserted+=Number(result.inserted||0);updated+=Number(result.updated||0);
   console.log('Lote '+(Math.floor(i/250)+1)+': '+processed+'/'+valid.length);
   await sleep(Math.max(0,+process.env.BATCH_DELAY_MS||100));
  }
  await api('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:'completed',records_seen:rows.length,records_inserted:inserted,records_updated:updated,records_skipped:errors.length,finished_at:new Date().toISOString()})});
  console.log(JSON.stringify({status:'completed',runId:run.id,seen:rows.length,processed,inserted,updated,skipped:errors.length},null,2));
 }catch(e){await api('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:processed?'partial':'failed',records_seen:rows.length,records_inserted:inserted,records_updated:updated,records_skipped:errors.length,error_message:String(e.message).slice(0,1000),finished_at:new Date().toISOString()})}).catch(()=>{});throw e;}
}
main().catch(e=>{console.error(e.message);process.exit(1);});
