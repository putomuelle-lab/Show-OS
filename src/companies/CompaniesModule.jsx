import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Search, RefreshCw, Plus, Pencil, Trash2, ExternalLink, X } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { buildCompanyPayload } from './company-utils.js';

const TYPES=[['client','Cliente'],['supplier','Proveedor'],['partner','Colaborador'],['other','Otro']];
const EMPTY={name:'',company_type:'client',tax_id:'',email:'',phone:'',website:'',address:'',notes:''};
const typeLabel=value=>TYPES.find(([key])=>key===value)?.[1]||value;
const safeWebsite=value=>{try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)?url.href:null;}catch{return null;}};

export function CompaniesModule({session}){
  const [companies,setCompanies]=useState([]);
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [typeFilter,setTypeFilter]=useState('all');
  const [form,setForm]=useState(EMPTY);
  const [editing,setEditing]=useState(null);
  const [formOpen,setFormOpen]=useState(false);

  const load=async()=>{
    if(!session?.user?.id)return;
    setLoading(true);setError('');
    const {data,error:queryError}=await supabase.from('showos_companies')
      .select('id,user_id,name,company_type,tax_id,email,phone,website,address,notes,created_at,updated_at')
      .eq('user_id',session.user.id).order('name',{ascending:true});
    if(queryError)setError('No se pudieron cargar las empresas: '+queryError.message);
    else setCompanies(data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const filtered=useMemo(()=>companies.filter(item=>{
    const term=[item.name,item.tax_id,item.email,item.phone,item.address].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(typeFilter==='all'||item.company_type===typeFilter);
  }),[companies,search,typeFilter]);

  const startNew=()=>{setForm(EMPTY);setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editCompany=item=>{setForm({...item});setEditing(item.id);setFormOpen(true);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    const built=buildCompanyPayload(form);
    if(built.error){setError(built.error);return;}
    setSaving(true);setError('');setNotice('');
    const result=editing
      ? await supabase.from('showos_companies').update(built.payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_companies').insert({...built.payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error){setError(result.error.code==='23505'?'Ya existe una empresa con ese nombre en tu directorio.':'No se pudo guardar: '+result.error.message);return;}
    setCompanies(current=>editing?current.map(item=>item.id===editing?result.data:item).sort((a,b)=>a.name.localeCompare(b.name)):([...current,result.data].sort((a,b)=>a.name.localeCompare(b.name))));
    setNotice(editing?'Empresa actualizada.':'Empresa creada.');
    setFormOpen(false);setForm(EMPTY);setEditing(null);
  };
  const remove=async id=>{
    if(!window.confirm('¿Eliminar esta empresa del directorio?'))return;
    const {error:deleteError}=await supabase.from('showos_companies').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setCompanies(current=>current.filter(item=>item.id!==id));setNotice('Empresa eliminada.');}
  };

  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;
  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Directorio privado</span></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>EMPRESAS</small><strong>{companies.length}</strong></div>
      <div className="crm-stat"><small>CLIENTES</small><strong>{companies.filter(x=>x.company_type==='client').length}</strong></div>
      <div className="crm-stat"><small>PROVEEDORES</small><strong>{companies.filter(x=>x.company_type==='supplier').length}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">DIRECTORIO COMERCIAL</span><h2>Empresas y colaboradores</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Nueva empresa</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar empresas" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar nombre, CIF/NIF, email, teléfono…"/>
        <select aria-label="Filtrar tipo de empresa" value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="all">Todos los tipos</option>{TYPES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando directorio…</div>:!filtered.length?<div className="crm-empty">No hay empresas que coincidan. Añade la primera con «Nueva empresa».</div>:
        <div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>EMPRESA</th><th>TIPO</th><th>CIF/NIF</th><th>CONTACTO</th><th>WEB</th><th>ACCIONES</th></tr></thead>
          <tbody>{filtered.map(item=><tr key={item.id}><td><b>{item.name}</b><div className="event-duration">{item.address||''}</div></td><td><span className="crm-type">{typeLabel(item.company_type)}</span></td><td>{item.tax_id||'—'}</td><td>{item.email||'—'}<div className="event-duration">{item.phone||''}</div></td><td>{safeWebsite(item.website)?<a href={safeWebsite(item.website)} target="_blank" rel="noopener noreferrer" aria-label={'Abrir web de '+item.name}><ExternalLink size={15}/></a>:'—'}</td><td><div className="crm-actions"><button onClick={()=>editCompany(item)}><Pencil size={13}/> Editar</button><button className="crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div></td></tr>)}</tbody>
        </table></div>}
      <div className="crm-foot">{filtered.length} empresa(s) · Datos sincronizados con Supabase</div>
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">FICHA DE EMPRESA</span><h2>{editing?'Editar empresa':'Nueva empresa'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}><div className="crm-fields">
        <label>Razón social / nombre comercial *<input required maxLength={180} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
        <label>Tipo<select value={form.company_type} onChange={e=>setForm({...form,company_type:e.target.value})}>{TYPES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>CIF / NIF<input maxLength={32} value={form.tax_id||''} onChange={e=>setForm({...form,tax_id:e.target.value})}/></label>
        <label>Email<input type="email" maxLength={254} value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})}/></label>
        <label>Teléfono<input maxLength={40} value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
        <label>Sitio web<input type="url" maxLength={500} placeholder="https://…" value={form.website||''} onChange={e=>setForm({...form,website:e.target.value})}/></label>
        <label className="crm-wide">Dirección<input maxLength={300} value={form.address||''} onChange={e=>setForm({...form,address:e.target.value})}/></label>
        <label className="crm-wide">Notas<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Crear empresa'}</button></div></form>
    </div>}
  </section>;
}
