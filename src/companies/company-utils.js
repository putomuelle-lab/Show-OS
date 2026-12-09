const ALLOWED_TYPES = new Set(['client','supplier','partner','other']);
export function buildCompanyPayload(form) {
  const name=String(form?.name||'').trim();
  if(name.length<2||name.length>180)return {error:'El nombre debe tener entre 2 y 180 caracteres.'};
  const companyType=form.company_type||'client';
  if(!ALLOWED_TYPES.has(companyType))return {error:'El tipo de empresa no es válido.'};
  const website=String(form.website||'').trim();
  if(website){
    try{const parsed=new URL(website);if(!['http:','https:'].includes(parsed.protocol))return {error:'La web debe utilizar HTTP o HTTPS.'};}
    catch{return {error:'La dirección web no es válida.'};}
  }
  const clean=key=>String(form[key]||'').trim()||null;
  return {payload:{
    name,company_type:companyType,tax_id:clean('tax_id'),email:clean('email'),
    phone:clean('phone'),website:website||null,address:clean('address'),notes:clean('notes')
  }};
}
