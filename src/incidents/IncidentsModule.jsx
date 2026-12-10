import React,{useEffect,useMemo,useState} from 'react';
import {AlertTriangle,Search,RefreshCw,Plus,Pencil,Trash2,X,CalendarDays,UserRound,Package,BriefcaseBusiness} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildIncidentPayload} from './incident-utils.js';

const CATEGORIES=[['technical','Técnica'],['safety','Seguridad'],['logistics','Logística'],['production','Producción'],['other','Otra']];
const SEVERITIES=[['low','Baja'],['medium','Media'],['high','Alta'],['critical','Crítica']];
const STATUSES=[['open','Abierta'],['in_progress','En curso'],['resolved','Resuelta'],['closed','Cerrada']];
const EMPTY={title:'',description:'',category:'production',severity:'medium',status:'open',event_id:'',project_id:'',inventory_item_id:'',assigned_staff_id:''};
const label=(list,value)=>list.find(([key])=>key===value)?.[1]||value;

export function IncidentsModule({session}){
  const [items,setItems]=useState([]);
  const [events,setEvents]=useState([]);
  const [projects,setProjects]=useState([]);
  const [inventory,setInventory]=useState([]);
  const [staff,setStaff]=useState([]);
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [statusFilter,setStatusFilter]=useState('all');
  const [severityFilter,setSeverityFilter]=useState('all');
  const [form,setForm]=useState(EMPTY);
  const [editing,setEditing]=useState(null);
  const [formOpen,setFormOpen]=useState(false);

  const load=async()=>{
    if(!session?.user?.id)return;
    setLoading(true);setError('');
    const [incidentResult,eventResult,projectResult,inventoryResult,staffResult]=await Promise.all([
      supabase.from('showos_incidents').select('id,user_id,event_id,project_id,inventory_item_id,assigned_staff_id,title,description,category,severity,status,reported_at,resolved_at,created_at,updated_at').eq('user_id',session.user.id).order('reported_at',{ascending:false}),
      supabase.from('showos_events').select('id,title').eq('user_id',session.user.id).order('title'),
      supabase.from('showos_projects').select('id,name').eq('user_id',session.user.id).order('name'),
      supabase.from('showos_inventory_items').select('id,item_name,asset_tag').eq('user_id',session.user.id).order('item_name'),
      supabase.from('showos_staff').select('id,full_name,professional_role').eq('user_id',session.user.id).order('full_name')
    ]);
    if(incidentResult.error)setError('No se pudieron cargar las incidencias: '+incidentResult.error.message);
    else setItems(incidentResult.data||[]);
    if(eventResult.error||projectResult.error||inventoryResult.error||staffResult.error)setError(current=>current||'Faltan migraciones de módulos relacionados. Aplica Eventos, Proyectos, Inventario y Personal.');
    setEvents(eventResult.data||[]);setProjects(projectResult.data||[]);setInventory(inventoryResult.data||[]);setStaff(staffResult.data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const filtered=useMemo(()=>items.filter(item=>{
    const term=[item.title,item.description].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(statusFilter==='all'||item.status===statusFilter)&&(severityFilter==='all'||item.severity===severityFilter);
  }),[items,search,statusFilter,severityFilter]);

  const startNew=()=>{setForm(EMPTY);setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editItem=item=>{setForm({...item});setEditing(item.id);setFormOpen(true);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    const built=buildIncidentPayload(form);
    if(built.error){setError(built.error);return;}
    setSaving(true);setError('');setNotice('');
    const result=editing
      ? await supabase.from('showos_incidents').update(built.payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_incidents').insert({...built.payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error){setError('No se pudo guardar: '+result.error.message);return;}
    setItems(current=>editing?current.map(item=>item.id===editing?result.data:item):[result.data,...current]);
    setNotice(editing?'Incidencia actualizada.':'Incidencia registrada.');setFormOpen(false);setForm(EMPTY);setEditing(null);
  };
  const remove=async id=>{
    if(!window.confirm('¿Eliminar esta incidencia?'))return;
    const {error:deleteError}=await supabase.from('showos_incidents').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setItems(current=>current.filter(item=>item.id!==id));setNotice('Incidencia eliminada.');}
  };
  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;

  const nameOf=(list,id,key)=>list.find(item=>item.id===id)?.[key]||'Sin asignar';
  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Registro privado de incidencias</span></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>INCIDENCIAS</small><strong>{items.length}</strong></div>
      <div className="crm-stat"><small>ABIERTAS</small><strong>{items.filter(x=>x.status==='open').length}</strong></div>
      <div className="crm-stat"><small>CRÍTICAS / ALTAS</small><strong>{items.filter(x=>['critical','high'].includes(x.severity)&&!['resolved','closed'].includes(x.status)).length}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">CONTROL · SEGURIDAD Y PRODUCCIÓN</span><h2>Incidencias operativas</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Registrar incidencia</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar incidencias" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por título o descripción…"/>
        <select aria-label="Filtrar estado" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
        <select aria-label="Filtrar severidad" value={severityFilter} onChange={e=>setSeverityFilter(e.target.value)}><option value="all">Todas las severidades</option>{SEVERITIES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando incidencias…</div>:!filtered.length?<div className="crm-empty">No hay incidencias que coincidan. Registra la primera cuando sea necesario.</div>:
        <div className="events-grid">{filtered.map(item=><article className="event-card" key={item.id}>
          <div className="event-card-top"><span className={'pill '+(['critical','high'].includes(item.severity)?'orange':item.severity==='medium'?'blue':'green')}>{label(SEVERITIES,item.severity)}</span><span className="crm-type">{label(STATUSES,item.status)}</span></div>
          <h3><AlertTriangle size={15}/> {item.title}</h3><p className="event-duration">{label(CATEGORIES,item.category)} · {new Date(item.reported_at).toLocaleString('es-ES')}</p>
          {item.description&&<p className="event-notes">{item.description}</p>}
          <div className="incident-links">
            {item.event_id&&<span><CalendarDays size={12}/>{nameOf(events,item.event_id,'title')}</span>}
            {item.project_id&&<span><BriefcaseBusiness size={12}/>{nameOf(projects,item.project_id,'name')}</span>}
            {item.inventory_item_id&&<span><Package size={12}/>{nameOf(inventory,item.inventory_item_id,'item_name')}</span>}
            {item.assigned_staff_id&&<span><UserRound size={12}/>{nameOf(staff,item.assigned_staff_id,'full_name')}</span>}
          </div>
          {item.resolved_at&&<p className="event-duration">Resuelta: {new Date(item.resolved_at).toLocaleString('es-ES')}</p>}
          <div className="event-card-actions"><button className="crm-cancel" onClick={()=>editItem(item)}><Pencil size={13}/> Editar</button><button className="crm-cancel crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div>
        </article>)}</div>}
      <div className="crm-foot">{filtered.length} incidencia(s) · Datos privados y aislados por usuario</div>
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">PARTE DE INCIDENCIA</span><h2>{editing?'Editar incidencia':'Nueva incidencia'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}><div className="crm-fields">
        <label>Título *<input required maxLength={180} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
        <label>Categoría<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{CATEGORIES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Severidad<select value={form.severity} onChange={e=>setForm({...form,severity:e.target.value})}>{SEVERITIES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Estado<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Evento<select value={form.event_id||''} onChange={e=>setForm({...form,event_id:e.target.value})}><option value="">Sin asignar</option>{events.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
        <label>Proyecto<select value={form.project_id||''} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">Sin asignar</option>{projects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Equipo afectado<select value={form.inventory_item_id||''} onChange={e=>setForm({...form,inventory_item_id:e.target.value})}><option value="">Sin asignar</option>{inventory.map(x=><option key={x.id} value={x.id}>{x.item_name}{x.asset_tag?' · '+x.asset_tag:''}</option>)}</select></label>
        <label>Responsable<select value={form.assigned_staff_id||''} onChange={e=>setForm({...form,assigned_staff_id:e.target.value})}><option value="">Sin asignar</option>{staff.map(x=><option key={x.id} value={x.id}>{x.full_name} · {x.professional_role}</option>)}</select></label>
        <label className="crm-wide">Descripción / acciones<textarea rows={4} maxLength={5000} value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Registrar incidencia'}</button></div></form>
    </div>}
  </section>;
}
