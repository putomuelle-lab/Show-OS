import React, { useMemo, useState } from 'react';

const shell = { display:'grid', gap:16 };
const panel = { background:'#191c1f', border:'1px solid #30353a', borderRadius:14, padding:20 };
const field = { display:'grid', gap:6, color:'#bfc5cb', fontSize:12 };
const input = { width:'100%', boxSizing:'border-box', background:'#101315', color:'#f3f4f5', border:'1px solid #3b4248', borderRadius:8, padding:'11px 12px', fontSize:14 };
const grid = { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))', gap:12 };
const metric = { background:'#111416', border:'1px solid #343a40', borderRadius:10, padding:14 };
const tabs = ['LAYHER','LX · ILUMINACIÓN','SO · SONIDO'];
const n = v => Math.max(0, Number(v) || 0);
function Field({label,value,onChange,unit=''}) { return <label style={field}>{label}<div style={{position:'relative'}}><input style={input} type="number" min="0" step="any" value={value} onChange={e=>onChange(e.target.value)}/>{unit && <span style={{position:'absolute',right:11,top:11,color:'#8d969e'}}>{unit}</span>}</div></label>; }
function Stat({label,value,note}) { return <div style={metric}><div style={{fontSize:11,color:'#9ba4ac',letterSpacing:'.08em'}}>{label}</div><strong style={{display:'block',fontSize:25,margin:'7px 0',color:'#f0b44d'}}>{value}</strong>{note && <small style={{color:'#9ba4ac'}}>{note}</small>}</div>; }

