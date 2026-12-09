import React,{useMemo,useState} from 'react';
import {equipmentCatalog} from './showDesignCatalog.js';

const panel={background:'#191c1f',border:'1px solid #30353a',borderRadius:14,padding:16};
const field={display:'grid',gap:5,fontSize:12,color:'#bfc5cb'};
const input={width:'100%',boxSizing:'border-box',background:'#101315',color:'#f3f4f5',border:'1px solid #3b4248',borderRadius:8,padding:'9px 10px'};
const categories=['TODOS','SO','LX','LED'];
const defaults={SO:{w:1.2,d:0.8},LX:{w:0.6,d:0.6},LED:{w:0.5,d:0.5}};
const fmt=n=>Number(n||0).toLocaleString('es-ES',{maximumFractionDigits:2});
export function ShowDesign3DPro(){
 const [category,setCategory]=useState('TODOS'),[search,setSearch]=useState('');
 const [project,setProject]=useState({name:'Nuevo montaje',stageW:'12',stageD:'8',stageH:'1.2'});
 const [placed,setPlaced]=useState([]);
 const [selected,setSelected]=useState(null);
 const catalog=useMemo(()=>equipmentCatalog.filter(x=>(category==='TODOS'||x.category===category)&&[x.brand,x.model,x.type,x.origin].join(' ').toLowerCase().includes(search.toLowerCase())),[category,search]);
 const add=gear=>{const d=defaults[gear.category]||{w:1,d:1};const item={uid:Date.now()+Math.random(),catalogId:gear.id,category:gear.category,label:gear.brand+' '+gear.model,x:Math.max(0,(Number(project.stageW)-d.w)/2),y:Math.max(0,(Number(project.stageD)-d.d)/2),w:d.w,d:d.d,qty:1,angle:0};setPlaced(old=>[...old,item]);setSelected(item.uid);};
 const edit=(key,value)=>setPlaced(old=>old.map(x=>x.uid===selected?{...x,[key]:value}:x));
 const current=placed.find(x=>x.uid===selected);
 const totals=useMemo(()=>({SO:placed.filter(x=>x.category==='SO').reduce((a,x)=>a+Number(x.qty),0),LX:placed.filter(x=>x.category==='LX').reduce((a,x)=>a+Number(x.qty),0),LED:placed.filter(x=>x.category==='LED').reduce((a,x)=>a+Number(x.qty),0)}),[placed]);
 const scale=Math.min(34,620/Math.max(1,Number(project.stageW)),360/Math.max(1,Number(project.stageD)));
 const within=(x)=>x.x>=0&&x.y>=0&&x.x+x.w<=Number(project.stageW)&&x.y+x.d<=Number(project.stageD);
 return <section style={{display:'grid',gap:14}}>
  <header style={panel}><div style={{fontSize:11,color:'#e4b45e',letterSpacing:'.12em',fontWeight:800}}>SHOW OS · DISEÑO INTEGRAL DE MONTAJE</div><h2 style={{margin:'7px 0'}}>SHOW DESIGN 3D PRO</h2><p style={{color:'#aeb6bd',marginTop:0}}>Diseñador coordinado de sonido, iluminación y LED. Biblioteca inicial de equipos con referencias de fabricante. Esta versión genera una implantación 2D a escala; la vista 3D, los cálculos de cobertura y los patch avanzados son fases posteriores.</p>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:9}}>
    <label style={field}>Nombre del montaje<input style={input} value={project.name} onChange={e=>setProject(p=>({...p,name:e.target.value}))}/></label>
    <label style={field}>Ancho escenario (m)<input style={input} type="number" min="1" value={project.stageW} onChange={e=>setProject(p=>({...p,stageW:e.target.value}))}/></label>
    <label style={field}>Fondo escenario (m)<input style={input} type="number" min="1" value={project.stageD} onChange={e=>setProject(p=>({...p,stageD:e.target.value}))}/></label>
    <label style={field}>Altura escenario (m)<input style={input} type="number" min="0" value={project.stageH} onChange={e=>setProject(p=>({...p,stageH:e.target.value}))}/></label>
   </div>
  </header>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(290px,1fr))',gap:14}}>
   <section style={panel}><h3 style={{marginTop:0}}>Biblioteca de equipos</h3><input style={input} placeholder="Buscar marca, modelo, tipo…" value={search} onChange={e=>setSearch(e.target.value)}/><div style={{display:'flex',gap:6,flexWrap:'wrap',margin:'10px 0'}}>{categories.map(c=><button key={c} onClick={()=>setCategory(c)} style={{background:category===c?'#49391f':'#101416',border:'1px solid #41474d',borderRadius:7,color:'#eee',padding:'7px 10px'}}>{c}</button>)}</div>
    <div style={{maxHeight:520,overflowY:'auto',display:'grid',gap:8}}>{catalog.map(g=><article key={g.id} style={{background:'#101416',border:'1px solid #343a40',borderRadius:9,padding:10}}>
     <div style={{display:'flex',justifyContent:'space-between',gap:8,alignItems:'start'}}><div><small style={{color:'#e4b45e'}}>{g.category} · {g.origin}</small><b style={{display:'block',margin:'3px 0'}}>{g.brand} {g.model}</b><small style={{color:'#aeb6bd'}}>{g.type} · {g.year||'Año por verificar'}</small><p style={{fontSize:11,color:'#8f99a1',margin:'5px 0'}}>{g.spec}</p><a href={g.source} target="_blank" rel="noreferrer" style={{fontSize:11,color:'#9ec9ff'}}>Fabricante / ficha oficial ↗</a></div><button onClick={()=>add(g)} style={{background:'#d9a441',color:'#171717',border:0,borderRadius:7,padding:'8px 10px',fontWeight:800}}>Añadir</button></div>
    </article>)}</div><small style={{color:'#8f99a1'}}>Catálogo inicial: {equipmentCatalog.length} referencias. Las fichas marcadas como pendientes requieren confirmar variante, revisión y datos técnicos antes de usarlas para cálculo.</small>
   </section>
   <section style={panel}><h3 style={{marginTop:0}}>Plano de implantación · vista superior</h3><div style={{display:'flex',gap:12,flexWrap:'wrap',fontSize:11,color:'#aeb6bd',marginBottom:8}}><span>SO: {totals.SO}</span><span>LX: {totals.LX}</span><span>LED: {totals.LED}</span><span>Total: {placed.reduce((a,x)=>a+Number(x.qty),0)}</span></div>
    <div style={{background:'#0c1012',border:'1px solid #454d54',borderRadius:8,padding:8,overflow:'auto'}}><div style={{position:'relative',width:Number(project.stageW)*scale,height:Number(project.stageD)*scale,minWidth:180,backgroundImage:'linear-gradient(#293137 1px,transparent 1px),linear-gradient(90deg,#293137 1px,transparent 1px)',backgroundSize:(scale)+'px '+(scale)+'px',border:'1px solid #66717a',boxSizing:'content-box'}}>
     <div style={{position:'absolute',top:3,left:5,fontSize:10,color:'#aeb6bd'}}>FONDO / ESCENARIO</div>
     {placed.map(x=><button key={x.uid} onClick={()=>setSelected(x.uid)} title={x.label} style={{position:'absolute',left:x.x*scale,top:x.y*scale,width:Math.max(15,x.w*scale),height:Math.max(15,x.d*scale),background:x.category==='SO'?'#286b89':x.category==='LX'?'#9b6b27':'#5e4d9d',border:selected===x.uid?'2px solid white':'1px solid #d5dbe0',borderRadius:4,color:'white',fontSize:9,overflow:'hidden',padding:2,transform:'rotate('+x.angle+'deg)'}}>{x.category} · {x.qty}</button>)}
    </div></div>
    <div style={{fontSize:11,color:'#9ba4ac',marginTop:7}}>Escala visual orientativa · rejilla de 1 m · los bloques se pueden seleccionar y editar sus coordenadas y dimensiones.</div>
    {current?<div style={{marginTop:14,borderTop:'1px solid #343a40',paddingTop:12}}><div style={{display:'flex',justifyContent:'space-between'}}><b>{current.label}</b><button onClick={()=>{setPlaced(p=>p.filter(x=>x.uid!==selected));setSelected(null);}} style={{background:'transparent',color:'#ef9285',border:'1px solid #68413c',borderRadius:6,padding:'5px 8px'}}>Quitar</button></div><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(70px,1fr))',gap:8,marginTop:10}}>{[['x','X (m)'],['y','Y (m)'],['w','Ancho (m)'],['d','Fondo (m)'],['qty','Cantidad'],['angle','Giro (°)']].map(([k,l])=><label key={k} style={field}>{l}<input style={input} type="number" value={current[k]} onChange={e=>edit(k,e.target.value)}/></label>)}</div><div style={{fontSize:12,marginTop:8,color:within(current)?'#a6d9a5':'#ff9b8e'}}>{within(current)?'Dentro del perímetro del escenario':'Aviso: equipo fuera del perímetro del escenario'}</div></div>:<p style={{color:'#9ba4ac',fontSize:12}}>Añade un equipo de la biblioteca y selecciónalo en el plano para editar su posición.</p>}
   </section>
  </div>
  <section style={panel}><h3 style={{marginTop:0}}>Lista de material del montaje</h3>{placed.length===0?<p style={{color:'#9ba4ac'}}>Todavía no hay equipos colocados.</p>:<div style={{display:'grid',gap:6}}>{placed.map(x=><div key={x.uid} style={{display:'flex',justifyContent:'space-between',gap:8,borderBottom:'1px solid #343a40',padding:'7px 0',fontSize:12}}><span>{x.category} · {x.label}</span><b>× {x.qty}</b></div>)}</div>}
   <p style={{fontSize:11,color:'#aeb6bd',marginBottom:0}}>Pendiente de siguientes versiones: render 3D navegable, librerías GDTF/DMX y EASE/GLL, predicción acústica y fotométrica, cálculo LED de resolución/refresh/procesado, rigging, cableado, potencia, exportación CAD/PDF y guardado de proyectos.</p>
  </section>
 </section>;
}
