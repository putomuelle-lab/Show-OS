#!/usr/bin/env node
/**
 * Import Open Fixture Library's MIT-licensed fixture definitions as product
 * identities plus linked DMX profile metadata. The JSON files remain hosted by
 * OFL; SHOW OS records their URL and SHA-256, not a mirrored copy.
 *
 * Current validated upstream snapshot: 666 unique fixtures (CI dry-run, 2026-12-09).
 * Dry-run: node scripts/import-open-fixture-library.mjs
 * Apply: APPLY_IMPORT=true SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node ...
 */
import {createHash} from 'node:crypto';
const apply=process.env.APPLY_IMPORT==='true';
const repo='OpenLightingProject/open-fixture-library';
const ref=process.env.OFL_REF||'68c0d30dc01adf4897a7a7bfbffbb5547d5af974';
const sourceKey='open-fixture-library';
const supabaseUrl=process.env.SUPABASE_URL;
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function fetchText(url,attempt=0){
 const response=await fetch(url,{headers:{Accept:'application/vnd.github+json','User-Agent':'SHOW-OS-Equipment-Library',...(process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})}});
 if((response.status===429||response.status>=500)&&attempt<5){await delay(Math.min(15000,1000*2**attempt));return fetchText(url,attempt+1);}
 if(!response.ok)throw Error('HTTP '+response.status+' en '+url);
 return response.text();
}
async function fetchJson(url){return JSON.parse(await fetchText(url));}
async function pool(items,limit,fn){
 const out=new Array(items.length);let next=0;
 await Promise.all(Array.from({length:limit},async()=>{while(true){const i=next++;if(i>=items.length)return;out[i]=await fn(items[i],i);}}));
 return out;
}
function humanize(slug){
 return slug.split('-').map((part,i)=>/^\d+$/.test(part)?part:i===0?part[0].toUpperCase()+part.slice(1):part).join(' ');
}
function canonicalKey(brand,model){
 return (brand+'|'+model+'||').toLowerCase().replace(/[^a-z0-9|]/g,'');
}
function mapFixture(path,raw,rawText,commit){
 const slug=path.split('/')[1]||'unknown';
 const brand=String(raw.manufacturer||raw.manufacturerName||humanize(slug)).trim();
 const model=String(raw.name||raw.shortName||'').trim();
 if(!brand||!model)return null;
 const rawUrl='https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+path;
 const sourceUrl='https://github.com/'+repo+'/blob/'+commit+'/'+path;
 const categoryText=(raw.categories||[]).join(' ').toLowerCase();
 const type=/laser/.test(categoryText)?'Láser':/strobe/.test(categoryText)?'Estrobo':'Fixture de iluminación';
 return {
  product:{
   brand,model,category:'LX',record_kind:'model',equipment_type:type,
   product_family:null,description:'Definición de control DMX de Open Fixture Library. Fabricante inferido del directorio del repositorio; verificar identidad comercial antes de uso operativo.',
   source_key:sourceKey,source_record_id:path,source_url:sourceUrl,
   source_license:'MIT License · Open Fixture Library · conservar aviso de copyright y licencia',
   source_payload:{path,repository:repo,commit:commit,name:model,shortName:raw.shortName||null,categories:raw.categories||[]}
  },
  profile:{
   path,brand,model,profile_type:'DMX',profile_name:model,profile_version:commit,
   download_url:rawUrl,checksum_sha256:createHash('sha256').update(rawText).digest('hex'),
   license_name:'MIT License · Open Fixture Library',
   canonical_key:canonicalKey(brand,model)
  }
 };
}
const headers=()=>({apikey:serviceKey,Authorization:'Bearer '+serviceKey,'Content-Type':'application/json',Prefer:'return=representation'});
async function supa(path,options={}){
 const response=await fetch(supabaseUrl.replace(/\/$/,'')+'/rest/v1/'+path,{...options,headers:{...headers(),...options.headers}});
 const body=await response.text();if(!response.ok)throw Error('Supabase '+response.status+': '+body.slice(0,800));
 return body?JSON.parse(body):null;
}
async function main(){
 const tree=await fetchJson('https://api.github.com/repos/'+repo+'/git/trees/'+ref+'?recursive=1');
 const license=await fetchText('https://raw.githubusercontent.com/'+repo+'/'+tree.sha+'/LICENSE');
 if(!license.startsWith('MIT License'))throw Error('La licencia upstream no coincide con MIT; importación bloqueada.');
 if(tree.truncated)throw Error('El árbol GitHub está truncado; no se puede certificar el inventario completo.');
 const files=(tree.tree||[]).filter(x=>x.type==='blob'&&x.path.startsWith('fixtures/')&&x.path.split('/').length>=3&&x.path.endsWith('.json'));
 if(!files.length)throw Error('No se encontraron fixtures JSON.');
 const fetchedRaw=await pool(files,8,async file=>{
  const rawUrl='https://raw.githubusercontent.com/'+repo+'/'+tree.sha+'/'+file.path;
  const rawText=await fetchText(rawUrl);
  const raw=JSON.parse(rawText);
  return mapFixture(file.path,raw,rawText,tree.sha);
 });
 const fetched=fetchedRaw.filter(Boolean);
 const skipped=fetchedRaw.length-fetched.length;
 const products=fetched.map(x=>x.product);
 const profiles=fetched.map(x=>x.profile);
 const uniqueKeys=new Set(products.map(x=>canonicalKey(x.brand,x.model)));
 const duplicatePaths=products.length-new Set(products.map(x=>x.source_record_id)).size;
 const duplicateIdentities=products.length-uniqueKeys.size;
 const summary={mode:apply?'APPLY':'DRY_RUN',source:sourceKey,license:'MIT',commit:tree.sha,fixtureFiles:files.length,validProducts:products.length,skipped,uniqueSourcePaths:new Set(products.map(x=>x.source_record_id)).size,uniqueIdentities:uniqueKeys.size,duplicateSourcePaths:duplicatePaths,duplicateIdentities,sample:products.slice(0,8).map(x=>({brand:x.brand,model:x.model,source_record_id:x.source_record_id})),profileType:'DMX'};
 console.log(JSON.stringify(summary,null,2));
 if(files.length!==666||products.length!==666||skipped!==0||duplicatePaths!==0||duplicateIdentities!==0)
  throw Error('Snapshot OFL inesperado: se esperaban 666 fixtures válidos, sin omisiones ni duplicados. Revisa upstream y actualiza la referencia conscientemente.');
 if(duplicatePaths)throw Error('Hay source_record_id duplicados.');
 if(!apply){console.log('Simulación completada; no se ha escrito en Supabase.');return;}
 if(!supabaseUrl||!serviceKey)throw Error('Faltan credenciales Supabase.');
 const source=(await supa('equipment_sources?source_key=eq.'+sourceKey+'&select=id,enabled,reuse_policy'))[0];
 if(!source||!source.enabled||source.reuse_policy!=='attribution')throw Error('La fuente OFL debe estar habilitada con política attribution.');
 const run=(await supa('equipment_import_runs',{method:'POST',body:JSON.stringify({source_id:source.id,status:'running'})}))[0];
 let processed=0,inserted=0,updated=0,profilesWritten=0;
 try{
  for(let i=0;i<products.length;i+=250){
   const result=await supa('rpc/equipment_catalog_upsert_batch',{method:'POST',body:JSON.stringify({p_records:products.slice(i,i+250)})});
   processed+=Number(result.processed||0);inserted+=Number(result.inserted||0);updated+=Number(result.updated||0);
   console.log('Productos: '+processed+'/'+products.length);
  }
  for(let i=0;i<profiles.length;i+=100){
   const batch=profiles.slice(i,i+100);
   const keys=[...new Set(batch.map(x=>x.canonical_key))];
   const query='equipment_products?canonical_key=in.('+keys.map(encodeURIComponent).join(',')+')&select=id,canonical_key';
   const found=await supa(query);
   const idByKey=new Map(found.map(x=>[x.canonical_key,x.id]));
   const payload=batch.map(x=>{
    const productId=idByKey.get(x.canonical_key);
    if(!productId)throw Error('No se resolvió el producto para '+x.path);
    return {product_id:productId,profile_type:x.profile_type,profile_name:x.profile_name,profile_version:x.profile_version,download_url:x.download_url,checksum_sha256:x.checksum_sha256,license_name:x.license_name,source_id:source.id,source_record_id:x.path};
   });
   await supa('equipment_profiles?on_conflict=source_id,source_record_id,profile_type',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(payload)});
   profilesWritten+=payload.length;
   console.log('Perfiles: '+profilesWritten+'/'+profiles.length);
  }
  await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:'completed',records_seen:products.length,records_inserted:inserted,records_updated:updated,records_skipped:0,finished_at:new Date().toISOString()})});
  console.log(JSON.stringify({status:'completed',runId:run.id,processed,inserted,updated,profilesWritten},null,2));
 }catch(error){
  await supa('equipment_import_runs?id=eq.'+run.id,{method:'PATCH',body:JSON.stringify({status:processed?'partial':'failed',records_seen:products.length,records_inserted:inserted,records_updated:updated,records_skipped:0,error_message:String(error).slice(0,1000),finished_at:new Date().toISOString()})}).catch(()=>{});
  throw error;
 }
}
main().catch(error=>{console.error(error.message);process.exit(1);});
