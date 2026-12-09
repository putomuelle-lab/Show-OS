import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, MapPin, Search, RefreshCw, Plus, Pencil, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase.js';

const STATUS = [
  ['draft','Borrador'],['confirmed','Confirmado'],['in_progress','En producción'],
  ['completed','Finalizado'],['cancelled','Cancelado']
];
const EMPTY = {title:'',client_name:'',venue:'',starts_at:'',ends_at:'',status:'draft',notes:''};
const statusName = value => STATUS.find(([key])=>key===value)?.[1] || value;
const localInput = value => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime()-offset).toISOString().slice(0,16);
};
const isoValue = value => value ? new Date(value).toISOString() : null;
const dateLabel = value => value ? new Date(value).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'}) : 'Sin fecha';

export function EventsModule() {
  const [session,setSession] = useState(null);
  const [authReady,setAuthReady] = useState(false);
  const [authMode,setAuthMode] = useState('login');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [authBusy,setAuthBusy] = useState(false);
  const [events,setEvents] = useState([]);
  const [loading,setLoading] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [search,setSearch] = useState('');
  const [statusFilter,setStatusFilter] = useState('all');
  const [form,setForm] = useState(EMPTY);
  const [editing,setEditing] = useState(null);
  const [formOpen,setFormOpen] = useState(false);

  useEffect(()=>{
    if (!supabase) {setAuthReady(true);return;}
    let alive=true;
    supabase.auth.getSession().then(({data,error:sessionError})=>{
      if(!alive)return;
      if(sessionError)setError(sessionError.message);
      setSession(data?.session||null);setAuthReady(true);
    });
    const {data:listener}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);setEvents([]);});
    return ()=>{alive=false;listener.subscription.unsubscribe();};
  },[]);

  const load=async()=>{
    if(!session?.user?.id)return;
    setLoading(true);setError('');
    const {data,error:queryError}=await supabase.from('showos_events')
      .select('id,user_id,title,client_name,venue,starts_at,ends_at,status,notes,created_at,updated_at')
      .eq('user_id',session.user.id).order('starts_at',{ascending:true});
    if(queryError)setError('No se pudieron cargar los eventos: '+queryError.message);
    else setEvents(data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const filtered=useMemo(()=>events.filter(item=>{
    const term=[item.title,item.client_name,item.venue,item.notes].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(statusFilter==='all'||item.status===statusFilter);
  }),[events,search,statusFilter]);

  const startNew=()=>{setForm(EMPTY);setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editEvent=item=>{
    setForm({...item,starts_at:localInput(item.starts_at),ends_at:localInput(item.ends_at)});
    setEditing(item.id);setFormOpen(true);setError('');setNotice('');
  };
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    if(!form.title.trim()||!form.starts_at){setError('El título y la fecha de inicio son obligatorios.');return;}
    if(form.ends_at&&new Date(form.ends_at)<new Date(form.starts_at)){setError('La fecha de fin no puede ser anterior al inicio.');return;}
    setSaving(true);setError('');setNotice('');
    const payload={
      title:form.title.trim(),client_name:form.client_name.trim()||null,venue:form.venue.trim()||null,
      starts_at:isoValue(form.starts_at),ends_at:isoValue(form.ends_at),status:form.status,notes:form.notes.trim()||null
    };
    const result=editing
      ? await supabase.from('showos_events').update(payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_events').insert({...payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error){setError('No se pudo guardar el evento: '+result.error.message);return;}
    setEvents(current=>editing?current.map(item=>item.id===editing?result.data:item):[...current,result.data].sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at)));
    setNotice(editing?'Evento actualizado.':'Evento creado.');
    setFormOpen(false);setForm(EMPTY);setEditing(null);
  };
  const remove=async id=>{
    if(!window.confirm('¿Eliminar este evento? Esta acción no se puede deshacer.'))return;
    const {error:deleteError}=await supabase.from('showos_events').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setEvents(current=>current.filter(item=>item.id!==id));setNotice('Evento eliminado.');}
  };
  const authenticate=async event=>{
    event.preventDefault();setAuthBusy(true);setError('');setNotice('');
    const result=authMode==='login'
      ? await supabase.auth.signInWithPassword({email:email.trim(),password})
      : await supabase.auth.signUp({email:email.trim(),password});
    setAuthBusy(false);
    if(result.error)setError(result.error.message);
    else if(authMode==='signup'&&!result.data.session)setNotice('Cuenta creada. Confirma el correo y después inicia sesión.');
    else{setPassword('');setNotice('Sesión iniciada.');}
  };
  const logout=async()=>{const {error:logoutError}=await supabase.auth.signOut();if(logoutError)setError(logoutError.message);setEvents([]);};

  if(!supabase)return <section className="panel placeholder"><h2>Falta configurar Supabase</h2><p>Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el entorno de compilación.</p></section>;
  if(!authReady)return <section className="panel placeholder">Comprobando sesión…</section>;
  if(!session)return <section className="panel crm-auth">
    <div className="eyebrow">AGENDA OPERATIVA · ACCESO SEGURO</div><h2>{authMode==='login'?'Accede a SHOW OS':'Crear cuenta de SHOW OS'}</h2>
    <p>Los eventos quedan aislados por usuario mediante políticas RLS.</p>
    {error&&<div className="crm-alert error">{error}</div>}{notice&&<div className="crm-alert success">{notice}</div>}
    <form className="crm-auth-form" onSubmit={authenticate}>
      <label>Correo electrónico<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <label>Contraseña<input type="password" required minLength="8" autoComplete={authMode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)}/></label>
      <button className="primary-btn" disabled={authBusy}>{authBusy?'Procesando…':authMode==='login'?'Iniciar sesión':'Crear cuenta'}</button>
    </form>
    <button className="text-btn crm-auth-switch" onClick={()=>{setAuthMode(authMode==='login'?'signup':'login');setError('');setNotice('');}}>{authMode==='login'?'Crear cuenta':'Ya tengo cuenta · Iniciar sesión'}</button>
  </section>;

  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><button onClick={logout}>Cerrar sesión</button></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>TOTAL EVENTOS</small><strong>{events.length}</strong></div>
      <div className="crm-stat"><small>CONFIRMADOS</small><strong>{events.filter(item=>item.status==='confirmed').length}</strong></div>
      <div className="crm-stat"><small>EN PRODUCCIÓN</small><strong>{events.filter(item=>item.status==='in_progress').length}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">OPERACIONES · PLANIFICACIÓN</span><h2>Agenda de eventos</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Nuevo evento</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar eventos" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por evento, cliente o recinto…"/>
        <select aria-label="Filtrar estado" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUS.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando agenda…</div>:!filtered.length?<div className="crm-empty">No hay eventos que coincidan. Crea el primer evento con «Nuevo evento».</div>:
        <div className="events-grid">{filtered.map(item=><article className="event-card" key={item.id}>
          <div className="event-card-top"><span className={'pill '+(item.status==='confirmed'?'green':item.status==='cancelled'?'orange':'blue')}>{statusName(item.status)}</span><span className="event-card-date"><CalendarDays size={14}/>{dateLabel(item.starts_at)}</span></div>
          <h3>{item.title}</h3><p className="event-client">{item.client_name||'Cliente sin asignar'}</p>
          {item.venue&&<p className="event-venue"><MapPin size={14}/>{item.venue}</p>}
          {item.ends_at&&<p className="event-duration">Fin: {dateLabel(item.ends_at)}</p>}
          {item.notes&&<p className="event-notes">{item.notes}</p>}
          <div className="event-card-actions"><button className="crm-cancel" onClick={()=>editEvent(item)}><Pencil size={13}/> Editar</button><button className="crm-cancel crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div>
        </article>)}</div>}
      <div className="crm-foot">{filtered.length} evento(s) · Datos sincronizados con Supabase</div>
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">FICHA DE PRODUCCIÓN</span><h2>{editing?'Editar evento':'Nuevo evento'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}>
        <div className="crm-fields">
          <label>Nombre del evento *<input required maxLength={160} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Festival, congreso, concierto…"/></label>
          <label>Cliente / promotor<input maxLength={160} value={form.client_name||''} onChange={e=>setForm({...form,client_name:e.target.value})}/></label>
          <label>Recinto / ubicación<input maxLength={200} value={form.venue||''} onChange={e=>setForm({...form,venue:e.target.value})}/></label>
          <label>Estado<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUS.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          <label>Inicio *<input type="datetime-local" required value={form.starts_at} onChange={e=>setForm({...form,starts_at:e.target.value})}/></label>
          <label>Fin<input type="datetime-local" value={form.ends_at||''} onChange={e=>setForm({...form,ends_at:e.target.value})}/></label>
          <label className="crm-wide">Notas de producción<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Horarios, necesidades técnicas, observaciones…"/></label>
        </div>
        <div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Crear evento'}</button></div>
      </form>
    </div>}
  </section>;
}
