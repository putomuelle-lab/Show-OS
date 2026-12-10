const CONDITIONS=new Set(['new','good','fair','damaged']);
const STATUSES=new Set(['available','reserved','maintenance','retired']);
export function buildInventoryPayload(form){
  const itemName=String(form?.item_name||'').trim();
  if(itemName.length<2||itemName.length>180)return {error:'El nombre del equipo debe tener entre 2 y 180 caracteres.'};
  const quantity=Number(form.quantity??1);
  const minimum=form?.id?0:1;
  if(!Number.isInteger(quantity)||quantity<minimum||quantity>100000)return {error:'La cantidad debe ser un entero entre '+minimum+' y 100000.'};
  const itemCondition=form.item_condition||'good',status=form.status||'available';
  if(!CONDITIONS.has(itemCondition))return {error:'El estado de conservación no es válido.'};
  if(!STATUSES.has(status))return {error:'La disponibilidad no es válida.'};
  const serial=String(form.serial_number||'').trim();
  if(serial&&quantity!==1)return {error:'Un equipo con número de serie debe registrarse como unidad individual (cantidad 1).'};
  if(serial&&status==='reserved')return {error:'Un equipo serializado no puede crearse directamente como reservado; registra primero el activo y cambia su estado mediante el ciclo de vida auditado.'};
  const clean=key=>String(form[key]||'').trim()||null;
  return {payload:{
    equipment_product_id:clean('equipment_product_id'),item_name:itemName,
    brand:clean('brand'),model:clean('model'),serial_number:serial||null,
    asset_tag:clean('asset_tag'),quantity,item_condition:itemCondition,status,
    storage_location:clean('storage_location'),notes:clean('notes')
  }};
}