export function ProductionDesignSuite({ initialTool = 'layher' }) {
  const [tab,setTab] = useState(initialTool === 'lx' ? tabs[1] : initialTool === 'sound' ? tabs[2] : tabs[0]);
  const [lay,setLay] = useState({bays:'4',levels:'3',length:'2.07',width:'0.73',height:'2',decks:'1'});
  const [lx,setLx] = useState({fixtures:'24',watts:'350',channels:'16',universes:'2',circuit:'16'});
  const [so,setSo] = useState({tops:'6',subs:'4',audienceWidth:'30',audienceDepth:'25',impedance:'8'});
  const set = (setter,key) => value => setter(old=>({...old,[key]:value}));
  const L = Object.fromEntries(Object.entries(lay).map(([k,v])=>[k,n(v)]));
  const X = Object.fromEntries(Object.entries(lx).map(([k,v])=>[k,n(v)]));
  const S = Object.fromEntries(Object.entries(so).map(([k,v])=>[k,n(v)]));
  const layCalc = useMemo(()=>({
    area:L.bays*L.length*L.width,
    deckArea:L.bays*L.length*L.width*L.levels,
    standards:(L.bays+1)*2,
    ledgers:L.bays*2*L.levels,
    decks:L.bays*L.levels*L.decks
  }),[lay.bays,lay.levels,lay.length,lay.width,lay.decks]);
  const lxCalc = {totalPower:X.fixtures*X.watts, totalChannels:X.fixtures*X.channels, universes:Math.max(X.universes,Math.ceil(X.fixtures*X.channels/512)), circuits:X.circuit ? Math.ceil(X.fixtures*X.watts/(230*X.circuit)) : 0};
  const soCalc = {area:S.audienceWidth*S.audienceDepth, topsPerSide:Math.ceil(S.tops/2), subsPerSide:Math.ceil(S.subs/2)};
  const title = tab === tabs[0] ? 'Layher Structure Designer' : tab === tabs[1] ? 'LX Lighting Designer' : 'SO Sound System Designer';
  return <section style={shell}>
    <div style={panel}>
      <div style={{fontSize:11,letterSpacing:'.12em',color:'#e4b45e',fontWeight:800}}>SHOW OS · PRODUCTION DESIGN SUITE</div>
      <h2 style={{margin:'8px 0'}}>Diseño técnico de producción</h2>
      <p style={{color:'#aeb6bd',marginTop:0}}>Herramientas independientes para estructuras Layher, iluminación (LX) y sonido (SO). Los resultados son estimaciones preliminares, no sustituyen cálculos certificados ni diseño profesional.</p>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{tabs.map(t=><button key={t} onClick={()=>setTab(t)} style={{border:'1px solid '+(tab===t?'#e4b45e':'#3b4248'),background:tab===t?'#3b3020':'#111416',color:tab===t?'#f4c66d':'#d7dce0',borderRadius:9,padding:'10px 14px',fontWeight:700}}>{t}</button>)}</div>
    </div>
    <div style={panel}>
      <div style={{fontSize:11,color:'#e4b45e',letterSpacing:'.1em'}}>MÓDULO ACTIVO</div><h2 style={{margin:'6px 0 16px'}}>{title}</h2>
      {tab===tabs[0] && <>
        <p style={{color:'#aeb6bd'}}>Predimensionado geométrico de una retícula modular. Introduce número de vanos, niveles y dimensiones.</p>
        <div style={grid}>
          <Field label="Número de vanos" value={lay.bays} onChange={set(setLay,'bays')}/>
          <Field label="Niveles" value={lay.levels} onChange={set(setLay,'levels')}/>
          <Field label="Longitud de vano" value={lay.length} onChange={set(setLay,'length')} unit="m"/>
          <Field label="Ancho" value={lay.width} onChange={set(setLay,'width')} unit="m"/>
          <Field label="Altura por nivel" value={lay.height} onChange={set(setLay,'height')} unit="m"/>
          <Field label="Plataformas por vano/nivel" value={lay.decks} onChange={set(setLay,'decks')}/>
        </div>
        <div style={{...grid,marginTop:16}}>
          <Stat label="HUELLA" value={layCalc.area.toFixed(2)+' m²'}/>
          <Stat label="SUPERFICIE DECK ESTIMADA" value={layCalc.deckArea.toFixed(2)+' m²'}/>
          <Stat label="MONTANTES · ESTIMACIÓN" value={layCalc.standards}/>
          <Stat label="LARGUEROS · ESTIMACIÓN" value={layCalc.ledgers}/>
          <Stat label="PLATAFORMAS" value={layCalc.decks}/>
          <Stat label="ALTURA GEOMÉTRICA" value={(L.levels*L.height).toFixed(2)+' m'}/>
        </div>
        <div style={{marginTop:14,padding:12,background:'#382b1c',borderRadius:8,color:'#f2c77e',fontSize:13}}>Seguridad: no se calculan cargas, estabilidad, anclajes, viento, diagonales ni cumplimiento normativo. Antes de construir, un técnico competente debe validar el sistema Layher real, sus componentes, configuración y documentación del fabricante.</div>
      </>}
      {tab===tabs[1] && <>
        <p style={{color:'#aeb6bd'}}>Planificación inicial de parque, potencia, canales DMX y circuitos. El patch definitivo dependerá del modo de cada aparato.</p>
        <div style={grid}>
          <Field label="Número de luminarias" value={lx.fixtures} onChange={set(setLx,'fixtures')}/>
          <Field label="Potencia por luminaria" value={lx.watts} onChange={set(setLx,'watts')} unit="W"/>
          <Field label="Canales DMX por aparato" value={lx.channels} onChange={set(setLx,'channels')}/>
          <Field label="Universos previstos" value={lx.universes} onChange={set(setLx,'universes')}/>
          <Field label="Protección/circuito nominal" value={lx.circuit} onChange={set(setLx,'circuit')} unit="A"/>
        </div>
        <div style={{...grid,marginTop:16}}>
          <Stat label="POTENCIA CONECTADA" value={(lxCalc.totalPower/1000).toFixed(2)+' kW'}/>
          <Stat label="CANALES DMX" value={lxCalc.totalChannels}/>
          <Stat label="UNIVERSOS NECESARIOS" value={lxCalc.universes} note="512 slots por universo"/>
          <Stat label="CIRCUITOS TEÓRICOS" value={lxCalc.circuits} note="Estimación monofásica a 230 V"/>
        </div>
        <div style={{marginTop:14,padding:12,background:'#382b1c',borderRadius:8,color:'#f2c77e',fontSize:13}}>La estimación eléctrica no dimensiona cableado ni protecciones. Verifica corriente real, factor de potencia, arranques, distribución de fases, normativa y carga admisible con un electricista cualificado. El patch DMX requiere revisar personalidad y direcciones de cada fixture.</div>
      </>}
      {tab===tabs[2] && <>
        <p style={{color:'#aeb6bd'}}>Hoja de implantación de PA y subgraves con inventario y dimensiones de audiencia. No es un simulador electroacústico.</p>
        <div style={grid}>
          <Field label="Cajas principales (tops)" value={so.tops} onChange={set(setSo,'tops')}/>
          <Field label="Subgraves" value={so.subs} onChange={set(setSo,'subs')}/>
          <Field label="Ancho de audiencia" value={so.audienceWidth} onChange={set(setSo,'audienceWidth')} unit="m"/>
          <Field label="Fondo de audiencia" value={so.audienceDepth} onChange={set(setSo,'audienceDepth')} unit="m"/>
          <Field label="Impedancia nominal" value={so.impedance} onChange={set(setSo,'impedance')} unit="Ω"/>
        </div>
        <div style={{...grid,marginTop:16}}>
          <Stat label="ÁREA DE AUDIENCIA" value={soCalc.area.toFixed(0)+' m²'}/>
          <Stat label="TOPS POR LADO" value={soCalc.topsPerSide}/>
          <Stat label="SUBS POR LADO" value={soCalc.subsPerSide}/>
          <Stat label="CAJAS TOTALES" value={S.tops+S.subs}/>
        </div>
        <div style={{marginTop:14,padding:12,background:'#382b1c',borderRadius:8,color:'#f2c77e',fontSize:13}}>No se predicen SPL, cobertura, fase, tiempos, directividad ni límites de exposición. Para diseñar el sistema real hacen falta modelos de cajas, amplificación, DSP, geometría, alturas, obstáculos y predicción con software del fabricante.</div>
      </>}
    </div>
    <div style={{...panel,fontSize:12,color:'#aeb6bd'}}>Próxima fase: planos 2D/3D, bibliotecas de componentes por fabricante, exportación PDF/CSV, memorias técnicas, patch y listas de carga. Esta primera entrega incorpora formularios y cálculos preliminares locales; todavía no guarda proyectos en la nube.</div>
  </section>;
}
