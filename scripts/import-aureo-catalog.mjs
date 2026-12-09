#!/usr/bin/env node
/**
 * Import the CC0 hardware subset of the Aureo open catalog.
 * Source snapshot is immutable; only live-sound, DJ and cable hardware is mapped.
 * Software, plugins, instruments and unrelated studio categories are excluded.
 *
 * CI sample: AUREO_SAMPLE_LIMIT=250 node scripts/import-aureo-catalog.mjs
 * Full dry-run: AUREO_FULL_IMPORT=true node scripts/import-aureo-catalog.mjs
 * Full write: AUREO_FULL_IMPORT=true APPLY_IMPORT=true SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-aureo-catalog.mjs
 */
import {createHash} from 'node:crypto';
import {parse as parseYaml} from 'yaml';

const repo='existential-engineering/catalog';
const ref=process.env.AUREO_REF||'1810d95cd65875ffa080583fbb275e2bbd1c2d53';
const sourceKey='aureo-open-catalog';
const apply=process.env.APPLY_IMPORT==='true';
const full=process.env.AUREO_FULL_IMPORT==='true';
const sampleLimit=Math.max(1,Math.min(1000,Number(process.env.AUREO_SAMPLE_LIMIT||250)));
const url=process.env.SUPABASE_URL;
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const headers=()=>({apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json',Prefer:'return=representation'});

async function fetchText(target,attempt=0){
 const response=await fetch(target,{headers:{Accept:'application/vnd.github+json','User-Agent':'SHOW-OS-Equipment-Library',...(process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})}});
 if((response.status===429||response.status>=500)&&attempt<6){await delay(Math.min(20000,750*2**attempt));return fetchText(target,attempt+1);}
 if(!response.ok)throw Error('HTTP '+response.status+' en '+target);
 return response.text();
}
async function fetchJson(target){return JSON.parse(await fetchText(target));}
async function pool(items,limit,fn){
 const out=new Array(items.length);let next=0;
 await Promise.all(Array.from({length:limit},async()=>{while(true){const i=next++;if(i>=items.length)return;out[i]=await fn(items[i],i);}}));
 return out;
}
async function supa(path,options={}){
 const response=await fetch(url.replace(/\/$/,'')+'/rest/v1/'+path,{...options,headers:{...headers(),...options.headers}});
 const body=await response.text();if(!response.ok)throw Error('Supabase '+response.status+': '+body.slice(0,900));
 return body?JSON.parse(body):null;
}
const humanize=s=>String(s||'').split('-').map(x=>x?x[0].toUpperCase()+x.slice(1):x).join(' ');
const canonicalKey=(brand,model)=>(brand+'|'+model+'||').toLowerCase().replace(/[^a-z0-9|]/g,'');
const safeUrl=value=>{try{const u=new URL(String(value));return ['http:','https:'].includes(u.protocol)?u.toString():null;}catch{return null;}};

function mapCategory(raw){
 const tags=new Set([raw.primaryCategory,...(raw.categories||[])].filter(Boolean).map(x=>String(x).toLowerCase()));
 if(tags.has('cable'))return 'CABLE';
 if([...tags].some(x=>['dj','dj-controller','dj-mixer','turntable','dj-software'].includes(x)))return 'DJ';
 const sound=new Set(['speaker','subwoofer','microphone','mixer','console','amplifier','power-amp','speaker-management','audio-interface','studio-monitor','monitor','headphones','in-ear-monitors','iem','headphone-amp','di-box','preamp','outboard','portable-recorder','field-recorder','mic-stand','headset','rack-mount','power-conditioner','patch-bay','summing-mixer']);
 if([...tags].some(x=>sound.has(x)))return 'SO';
 return null;
}
function mapHardware(path,raw,manufacturerNames,commit){
 const category=mapCategory(raw);
 if(!category)return null;
 const manufacturerSlug=String(raw.manufacturer||'').trim();
 const brand=manufacturerNames.get(manufacturerSlug)||humanize(manufacturerSlug);
 const model=String(raw.name||'').trim();
 if(!brand||!model||!manufacturerSlug)return null;
 const productUrl=safeUrl(raw.url);
 const sourceUrl='https://github.com/'+repo+'/blob/'+commit+'/'+path;
 const rawUrl='https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+path;
 const compactIo=(raw.io||[]).slice(0,80).map(port=>({name:port.name||null,signalFlow:port.signalFlow||null,category:port.category||null,type:port.type||null,connection:port.connection||null,maxConnections:port.maxConnections??null,position:port.position||null}));
 const payload={
  upstream_id:raw.id||null,manufacturer_slug:manufacturerSlug,primary_category:raw.primaryCategory||null,
  categories:(raw.categories||[]).slice(0,30),description:String(raw.description||'').slice(0,1500),
  details:String(raw.details||'').slice(0,3500),specs:String(raw.specs||'').slice(0,5000),
  io:compactIo,prices:(raw.prices||[]).slice(0,8),release_date:raw.releaseDate||null,
  identifiers:raw.identifiers||null,source_file:path,source_commit:commit
 };
 if(Buffer.byteLength(JSON.stringify(payload))>15000){
  payload.details=payload.details.slice(0,1200);payload.specs=payload.specs.slice(0,2200);payload.io=payload.io.slice(0,30);
 }
 if(Buffer.byteLength(JSON.stringify(payload))>16384)throw Error('source_payload supera 16 KiB: '+path);
 const sourceSpecs=[];
 if(typeof raw.specs==='string'&&raw.specs.trim())sourceSpecs.push({spec_key:'aureo_specs_text',spec_value:raw.specs.trim()});
 if(Array.isArray(raw.io)&&raw.io.length)sourceSpecs.push({spec_key:'aureo_io',spec_value:raw.io});
 return {
  product:{brand,model,category,record_kind:'model',equipment_type:humanize(raw.primaryCategory||category.toLowerCase()),product_family:null,
   description:raw.description||raw.details||null,manufacturer_url:productUrl,source_key:sourceKey,source_record_id:path,
   source_url:sourceUrl,source_license:'CC0 1.0 Universal · Aureo open hardware catalog',source_payload:payload},
  specs:sourceSpecs,rawUrl
 };
}

async function main(){
 if(apply&&!full)throw Error('Bloqueado: las escrituras exigen AUREO_FULL_IMPORT=true; no se permite importar solo la muestra.');
 if(apply&&(!url||!serviceKey))throw Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');
 const tree=await fetchJson('https://api.github.com/repos/'+repo+'/git/trees/'+ref+'?recursive=1');
 if(tree.truncated)throw Error('El árbol de GitHub está truncado; importación bloqueada.');
 const license=await fetchText('https://raw.githubusercontent.com/'+repo+'/'+tree.sha+'/data/LICENSE');
 if(!license.startsWith('CC0 1.0 Universal'))throw Error('La licencia de datos ya no coincide con CC0 1.0; importación bloqueada.');
 const hardwareFiles=(tree.tree||[]).filter(x=>x.type==='blob'&&x.path.startsWith('data/hardware/')&&x.path.endsWith('.yaml'));
 const manufacturerFiles=(tree.tree||[]).filter(x=>x.type==='blob'&&x.path.startsWith('data/manufacturers/')&&x.path.endsWith('.yaml'));
 const sampleCount=Math.min(sampleLimit,hardwareFiles.length);
 const selectedFiles=full?hardwareFiles:Array.from({length:sampleCount},(_,i)=>hardwareFiles[Math.floor(i*(hardwareFiles.length-1)/Math.max(1,sampleCount-1))]);
 const parsed=await pool(selectedFiles,12,async file=>{
  const text=await fetchText('https://raw.githubusercontent.com/'+repo+'/'+tree.sha+'/'+file.path);
  if(text.length>100000)throw Error('YAML demasiado grande: '+file.path);
  return {file,text,raw:parseYaml(text)};
 });
 const manufacturerSlugs=[...new Set(parsed.map(x=>String(x.raw.manufacturer||'').trim()).filter(Boolean))];
 const manufacturerPaths=new Map(manufacturerFiles.map(x=>[x.path.split('/').pop().replace(/\.yaml$/,''),x.path]));
 const manufacturerRows=await pool(manufacturerSlugs,10,async slug=>{
  const path=manufacturerPaths.get(slug);if(!path)return [slug,humanize(slug)];
  try{
   const raw=parseYaml(await fetchText('https://raw.githubusercontent.com/'+repo+'/'+tree.sha+'/'+path));
   return [slug,String(raw.name||humanize(slug)).trim()];
  }catch{return [slug,humanize(slug)];}
 });
 const manufacturerNames=new Map(manufacturerRows);
 const mapped=parsed.map(x=>mapHardware(x.file.path,x.raw,manufacturerNames,tree.sha)).filter(Boolean);
 const unique=new Map(),duplicates=[];
 for(const item of mapped){
  const key=canonicalKey(item.product.brand,item.product.model);
  if(unique.has(key)){duplicates.push(item);continue;}
  unique.set(key,item);
 }
 const records=[...unique.values()];
 const categoryCounts=records.reduce((a,x)=>(a[x.product.category]=(a[x.product.category]||0)+1,a),{});
 const summary={mode:apply?'APPLY':'DRY_RUN',source:sourceKey,license:'CC0 1.0',commit:tree.sha,totalHardwareFiles:hardwareFiles.length,filesScanned:selectedFiles.length,matchedRecords:mapped.length,uniqueProducts:records.length,duplicateIdentities:duplicates.length,manufacturerCount:manufacturerNames.size,categories:categoryCounts,sample:records.slice(0,10).map(x=>({brand:x.product.brand,model:x.product.model,category:x.product.category,source_record_id:x.product.source_record_id}))};
 console.log(JSON.stringify(summary,null,2));
 if(!apply){console.log('Simulación completada; no se ha escrito en Supabase.');return;}
 const source=(await supa('equipment_sources?source_key=eq.'+sourceKey+'&select=id,enabled,reuse_policy,license_name,license_url'))[0];
 if(!source||!source.enabled||source.reuse_policy!=='open'||source.license_name!=='CC0 1.0 Universal'||!source.license_url)throw Error('Fuente Aureo no habilitada con licencia CC0 registrada; escritura bloqueada.');
 const run=(await supa('equipment_import_runs',{method:'POST',body:JSON.stringify({source_id:source.id,status:'running'})}))[0];
 let processed=0,inserted=0,updated=0,specsWritten=0;
 try{
  for(let i=0;i<records.length;i+=250){
   const batch=records.slice(i,i+250);
   const result=await supa('rpc/equipment_catalog_upsert_batch',{method:'POST',body:JSON.stringify({p_records:batch.map(x=>x.product)})});
   processed+=Number(result.processed||0);inserted+=Number(result.inserted||0);updated+=Number(result.updated||0);
   const keys=[...new Set(batch.map(x=>canonicalKey(x.product.brand,x.product.model)))];
   const query='equipment_products?canonical_key=in.('+keys.map(encodeURIComponent).join(',')+')&select=id,canonical_key';
   const found=await supa(query);const idByKey=new Map(found.map(x=>[x.canonical_key,x.id]));
   const batchKeys=new Set(keys);
   const duplicateLinks=duplicates.filter(x=>batchKeys.has(canonicalKey(x.product.brand,x.product.model))).map(x=>({product_id:idByKey.get(canonicalKey(x.product.brand,x.product.model)),source_id:source.id,source_record_id:x.product.source_record_id,source_url:x.product.source_url,source_license:x.product.source_license,source_payload:x.product.source_payload}));
   if(duplicateLinks.length)await supa('equipment_product_sources?on_conflict=source_id,source_record_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(duplicateLinks)});
   const specs=[];
   for(const item of batch){
    const productId=idByKey.get(canonicalKey(item.product.brand,item.product.model));
    if(!productId)throw Error('No se resolvió el producto '+item.product.brand+' '+item.product.model);
    for(const spec of item.specs)specs.push({product_id:productId,spec_key:spec.spec_key,spec_value:spec.spec_value,source_id:source.id,verified:false,verification_status:'unverified'});
   }
   for(let j=0;j<specs.length;j+=250){
    const part=specs.slice(j,j+250);
    await supa('equipment_specs?on_conflict=product_id,spec_key,source_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(part)});
    specsWritten+=part.length;
   }
   console.log('Productos '+processed+'/'+records.length+' · especificaciones '+specsWritten);
  }
  await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:'completed',records_seen:selectedFiles.length,records_inserted:inserted,records_updated:updated,records_skipped:selectedFiles.length-mapped.length,finished_at:new Date().toISOString()})});
  console.log(JSON.stringify({status:'completed',runId:run.id,processed,inserted,updated,specsWritten},null,2));
 }catch(error){
  await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:processed?'partial':'failed',records_seen:selectedFiles.length,records_inserted:inserted,records_updated:updated,records_skipped:selectedFiles.length-mapped.length,error_message:String(error).slice(0,1000),finished_at:new Date().toISOString()})}).catch(()=>{});
  throw error;
 }
}
main().catch(error=>{console.error(error.message);process.exit(1);});
