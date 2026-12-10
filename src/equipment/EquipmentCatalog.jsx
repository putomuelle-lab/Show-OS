import React, { useEffect, useMemo, useState } from 'react';
import { Search, ChevronDown, ChevronUp, ExternalLink, RefreshCw, Database } from 'lucide-react';
import { supabase } from '../lib/supabase.js';

const PAGE_SIZE = 20;
const CATEGORIES = ['Todas','LX','SO','VIDEO','LED','DJ','CABLE','OTHER'];
const STATUS_LABELS = {
  unverified: 'Sin verificar',
  source_checked: 'Fuente revisada',
  manufacturer_verified: 'Fabricante verificado',
  community_verified: 'Comunidad verificada',
  disputed: 'En disputa'
};
const cardStyle = {background:'#191c1f',border:'1px solid #30353a',borderRadius:12,padding:16};
const muted = {color:'#aab1b8',fontSize:12};
const fieldStyle = {background:'#101416',color:'#f4f5f6',border:'1px solid #3b4147',borderRadius:8,padding:'10px 12px',minWidth:0};

function safeHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

function formatSpec(value) {
  if (value == null) return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

export function EquipmentCatalog() {
  const [products,setProducts] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [search,setSearch] = useState('');
  const [category,setCategory] = useState('Todas');
  const [verification,setVerification] = useState('Todos');
  const [page,setPage] = useState(0);
  const [expanded,setExpanded] = useState('');
  const [details,setDetails] = useState({});
  const [detailBusy,setDetailBusy] = useState('');

  const load = async () => {
    if (!supabase) { setError('Supabase no está configurado en este entorno.'); setLoading(false); return; }
    setLoading(true); setError('');
    const {data,error:queryError} = await supabase.from('equipment_products')
      .select('id,brand,model,variant,category,equipment_type,product_family,description,manufacturer_url,verification_status,last_verified_at,manufacturer:equipment_manufacturers(name)')
      .order('brand',{ascending:true}).order('model',{ascending:true}).range(0,999);
    if (queryError) setError('No se pudo cargar el catálogo: ' + queryError.message);
    else setProducts(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => products.filter(product => {
    const haystack = [product.brand,product.model,product.variant,product.category,product.equipment_type,product.product_family,product.manufacturer?.name]
      .filter(Boolean).join(' ').toLocaleLowerCase();
    return haystack.includes(search.trim().toLocaleLowerCase())
      && (category === 'Todas' || product.category === category)
      && (verification === 'Todos' || product.verification_status === verification);
  }),[products,search,category,verification]);

  useEffect(() => { setPage(0); },[search,category,verification]);
  const pageCount = Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
  const visible = filtered.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);

  const toggleDetails = async product => {
    if (expanded === product.id) { setExpanded(''); return; }
    setExpanded(product.id);
    if (details[product.id] || detailBusy === product.id) return;
    setDetailBusy(product.id);
    const [specResult,sourceResult] = await Promise.all([
      supabase.from('equipment_specs').select('spec_key,spec_value,unit,verification_status,evidence_url').eq('product_id',product.id).order('spec_key'),
      supabase.from('equipment_product_sources').select('source_url,source_license,source_record_id,imported_at').eq('product_id',product.id).order('imported_at',{ascending:false})
    ]);
    setDetails(current=>({...current,[product.id]:{
      specs:specResult.error ? [] : specResult.data || [],
      sources:sourceResult.error ? [] : sourceResult.data || [],
      error:specResult.error?.message || sourceResult.error?.message || ''
    }}));
    setDetailBusy('');
  };

  const verifiedCount = products.filter(p=>p.verification_status==='manufacturer_verified').length;
  const sourceCheckedCount = products.filter(p=>p.verification_status==='source_checked').length;
  const unverifiedCount = products.filter(p=>p.verification_status==='unverified').length;
  return <section style={{display:'grid',gap:16}}>
    <div style={cardStyle}>
      <div className="eyebrow">EQUIPMENT INTELLIGENCE · BASE DE DATOS</div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
        <div><h2 style={{margin:'8px 0'}}>Catálogo técnico de equipos</h2><p style={muted}>Modelos, fabricantes, especificaciones y procedencia. Consulta de solo lectura.</p></div>
        <button type="button" className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={15}/> Actualizar</button>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10,marginTop:14}}>
        <div className="system-card"><small>REGISTROS CARGADOS</small><b>{products.length}</b></div>
        <div className="system-card"><small>RESULTADOS</small><b>{filtered.length}</b></div>
        <div className="system-card"><small>VERIFICADOS POR FABRICANTE</small><b>{verifiedCount}</b></div>
        <div className="system-card"><small>FUENTE REVISADA</small><b>{sourceCheckedCount}</b></div>
        <div className="system-card"><small>SIN VERIFICAR</small><b>{unverifiedCount}</b></div>
      </div>
      {unverifiedCount>0&&<p style={{...muted,color:'#e4b45e',margin:'12px 0 0'}}>Advertencia de calidad: {unverifiedCount} registros aún no tienen verificación documental. No uses estas fichas como confirmación de compatibilidad ni como base única de diseño o montaje.</p>}
    </div>
    <div style={{...cardStyle,display:'grid',gridTemplateColumns:'minmax(180px,2fr) repeat(2,minmax(150px,1fr))',gap:10}}>
      <label style={{display:'flex',alignItems:'center',gap:8,...fieldStyle}}><Search size={16}/><input aria-label="Buscar equipos" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Marca, modelo, categoría…" style={{background:'transparent',border:0,color:'inherit',outline:0,width:'100%',minWidth:0}}/></label>
      <select aria-label="Filtrar categoría" style={fieldStyle} value={category} onChange={e=>setCategory(e.target.value)}>{CATEGORIES.map(value=><option key={value}>{value}</option>)}</select>
      <select aria-label="Filtrar verificación" style={fieldStyle} value={verification} onChange={e=>setVerification(e.target.value)}><option>Todos</option>{Object.entries(STATUS_LABELS).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select>
    </div>
    {error && <div className="crm-alert error" role="alert">{error}</div>}
    {loading ? <div style={cardStyle}>Cargando catálogo…</div> : !filtered.length ? <div style={cardStyle}>No hay equipos que coincidan con los filtros.</div> : visible.map(product=>{
      const isOpen=expanded===product.id;
      const info=details[product.id];
      const manufacturerUrl=safeHttpsUrl(product.manufacturer_url);
      return <article key={product.id} style={cardStyle}>
        <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'flex-start',flexWrap:'wrap'}}>
          <div style={{minWidth:0,flex:1}}>
            <div style={{display:'flex',gap:7,flexWrap:'wrap',marginBottom:8}}>
              <span className="pill blue">{product.category}</span>
              <span className="crm-type">{STATUS_LABELS[product.verification_status] || product.verification_status}</span>
            </div>
            <h3 style={{margin:'4px 0',fontSize:17}}>{product.brand} · {product.model}{product.variant ? ' · '+product.variant : ''}</h3>
            <p style={{...muted,margin:'5px 0'}}>{product.equipment_type}{product.product_family ? ' · '+product.product_family : ''}</p>
            {product.manufacturer?.name && <p style={muted}>Fabricante normalizado: {product.manufacturer.name}</p>}
            {product.description && <p style={{fontSize:13,lineHeight:1.5}}>{product.description}</p>}
            {product.last_verified_at && <p style={muted}>Última verificación: {new Date(product.last_verified_at).toLocaleDateString('es-ES')}</p>}
          </div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            {manufacturerUrl && <a className="crm-cancel" href={manufacturerUrl} target="_blank" rel="noopener noreferrer">Fabricante <ExternalLink size={13}/></a>}
            <button type="button" className="crm-cancel" onClick={()=>toggleDetails(product)}>{isOpen?'Ocultar ficha':'Ver ficha técnica'} {isOpen?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</button>
          </div>
        </div>
        {isOpen && <div style={{borderTop:'1px solid #343a40',marginTop:14,paddingTop:14}}>
          {detailBusy===product.id ? <p style={muted}>Cargando especificaciones y fuentes…</p> : <>
            {info?.error && <p style={muted}>Aviso al recuperar algunos datos: {info.error}</p>}
            <h4 style={{margin:'0 0 8px'}}>Especificaciones técnicas</h4>
            {!info?.specs?.length ? <p style={muted}>No hay especificaciones estructuradas disponibles para este modelo.</p> : <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:8}}>
              {info.specs.map((spec,index)=><div key={spec.spec_key+'-'+index} style={{background:'#111416',padding:10,borderRadius:8}}>
                <b style={{fontSize:12}}>{spec.spec_key}</b><div style={{fontSize:13,marginTop:4}}>{formatSpec(spec.spec_value)} {spec.unit || ''}</div>
                <small style={muted}>{STATUS_LABELS[spec.verification_status] || spec.verification_status}</small>
                {safeHttpsUrl(spec.evidence_url) && <div><a href={safeHttpsUrl(spec.evidence_url)} target="_blank" rel="noopener noreferrer" style={{color:'#e4b45e',fontSize:11}}>Evidencia ↗</a></div>}
              </div>)}
            </div>}
            <h4 style={{margin:'16px 0 8px'}}>Procedencia de datos</h4>
            {!info?.sources?.length ? <p style={muted}>No hay referencias de importación registradas.</p> : info.sources.map((source,index)=><div key={source.source_record_id+'-'+index} style={{fontSize:12,margin:'6px 0',overflowWrap:'anywhere'}}>
              {safeHttpsUrl(source.source_url) ? <a href={safeHttpsUrl(source.source_url)} target="_blank" rel="noopener noreferrer" style={{color:'#e4b45e'}}>Abrir fuente ↗</a> : 'Fuente sin URL pública'}
              {source.source_license ? ' · Licencia: '+source.source_license : ''}
              {source.imported_at ? ' · Importado: '+new Date(source.imported_at).toLocaleDateString('es-ES') : ''}
            </div>)}
          </>}
        </div>}
      </article>;
    })}
    {!loading && filtered.length>PAGE_SIZE && <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:12}}>
      <button className="crm-cancel" disabled={page===0} onClick={()=>setPage(value=>Math.max(0,value-1))}>Anterior</button>
      <span style={muted}>Página {page+1} de {pageCount}</span>
      <button className="crm-cancel" disabled={page>=pageCount-1} onClick={()=>setPage(value=>Math.min(pageCount-1,value+1))}>Siguiente</button>
    </div>}
    <div style={{...muted,display:'flex',gap:8,alignItems:'center'}}><Database size={14}/> Las fichas marcadas «Sin verificar» son referencias iniciales, no especificaciones confirmadas ni compatibilidad certificada.</div>
  </section>;
}
