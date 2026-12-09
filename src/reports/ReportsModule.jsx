import React,{useEffect,useMemo,useState} from 'react';
import {RefreshCw,Download,CalendarDays,BriefcaseBusiness,Users,Package,AlertTriangle,Truck,Wallet,CheckCircle2} from 'lucide-react';
import {supabase} from '../lib/supabase.js';
import {summaryToCsv} from './report-utils.js';

const METRICS=[
  ['events','Eventos','showos_events',null],
  ['projects','Proyectos','showos_projects',null],
  ['staff','Profesionales','showos_staff',null],
  ['inventory','Referencias de inventario','showos_inventory_items',null],
  ['incidents','Incidencias','showos_incidents',null],
  ['logistics','Movimientos logísticos','showos_logistics',null],
  ['finance','Movimientos económicos','showos_finance_entries',null]
];
const ICONS={events:CalendarDays,projects:BriefcaseBusiness,staff:Users,inventory:Package,incidents:AlertTriangle,logistics:Truck,finance:Wallet};

export function ReportsModule({session}){
  const [data,setData]=useState({});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [updatedAt,setUpdatedAt]=useState(null);

  const load=async()=>{
    if(!session?.user?.id)return;
    setLoading(true);setError('');
    const results=await Promise.all(METRICS.map(async([key,label,table])=>{
      const {count,error:queryError}=await supabase.from(table).select('id',{count:'exact',head:true}).eq('user_id',session.user.id);
      return [key,{label,count:queryError?null:count,error:queryError?.message||null}];
    }));
    setData(Object.fromEntries(results));
    setUpdatedAt(new Date());
    const missing=results.filter(([,value])=>value.error);
    if(missing.length)setError('Algunos informes no están disponibles. Comprueba las migraciones y permisos: '+missing.map(([key])=>key).join(', ')+'.');
    setLoading(false);
  };
  useEffect(()=>{load();},[session?.user?.id]);

  const rows=useMemo(()=>METRICS.map(([key,label])=>({
    area:label,metric:'Registros',value:data[key]?.count??'N/D',status:data[key]?.error?'No disponible':'Disponible'
  })),[data]);
  const exportCsv=()=>{
    if(!rows.length)return;
    const blob=new Blob([summaryToCsv(rows)],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download='show-os-informe-operativo-'+new Date().toISOString().slice(0,10)+'.csv';
    document.body.appendChild(anchor);anchor.click();anchor.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  if(!session?.user?.id)return <section className="panel placeholder"><h2>Sesión no disponible</h2><p>Vuelve a iniciar sesión en SHOW OS.</p></section>;

  const hasErrors=Object.values(data).some(item=>item.error);
  const total=Object.values(data).reduce((sum,item)=>sum+(item.count||0),0);
  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><span>Informes privados · Solo lectura</span></div>
    {error&&<div className="crm-alert error" role="alert">{error}</div>}
    <div className="panel crm-panel">
      <div className="crm-toolbar"><div><span className="eyebrow">CONTROL · VISIÓN OPERATIVA</span><h2>Informes y actividad</h2></div>
        <div className="crm-toolbar-actions"><button className="crm-cancel" onClick={load} disabled={loading}><RefreshCw size={14}/> Actualizar</button><button className="primary-btn" onClick={exportCsv} disabled={!Object.keys(data).length}><Download size={15}/> Exportar CSV</button></div>
      </div>
      <div className="report-total"><div><span className="eyebrow">REGISTROS EN MÓDULOS</span><strong>{loading?'…':hasErrors?'N/D':total.toLocaleString('es-ES')}</strong><small>{updatedAt?'Actualizado '+updatedAt.toLocaleString('es-ES'):'Esperando consulta'}</small></div><CheckCircle2 size={26}/></div>
      <div className="report-grid">{METRICS.map(([key,label])=>{
        const Icon=ICONS[key],item=data[key];
        return <article className="report-card" key={key}>
          <div className="report-card-top"><span><Icon size={17}/></span><small>{label}</small></div>
          <strong>{loading&&!item?'…':item?.count==null?'N/D':item.count.toLocaleString('es-ES')}</strong>
          <small className={item?.error?'report-error':'report-ok'}>{item?.error?'Migración pendiente / error':'Consulta disponible'}</small>
        </article>;
      })}</div>
      <div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>ÁREA</th><th>INDICADOR</th><th>VALOR</th><th>ESTADO</th></tr></thead>
        <tbody>{rows.map((row,index)=><tr key={index}><td>{row.area}</td><td>{row.metric}</td><td>{row.value}</td><td>{row.status}</td></tr>)}</tbody>
      </table></div>
      <div className="crm-foot">Informe de recuentos por módulo. No incluye importes, datos personales ni indicadores contables/fiscales. Los módulos sin migrar se muestran como N/D, nunca como cero.</div>
    </div>
  </section>;
}
