#!/usr/bin/env node
/**
 * Mouser Search API collector for SHOW OS.
 * Search only. Does not use cart/order APIs.
 * Dry-run by default; writes require APPLY_IMPORT=true and a licensed/enabled
 * equipment_sources row. Review Mouser API Terms before retaining/re-publishing
 * descriptions, availability, pricing, images or product payloads.
 *
 * Usage:
 *   MOUSER_API_KEY=... node scripts/import-mouser-search.mjs "XLR connector" "etherCON"
 *   APPLY_IMPORT=true MOUSER_API_KEY=... SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node ...
 */
const key=process.env.MOUSER_API_KEY;
const apply=process.env.APPLY_IMPORT==='true';
const base='https://api.mouser.com/api/v2/search/keywordandmanufacturer';
const sourceKey='mouser-search-api';
let approvedSourceLicense='Mouser API — dry-run only; terms not approved for retention';
const terms=process.argv.slice(2);
const delay=2000;
const allowed=new Set(['LX','SO','VIDEO','DJ','LED','CABLE','OTHER']);
if(!terms.length){console.error('Indica palabras clave concretas. No se realiza una descarga masiva indiscriminada.');process.exit(2);}
if(!key){console.error('Falta MOUSER_API_KEY. Solicítala en https://www.mouser.com/api-hub/');process.exit(2);}
if(apply&&(!process.env.SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)){console.error('Faltan credenciales Supabase.');process.exit(2);}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function category(text){
 const s=(text||'').toLowerCase();
 if(/cable|connector|connectors|adapter|adaptor|fiber|fibre|ethernet|xlr|bnc|speakon|powercon/.test(s))return 'CABLE';
 if(/microphone|microphone|audio|speaker|amplifier|intercom|stagebox|mixer/.test(s))return 'SO';
 if(/lighting|dmx|luminaire|fixture/.test(s))return 'LX';
 if(/video|display|led|camera|projector/.test(s))return 'VIDEO';
 if(/dj|turntable/.test(s))return 'DJ';
 return 'OTHER';
}
async function search(keyword,pageNumber){
 const url=base+'?apiKey='+encodeURIComponent(key);
 const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({SearchByKeywordMfrNameRequest:{keyword,records:50,pageNumber}})});
 const body=await response.text();
 if(!response.ok)throw Error('Mouser HTTP '+response.status+': '+body.slice(0,500));
 const data=JSON.parse(body), root=data.SearchResults||data.SearchResultsRoot||{};
 if(data.Errors?.length)throw Error('Mouser: '+JSON.stringify(data.Errors).slice(0,500));
 return {parts:root.Parts||[],total:Number(root.NumberOfResult||0)};
}
async function supa(path,options={}){
 const h={apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'return=representation'};
 const r=await fetch(process.env.SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/'+path,{...options,headers:{...h,...options.headers}});
 const t=await r.text();if(!r.ok)throw Error('Supabase '+r.status+': '+t.slice(0,500));return t?JSON.parse(t):null;
}
function mapPart(p){
 const brand=String(p.Manufacturer||p.ActualMfrName||'').trim();
 const model=String(p.ManufacturerPartNumber||'').trim();
 const sourceId=String(p.MouserPartNumber||'').trim();
 if(!brand||!model||!sourceId)return null;
 const cat=category((p.Category||'')+' '+(p.Description||''));
 return {brand,model,category:allowed.has(cat)?cat:'OTHER',equipment_type:p.Category||'Electronic component / AV accessory',
  description:p.Description||null,manufacturer_url:null,source_key:sourceKey,source_record_id:sourceId,
  source_url:p.ProductDetailUrl||null,source_license:approvedSourceLicense,
  source_payload:{mouserPartNumber:sourceId,manufacturerPartNumber:model,manufacturer:brand,category:p.Category||null,
   dataSheetUrl:p.DataSheetUrl||null,productDetailUrl:p.ProductDetailUrl||null}};
}
async function main(){
 let source=null,run=null;
 if(apply){
  source=(await supa('equipment_sources?source_key=eq.'+sourceKey+'&select=id,enabled,reuse_policy,license_name,license_url'))[0];
  if(!source||!source.enabled||!['open','attribution','licensed'].includes(source.reuse_policy))
   throw Error('Fuente Mouser no habilitada con política de reutilización aprobada. No se importará.');
  if(!source.license_name||!source.license_url)throw Error('Mouser requiere licencia y URL de términos registradas antes de importar.');
  approvedSourceLicense=source.license_name+' · '+source.license_url;
  run=(await supa('equipment_import_runs',{method:'POST',body:JSON.stringify({source_id:source.id,status:'running'})}))[0];
 }
 const all=new Map();let calls=0;
 try{
  for(const term of terms){
   if(calls)await wait(delay);
   const first=await search(term,1);calls++;
   const pages=Math.min(5,Math.ceil(first.total/50));
   for(const p of first.parts){const x=mapPart(p);if(x)all.set(x.source_record_id,x);}
   for(let page=2;page<=pages;page++){await wait(delay);const result=await search(term,page);calls++;for(const p of result.parts){const x=mapPart(p);if(x)all.set(x.source_record_id,x);}}
   console.log(term+': '+first.total+' resultados comunicados; '+all.size+' referencias Mouser únicas acumuladas.');
  }
  const records=[...all.values()];
  console.log(JSON.stringify({mode:apply?'APPLY':'DRY_RUN',terms,calls,uniqueMouserPartNumbers:records.length,sample:records.slice(0,10).map(({source_payload,...x})=>x)},null,2));
  if(!apply){console.log('Simulación terminada: no se ha escrito en Supabase.');return;}
  let processed=0,inserted=0,updated=0;
  for(let i=0;i<records.length;i+=250){
   const batch=records.slice(i,i+250);
   const result=await supa('rpc/equipment_catalog_upsert_batch',{method:'POST',body:JSON.stringify({p_records:batch})});
   processed+=Number(result.processed||0);inserted+=Number(result.inserted||0);updated+=Number(result.updated||0);
   console.log('Lote '+(Math.floor(i/250)+1)+': '+processed+'/'+records.length);
  }
  await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:'completed',records_seen:records.length,records_inserted:inserted,records_updated:updated,records_skipped:0,finished_at:new Date().toISOString()})});
  console.log(JSON.stringify({status:'completed',runId:run.id,processed,inserted,updated},null,2));
 }catch(e){
  if(apply&&run)await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:'partial',error_message:String(e.message).slice(0,900),finished_at:new Date().toISOString()})}).catch(()=>{});
  throw e;
 }
}
main().catch(e=>{console.error(e.message);process.exit(1);});
