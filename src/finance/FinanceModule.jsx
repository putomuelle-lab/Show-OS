import React,{useEffect,useMemo,useState} from 'react';
import {Search,RefreshCw,Plus,Pencil,Trash2,X} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildFinancePayload} from './finance-utils.js';

const TYPES=[['income','Ingreso'],['expense','Gasto']];
const STATUSES=[['draft','Borrador'],['pending','Pendiente'],['paid','Pagado'],['overdue','Vencido'],['cancelled','Anulado']];
const localToday=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);};
const EMPTY={entry_type:'expense',concept:'',net_amount:'',tax_rate:21,entry_date:localToday(),due_date:'',status:'pending',company_id:'',event_id:'',project_id:'',invoice_reference:'',notes:''};
const label=(list,value)=>list.find(([key])=>key===value)?.[1]||value;
const money=value=>Number(value||0).toLocaleString('es-ES',{style:'currency',currency:'EUR'});

export function FinanceModule({session}){
  const [entries,setEntries]=useState([]);
  const [companies,setCompanies]=useState([]);
  const [events,setEvents]=useState([]);
  const [projects,setProjects]=useState([]);
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [typeFilter,setTypeFilter]=useState('all');
  const [statusFilter,setStatusFilter]=useState('all');
  const [form,setForm]=useState(EMPTY);
  const [editing,setEditing]=useState(null);
  const [formOpen,setFormOpen]=useState(false);

  const load=async()=>{
    if(!session?.user?.id)return;
    setLoading(true);setError('');
    const [entryResult,companyResult,eventResult,projectResult]=await Promise.all([
      supabase.from('showos_finance_entries').select('id,user_id,company_id,event_id,project_id,entry_type,concept,net_amount,tax_rate,tax_amount,gross_amount,currency,entry_date,due_date,status,paid_at,invoice_reference,notes,created_at,updated_at').eq('user_id',session.user.id).order('entry_date',{ascending:false}),
      supabase.from('showos_companies').select('id,name').eq('user_id',session.user.id).order('name'),
      supabase.from('showos_events').select('id,title').eq('user_id',session.user.id).order('title'),
      supabase.from('showos_projects').select('id,name').eq('user_id',session.user.id).order('name')
    ]);
    if(entryResult.error)setError('No se pudo cargar el registro financiero: '+entryResult.error.message);
    else setEntries(entryResult.data||[]);
    if(companyResult.error||eventResult.error||projectResult.error)setError(current=>current||'Faltan migraciones de Empresas, Eventos o Proyectos.');
    setCompanies(companyResult.data||[]);setEvents(eventResult.data||[]);setProjects(projectResult.data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const filtered=useMemo(()=>entries.filter(item=>{
    const term=[item.concept,item.invoice_reference].filter(Boolean).join(' ').toLocaleLowerCase();
    return term.includes(search.trim().toLocaleLowerCase())&&(typeFilter==='all'||item.entry_type===typeFilter)&&(statusFilter==='all'||item.status===statusFilter);
  }),[entries,search,typeFilter,statusFilter]);

  const startNew=()=>{setForm({...EMPTY,entry_date:localToday()});setEditing(null);setFormOpen(true);setError('');setNotice('');};
  const editItem=item=>{setForm({...item,net_amount:String(item.net_amount),tax_rate:String(item.tax_rate)});setEditing(item.id);setFormOpen(true);setError('');setNotice('');};
  const save=async event=>{
    event.preventDefault();
    if(!session?.user?.id)return;
    const built=buildFinancePayload(form);
    if(built.error){setError(built.error);return;}
    setSaving(true);setError('');setNotice('');
    const result=editing
      ? await supabase.from('showos_finance_entries').update(built.payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('showos_finance_entries').insert({...built.payload,user_id:session.user.id}).select().single();
    setSaving(false);
    if(result.error)setError('No se pudo guardar: '+result.error.message);
    else{setEntries(current=>editing?current.map(item=>item.id===editing?result.data:item):[result.data,...current]);setNotice(editing?'Movimiento actualizado.':'Movimiento registrado.');setFormOpen(false);setForm(EMPTY);setEditing(null);}
  };
  const remove=async id=>{
    if(!window.confirm('¿Eliminar este movimiento financiero?'))return;
    const {error:deleteError}=await supabase.from('showos_finance_entries').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setEntries(current=>current.filter(item=>item.id!==id));setNotice('Movimiento eliminado.');}
  };
  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;

  const income=entries.filter(x=>x.entry_type==='income'&&x.status!=='cancelled').reduce((n,x)=>n+Number(x.gross_amount),0);
  const expense=entries.filter(x=>x.entry_type==='expense'&&x.status!=='cancelled').reduce((n,x)=>n+Number(x.gross_amount),0);
  const pending=entries.filter(x=>x.status==='pending'||x.status==='overdue').reduce((n,x)=>n+(x.entry_type==='income'?1:-1)*Number(x.gross_amount),0);
  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Registro económico interno · EUR</span></div><p className="event-duration">Control interno de ingresos y gastos. No emite facturas, no presenta impuestos y no certifica cumplimiento de VeriFactu.</p>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}{notice&&<div className="crm-alert success" role="status">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>INGRESOS REGISTRADOS</small><strong>{money(income)}</strong></div>
      <div className="crm-stat"><small>GASTOS REGISTRADOS</small><strong>{money(expense)}</strong></div>
      <div className="crm-stat"><small>DIFERENCIA REGISTRADA</small><strong>{money(income-expense)}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">CONTROL · REGISTRO ECONÓMICO</span><h2>Ingresos y gastos</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={startNew}><Plus size={15}/> Nuevo movimiento</button></div>
      </div>
      <div className="crm-search"><Search size={16}/><input aria-label="Buscar movimientos" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar concepto o referencia…"/>
        <select aria-label="Filtrar tipo" value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="all">Ingresos y gastos</option>{TYPES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
        <select aria-label="Filtrar estado" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Todos los estados</option>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
      </div>
      {loading?<div className="crm-empty">Cargando movimientos…</div>:!filtered.length?<div className="crm-empty">No hay movimientos registrados. Añade el primero.</div>:
        <div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>FECHA / CONCEPTO</th><th>TIPO</th><th>NETO</th><th>IVA / IMPUESTO</th><th>TOTAL</th><th>ESTADO</th><th>ACCIONES</th></tr></thead>
          <tbody>{filtered.map(item=><tr key={item.id}><td><b>{item.concept}</b><div className="event-duration">{item.entry_date}{item.invoice_reference?' · Ref. '+item.invoice_reference:''}</div></td><td><span className="crm-type">{label(TYPES,item.entry_type)}</span></td><td>{money(item.net_amount)}</td><td>{Number(item.tax_rate).toLocaleString('es-ES')}% · {money(item.tax_amount)}</td><td><b>{money(item.gross_amount)}</b></td><td>{label(STATUSES,item.status)}</td><td><div className="crm-actions"><button onClick={()=>editItem(item)}><Pencil size={13}/> Editar</button><button className="crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div></td></tr>)}</tbody>
        </table></div>}
      <div className="crm-foot">{filtered.length} movimiento(s) · Saldo pendiente neto: {money(pending)}</div>
    </div>
    {formOpen&&<div className="panel crm-form">
      <div className="panel-heading"><div><span className="eyebrow">FICHA ECONÓMICA</span><h2>{editing?'Editar movimiento':'Nuevo movimiento'}</h2></div><button className="crm-cancel" type="button" onClick={()=>setFormOpen(false)} aria-label="Cerrar formulario"><X size={16}/></button></div>
      <form onSubmit={save}><div className="crm-fields">
        <label>Tipo<select value={form.entry_type} onChange={e=>setForm({...form,entry_type:e.target.value})}>{TYPES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Concepto *<input required maxLength={180} value={form.concept} onChange={e=>setForm({...form,concept:e.target.value})}/></label>
        <label>Importe neto (€)<input type="number" min="0.01" max="9999999999.99" step="0.01" required value={form.net_amount} onChange={e=>setForm({...form,net_amount:e.target.value})}/></label>
        <label>Tipo impositivo (%)<input type="number" min="0" max="100" step="0.01" value={form.tax_rate} onChange={e=>setForm({...form,tax_rate:e.target.value})}/></label>
        <label>Fecha<input type="date" required value={form.entry_date} onChange={e=>setForm({...form,entry_date:e.target.value})}/></label>
        <label>Vencimiento<input type="date" value={form.due_date||''} onChange={e=>setForm({...form,due_date:e.target.value})}/></label>
        <label>Estado<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Empresa<select value={form.company_id||''} onChange={e=>setForm({...form,company_id:e.target.value})}><option value="">Sin asignar</option>{companies.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Evento<select value={form.event_id||''} onChange={e=>setForm({...form,event_id:e.target.value})}><option value="">Sin asignar</option>{events.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
        <label>Proyecto<select value={form.project_id||''} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">Sin asignar</option>{projects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Referencia de factura (opcional)<input maxLength={80} value={form.invoice_reference||''} onChange={e=>setForm({...form,invoice_reference:e.target.value})}/></label>
        <label className="crm-wide">Notas<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Registrar movimiento'}</button></div></form>
      <p className="event-duration">Este módulo registra importes internos. No emite facturas, no presenta impuestos y no certifica cumplimiento de VeriFactu.</p>
    </div>}
  </section>;
}
