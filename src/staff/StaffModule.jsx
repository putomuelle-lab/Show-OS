import React,{useEffect,useMemo,useState} from 'react';
import {Search,RefreshCw,Plus,Pencil,Trash2,X,Mail,Phone,UserRound} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildStaffPayload} from './staff-utils.js';

const STATUSES=[['available','Disponible'],['assigned','Asignado'],['unavailable','No disponible']];
const EMPTY={full_name:'',professional_role:'',email:'',phone:'',status:'available',skills:'',certifications:'',notes:''};
const statusLabel=value=>STATUSES.find(([key])=>key===value)?.[1]||value;
const listText=value=>(value||[]).join(', ');

export function StaffModule({session}){
  const [staff,setStaff]=useState([]);
  const [events,setEvents]=useState([]);
  const [assignments,setAssignments]=useState([]);
  const [assignmentForm,setAssignmentForm]=useState({staff_id:'',event_id:'',starts_at:'',ends_at:'',assigned_role:'',notes:''});
  const [assignmentBusy,setAssignmentBusy]=useState(false);
  const [weekOffset,setWeekOffset]=useState(0);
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
    const [staffResult,eventResult,assignmentResult]=await Promise.all([
      supabase.from('showos_staff').select('id,user_id,full_name,professional_role,email,phone,status,skills,certifications,notes,created_at,updated_at').eq('user_id',session.user.id).order('full_name'),
      supabase.from('showos_events').select('id,title,starts_at').eq('user_id',session.user.id).order('starts_at'),
      supabase.from('showos_staff_assignments').select('id,staff_id,event_id,starts_at,ends_at,assigned_role,status,notes,created_at').eq('user_id',session.user.id).order('starts_at',{ascending:true}).limit(150)
    ]);
    if(staffResult.error)setError('No se pudo cargar el personal: '+staffResult.error.message);else setStaff(staffResult.data||[]);
    if(eventResult.error)setError(current=>current||'No se pudo cargar la agenda de eventos: '+eventResult.error.message);else setEvents(eventResult.data||[]);
    if(assignmentResult.error)setError(current=>current||'No se pudieron cargar las asignaciones: '+assignmentResult.error.message);else setAssignments(assignmentResult.data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const weekDays=useMemo(()=>{
    const monday=new Date();
    monday.setHours(0,0,0,0);
    monday.setDate(monday.getDate()-((monday.getDay()+6)%7)+(weekOffset*7));
    return Array.from({length:7},(_,index)=>{
      const date=new Date(monday);date.setDate(monday.getDate()+index);
      const next=new Date(date);next.setDate(date.getDate()+1);
      const items=assignments.filter(item=>item.status==='assigned'&&new Date(item.starts_at)<next&&new Date(item.ends_at)>date)
        .sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
      return {date,items};
    });
  },[assignments,weekOffset]);
  const weekLabel=weekDays.length?weekDays[0].date.toLocaleDateString('es-ES',{day:'2-digit',month:'short'})+' — '+weekDays[6].date.toLocaleDateString('es-ES',{day:'2-digit',month:'short',year:'numeric'}):'';
  const timeLabel=value=>new Date(value).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});

  const filtered=useMemo(()=>staff.filter(item=>{
    const term=[item.full_name,item.professional_role,item.email,item.phone,...(item.skills||[]),...(item.certifications||[])].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(statusFilter==='all'||item.status===statusFilter);
  }),[staff,search,statusFilter]);

  const startNew=()=>{setForm(EMPTY);setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editMember=item=>{setForm({...item,skills:listText(item.skills),certifications:listText(item.certifications)});setEditing(item.id);setFormOpen(true);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    const built=buildStaffPayload(form);
    if(built.error){setError(built.error);return;}
    setSaving(true);setError('');setNotice('');
    const result=editing
      ? await supabase.from('showos_staff').update(built.payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_staff').insert({...built.payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error){setError('No se pudo guardar: '+result.error.message);return;}
    setStaff(current=>editing?current.map(item=>item.id===editing?result.data:item).sort((a,b)=>a.full_name.localeCompare(b.full_name)):[...current,result.data].sort((a,b)=>a.full_name.localeCompare(b.full_name)));
    setNotice(editing?'Ficha actualizada.':'Profesional añadido.');setFormOpen(false);setForm(EMPTY);setEditing(null);
  };
  const remove=async id=>{
    if(assignments.some(item=>item.staff_id===id)){setError('Este profesional tiene asignaciones históricas. No se puede borrar sin perder trazabilidad; cambia su estado a No disponible.');return;}
    if(!window.confirm('¿Eliminar este profesional del directorio?'))return;
    const {error:deleteError}=await supabase.from('showos_staff').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setStaff(current=>current.filter(item=>item.id!==id));setNotice('Profesional eliminado.');}
  };

  const createAssignment=async event=>{
    event.preventDefault();
    const starts=new Date(assignmentForm.starts_at),ends=new Date(assignmentForm.ends_at);
    if(!assignmentForm.staff_id||!assignmentForm.event_id){setError('Selecciona profesional y evento para crear la asignación.');return;}
    if(!assignmentForm.starts_at||!assignmentForm.ends_at||Number.isNaN(starts.getTime())||Number.isNaN(ends.getTime())||ends<=starts){setError('El horario de asignación no es válido.');return;}
    if(assignmentForm.assigned_role.trim().length<2){setError('Indica la función que desempeñará el profesional.');return;}
    setAssignmentBusy(true);setError('');setNotice('');
    const {error:rpcError}=await supabase.rpc('showos_staff_assign',{
      p_staff_id:assignmentForm.staff_id,p_event_id:assignmentForm.event_id,
      p_starts_at:starts.toISOString(),p_ends_at:ends.toISOString(),
      p_assigned_role:assignmentForm.assigned_role.trim(),p_notes:assignmentForm.notes.trim()||null
    });
    setAssignmentBusy(false);
    if(rpcError){setError('No se pudo asignar: '+rpcError.message);return;}
    setAssignmentForm({staff_id:'',event_id:'',starts_at:'',ends_at:'',assigned_role:'',notes:''});
    setNotice('Asignación creada. Se ha comprobado que el profesional no tenga otro turno solapado.');
    await load();
  };

  const cancelAssignment=async id=>{
    if(!window.confirm('¿Cancelar esta asignación?'))return;
    const {error:rpcError}=await supabase.rpc('showos_staff_cancel_assignment',{p_assignment_id:id});
    if(rpcError){setError('No se pudo cancelar la asignación: '+rpcError.message);return;}
    setNotice('Asignación cancelada.');await load();
  };
  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;

  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Directorio privado de personal</span></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>PROFESIONALES</small><strong>{staff.length}</strong></div>
      <div className="crm-stat"><small>DISPONIBLES</small><strong>{staff.filter(x=>x.status==='available').length}</strong></div>
      <div className="crm-stat"><small>ASIGNADOS</small><strong>{staff.filter(x=>x.status==='assigned').length}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">OPERACIONES · EQUIPO HUMANO</span><h2>Directorio de profesionales</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Añadir profesional</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar personal" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar nombre, especialidad o habilidad…"/>
        <select aria-label="Filtrar disponibilidad" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUSES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando personal…</div>:!filtered.length?<div className="crm-empty">No hay profesionales que coincidan. Añade el primero.</div>:
        <div className="events-grid">{filtered.map(item=><article className="event-card" key={item.id}>
          <div className="event-card-top"><span className={'pill '+(item.status==='available'?'green':item.status==='unavailable'?'orange':'blue')}>{statusLabel(item.status)}</span><span className="crm-type">{item.professional_role}</span></div>
          <h3><UserRound size={16}/> {item.full_name}</h3>
          {item.email&&<p className="event-client"><Mail size={13}/> {item.email}</p>}{item.phone&&<p className="event-client"><Phone size={13}/> {item.phone}</p>}
          {item.skills?.length>0&&<p className="event-notes"><b>Especialidades:</b> {listText(item.skills)}</p>}
          {item.certifications?.length>0&&<p className="event-notes"><b>Acreditaciones:</b> {listText(item.certifications)}</p>}
          {item.notes&&<p className="event-notes">{item.notes}</p>}
          <div className="event-card-actions"><button className="crm-cancel" onClick={()=>editMember(item)}><Pencil size={13}/> Editar</button><button className="crm-cancel crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div>
        </article>)}</div>}
      <div className="crm-foot">{filtered.length} profesional(es) · Datos privados de tu espacio SHOW OS</div>
    </div>
    <div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">PLANIFICACIÓN · CUADRANTES</span><h2>Asignar personal a eventos</h2></div></div>
      <form onSubmit={createAssignment}><div className="crm-fields">
        <label>Profesional *<select required value={assignmentForm.staff_id} onChange={e=>setAssignmentForm({...assignmentForm,staff_id:e.target.value})}><option value="">Selecciona profesional</option>{staff.filter(item=>item.status!=='unavailable').map(item=><option key={item.id} value={item.id}>{item.full_name} · {item.professional_role}</option>)}</select></label>
        <label>Evento *<select required value={assignmentForm.event_id} onChange={e=>setAssignmentForm({...assignmentForm,event_id:e.target.value})}><option value="">Selecciona evento</option>{events.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label>Inicio *<input type="datetime-local" required value={assignmentForm.starts_at} onChange={e=>setAssignmentForm({...assignmentForm,starts_at:e.target.value})}/></label>
        <label>Fin *<input type="datetime-local" required value={assignmentForm.ends_at} onChange={e=>setAssignmentForm({...assignmentForm,ends_at:e.target.value})}/></label>
        <label>Función / puesto *<input required maxLength={100} value={assignmentForm.assigned_role} onChange={e=>setAssignmentForm({...assignmentForm,assigned_role:e.target.value})} placeholder="Operador LED, cámara, media server…"/></label>
        <label className="crm-wide">Notas<textarea rows={2} maxLength={1000} value={assignmentForm.notes} onChange={e=>setAssignmentForm({...assignmentForm,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button className="primary-btn" disabled={assignmentBusy||!staff.some(item=>item.status!=='unavailable')||!events.length}>{assignmentBusy?'Comprobando disponibilidad…':'Crear asignación'}</button></div></form>
      <div className="crm-foot">Turnos recientes (máximo 150) · Un profesional no puede tener dos asignaciones activas solapadas.</div>
      <div className="staff-week-heading">
        <div><span className="eyebrow">CUADRANTE SEMANAL</span><h3>{weekLabel}</h3></div>
        <div className="crm-toolbar-actions"><button type="button" className="crm-cancel" onClick={()=>setWeekOffset(value=>value-1)}>← Anterior</button><button type="button" className="crm-cancel" onClick={()=>setWeekOffset(0)}>Esta semana</button><button type="button" className="crm-cancel" onClick={()=>setWeekOffset(value=>value+1)}>Siguiente →</button></div>
      </div>
      <div className="staff-week-grid">
        {weekDays.map(day=><section className="staff-week-day" key={day.date.toISOString()}>
          <h4>{day.date.toLocaleDateString('es-ES',{weekday:'short',day:'2-digit',month:'short'})}</h4>
          {!day.items.length?<p className="event-duration">Sin turnos</p>:day.items.map(item=>{
            const member=staff.find(x=>x.id===item.staff_id);
            const eventItem=events.find(x=>x.id===item.event_id);
            return <article className="staff-shift" key={item.id}>
              <b>{member?.full_name||'Profesional'}</b>
              <span>{eventItem?.title||'Evento'}</span>
              <small>{timeLabel(item.starts_at)}–{timeLabel(item.ends_at)}</small>
              <small>{item.assigned_role}</small>
            </article>;
          })}
        </section>)}
      </div>

      {!assignments.length?<div className="crm-empty">Todavía no hay asignaciones.</div>:<div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>PROFESIONAL</th><th>EVENTO</th><th>FUNCIÓN</th><th>INICIO</th><th>FIN</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead><tbody>
        {assignments.map(item=>{const member=staff.find(x=>x.id===item.staff_id);const eventItem=events.find(x=>x.id===item.event_id);const ended=new Date(item.ends_at)<=new Date();return <tr key={item.id}><td>{member?.full_name||'Profesional'}</td><td>{eventItem?.title||'—'}</td><td>{item.assigned_role}</td><td>{new Date(item.starts_at).toLocaleString('es-ES')}</td><td>{new Date(item.ends_at).toLocaleString('es-ES')}</td><td><span className="crm-type">{item.status==='cancelled'?'Cancelada':ended?'Finalizada por fecha':'Asignado'}</span></td><td>{item.status==='assigned'&&<button className="crm-delete" onClick={()=>cancelAssignment(item.id)}>Cancelar</button>}</td></tr>;})}
      </tbody></table></div>}
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">FICHA DE PERSONAL</span><h2>{editing?'Editar profesional':'Nuevo profesional'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}><div className="crm-fields">
        <label>Nombre completo *<input required maxLength={160} value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></label>
        <label>Especialidad / puesto *<input required maxLength={80} value={form.professional_role} onChange={e=>setForm({...form,professional_role:e.target.value})} placeholder="Vídeo, LED, Sonido, LX…"/></label>
        <label>Email<input type="email" maxLength={254} value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})}/></label>
        <label>Teléfono<input maxLength={40} value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
        <label>Disponibilidad<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>Habilidades (separadas por coma)<input maxLength={2500} value={form.skills||''} onChange={e=>setForm({...form,skills:e.target.value})} placeholder="Resolume, NovaStar, WATCHOUT…"/></label>
        <label className="crm-wide">Certificaciones / acreditaciones<textarea rows={2} maxLength={2500} value={form.certifications||''} onChange={e=>setForm({...form,certifications:e.target.value})} placeholder="PRL, trabajos en altura, plataformas…"/></label>
        <label className="crm-wide">Notas<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Añadir profesional'}</button></div></form>
    </div>}
  </section>;
}
