import React, { useMemo, useState } from 'react';

const presets = {
  'Furgoneta L1H1': { length:2.55,width:1.65,height:1.35,payload:900 },
  'Furgoneta L2H2': { length:3.10,width:1.75,height:1.90,payload:1200 },
  'Camión 7.5 t': { length:6.00,width:2.40,height:2.40,payload:2500 },
  'Camión rígido 12 t': { length:7.20,width:2.45,height:2.50,payload:6000 },
  'Tráiler estándar': { length:13.60,width:2.45,height:2.70,payload:24000 },
  'Tráiler mega': { length:13.60,width:2.45,height:3.00,payload:24000 }
};
const box={background:'#191c1f',border:'1px solid #30353a',borderRadius:14,padding:18};
const field={display:'grid',gap:6,fontSize:12,color:'#bfc5cb'};
const input={width:'100%',boxSizing:'border-box',background:'#101315',color:'#f3f4f5',border:'1px solid #3b4248',borderRadius:8,padding:'10px 11px'};
const grid={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:10};
const num=v=>Math.max(0,Number(v)||0);
const fmt=v=>Number(v).toLocaleString('es-ES',{maximumFractionDigits:2});
function F({label,value,onChange,unit=''}){return <label style={field}>{label}<div style={{position:'relative'}}><input style={input} type="number" min="0" step="any" value={value} onChange={e=>onChange(e.target.value)}/>{unit&&<span style={{position:'absolute',right:9,top:10,color:'#89939b'}}>{unit}</span>}</div></label>;}
function S({label,value}){return <div style={{background:'#101416',border:'1px solid #343a40',borderRadius:9,padding:12}}><small style={{color:'#9ba4ac'}}>{label}</small><strong style={{display:'block',fontSize:23,color:'#f0b44d',marginTop:5}}>{value}</strong></div>;}
const blank={name:'Flightcase / material',qty:'1',length:'0.6',width:'0.4',height:'0.4',weight:'25',stackable:true};
export function CargoCubeTool(){
 const [vehicle,setVehicle]=useState('Furgoneta L2H2');
 const [dims,setDims]=useState(presets['Furgoneta L2H2']);
 const [items,setItems]=useState([{...blank,id:1}]);
 const [next,setNext]=useState(2);
 const [allowRotate,setAllowRotate]=useState(true);
 const choose=v=>{setVehicle(v);setDims(presets[v]||dims);};
 const update=(id,key,value)=>setItems(old=>old.map(x=>x.id===id?{...x,[key]:value}:x));
 const add=()=>{setItems(old=>[...old,{...blank,id:next}]);setNext(x=>x+1);};
 const remove=id=>setItems(old=>old.filter(x=>x.id!==id));
 const calc=useMemo(()=>{
  const volume=items.reduce((a,x)=>a+num(x.qty)*num(x.length)*num(x.width)*num(x.height),0);
  const weight=items.reduce((a,x)=>a+num(x.qty)*num(x.weight),0);
  const cargoVol=num(dims.length)*num(dims.width)*num(dims.height);
  const floorArea=num(dims.length)*num(dims.width);
  const cargoArea=items.reduce((a,x)=>a+num(x.qty)*num(x.length)*num(x.width),0);
  return {volume,weight,cargoVol,floorArea,volumePct:cargoVol?volume/cargoVol*100:0,weightPct:num(dims.payload)?weight/num(dims.payload)*100:0,areaPct:floorArea?cargoArea/floorArea*100:0,remainingWeight:num(dims.payload)-weight};
 },[items,dims]);
 const status=calc.weightPct>100?'SOBREPESO':calc.volumePct>100?'EXCESO DE VOLUMEN':calc.areaPct>100?'HUELLA SUPERIOR A LA PLANTA':'DENTRO DE LOS LÍMITES TEÓRICOS';
 return <section style={{display:'grid',gap:15}}>
  <div style={box}><div style={{fontSize:11,color:'#e4b45e',letterSpacing:'.1em',fontWeight:800}}>SHOW OS · LOGÍSTICA</div><h2 style={{margin:'7px 0'}}>Cargo Cube PRO</h2><p style={{color:'#aeb6bd',marginTop:0}}>Cubicaje preliminar de material audiovisual según vehículo, dimensiones, peso y cantidad. Permite comparar furgoneta, camión y tráiler.</p>
   <div style={grid}>
    <label style={field}>Tipo de vehículo<select style={input} value={vehicle} onChange={e=>choose(e.target.value)}>{Object.keys(presets).map(x=><option key={x}>{x}</option>) }<option value="Personalizado">Personalizado</option></select></label>
    {['length','width','height','payload'].map((k,i)=><F key={k} label={['Largo interior','Ancho interior','Alto interior','Carga útil máxima'][i]} value={dims[k]} unit={i===3?'kg':'m'} onChange={v=>{setVehicle('Personalizado');setDims(old=>({...old,[k]:v}));}}/>)}
   </div>
   <p style={{fontSize:11,color:'#8f99a1'}}>Usa medidas interiores útiles reales del vehículo y la carga útil indicada en su documentación, descontando ocupantes, equipamiento fijo y otros elementos.</p>
  </div>
  <div style={box}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}><h3 style={{margin:0}}>Material a cargar</h3><button onClick={add} style={{background:'#d9a441',color:'#151515',border:0,borderRadius:8,padding:'9px 13px',fontWeight:800}}>＋ Añadir bulto</button></div>
   <div style={{display:'grid',gap:12,marginTop:14}}>{items.map((x,i)=><div key={x.id} style={{border:'1px solid #343a40',borderRadius:10,padding:12}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}><b style={{color:'#e6b65b'}}>Bulto {i+1}</b><button onClick={()=>remove(x.id)} style={{background:'transparent',color:'#e78b7e',border:'1px solid #68413c',borderRadius:7,padding:'5px 9px'}}>Eliminar</button></div>
    <label style={{...field,marginTop:9}}>Descripción<input style={input} value={x.name} onChange={e=>update(x.id,'name',e.target.value)}/></label>
    <div style={{...grid,marginTop:9}}>
     <F label="Cantidad" value={x.qty} onChange={v=>update(x.id,'qty',v)}/>
     <F label="Largo" value={x.length} unit="m" onChange={v=>update(x.id,'length',v)}/>
     <F label="Ancho" value={x.width} unit="m" onChange={v=>update(x.id,'width',v)}/>
     <F label="Alto" value={x.height} unit="m" onChange={v=>update(x.id,'height',v)}/>
     <F label="Peso por unidad" value={x.weight} unit="kg" onChange={v=>update(x.id,'weight',v)}/>
    </div>
    <div style={{fontSize:12,color:'#aeb6bd',marginTop:9}}>Volumen total: {fmt(num(x.qty)*num(x.length)*num(x.width)*num(x.height))} m³ · Peso total: {fmt(num(x.qty)*num(x.weight))} kg</div>
   </div>)}</div>
   <label style={{display:'flex',gap:8,alignItems:'center',marginTop:12,color:'#bfc5cb',fontSize:12}}><input type="checkbox" checked={allowRotate} onChange={e=>setAllowRotate(e.target.checked)}/> Permitir girar bultos al planificar (solo preferencia; no modifica el cálculo volumétrico)</label>
  </div>
  <div style={box}><h3 style={{marginTop:0}}>Resumen de cubicaje</h3><div style={grid}>
   <S label="VOLUMEN CARGA" value={fmt(calc.volume)+' m³'}/><S label="VOLUMEN VEHÍCULO" value={fmt(calc.cargoVol)+' m³'}/><S label="OCUPACIÓN VOLUMÉTRICA" value={fmt(calc.volumePct)+' %'}/><S label="PESO TOTAL" value={fmt(calc.weight)+' kg'}/><S label="CARGA ÚTIL" value={fmt(dims.payload)+' kg'}/><S label="MARGEN DE PESO" value={fmt(calc.remainingWeight)+' kg'}/>
  </div>
  <div style={{marginTop:13,background:calc.weightPct>100||calc.volumePct>100?'#472522':'#253526',padding:12,borderRadius:8,color:'#f1d5a0',fontWeight:800}}>{status}</div>
  <div style={{display:'grid',gap:8,marginTop:12}}>
   {[['Volumen',calc.volumePct],['Peso',calc.weightPct],['Huella de suelo (estimación)',calc.areaPct]].map(([label,p])=><div key={label}><div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'#bfc5cb'}}><span>{label}</span><b>{fmt(p)} %</b></div><div style={{height:8,background:'#343a40',borderRadius:9,overflow:'hidden'}}><div style={{height:'100%',width:Math.min(100,Math.max(0,p))+'%',background:p>100?'#e26f61':'#d9a441'}}/></div></div>)}
  </div>
  <p style={{fontSize:11,color:'#aeb6bd',lineHeight:1.5}}>Importante: el porcentaje de volumen no demuestra que los bultos quepan físicamente. Esta herramienta no resuelve el empaquetado 3D ni verifica puertas, pasos de rueda, reparto por ejes, centro de gravedad, estiba, amarres o límites legales. Comprueba el plano de carga y la documentación del vehículo antes de salir.</p>
  </div>
 </section>;
}
