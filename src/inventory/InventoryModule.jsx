import React,{useEffect,useMemo,useState} from 'react';
import {Search,RefreshCw,Plus,Pencil,Trash2,X} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildInventoryPayload} from './inventory-utils.js';

const CONDITIONS=[['new','Nuevo'],['good','Bueno'],['fair','Desgastado'],['damaged','Dañado']];
const STATUSES=[['available','Disponible'],['reserved','Reservado'],['maintenance','Mantenimiento'],['retired','Retirado']];
const EMPTY={equipment_product_id:'',item_name:'',brand:'',model:'',serial_number:'',asset_tag:'',quantity:1,item_condition:'good',status:'available',storage_location:'',notes:''};
const label=(list,value)=>list.find(([key])=>key===value)?.[1]||value;

export function InventoryModule({session}){
  const [items,setItems]=useState([]);
  const [movements,setMovements]=useState([]);
  const [reservations,setReservations]=useState([]);
  const [unitEvents,setUnitEvents]=useState([]);
  const [events,setEvents]=useState([]);
  const [reservationForm,setReservationForm]=useState({item_id:'',event_id:'',starts_at:'',ends_at:'',quantity:'1',notes:''});
  const [reservationBusy,setReservationBusy]=useState(false);
  const [movementForm,setMovementForm]=useState({item_id:'',movement_type:'in',quantity:'1',reason:''});
  const [movementBusy,setMovementBusy]=useState(false);
  const [products,setProducts]=useState([]);
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [statusFilter,setStatusFilter]=useState('all');
  const [form,setForm]=useState(EMPTY);
  const [editing,setEditing]=useState(null);
  const [formOpen,setFormOpen]=useState(false);

  const load=async()=>{
    if(!session?.user?.id)return;
    setLoading(true);setError('');
    const [itemResult,productResult,movementResult,reservationResult,eventResult,unitEventResult]=await Promise.all([
      supabase.from('showos_inventory_items').select('id,user_id,equipment_product_id,item_name,brand,model,serial_number,asset_tag,quantity,item_condition,status,storage_location,notes,created_at,updated_at').eq('user_id',session.user.id).order('item_name'),
      supabase.from('equipment_products').select('id,brand,model,variant,category,equipment_type').order('brand').order('model').range(0,999),
      supabase.from('showos_inventory_movements').select('id,item_id,movement_type,quantity_delta,quantity_before,quantity_after,reason,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(100),
      supabase.from('showos_inventory_reservations').select('id,item_id,event_id,starts_at,ends_at,quantity,status,notes,created_at').eq('user_id',session.user.id).order('starts_at',{ascending:true}).limit(100),
      supabase.from('showos_events').select('id,title,starts_at').eq('user_id',session.user.id).order('starts_at'),
      supabase.from('showos_inventory_unit_events').select('id,item_id,previous_status,next_status,reason,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(100)
    ]);
    if(itemResult.error)setError('No se pudo cargar el inventario: '+itemResult.error.message);
    else setItems(itemResult.data||[]);
    if(productResult.error)setError(current=>current||'No se pudo cargar el catálogo de equipos: '+productResult.error.message);
    else setProducts(productResult.data||[]);
    if(movementResult.error)setError(current=>current||'No se pudo cargar el libro de movimientos: '+movementResult.error.message);
    else setMovements(movementResult.data||[]);
    if(reservationResult.error)setError(current=>current||'No se pudieron cargar las reservas: '+reservationResult.error.message);
    else setReservations(reservationResult.data||[]);
    if(eventResult.error)setError(current=>current||'No se pudo cargar la agenda de eventos: '+eventResult.error.message);
    else setEvents(eventResult.data||[]);
    if(unitEventResult.error)setError(current=>current||'No se pudo cargar el historial de activos serializados: '+unitEventResult.error.message);
    else setUnitEvents(unitEventResult.data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const filtered=useMemo(()=>items.filter(item=>{
    const term=[item.item_name,item.brand,item.model,item.serial_number,item.asset_tag,item.storage_location].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(statusFilter==='all'||item.status===statusFilter);
  }),[items,search,statusFilter]);

  const startNew=()=>{setForm(EMPTY);setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editItem=item=>{setForm({...item,quantity:String(item.quantity)});setEditing(item.id);setFormOpen(true);setError('');setNotice('');};
  const selectProduct=id=>{
    const product=products.find(item=>item.id===id);
    setForm(current=>({...current,equipment_product_id:id,item_name:product?[product.brand,product.model,product.variant].filter(Boolean).join(' '):current.item_name,brand:product?.brand||current.brand,model:product?.model||current.model}));
  };
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    if(editing){const original=items.find(item=>item.id===editing);if(original?.serial_number&&original.status!==form.status){setError('El estado de un equipo serializado debe cambiarse desde el control de ciclo de vida para dejar trazabilidad.');return;}}
    const built=buildInventoryPayload(form);
    if(built.error){setError(built.error);return;}
    setSaving(true);setError('');setNotice('');
    const result=editing
      ? await supabase.from('showos_inventory_items').update(built.payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_inventory_items').insert({...built.payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error){setError(result.error.code==='23505'?'El número de serie o etiqueta de inventario ya existe en tu almacén.':'No se pudo guardar: '+result.error.message);return;}
    setItems(current=>editing?current.map(item=>item.id===editing?result.data:item).sort((a,b)=>a.item_name.localeCompare(b.item_name)):[...current,result.data].sort((a,b)=>a.item_name.localeCompare(b.item_name)));
    setNotice(editing?'Artículo actualizado.':'Artículo añadido al inventario.');setFormOpen(false);setForm(EMPTY);setEditing(null);
  };
  const setSerialStatus=async(item,nextStatus)=>{
    const allowed=item.status==='available'?['maintenance','retired']:item.status==='maintenance'?['available','retired']:item.status==='reserved'?['available','maintenance','retired']:[];
    if(!allowed.includes(nextStatus))return;
    const reason=window.prompt('Motivo obligatorio del cambio de estado (mínimo 3 caracteres):');
    if(reason===null)return;
    if(reason.trim().length<3){setError('El motivo debe tener al menos 3 caracteres.');return;}
    const {error:rpcError}=await supabase.rpc('showos_inventory_set_unit_status',{p_item_id:item.id,p_next_status:nextStatus,p_reason:reason.trim()});
    if(rpcError){setError('No se pudo cambiar el estado del activo: '+rpcError.message);return;}
    setNotice('Estado actualizado y cambio registrado en el historial del activo.');
    await load();
  };

  const remove=async id=>{
    if(movements.some(move=>move.item_id===id)){setError('Este artículo tiene movimientos históricos. No se puede borrar sin perder trazabilidad; cambia su estado a Retirado.');return;}
    if(!window.confirm('¿Eliminar este artículo del inventario?'))return;
    const {error:deleteError}=await supabase.from('showos_inventory_items').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setItems(current=>current.filter(item=>item.id!==id));setNotice('Artículo eliminado.');}
  };

  const recordMovement=async event=>{
    event.preventDefault();
    if(!movementForm.item_id){setError('Selecciona el artículo para registrar el movimiento.');return;}
    const quantity=Number(movementForm.quantity);
    if(!Number.isInteger(quantity)||quantity===0||Math.abs(quantity)>100000){setError('La cantidad debe ser un entero distinto de cero y no superar 100000.');return;}
    if(movementForm.movement_type!=='adjustment'&&quantity<1){setError('Las entradas y salidas deben tener cantidad positiva.');return;}
    if(movementForm.reason.trim().length<3){setError('Indica el motivo del movimiento (mínimo 3 caracteres).');return;}
    setMovementBusy(true);setError('');setNotice('');
    const {data,error:rpcError}=await supabase.rpc('showos_inventory_record_movement',{
      p_item_id:movementForm.item_id,p_movement_type:movementForm.movement_type,
      p_quantity:quantity,p_reason:movementForm.reason.trim()
    });
    setMovementBusy(false);
    if(rpcError){setError('No se pudo registrar el movimiento: '+rpcError.message);return;}
    setMovementForm(current=>({...current,quantity:'1',reason:''}));
    setNotice('Movimiento registrado. Stock actualizado de forma atómica.');
    await load();
  };

  const createReservation=async event=>{
    event.preventDefault();
    const quantity=Number(reservationForm.quantity);
    const starts=new Date(reservationForm.starts_at),ends=new Date(reservationForm.ends_at);
    if(!reservationForm.item_id){setError('Selecciona el artículo que quieres reservar.');return;}
    if(!Number.isInteger(quantity)||quantity<1||quantity>100000){setError('La cantidad reservada debe ser un entero positivo.');return;}
    if(!reservationForm.starts_at||!reservationForm.ends_at||Number.isNaN(starts.getTime())||Number.isNaN(ends.getTime())||ends<=starts){setError('Indica un intervalo de reserva válido; el fin debe ser posterior al inicio.');return;}
    setReservationBusy(true);setError('');setNotice('');
    const {error:rpcError}=await supabase.rpc('showos_inventory_reserve',{
      p_item_id:reservationForm.item_id,p_event_id:reservationForm.event_id||null,
      p_starts_at:starts.toISOString(),p_ends_at:ends.toISOString(),
      p_quantity:quantity,p_notes:reservationForm.notes.trim()||null
    });
    setReservationBusy(false);
    if(rpcError){setError('No se pudo reservar el material: '+rpcError.message);return;}
    setReservationForm({item_id:'',event_id:'',starts_at:'',ends_at:'',quantity:'1',notes:''});
    setNotice('Reserva creada. El sistema ha comprobado el stock disponible para ese intervalo.');
    await load();
  };

  const fulfillReservation=async id=>{
    if(!window.confirm('¿Confirmar la salida física del material reservado? Se descontará el stock y quedará registrada en el libro de movimientos.'))return;
    const {error:rpcError}=await supabase.rpc('showos_inventory_fulfill_reservation',{p_reservation_id:id});
    if(rpcError){setError('No se pudo entregar el material: '+rpcError.message);return;}
    setNotice('Salida de material confirmada y auditada.');await load();
  };

  const cancelReservation=async id=>{
    if(!window.confirm('¿Cancelar esta reserva? El material volverá a estar disponible para ese intervalo.'))return;
    const {error:rpcError}=await supabase.rpc('showos_inventory_cancel_reservation',{p_reservation_id:id});
    if(rpcError){setError('No se pudo cancelar la reserva: '+rpcError.message);return;}
    setNotice('Reserva cancelada.');await load();
  };
  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;

  const totalUnits=items.reduce((sum,item)=>sum+item.quantity,0);
  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Inventario privado</span></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>REFERENCIAS</small><strong>{items.length}</strong></div>
      <div className="crm-stat"><small>UNIDADES</small><strong>{totalUnits}</strong></div>
      <div className="crm-stat"><small>EN MANTENIMIENTO</small><strong>{items.filter(x=>x.status==='maintenance').reduce((n,x)=>n+x.quantity,0)}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">RECURSOS · CONTROL DE MATERIAL</span><h2>Inventario de equipos</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Añadir material</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar inventario" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar equipo, marca, serie, etiqueta o almacén…"/>
        <select aria-label="Filtrar disponibilidad" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando inventario…</div>:!filtered.length?<div className="crm-empty">No hay material registrado. Añade el primer artículo.</div>:
        <div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>EQUIPO</th><th>ETIQUETA / SERIE</th><th>CANT.</th><th>CONSERVACIÓN</th><th>ESTADO</th><th>UBICACIÓN</th><th>ACCIONES</th></tr></thead>
          <tbody>{filtered.map(item=><tr key={item.id}><td><b>{item.item_name}</b><div className="event-duration">{item.brand||''} {item.model||''}</div></td><td>{item.asset_tag||'—'}<div className="event-duration">{item.serial_number||''}</div></td><td>{item.quantity}</td><td>{label(CONDITIONS,item.item_condition)}</td><td>{item.serial_number?<select aria-label={'Cambiar estado de '+item.item_name} value={item.status} onChange={e=>setSerialStatus(item,e.target.value)}><option value="available">Disponible</option>{item.status==='reserved'&&<option value="reserved">Reservado (estado anterior)</option>}<option value="maintenance">Mantenimiento</option><option value="retired">Retirado</option></select>:<span className="crm-type">{label(STATUSES,item.status)}</span>}</td><td>{item.storage_location||'—'}</td><td><div className="crm-actions"><button onClick={()=>editItem(item)}><Pencil size={13}/> Editar</button><button className="crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div></td></tr>)}</tbody>
        </table></div>}
      <div className="crm-foot">{filtered.length} referencia(s) · {totalUnits} unidades totales. Libro de movimientos y reservas por evento activos; los equipos serializados disponen de ciclo de vida auditado por unidad.</div>
    </div>
    <div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">TRAZABILIDAD · STOCK</span><h2>Registrar movimiento</h2></div></div>
      <form onSubmit={recordMovement}>
        <div className="crm-fields">
          <label>Artículo *<select required value={movementForm.item_id} onChange={e=>setMovementForm({...movementForm,item_id:e.target.value})}><option value="">Selecciona material</option>{items.filter(item=>!item.serial_number&&item.status!=='retired').map(item=><option key={item.id} value={item.id}>{item.item_name} · Stock: {item.quantity}</option>)}</select></label>
          <label>Tipo<select value={movementForm.movement_type} onChange={e=>setMovementForm({...movementForm,movement_type:e.target.value})}><option value="in">Entrada</option><option value="out">Salida</option><option value="adjustment">Ajuste (+/-)</option></select></label>
          <label>Cantidad (ajuste: signo +/-)<input type="number" required min={movementForm.movement_type==='adjustment'?-100000:1} max="100000" step="1" value={movementForm.quantity} onChange={e=>setMovementForm({...movementForm,quantity:e.target.value})}/></label>
          <label className="crm-wide">Motivo obligatorio<textarea required minLength={3} maxLength={500} rows={2} value={movementForm.reason} onChange={e=>setMovementForm({...movementForm,reason:e.target.value})} placeholder="Recepción de material, salida a producción, ajuste de inventario…"/></label>
        </div>
        <div className="crm-form-actions"><button className="primary-btn" disabled={movementBusy||!items.some(item=>!item.serial_number&&item.status!=='retired')}>{movementBusy?'Registrando…':'Registrar movimiento'}</button></div>
      </form>
      <div className="crm-foot">Movimientos recientes (máximo 100)</div>
      {!movements.length?<div className="crm-empty">Todavía no hay movimientos registrados.</div>:<div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>FECHA</th><th>ARTÍCULO</th><th>TIPO</th><th>CAMBIO</th><th>ANTES → DESPUÉS</th><th>MOTIVO</th></tr></thead><tbody>
        {movements.map(move=>{const item=items.find(entry=>entry.id===move.item_id);return <tr key={move.id}><td>{new Date(move.created_at).toLocaleString('es-ES')}</td><td>{item?.item_name||'Artículo eliminado'}</td><td>{move.movement_type==='in'?'Entrada':move.movement_type==='out'?'Salida':'Ajuste'}</td><td>{move.quantity_delta>0?'+':''}{move.quantity_delta}</td><td>{move.quantity_before} → {move.quantity_after}</td><td>{move.reason}</td></tr>;})}
      </tbody></table></div>}
    </div>
    <div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">ACTIVOS INDIVIDUALES · TRAZABILIDAD</span><h2>Historial de equipos serializados</h2></div></div>
      {!unitEvents.length?<div className="crm-empty">Todavía no hay cambios de estado registrados.</div>:<div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>FECHA</th><th>ACTIVO</th><th>CAMBIO</th><th>MOTIVO</th></tr></thead><tbody>
        {unitEvents.map(entry=>{const item=items.find(x=>x.id===entry.item_id);return <tr key={entry.id}><td>{new Date(entry.created_at).toLocaleString('es-ES')}</td><td>{item?.item_name||'Activo'} · {item?.serial_number||''}</td><td>{label(STATUSES,entry.previous_status)} → {label(STATUSES,entry.next_status)}</td><td>{entry.reason}</td></tr>;})}
      </tbody></table></div>}
    </div>
    <div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">PLANIFICACIÓN · DISPONIBILIDAD</span><h2>Reservas de material</h2></div></div>
      <form onSubmit={createReservation}>
        <div className="crm-fields">
          <label>Artículo *<select required value={reservationForm.item_id} onChange={e=>setReservationForm({...reservationForm,item_id:e.target.value})}><option value="">Selecciona material</option>{items.filter(item=>!item.serial_number&&item.status!=='retired'&&item.status!=='maintenance').map(item=><option key={item.id} value={item.id}>{item.item_name} · Stock: {item.quantity}</option>)}</select></label>
          <label>Evento relacionado<select value={reservationForm.event_id} onChange={e=>setReservationForm({...reservationForm,event_id:e.target.value})}><option value="">Sin evento asociado</option>{events.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <label>Inicio *<input type="datetime-local" required value={reservationForm.starts_at} onChange={e=>setReservationForm({...reservationForm,starts_at:e.target.value})}/></label>
          <label>Fin *<input type="datetime-local" required value={reservationForm.ends_at} onChange={e=>setReservationForm({...reservationForm,ends_at:e.target.value})}/></label>
          <label>Cantidad *<input type="number" min="1" max="100000" step="1" required value={reservationForm.quantity} onChange={e=>setReservationForm({...reservationForm,quantity:e.target.value})}/></label>
          <label className="crm-wide">Notas<textarea rows={2} maxLength={1000} value={reservationForm.notes} onChange={e=>setReservationForm({...reservationForm,notes:e.target.value})} placeholder="Uso, destino, responsable…"/></label>
        </div>
        <div className="crm-form-actions"><button className="primary-btn" disabled={reservationBusy||!items.some(item=>!item.serial_number&&item.status!=='retired'&&item.status!=='maintenance')}>{reservationBusy?'Comprobando disponibilidad…':'Reservar material'}</button></div>
      </form>
      <div className="crm-foot">Reservas recientes (máximo 100) · El sistema evita solapamientos por encima del stock disponible.</div>
      {!reservations.length?<div className="crm-empty">Todavía no hay reservas.</div>:<div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>MATERIAL</th><th>EVENTO</th><th>INICIO</th><th>FIN</th><th>CANT.</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead><tbody>
        {reservations.map(res=>{const item=items.find(entry=>entry.id===res.item_id);const eventItem=events.find(entry=>entry.id===res.event_id);const ended=new Date(res.ends_at)<=new Date();return <tr key={res.id}><td>{item?.item_name||'Artículo'}</td><td>{eventItem?.title||'—'}</td><td>{new Date(res.starts_at).toLocaleString('es-ES')}</td><td>{new Date(res.ends_at).toLocaleString('es-ES')}</td><td>{res.quantity}</td><td><span className="crm-type">{res.status==='cancelled'?'Cancelada':res.status==='fulfilled'?'Entregada':ended?'Finalizada por fecha':'Reservada'}</span></td><td>{res.status==='reserved'&&<><button className="crm-delete" onClick={()=>cancelReservation(res.id)}>Cancelar</button>{!ended&&new Date(res.starts_at)<=new Date()&&<button className="crm-cancel" onClick={()=>fulfillReservation(res.id)}>Entregar</button>}</>}</td></tr>;})}
      </tbody></table></div>}
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">FICHA DE MATERIAL</span><h2>{editing?'Editar material':'Nuevo artículo'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}><div className="crm-fields">
        <label>Vincular modelo del catálogo<select value={form.equipment_product_id||''} onChange={e=>selectProduct(e.target.value)}><option value="">Equipo personalizado / sin vincular</option>{products.map(item=><option key={item.id} value={item.id}>{item.brand} · {item.model}{item.variant?' · '+item.variant:''}</option>)}</select></label>
        <label>Nombre del equipo *<input required maxLength={180} value={form.item_name} onChange={e=>setForm({...form,item_name:e.target.value})}/></label>
        <label>Marca<input maxLength={100} value={form.brand||''} onChange={e=>setForm({...form,brand:e.target.value})}/></label>
        <label>Modelo<input maxLength={120} value={form.model||''} onChange={e=>setForm({...form,model:e.target.value})}/></label>
        <label>Etiqueta interna<input maxLength={80} value={form.asset_tag||''} onChange={e=>setForm({...form,asset_tag:e.target.value})}/></label>
        <label>Número de serie<input maxLength={120} value={form.serial_number||''} onChange={e=>setForm({...form,serial_number:e.target.value})}/></label>
        <label>Cantidad<input type="number" min={editing?0:1} max="100000" step="1" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>
        <label>Conservación<select value={form.item_condition} onChange={e=>setForm({...form,item_condition:e.target.value})}>{CONDITIONS.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Disponibilidad<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Ubicación / almacén<input maxLength={160} value={form.storage_location||''} onChange={e=>setForm({...form,storage_location:e.target.value})} placeholder="Almacén, flightcase, vehículo…"/></label>
        <label className="crm-wide">Notas<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Añadir al inventario'}</button></div></form>
    </div>}
  </section>;
}
