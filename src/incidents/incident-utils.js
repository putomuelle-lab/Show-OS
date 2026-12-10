const CATEGORIES=new Set(['technical','safety','logistics','production','other']);
const SEVERITIES=new Set(['low','medium','high','critical']);
const STATUSES=new Set(['open','in_progress','resolved','closed']);
export function buildIncidentPayload(form,now=new Date()){
  const title=String(form?.title||'').trim();
  if(title.length<2||title.length>180)return {error:'El título debe tener entre 2 y 180 caracteres.'};
  const category=form.category||'production',severity=form.severity||'medium',status=form.status||'open';
  if(!CATEGORIES.has(category))return {error:'La categoría no es válida.'};
  if(!SEVERITIES.has(severity))return {error:'La severidad no es válida.'};
  if(!STATUSES.has(status))return {error:'El estado de la incidencia no es válido.'};
  return {payload:{
    title,description:String(form.description||'').trim()||null,category,severity,status,
    event_id:String(form.event_id||'').trim()||null,
    project_id:String(form.project_id||'').trim()||null,
    inventory_item_id:String(form.inventory_item_id||'').trim()||null,
    assigned_staff_id:String(form.assigned_staff_id||'').trim()||null,
    resolved_at:['resolved','closed'].includes(status)?(form.resolved_at||now.toISOString()):null
  }};
}
