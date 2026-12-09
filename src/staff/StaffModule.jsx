import React,{useEffect,useMemo,useState} from 'react';
import {HardHat,Search,RefreshCw,Plus,Pencil,Trash2,X,Mail,Phone,UserRound} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildStaffPayload} from './staff-utils.js';

const STATUSES=[['available','Disponible'],['assigned','Asignado'],['unavailable','No disponible']];
const EMPTY={full_name:'',professional_role:'',email:'',phone:'',status:'available',skills:'',certifications:'',notes:''};
const statusLabel=value=>STATUSES.find(([key])=>key===value)?.[1]||value;
const listText=value=>(value||[]).join(', ');

export function StaffModule({session}){
  const [staff,setStaff]=useState([]);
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
    const {data,error:queryError}=await supabase.from('showos_staff')
      .select('id,user_id,full_name,professional_role,email,phone,status,skills,certifications,notes,created_at,updated_at')
      .eq('user_id',session.user.id).order('full_name');
    if(queryError)setError('No se pudo cargar el personal: '+queryError.message);
    else setStaff(data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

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
    if(!window.confirm('¿Eliminar este profesional del directorio?'))return;
    const {error:deleteError}=await supabase.from('showos_staff').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setStaff(current=>current.filter(item=>item.id!==id));setNotice('Profesional eliminado.');}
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
