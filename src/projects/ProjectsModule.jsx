import React,{useEffect,useMemo,useState} from 'react';
import {BriefcaseBusiness,Search,RefreshCw,Plus,Pencil,Trash2,X,CalendarDays,Building2} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildProjectPayload} from './project-utils.js';

const STATUSES=[['planning','Planificación'],['active','Activo'],['on_hold','En pausa'],['completed','Completado'],['cancelled','Cancelado']];
const PRIORITIES=[['low','Baja'],['normal','Normal'],['high','Alta'],['critical','Crítica']];
const EMPTY={name:'',project_code:'',company_id:'',event_id:'',status:'planning',priority:'normal',starts_at:'',due_at:'',budget_estimate:'',notes:''};
const statusLabel=value=>STATUSES.find(([key])=>key===value)?.[1]||value;
const priorityLabel=value=>PRIORITIES.find(([key])=>key===value)?.[1]||value;
const dateLabel=value=>value?new Date(value+'T00:00:00').toLocaleDateString('es-ES'):'Sin fecha';

export function ProjectsModule({session}){
  const [projects,setProjects]=useState([]);
  const [companies,setCompanies]=useState([]);
  const [events,setEvents]=useState([]);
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
    const [projectResult,companyResult,eventResult]=await Promise.all([
      supabase.from('showos_projects').select('id,user_id,name,project_code,company_id,event_id,status,priority,starts_at,due_at,budget_estimate,notes,created_at,updated_at').eq('user_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('showos_companies').select('id,name').eq('user_id',session.user.id).order('name'),
      supabase.from('showos_events').select('id,title,starts_at').eq('user_id',session.user.id).order('starts_at')
    ]);
    if(projectResult.error)setError('No se pudieron cargar los proyectos: '+projectResult.error.message);
    else setProjects(projectResult.data||[]);
    if(companyResult.error||eventResult.error)setError(current=>current||'No se pudieron cargar las listas auxiliares. Comprueba las migraciones de Empresas y Eventos.');
    setCompanies(companyResult.data||[]);setEvents(eventResult.data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const filtered=useMemo(()=>projects.filter(item=>{
    const term=[item.name,item.project_code,item.notes].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(statusFilter==='all'||item.status===statusFilter);
  }),[projects,search,statusFilter]);

  const startNew=()=>{setForm(EMPTY);setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editProject=item=>{setForm({...item,budget_estimate:item.budget_estimate??''});setEditing(item.id);setFormOpen(true);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    const built=buildProjectPayload(form);
    if(built.error){setError(built.error);return;}
    setSaving(true);setError('');setNotice('');
    const result=editing
      ? await supabase.from('showos_projects').update(built.payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_projects').insert({...built.payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error){setError(result.error.code==='23505'?'Ese código de proyecto ya está en uso.':'No se pudo guardar: '+result.error.message);return;}
    setProjects(current=>editing?current.map(item=>item.id===editing?result.data:item):[result.data,...current]);
    setNotice(editing?'Proyecto actualizado.':'Proyecto creado.');setFormOpen(false);setForm(EMPTY);setEditing(null);
  };
  const remove=async id=>{
    if(!window.confirm('¿Eliminar este proyecto?'))return;
    const {error:deleteError}=await supabase.from('showos_projects').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setProjects(current=>current.filter(item=>item.id!==id));setNotice('Proyecto eliminado.');}
  };
  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;

  const companyName=id=>companies.find(item=>item.id===id)?.name||'Empresa sin asignar';
  const eventName=id=>events.find(item=>item.id===id)?.title||'Evento sin asignar';
  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Gestión de proyectos</span></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>PROYECTOS</small><strong>{projects.length}</strong></div>
      <div className="crm-stat"><small>ACTIVOS</small><strong>{projects.filter(x=>x.status==='active').length}</strong></div>
      <div className="crm-stat"><small>EN PAUSA</small><strong>{projects.filter(x=>x.status==='on_hold').length}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">OPERACIONES · PRODUCCIÓN</span><h2>Seguimiento de proyectos</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Nuevo proyecto</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar proyectos" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar nombre, código o notas…"/>
        <select aria-label="Filtrar estado" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUSES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando proyectos…</div>:!filtered.length?<div className="crm-empty">No hay proyectos que coincidan. Crea el primero con «Nuevo proyecto».</div>:
        <div className="events-grid">{filtered.map(item=><article className="event-card" key={item.id}>
          <div className="event-card-top"><span className="pill blue">{statusLabel(item.status)}</span><span className="crm-type">{priorityLabel(item.priority)}</span></div>
          <h3>{item.name}</h3>{item.project_code&&<p className="event-duration">Código: {item.project_code}</p>}
          <p className="event-client"><Building2 size={13}/> {companyName(item.company_id)}</p><p className="event-client"><CalendarDays size={13}/> {eventName(item.event_id)}</p>
          <p className="event-duration">Inicio: {dateLabel(item.starts_at)} · Objetivo: {dateLabel(item.due_at)}</p>
          {item.budget_estimate!=null&&<p className="event-duration">Presupuesto estimado: {Number(item.budget_estimate).toLocaleString('es-ES',{style:'currency',currency:'EUR'})}</p>}
          {item.notes&&<p className="event-notes">{item.notes}</p>}
          <div className="event-card-actions"><button className="crm-cancel" onClick={()=>editProject(item)}><Pencil size={13}/> Editar</button><button className="crm-cancel crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div>
        </article>)}</div>}
      <div className="crm-foot">{filtered.length} proyecto(s) · Datos sincronizados con Supabase</div>
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">FICHA DE PROYECTO</span><h2>{editing?'Editar proyecto':'Nuevo proyecto'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}><div className="crm-fields">
        <label>Nombre del proyecto *<input required maxLength={180} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
        <label>Código<input maxLength={60} value={form.project_code||''} onChange={e=>setForm({...form,project_code:e.target.value})}/></label>
        <label>Empresa / cliente<select value={form.company_id||''} onChange={e=>setForm({...form,company_id:e.target.value})}><option value="">Sin asignar</option>{companies.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Evento relacionado<select value={form.event_id||''} onChange={e=>setForm({...form,event_id:e.target.value})}><option value="">Sin asignar</option>{events.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label>Estado<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>Prioridad<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{PRIORITIES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>Inicio<input type="date" value={form.starts_at||''} onChange={e=>setForm({...form,starts_at:e.target.value})}/></label>
        <label>Fecha objetivo<input type="date" value={form.due_at||''} onChange={e=>setForm({...form,due_at:e.target.value})}/></label>
        <label>Presupuesto estimado (€)<input type="number" min="0" max="9999999999.99" step="0.01" value={form.budget_estimate} onChange={e=>setForm({...form,budget_estimate:e.target.value})}/></label>
        <label className="crm-wide">Notas<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Crear proyecto'}</button></div></form>
    </div>}
  </section>;
}
