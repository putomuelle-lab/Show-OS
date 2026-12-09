#!/usr/bin/env node
/**
 * Read-only Supabase audit for the SHOW OS equipment catalog.
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Never writes or logs credentials.
 */
const url=process.env.SUPABASE_URL;
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key){console.error('Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY.');process.exit(2);}
const base=url.replace(/\/$/,'')+'/rest/v1/';
async function all(table,select){
 const rows=[];let offset=0;const pageSize=1000;
 while(true){
  const response=await fetch(base+table+'?select='+encodeURIComponent(select)+'&order=id.asc',{
   headers:{apikey:key,Authorization:'Bearer '+key,Range:offset+'-'+(offset+pageSize-1),Prefer:'count=exact'}
  });
  const body=await response.text();
  if(!response.ok)throw Error(table+' '+response.status+': '+body.slice(0,600));
  const batch=body?JSON.parse(body):[];rows.push(...batch);
  if(batch.length<pageSize)break;
  offset+=pageSize;
 }
 return rows;
}
const countBy=(rows,key)=>rows.reduce((out,row)=>{const k=row[key]||'NULL';out[k]=(out[k]||0)+1;return out;},{});
async function main(){
 const [products,links,specs,profiles,sources]=await Promise.all([
  all('equipment_products','id,canonical_key,brand,model,category,record_kind,verification_status,verification_evidence_url,last_verified_at,manufacturer_url'),
  all('equipment_product_sources','product_id,source_id,source_record_id,source_url,source_license'),
  all('equipment_specs','id,product_id,source_id,verified,verification_status,verified_at,evidence_url'),
  all('equipment_profiles','id,product_id,source_id,profile_type,download_url,checksum_sha256,license_name'),
  all('equipment_sources','id,source_key,enabled,reuse_policy,license_name,license_url')
 ]);
 const productIds=new Set(products.map(x=>x.id));
 const linkedIds=new Set(links.map(x=>x.product_id));
 const missingLinks=products.filter(x=>!linkedIds.has(x.id));
 const seenKeys=new Set();let duplicateKeys=0;for(const product of products){if(seenKeys.has(product.canonical_key))duplicateKeys++;else seenKeys.add(product.canonical_key);}
 const badVerifiedProducts=products.filter(x=>!['unverified','disputed'].includes(x.verification_status)&&(!x.last_verified_at||!/^https?:\/\//i.test(x.verification_evidence_url||'')));
 const badVerifiedSpecs=specs.filter(x=>x.verified&&(!['source_checked','manufacturer_verified'].includes(x.verification_status)||!x.verified_at||!/^https?:\/\//i.test(x.evidence_url||'')));
 const orphanLinks=links.filter(x=>!productIds.has(x.product_id));
 const orphanProfiles=profiles.filter(x=>!productIds.has(x.product_id));
 const profilesWithoutChecksum=profiles.filter(x=>!/^([a-f0-9]{64})$/i.test(x.checksum_sha256||''));
 const report={
  readOnly:true,counts:{products:products.length,uniqueCanonicalKeys:new Set(products.map(x=>x.canonical_key)).size,sourceLinks:links.length,specifications:specs.length,verifiedSpecifications:specs.filter(x=>x.verified).length,profiles:profiles.length,manufacturers:new Set(products.map(x=>x.brand)).size},
  categories:countBy(products,'category'),recordKinds:countBy(products,'record_kind'),verification:countBy(products,'verification_status'),
  sources:sources.map(({source_key,enabled,reuse_policy,license_name,license_url})=>({source_key,enabled,reuse_policy,license_name,license_url})),
  quality:{productsWithoutSourceLink:missingLinks.length,duplicateCanonicalKeys:duplicateKeys,verifiedProductsWithoutEvidence:badVerifiedProducts.length,verifiedSpecsWithoutEvidence:badVerifiedSpecs.length,orphanSourceLinks:orphanLinks.length,orphanProfiles:orphanProfiles.length,profilesWithoutSha256:profilesWithoutChecksum.length},
  familiesWithoutManufacturerUrl:products.filter(x=>x.record_kind==='family'&&!x.manufacturer_url).length
 };
 console.log(JSON.stringify(report,null,2));
 const failures=Object.values(report.quality).reduce((a,b)=>a+b,0);
 if(failures)process.exitCode=1;
}
main().catch(error=>{console.error(error.message);process.exit(1);});
