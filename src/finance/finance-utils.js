const TYPES=new Set(['income','expense']);
const STATUSES=new Set(['draft','pending','paid','overdue','cancelled']);
export function buildFinancePayload(form){
  const concept=String(form?.concept||'').trim();
  if(concept.length<2||concept.length>180)return {error:'El concepto debe tener entre 2 y 180 caracteres.'};
  const type=form.entry_type||'expense',status=form.status||'pending';
  if(!TYPES.has(type))return {error:'El tipo de movimiento no es válido.'};
  if(!STATUSES.has(status))return {error:'El estado del movimiento no es válido.'};
  const net=Number(form.net_amount),tax=Number(form.tax_rate??0);
  if(!Number.isFinite(net)||net<=0||net>9999999999.99)return {error:'El importe neto debe ser mayor que cero y válido.'};
  if(!Number.isFinite(tax)||tax<0||tax>100)return {error:'El tipo impositivo debe estar entre 0 y 100.'};
  const entryDate=String(form.entry_date||'').trim(),dueDate=String(form.due_date||'').trim();
  if(!entryDate||Number.isNaN(Date.parse(entryDate)))return {error:'La fecha del movimiento no es válida.'};
  if(dueDate&&Number.isNaN(Date.parse(dueDate)))return {error:'La fecha de vencimiento no es válida.'};
  if(dueDate&&dueDate<entryDate)return {error:'El vencimiento no puede ser anterior a la fecha del movimiento.'};
  const clean=key=>String(form[key]||'').trim()||null;
  return {payload:{
    company_id:clean('company_id'),event_id:clean('event_id'),project_id:clean('project_id'),
    entry_type:type,concept,net_amount:Math.round(net*100)/100,tax_rate:Math.round(tax*100)/100,
    currency:'EUR',entry_date:entryDate,due_date:dueDate||null,status,
    invoice_reference:clean('invoice_reference'),notes:clean('notes')
  }};
}
