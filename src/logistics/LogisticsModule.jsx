import React,{useEffect,useMemo,useState} from 'react';
import {Truck,Search,RefreshCw,Plus,Pencil,Trash2,X,MapPin,CalendarDays} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildLogisticsPayload} from './logistics-utils.js';

const STATUSES=[['planned','Planificado'],['prepared','Preparado'],['in_transit','En tránsito'],['delivered','Entregado'],['returned','Retornado'],['cancelled','Cancelado']];
const EMPTY={title:'',origin:'',destination:'',event_id:'',project_id:'',departure_at:'',arrival_at:'',return_at:'',carrier:'',vehicle:'',reference_code:'',status:'planned',notes:''};
const label=value=>STATUSES.find(([key])=>key===value)?.[1]||value;
const localInput=value=>{if(!value)return '';const d=new Date(value);if(Number.isNaN(d.getTime()))return '';return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const dateLabel=value=>value?new Date(value).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'}):'Sin programar';

export function LogisticsModule({session}){
  const [items,setItems]=useState([]);
  const [events,setEvents]=useState([]);
  const [projects,setProjects]=useState([]);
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
    const [logisticsResult,eventResult,projectResult]=await Promise.all([
      supabase.from('showos_logistics').select('id,user_id,event_id,project_id,title,origin,destination,departure_at,arrival_at,return_at,carrier,vehicle,reference_code,status,notes,created_at,updated_at').eq('user_id',session.user.id).order('departure_at',{ascending:true}),
      supabase.from('showos_events').select('id,title').eq('user_id',session.user.id).order('title'),
      supabase.from('showos_projects').select('id,name').eq('user_id',session.user.id).order('name')
    ]);
    if(logisticsResult.error)setError('No se pudo cargar logística: '+logisticsResult.error.message);
    else setItems(logisticsResult.data||[]);
    if(eventResult.error||projectResult.error)setError(current=>current||'Faltan migraciones de Eventos o Proyectos.');
    setEvents(eventResult.data||[]);setProjects(projectResult.data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const filtered=useMemo(()=>items.filter(item=>{
    const term=[item.title,item.origin,item.destination,item.carrier,item.vehicle,item.reference_code].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(statusFilter==='all'||item.status===statusFilter);
  }),[items,search,statusFilter]);

  const startNew=()=>{setForm(EMPTY);setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editItem=item=>{setForm({...item,departure_at:localInput(item.departure_at),arrival_at:localInput(item.arrival_at),return_at:localInput(item.return_at)});setEditing(item.id);setFormOpen(true);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    const built=buildLogisticsPayload(form);
    if(built.error){setError(built.error);return;}
    setSaving(true);setError('');setNotice('');
    const result=editing
      ? await supabase.from('showos_logistics').update(built.payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_logistics').insert({...built.payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error)setError('No se pudo guardar: '+result.error.message);
    else{setItems(current=>editing?current.map(item=>item.id===editing?result.data:item):[...current,result.data]);setNotice(editing?'Movimiento actualizado.':'Movimiento logístico creado.');setFormOpen(false);setForm(EMPTY);setEditing(null);}
  };
  const remove=async id=>{
    if(!window.confirm('¿Eliminar este movimiento logístico?'))return;
    const {error:deleteError}=await supabase.from('showos_logistics').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setItems(current=>current.filter(item=>item.id!==id));setNotice('Movimiento eliminado.');}
  };
  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;
  const eventName=id=>events.find(x=>x.id===id)?.title||'Evento sin asignar';
  const projectName=id=>projects.find(x=>x.id===id)?.name||'Proyecto sin asignar';
  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Planificación de transporte</span></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>MOVIMIENTOS</small><strong>{items.length}</strong></div>
      <div className="crm-stat"><small>EN TRÁNSITO</small><strong>{items.filter(x=>x.status==='in_transit').length}</strong></div>
      <div className="crm-stat"><small>PENDIENTES</small><strong>{items.filter(x=>['planned','prepared'].includes(x.status)).length}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">RECURSOS · TRANSPORTE</span><h2>Logística y movimientos</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Nuevo movimiento</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar logística" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar origen, destino, transporte o referencia…"/>
        <select aria-label="Filtrar estado logístico" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando movimientos…</div>:!filtered.length?<div className="crm-empty">No hay movimientos logísticos. Crea el primero.</div>:
        <div className="events-grid">{filtered.map(item=><article className="event-card" key={item.id}>
          <div className="event-card-top"><span className={'pill '+(item.status==='in_transit'?'blue':item.status==='cancelled'?'orange':item.status==='delivered'||item.status==='returned'?'green':'orange')}>{label(item.status)}</span><span className="event-card-date"><CalendarDays size={13}/>{dateLabel(item.departure_at)}</span></div>
          <h3>{item.title}</h3><p className="event-venue"><MapPin size={13}/>{item.origin} → {item.destination}</p>
          <p className="event-duration">{eventName(item.event_id)} · {projectName(item.project_id)}</p>
          {(item.carrier||item.vehicle)&&<p className="event-duration">{[item.carrier,item.vehicle].filter(Boolean).join(' · ')}</p>}
          {item.reference_code&&<p className="event-duration">Ref.: {item.reference_code}</p>}
          {item.arrival_at&&<p className="event-duration">Llegada: {dateLabel(item.arrival_at)}</p>}
          {item.notes&&<p className="event-notes">{item.notes}</p>}
          <div className="event-card-actions"><button className="crm-cancel" onClick={()=>editItem(item)}><Pencil size={13}/> Editar</button><button className="crm-cancel crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div>
        </article>)}</div>}
      <div className="crm-foot">{filtered.length} movimiento(s) · Datos privados de transporte y operación</div>
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">ORDEN LOGÍSTICA</span><h2>{editing?'Editar movimiento':'Nuevo movimiento'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}><div className="crm-fields">
        <label>Descripción *<input required maxLength={180} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Transporte de pantallas LED…"/></label>
        <label>Estado<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Origen *<input required maxLength={240} value={form.origin} onChange={e=>setForm({...form,origin:e.target.value})}/></label>
        <label>Destino *<input required maxLength={240} value={form.destination} onChange={e=>setForm({...form,destination:e.target.value})}/></label>
        <label>Evento relacionado<select value={form.event_id||''} onChange={e=>setForm({...form,event_id:e.target.value})}><option value="">Sin asignar</option>{events.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
        <label>Proyecto relacionado<select value={form.project_id||''} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">Sin asignar</option>{projects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Salida<input type="datetime-local" value={form.departure_at||''} onChange={e=>setForm({...form,departure_at:e.target.value})}/></label>
        <label>Llegada prevista<input type="datetime-local" value={form.arrival_at||''} onChange={e=>setForm({...form,arrival_at:e.target.value})}/></label>
        <label>Retorno previsto<input type="datetime-local" value={form.return_at||''} onChange={e=>setForm({...form,return_at:e.target.value})}/></label>
        <label>Transportista<input maxLength={160} value={form.carrier||''} onChange={e=>setForm({...form,carrier:e.target.value})}/></label>
        <label>Vehículo<input maxLength={120} value={form.vehicle||''} onChange={e=>setForm({...form,vehicle:e.target.value})}/></label>
        <label>Referencia<input maxLength={80} value={form.reference_code||''} onChange={e=>setForm({...form,reference_code:e.target.value})}/></label>
        <label className="crm-wide">Notas<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Crear movimiento'}</button></div></form>
    </div>}
  </section>;
}
