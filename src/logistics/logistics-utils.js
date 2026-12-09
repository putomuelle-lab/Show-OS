const STATUSES=new Set(['planned','prepared','in_transit','delivered','returned','cancelled']);
export function buildLogisticsPayload(form){
  const title=String(form?.title||'').trim(),origin=String(form?.origin||'').trim(),destination=String(form?.destination||'').trim();
  if(title.length<2||title.length>180)return {error:'El nombre del movimiento debe tener entre 2 y 180 caracteres.'};
  if(origin.length<2||origin.length>240)return {error:'El origen es obligatorio.'};
  if(destination.length<2||destination.length>240)return {error:'El destino es obligatorio.'};
  const status=form.status||'planned';
  if(!STATUSES.has(status))return {error:'El estado logístico no es válido.'};
  const date=key=>{const value=String(form[key]||'').trim();if(!value)return null;const parsed=new Date(value);return Number.isNaN(parsed.getTime())?false:parsed.toISOString();};
  const departure=date('departure_at'),arrival=date('arrival_at'),back=date('return_at');
  if(departure===false||arrival===false||back===false)return {error:'Una de las fechas/horas no es válida.'};
  if(departure&&arrival&&new Date(arrival)<new Date(departure))return {error:'La llegada no puede ser anterior a la salida.'};
  if(arrival&&back&&new Date(back)<new Date(arrival))return {error:'El retorno no puede ser anterior a la llegada.'};
  const clean=key=>String(form[key]||'').trim()||null;
  return {payload:{
    title,origin,destination,event_id:clean('event_id'),project_id:clean('project_id'),
    departure_at:departure,arrival_at:arrival,return_at:back,
    carrier:clean('carrier'),vehicle:clean('vehicle'),reference_code:clean('reference_code'),
    status,notes:clean('notes')
  }};
}
