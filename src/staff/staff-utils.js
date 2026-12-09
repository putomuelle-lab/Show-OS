const ALLOWED_STATUS=new Set(['available','assigned','unavailable']);
const list=value=>String(value||'').split(/[\n,;]/).map(item=>item.trim()).filter(Boolean);
export function buildStaffPayload(form){
  const fullName=String(form?.full_name||'').trim();
  const role=String(form?.professional_role||'').trim();
  if(fullName.length<2||fullName.length>160)return {error:'El nombre debe tener entre 2 y 160 caracteres.'};
  if(role.length<2||role.length>80)return {error:'Indica una especialidad profesional válida.'};
  const status=form.status||'available';
  if(!ALLOWED_STATUS.has(status))return {error:'El estado profesional no es válido.'};
  const email=String(form.email||'').trim();
  if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254))return {error:'El correo electrónico no es válido.'};
  const skills=list(form.skills),certifications=list(form.certifications);
  if(skills.length>30||certifications.length>30||[...skills,...certifications].some(x=>x.length>80))return {error:'Máximo 30 habilidades/certificaciones de 80 caracteres cada una.'};
  return {payload:{
    full_name:fullName,professional_role:role,email:email||null,
    phone:String(form.phone||'').trim()||null,status,skills,certifications,
    notes:String(form.notes||'').trim()||null
  }};
}
