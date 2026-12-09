import React,{useEffect,useMemo,useState} from 'react';
import {equipmentCatalog} from './showDesignCatalog.js';
import {getEquipmentRecordKind} from './equipmentCatalogQuality.js';

const panel={background:'#191c1f',border:'1px solid #30353a',borderRadius:14,padding:16};
const field={display:'grid',gap:5,fontSize:12,color:'#bfc5cb'};
const input={width:'100%',boxSizing:'border-box',background:'#101315',color:'#f3f4f5',border:'1px solid #3b4248',borderRadius:8,padding:'9px 10px'};
const categories=['TODOS','LX','SO','VIDEO','DJ','LED','CABLE','OTHER'];
const defaults={SO:{w:1.2,d:0.8,h:1},LX:{w:0.6,d:0.6,h:0.5},LED:{w:0.5,d:0.5,h:0.2},VIDEO:{w:1,d:0.7,h:0.5},DJ:{w:0.5,d:0.5,h:0.5},CABLE:{w:1,d:0.15,h:0.1}};
const fmt=n=>Number(n||0).toLocaleString('es-ES',{maximumFractionDigits:2});
const recordKindLabel=kind=>({model:'MODELO',variant:'VARIANTE',family:'FAMILIA TÉCNICA',accessory:'ACCESORIO',component:'COMPONENTE'})[kind]||'REGISTRO';
const mapProduct=(row,technical=null,technicalVerified=false,profiles=[],technicalVerification={})=>({id:row.id,brand:row.brand,model:row.model,category:row.category,recordKind:row.record_kind||'model',verificationStatus:row.verification_status||'unverified',type:row.equipment_type,origin:row.country_of_origin||'Origen no verificado',year:row.release_year,source:row.manufacturer_url,spec:row.description||row.product_family||row.verification_status,technical:technical&&Object.keys(technical).length?technical:null,technicalVerified,profiles,technicalVerification,verificationNotes:row.verification_notes||null,verificationEvidence:row.verification_evidence_url||null});
const formatSpecValue=v=>Array.isArray(v)?v.map(x=>x&&typeof x==='object'?(x.name||x.connection||JSON.stringify(x)):x).join(' / '):v&&typeof v==='object'?JSON.stringify(v):String(v);\nconst technicalSummary=(specs,verification={})=>Object.entries(specs||{}).filter(([k,v])=>v!==null&&v!==undefined&&k!=='source_verified').map(([k,v])=>`${k.replaceAll('_',' ')}: ${formatSpecValue(v)} [${verification[k]?.status||'sin verificar'}]`).join(' · ');
export function ShowDesign3DPro({supabase}) {
 const [category,setCategory]=useState('TODOS'),[search,setSearch]=useState('');
 const [recordKind,setRecordKind]=useState('TODOS'),[verification,setVerification]=useState('TODOS');
 const [project,setProject]=useState({name:'Nuevo montaje',stageW:'12',stageD:'8',stageH:'1.2'});
 const [placed,setPlaced]=useState([]),[selected,setSelected]=useState(null),[view,setView]=useState('2D');
 const [remoteCatalog,setRemoteCatalog]=useState([]),[remoteCount,setRemoteCount]=useState(null);
 const [loading,setLoading]=useState(false),[catalogError,setCatalogError]=useState(''),[specError,setSpecError]=useState('');
 const [page,setPage]=useState(0);
 useEffect(()=>{
  if(!supabase){setRemoteCatalog([]);setRemoteCount(null);return;}
  let cancelled=false;
  const load=async()=>{
   setLoading(true);setCatalogError('');setSpecError('');
   let query=supabase.from('equipment_products').select('id,brand,model,category,record_kind,equipment_type,country_of_origin,release_year,manufacturer_url,description,product_family,verification_status,verification_notes,verification_evidence_url',{count:'exact'});
   if(category!=='TODOS') query=query.eq('category',category);
   if(recordKind!=='TODOS') query=query.eq('record_kind',recordKind);
   if(verification!=='TODOS') query=query.eq('verification_status',verification);
   const term=search.trim().replace(/[^\p{L}\p{N}\s_-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,80);
   if(term) query=query.or(`brand.ilike.%${term}%,model.ilike.%${term}%,equipment_type.ilike.%${term}%,product_family.ilike.%${term}%`);
   const {data,error,count}=await query.order('brand',{ascending:true}).order('model',{ascending:true}).range(page*50,page*50+49);
   if(cancelled)return;
   if(error){setCatalogError(error.message);setRemoteCatalog([]);setRemoteCount(null);}
   else{
    const rows=data||[];const technicalByProduct={},sourceByProduct={};
    if(rows.length){
     const ids=rows.map(row=>row.id);
     const [specResult,sourceResult,profileResult]=await Promise.all([
      supabase.from('equipment_specs').select('product_id,spec_key,spec_value,verified,verification_status,evidence_url,verification_notes,verified_at').in('product_id',ids),
      supabase.from('equipment_product_sources').select('product_id,source_url,source_license,imported_at').in('product_id',ids).order('imported_at',{ascending:false}),
      supabase.from('equipment_profiles').select('product_id,profile_type,profile_name,profile_version,download_url,checksum_sha256,license_name').in('product_id',ids).order('profile_type',{ascending:true})
     ]);
     if(cancelled)return;
     if(specResult.error)setSpecError('No se pudieron cargar las especificaciones: '+specResult.error.message);
     else for(const spec of specResult.data||[]){
      const item=technicalByProduct[spec.product_id]||(technicalByProduct[spec.product_id]={values:{},verified:[],verification:{}});
      item.values[spec.spec_key]=spec.spec_value;item.verified.push(Boolean(spec.verified));item.verification[spec.spec_key]={status:spec.verification_status||'unverified',evidenceUrl:spec.evidence_url||null,notes:spec.verification_notes||null,verifiedAt:spec.verified_at||null};
     }
     if(sourceResult.error)setSpecError(old=>old||'No se pudo cargar la procedencia: '+sourceResult.error.message);
     else for(const source of sourceResult.data||[])if(source.source_url&&!sourceByProduct[source.product_id])sourceByProduct[source.product_id]=source.source_url;
     const profilesByProduct={};
     if(profileResult.error)setSpecError(old=>old||'No se pudieron cargar los perfiles: '+profileResult.error.message);
     else for(const profile of profileResult.data||[])(profilesByProduct[profile.product_id]||(profilesByProduct[profile.product_id]=[])).push(profile);
     rows.forEach(row=>{row.__profiles=profilesByProduct[row.id]||[];});
    }
    setRemoteCatalog(rows.map(row=>{
     const tech=technicalByProduct[row.id];
     return mapProduct({...row,manufacturer_url:row.manufacturer_url||sourceByProduct[row.id]},tech?.values||null,Boolean(tech?.verified.length)&&tech.verified.every(Boolean),row.__profiles||[],tech?.verification||{});
    }));
    setRemoteCount(count??0);
   }
   setLoading(false);
  };
  load();
  return()=>{cancelled=true;};
 },[supabase,category,recordKind,verification,search,page]);
 useEffect(()=>{setPage(0);},[category,recordKind,verification,search]);
 const catalog=useMemo(()=>{
  if(supabase)return remoteCatalog;
  return equipmentCatalog.filter(x=>(category==='TODOS'||x.category===category)&&(recordKind==='TODOS'||getEquipmentRecordKind(x)===recordKind)&&(verification==='TODOS'||verification==='unverified')&&[x.brand,x.model,x.type,x.origin].join(' ').toLowerCase().includes(search.toLowerCase())).map(x=>({...x,recordKind:getEquipmentRecordKind(x),verificationStatus:'unverified'}));
 },[supabase,remoteCatalog,category,recordKind,verification,search]);
 const add=gear=>{const d=defaults[gear.category]||{w:1,d:1};const item={uid:Date.now()+Math.random(),catalogId:gear.id,category:gear.category,label:gear.brand+' '+gear.model,x:Math.max(0,(Number(project.stageW)-d.w)/2),y:Math.max(0,(Number(project.stageD)-d.d)/2),w:d.w,d:d.d,h:d.h,qty:1,angle:0};setPlaced(old=>[...old,item]);setSelected(item.uid);};
 const edit=(key,value)=>setPlaced(old=>old.map(x=>x.uid===selected?{...x,[key]:value}:x));
 const current=placed.find(x=>x.uid===selected);
 const totals=useMemo(()=>({SO:placed.filter(x=>x.category==='SO').reduce((a,x)=>a+Number(x.qty),0),LX:placed.filter(x=>x.category==='LX').reduce((a,x)=>a+Number(x.qty),0),VIDEO:placed.filter(x=>x.category==='VIDEO').reduce((a,x)=>a+Number(x.qty),0),DJ:placed.filter(x=>x.category==='DJ').reduce((a,x)=>a+Number(x.qty),0),CABLE:placed.filter(x=>x.category==='CABLE').reduce((a,x)=>a+Number(x.qty),0),LED:placed.filter(x=>x.category==='LED').reduce((a,x)=>a+Number(x.qty),0)}),[placed]);
 const scale=Math.min(34,620/Math.max(1,Number(project.stageW)),360/Math.max(1,Number(project.stageD)));
 const within=x=>x.x>=0&&x.y>=0&&Number(x.x)+Number(x.w)<=Number(project.stageW)&&Number(x.y)+Number(x.d)<=Number(project.stageD);
 return <section style={{display:'grid',gap:14}}>
  <header style={panel}><div style={{fontSize:11,color:'#e4b45e',letterSpacing:'.12em',fontWeight:800}}>SHOW OS · DISEÑO INTEGRAL DE MONTAJE</div><h2 style={{margin:'7px 0'}}>SHOW DESIGN 3D PRO</h2><p style={{color:'#aeb6bd',marginTop:0}}>Planificador coordinado de sonido, iluminación, vídeo y DJ. Planta 2D y vista isométrica de volúmenes 3D; los modelos CAD detallados y la validación estructural siguen fuera de alcance.</p>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:9}}>
    <label style={field}>Nombre del montaje<input style={input} value={project.name} onChange={e=>setProject(p=>({...p,name:e.target.value}))}/></label>
    <label style={field}>Ancho escenario (m)<input style={input} type="number" min="1" value={project.stageW} onChange={e=>setProject(p=>({...p,stageW:e.target.value}))}/></label>
    <label style={field}>Fondo escenario (m)<input style={input} type="number" min="1" value={project.stageD} onChange={e=>setProject(p=>({...p,stageD:e.target.value}))}/></label>
    <label style={field}>Altura escenario (m)<input style={input} type="number" min="0" value={project.stageH} onChange={e=>setProject(p=>({...p,stageH:e.target.value}))}/></label>
   </div>
  </header>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(290px,1fr))',gap:14}}>
   <section style={panel}><h3 style={{marginTop:0}}>Biblioteca de equipos</h3>
    <input style={input} placeholder="Buscar marca, modelo, tipo…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div style={{display:'flex',gap:6,flexWrap:'wrap',margin:'10px 0'}}>{categories.map(c=><button key={c} onClick={()=>setCategory(c)} style={{background:category===c?'#49391f':'#101416',border:'1px solid #41474d',borderRadius:7,color:'#eee',padding:'7px 10px'}}>{c}</button>)}</div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:8,marginBottom:10}}>
     <label style={field}>Tipo de registro<select style={input} value={recordKind} onChange={e=>setRecordKind(e.target.value)}><option value="TODOS">Todos</option><option value="model">Modelos</option><option value="variant">Variantes</option><option value="family">Familias técnicas</option><option value="accessory">Accesorios</option><option value="component">Componentes</option></select></label>
     <label style={field}>Verificación<select style={input} value={verification} onChange={e=>setVerification(e.target.value)}><option value="TODOS">Todos los estados</option><option value="unverified">Pendiente</option><option value="source_checked">Fuente revisada</option><option value="manufacturer_verified">Fabricante verificado</option><option value="community_verified">Comunidad verificada</option><option value="disputed">En disputa</option></select></label>
    </div>
    {supabase?<small style={{display:'block',color:'#9ba4ac',marginBottom:8}}>{loading?'Consultando catálogo…':catalogError?'No se pudo consultar la biblioteca remota':`${fmt(remoteCount)} referencias registradas · mostrando ${catalog.length} en esta página`}</small>:<small style={{display:'block',color:'#e2b96e',marginBottom:8}}>Vista local de demostración · conecta Supabase y aplica la migración para usar el catálogo remoto.</small>}
    {catalogError&&<p role="alert" style={{color:'#ff9b8e',fontSize:12}}>{catalogError}</p>}
    {specError&&<p role="status" style={{color:'#e4b45e',fontSize:12}}>{specError}</p>}
    <div style={{maxHeight:520,overflowY:'auto',display:'grid',gap:8}}>{catalog.map(g=><article key={g.id} style={{background:'#101416',border:'1px solid #343a40',borderRadius:9,padding:10}}>
     <div style={{display:'flex',justifyContent:'space-between',gap:8,alignItems:'start'}}><div><small style={{color:'#e4b45e'}}>{g.category} · {g.origin} · {recordKindLabel(g.recordKind)}</small><b style={{display:'block',margin:'3px 0'}}>{g.brand} {g.model}</b><small style={{color:'#aeb6bd'}}>{g.type} · {g.year||'Año por verificar'} · {g.verificationStatus==='manufacturer_verified'?'Fabricante verificado':g.verificationStatus==='source_checked'?'Fuente revisada':'Pendiente de verificación'}</small><p style={{fontSize:11,color:'#8f99a1',margin:'5px 0'}}>{g.spec}</p>{g.technical&&<p style={{fontSize:10,color:'#b9c9b8',margin:'5px 0'}}><b>{g.technicalVerified?'Datos técnicos verificados:':'Datos técnicos registrados (pendientes de validación):'}</b> {technicalSummary(g.technical,g.technicalVerification)}</p>}{g.source&&<a href={g.source} target="_blank" rel="noreferrer" style={{fontSize:11,color:'#9ec9ff'}}>Fuente / ficha vinculada ↗</a>}{g.verificationEvidence&&<a href={g.verificationEvidence} target="_blank" rel="noreferrer" style={{display:'block',fontSize:11,color:'#a6d9a5'}}>Evidencia de verificación ↗</a>}{g.verificationNotes&&<small style={{display:'block',fontSize:10,color:'#aeb6bd'}}>Nota de verificación: {g.verificationNotes}</small>}{g.profiles?.length>0&&<div style={{marginTop:6,display:'grid',gap:4}}><small style={{color:'#a6d9a5'}}>Perfiles disponibles: {g.profiles.length}</small>{g.profiles.map((profile,i)=><div key={profile.profile_type+'-'+profile.profile_version+'-'+i}><a href={profile.download_url} target="_blank" rel="noreferrer" style={{fontSize:11,color:'#9ec9ff'}}>{profile.profile_type} · {profile.profile_name}{profile.profile_version?' · '+profile.profile_version:''} ↗</a>{profile.checksum_sha256&&<small style={{display:'block',fontSize:9,color:'#8f9aa3',overflowWrap:'anywhere'}}>SHA-256: {profile.checksum_sha256} · {profile.license_name||'Licencia no indicada'}</small>}</div>)}</div>}</div><button onClick={()=>add(g)} style={{background:'#d9a441',color:'#171717',border:0,borderRadius:7,padding:'8px 10px',fontWeight:800}}>Añadir</button></div>
    </article>)}</div>
    {supabase&&remoteCount>50&&<div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:10}}><button disabled={page===0||loading} onClick={()=>setPage(p=>Math.max(0,p-1))}>Anterior</button><small style={{color:'#aeb6bd'}}>Página {page+1} / {Math.max(1,Math.ceil(remoteCount/50))}</small><button disabled={(page+1)*50>=remoteCount||loading} onClick={()=>setPage(p=>p+1)}>Siguiente</button></div>}
   </section>
   <section style={panel}><div style={{display:'flex',justifyContent:'space-between',gap:10,alignItems:'center',flexWrap:'wrap'}}><h3 style={{marginTop:0}}>Implantación del montaje</h3><div style={{display:'flex',gap:6}}><button type="button" onClick={()=>setView('2D')} style={{background:view==='2D'?'#d9a441':'#22272b',color:view==='2D'?'#171717':'#eee',border:'1px solid #454d54',borderRadius:7,padding:'7px 10px'}}>2D · Planta</button><button type="button" onClick={()=>setView('3D')} style={{background:view==='3D'?'#d9a441':'#22272b',color:view==='3D'?'#171717':'#eee',border:'1px solid #454d54',borderRadius:7,padding:'7px 10px'}}>3D · Isométrica</button></div></div><div style={{display:'flex',gap:12,flexWrap:'wrap',fontSize:11,color:'#aeb6bd',marginBottom:8}}><span>SO: {totals.SO}</span><span>LX: {totals.LX}</span><span>Vídeo: {totals.VIDEO+totals.LED}</span><span>DJ: {totals.DJ}</span><span>Cables: {totals.CABLE}</span><span>Total: {placed.reduce((a,x)=>a+Number(x.qty),0)}</span></div>
    {view==='2D'?<div style={{background:'#0c1012',border:'1px solid #454d54',borderRadius:8,padding:8,overflow:'auto'}}><div style={{position:'relative',width:Number(project.stageW)*scale,height:Number(project.stageD)*scale,minWidth:180,backgroundImage:'linear-gradient(#293137 1px,transparent 1px),linear-gradient(90deg,#293137 1px,transparent 1px)',backgroundSize:(scale)+'px '+(scale)+'px',border:'1px solid #66717a',boxSizing:'content-box'}}>
     <div style={{position:'absolute',top:3,left:5,fontSize:10,color:'#aeb6bd'}}>FONDO / ESCENARIO</div>
     {placed.map(x=><button key={x.uid} onClick={()=>setSelected(x.uid)} title={x.label} style={{position:'absolute',left:Number(x.x)*scale,top:Number(x.y)*scale,width:Math.max(15,Number(x.w)*scale),height:Math.max(15,Number(x.d)*scale),background:x.category==='SO'?'#286b89':x.category==='LX'?'#9b6b27':x.category==='DJ'?'#277b60':'#5e4d9d',border:selected===x.uid?'2px solid white':'1px solid #d5dbe0',borderRadius:4,color:'white',fontSize:9,overflow:'hidden',padding:2,transform:'rotate('+x.angle+'deg)'}}>{x.category} · {x.qty}</button>)}
    </div></div>:<IsoStage project={project} placed={placed} selected={selected} onSelect={setSelected}/>}
    <div style={{fontSize:11,color:'#9ba4ac',marginTop:7}}>{view==='2D'?'Vista superior a escala orientativa · rejilla de 1 m.':'Vista isométrica volumétrica: prismas con ancho, fondo y altura configurados; no es un modelo CAD ni valida estructura o colisiones.'} Los bloques se seleccionan y editan en el panel inferior.</div>
    {current?<div style={{marginTop:14,borderTop:'1px solid #343a40',paddingTop:12}}><div style={{display:'flex',justifyContent:'space-between'}}><b>{current.label}</b><button onClick={()=>{setPlaced(p=>p.filter(x=>x.uid!==selected));setSelected(null);}} style={{background:'transparent',color:'#ef9285',border:'1px solid #68413c',borderRadius:6,padding:'5px 8px'}}>Quitar</button></div><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(70px,1fr))',gap:8,marginTop:10}}>{[['x','X (m)'],['y','Y (m)'],['w','Ancho (m)'],['d','Fondo (m)'],['h','Altura (m)'],['qty','Cantidad'],['angle','Giro (°)']].map(([k,l])=><label key={k} style={field}>{l}<input style={input} type="number" value={current[k]} onChange={e=>edit(k,e.target.value)}/></label>)}</div><div style={{fontSize:12,marginTop:8,color:within(current)?'#a6d9a5':'#ff9b8e'}}>{within(current)?'Dentro del perímetro del escenario':'Aviso: equipo fuera del perímetro del escenario'}</div></div>:<p style={{color:'#9ba4ac',fontSize:12}}>Añade un equipo de la biblioteca y selecciónalo en el plano para editar su posición.</p>}
   </section>
  </div>
  <section style={panel}><h3 style={{marginTop:0}}>Lista de material del montaje</h3>{placed.length===0?<p style={{color:'#9ba4ac'}}>Todavía no hay equipos colocados.</p>:<div style={{display:'grid',gap:6}}>{placed.map(x=><div key={x.uid} style={{display:'flex',justifyContent:'space-between',gap:8,borderBottom:'1px solid #343a40',padding:'7px 0',fontSize:12}}><span>{x.category} · {x.label}</span><b>× {x.qty}</b></div>)}</div>}
   <p style={{fontSize:11,color:'#aeb6bd',marginBottom:0}}>El catálogo remoto se conecta mediante Supabase y aplica filtros y paginación. Los datos técnicos deben validarse por variante antes de usarlos para cálculos profesionales.</p>
  </section>
 </section>;
}

