const STATUSES=new Set(['planning','active','on_hold','completed','cancelled']);
const PRIORITIES=new Set(['low','normal','high','critical']);
export function buildProjectPayload(form){
  const name=String(form?.name||'').trim();
  if(name.length<2||name.length>180)return {error:'El nombre debe tener entre 2 y 180 caracteres.'};
  const status=form.status||'planning',priority=form.priority||'normal';
  if(!STATUSES.has(status))return {error:'El estado del proyecto no es válido.'};
  if(!PRIORITIES.has(priority))return {error:'La prioridad no es válida.'};
  const startsAt=String(form.starts_at||'').trim(),dueAt=String(form.due_at||'').trim();
  if(startsAt&&Number.isNaN(Date.parse(startsAt)))return {error:'La fecha de inicio no es válida.'};
  if(dueAt&&Number.isNaN(Date.parse(dueAt)))return {error:'La fecha objetivo no es válida.'};
  if(startsAt&&dueAt&&dueAt<startsAt)return {error:'La fecha objetivo no puede ser anterior al inicio.'};
  const budgetText=String(form.budget_estimate??'').trim();
  const budget=budgetText===''?null:Number(budgetText);
  if(budget!==null&&(!Number.isFinite(budget)||budget<0||budget>9999999999.99))return {error:'El presupuesto debe ser un importe válido y no negativo.'};
  const clean=key=>String(form[key]||'').trim()||null;
  return {payload:{
    name,project_code:clean('project_code'),company_id:clean('company_id'),event_id:clean('event_id'),
    status,priority,starts_at:startsAt||null,due_at:dueAt||null,budget_estimate:budget,notes:clean('notes')
  }};
}
