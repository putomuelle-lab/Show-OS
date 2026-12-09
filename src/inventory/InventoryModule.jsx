import React,{useEffect,useMemo,useState} from 'react';
import {Package,Search,RefreshCw,Plus,Pencil,Trash2,X,Warehouse,Barcode} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {buildInventoryPayload} from './inventory-utils.js';

const CONDITIONS=[['new','Nuevo'],['good','Bueno'],['fair','Desgastado'],['damaged','Dañado']];
const STATUSES=[['available','Disponible'],['reserved','Reservado'],['maintenance','Mantenimiento'],['retired','Retirado']];
const EMPTY={equipment_product_id:'',item_name:'',brand:'',model:'',serial_number:'',asset_tag:'',quantity:1,item_condition:'good',status:'available',storage_location:'',notes:''};
const label=(list,value)=>list.find(([key])=>key===value)?.[1]||value;

export function InventoryModule({session}){
  const [items,setItems]=useState([]);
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
    const [itemResult,productResult]=await Promise.all([
      supabase.from('showos_inventory_items').select('id,user_id,equipment_product_id,item_name,brand,model,serial_number,asset_tag,quantity,item_condition,status,storage_location,notes,created_at,updated_at').eq('user_id',session.user.id).order('item_name'),
      supabase.from('equipment_products').select('id,brand,model,variant,category,equipment_type').order('brand').order('model').range(0,999)
    ]);
    if(itemResult.error)setError('No se pudo cargar el inventario: '+itemResult.error.message);
    else setItems(itemResult.data||[]);
    if(productResult.error)setError(current=>current||'No se pudo cargar el catálogo de equipos: '+productResult.error.message);
    else setProducts(productResult.data||[]);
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
  const remove=async id=>{
    if(!window.confirm('¿Eliminar este artículo del inventario?'))return;
    const {error:deleteError}=await supabase.from('showos_inventory_items').delete().eq('id',id).eq('user_id',session.user.id);
    if(deleteError)setError('No se pudo eliminar: '+deleteError.message);
    else{setItems(current=>current.filter(item=>item.id!==id));setNotice('Artículo eliminado.');}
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
          <tbody>{filtered.map(item=><tr key={item.id}><td><b>{item.item_name}</b><div className="event-duration">{item.brand||''} {item.model||''}</div></td><td>{item.asset_tag||'—'}<div className="event-duration">{item.serial_number||''}</div></td><td>{item.quantity}</td><td>{label(CONDITIONS,item.item_condition)}</td><td><span className="crm-type">{label(STATUSES,item.status)}</span></td><td>{item.storage_location||'—'}</td><td><div className="crm-actions"><button onClick={()=>editItem(item)}><Pencil size={13}/> Editar</button><button className="crm-delete" onClick={()=>remove(item.id)}><Trash2 size={13}/> Eliminar</button></div></td></tr>)}</tbody>
        </table></div>}
      <div className="crm-foot">{filtered.length} referencia(s) · {totalUnits} unidades totales. No incluye aún libro de movimientos ni reservas por evento.</div>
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
        <label>Cantidad<input type="number" min="1" max="100000" step="1" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>
        <label>Conservación<select value={form.item_condition} onChange={e=>setForm({...form,item_condition:e.target.value})}>{CONDITIONS.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Disponibilidad<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
        <label>Ubicación / almacén<input maxLength={160} value={form.storage_location||''} onChange={e=>setForm({...form,storage_location:e.target.value})} placeholder="Almacén, flightcase, vehículo…"/></label>
        <label className="crm-wide">Notas<textarea rows={3} maxLength={5000} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      </div><div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={()=>setFormOpen(false)}>Cancelar</button><button className="primary-btn" disabled={saving}>{saving?'Guardando…':editing?'Guardar cambios':'Añadir al inventario'}</button></div></form>
    </div>}
  </section>;
}