function IsoStage({project,placed,selected,onSelect}){
 const W=Math.max(1,Number(project.stageW)||1),D=Math.max(1,Number(project.stageD)||1),H=Math.max(0,Number(project.stageH)||0.5);
 const unit=Math.min(300/(W+D),420/(W+D)),ox=360,oy=90;
 const pt=(x,y,z=0)=>({x:ox+(x-y)*unit,y:oy+(x+y)*unit*0.48-z*unit*0.9});
 const poly=points=>points.map(p=>p.x+','+p.y).join(' ');
 const A=pt(0,0),B=pt(W,0),C=pt(W,D),E=pt(0,D),Bb=pt(W,0,-H),Cb=pt(W,D,-H),Eb=pt(0,D,-H);
 const colors={SO:'#287a9b',LX:'#b37a2d',LED:'#8a60b5',VIDEO:'#4e75aa',DJ:'#34876d',CABLE:'#777d84',OTHER:'#777d84'};
 return <div style={{background:'#0c1012',border:'1px solid #454d54',borderRadius:8,padding:8,overflow:'auto'}}>
  <svg viewBox="0 0 720 470" role="img" aria-label="Vista isométrica del escenario y equipos" style={{width:'100%',minWidth:360,height:'auto',display:'block'}}>
   <polygon points={poly([B,C,Cb,Bb])} fill="#343a40" stroke="#717b84" strokeWidth="1.5"/>
   <polygon points={poly([E,C,Cb,Eb])} fill="#262c31" stroke="#717b84" strokeWidth="1.5"/>
   <polygon points={poly([A,B,C,E])} fill="#151a1e" stroke="#87929b" strokeWidth="1.5"/>
   <polyline points={poly([A,B,C,E,A])} fill="none" stroke="#87929b" strokeWidth="1.5"/>
   <text x="360" y="440" fill="#aeb6bd" fontSize="11" textAnchor="middle">ESCENARIO {W.toFixed(1)} × {D.toFixed(1)} m · altura {H.toFixed(1)} m</text>
   {placed.slice().sort((a,b)=>(Number(a.y)-Number(b.y))||(Number(a.x)-Number(b.x))).map(item=>{
    const x=Number(item.x)||0,y=Number(item.y)||0,w=Math.max(.05,Number(item.w)||.1),d=Math.max(.05,Number(item.d)||.1),h=Math.max(.05,Number(item.h)||.1);
    const b0=pt(x,y),b1=pt(x+w,y),b2=pt(x+w,y+d),b3=pt(x,y+d);
    const t0=pt(x,y,h),t1=pt(x+w,y,h),t2=pt(x+w,y+d,h),t3=pt(x,y+d,h);
    const color=colors[item.category]||colors.OTHER,active=item.uid===selected,cx=(t0.x+t1.x+t2.x+t3.x)/4,cy=(t0.y+t1.y+t2.y+t3.y)/4;
    return <g key={item.uid} onClick={()=>onSelect(item.uid)} style={{cursor:'pointer'}}>
     <polygon points={poly([b1,b2,t2,t1])} fill={color} opacity=".82" stroke={active?'#fff':'#20262b'} strokeWidth={active?3:1}/>
     <polygon points={poly([b3,b2,t2,t3])} fill={color} opacity=".62" stroke={active?'#fff':'#20262b'} strokeWidth={active?3:1}/>
     <polygon points={poly([t0,t1,t2,t3])} fill={color} opacity=".98" stroke={active?'#fff':'#d9e0e5'} strokeWidth={active?3:1}/>
     <text x={cx} y={cy} fill="#fff" fontSize="9" textAnchor="middle" dominantBaseline="middle">{item.category} ×{item.qty}</text>
    </g>;
   })}
  </svg>
 </div>;
}
