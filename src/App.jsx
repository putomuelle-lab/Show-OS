import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import {
  LayoutDashboard, Users, BriefcaseBusiness, CalendarDays,
  Package, Truck, ClipboardList, Wallet, Settings, Search,
  Bell, Plus, ArrowUpRight, Activity, Clock3, Menu, X,
  MonitorPlay, ChevronRight, CircleCheck, CircleAlert,
  HardHat, Building2, FileText, Globe
} from 'lucide-react';

const modules = [
  { name: 'Dashboard', icon: LayoutDashboard, group: 'GENERAL' },
  { name: 'CRM · Clientes', icon: Users, group: 'GESTIÓN' },
  { name: 'Empresas', icon: Building2, group: 'GESTIÓN' },
  { name: 'Eventos', icon: CalendarDays, group: 'OPERACIONES' },
  { name: 'Proyectos', icon: BriefcaseBusiness, group: 'OPERACIONES' },
  { name: 'Personal', icon: HardHat, group: 'OPERACIONES' },
  { name: 'Inventario', icon: Package, group: 'RECURSOS' },
  { name: 'Logística', icon: Truck, group: 'RECURSOS' },
  { name: 'Incidencias', icon: ClipboardList, group: 'CONTROL' },
  { name: 'Finanzas', icon: Wallet, group: 'CONTROL' },
  { name: 'Informes', icon: FileText, group: 'CONTROL' },
  { name: 'Agente Web', icon: Globe, group: 'SISTEMA' },
  { name: 'Configuración', icon: Settings, group: 'SISTEMA' }
];

const events = [
  { title: 'Congreso corporativo', client: 'Cliente de demostración', date: '12 DIC 2026', status: 'En preparación', color: 'orange' },
  { title: 'Producción audiovisual', client: 'Cliente de demostración', date: '15 DIC 2026', status: 'Confirmado', color: 'green' },
  { title: 'Montaje pantalla LED', client: 'Cliente de demostración', date: '18 DIC 2026', status: 'Pendiente', color: 'blue' }
];

function App() {
  const [active, setActive] = useState('Dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [adminSession, setAdminSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  useEffect(() => {
    if (!supabase) { setAuthChecked(true); return; }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data?.session || null;
      if (session?.user?.email?.toLowerCase() === 'putomuelle@gmail.com') setAdminSession(session);
      else if (session) supabase.auth.signOut();
      setAuthChecked(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email?.toLowerCase() === 'putomuelle@gmail.com') {
        setAdminSession(session);
      } else {
        setAdminSession(null);
      }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const handleAdminLogin = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    setLoginBusy(true); setLoginError('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'putomuelle@gmail.com',
      password: loginPassword
    });
    setLoginBusy(false);
    if (error) setLoginError(error.message);
    else if (data?.user?.email?.toLowerCase() !== 'putomuelle@gmail.com') {
      await supabase.auth.signOut();
      setLoginError('Esta cuenta no está autorizada.');
    } else {
      setLoginPassword('');
    }
  };

  const filtered = modules.filter(m => m.name.toLowerCase().includes(query.toLowerCase()));

  if (!authChecked) return <div className="app-shell"><main className="main"><section className="panel crm-auth"><h2>SHOW OS</h2><p>Comprobando acceso seguro…</p></section></main></div>;
  if (!adminSession) return <div className="app-shell"><main className="main"><section className="panel crm-auth">
    <div className="eyebrow">ACCESO PRIVADO · ADMINISTRADOR</div>
    <h2>Acceso a SHOW OS</h2>
    <p>Introduce la contraseña de administrador de putomuelle@gmail.com.</p>
    {loginError && <div className="crm-alert error">{loginError}</div>}
    <form className="crm-auth-form" onSubmit={handleAdminLogin}>
      <label>Correo electrónico<input type="email" value="putomuelle@gmail.com" readOnly /></label>
      <label>Contraseña<input type="password" required autoComplete="current-password" value={loginPassword} onChange={event => setLoginPassword(event.target.value)} /></label>
      <button className="primary-btn" type="submit" disabled={loginBusy}>{loginBusy ? 'Comprobando…' : 'Entrar en SHOW OS'}</button>
    </form>
  </section></main></div>;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">S<span>O</span></div>
          <div><strong>SHOW OS</strong><small>OPERATIONS SYSTEM</small></div>
          <button className="close-mobile" onClick={() => setMobileOpen(false)}><X size={19}/></button>
        </div>

        <div className="workspace">
          <div className="workspace-icon"><MonitorPlay size={19}/></div>
          <div><b>SHOW OS HQ</b><small>Espacio de trabajo</small></div>
          <ChevronRight size={16}/>
        </div>

        <div className="nav-search"><Search size={16}/><input placeholder="Buscar módulo..." value={query} onChange={e => setQuery(e.target.value)}/></div>

        <nav>
          {['GENERAL','GESTIÓN','OPERACIONES','RECURSOS','CONTROL','SISTEMA'].map(group => {
            const items = filtered.filter(m => m.group === group);
            if (!items.length) return null;
            return <div className="nav-group" key={group}>
              <div className="nav-label">{group}</div>
              {items.map(item => {
                const Icon = item.icon;
                return <button key={item.name} className={`nav-item ${active === item.name ? 'active' : ''}`}
                  onClick={() => {setActive(item.name);setMobileOpen(false);}}>
                  <Icon size={17}/><span>{item.name}</span>
                  {item.name === 'Incidencias' && <i className="nav-count">2</i>}
                </button>;
              })}
            </div>;
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status"><span className="status-dot"/> Sistema de interfaz activo</div>
          <div className="profile">
            <div className="avatar">M</div>
            <div><b>Administrador</b><small>SHOW OS · Local</small></div>
            <Settings size={17}/>
          </div>
          <div className="byline">SHOW OS <span>BY MUELLE</span></div>
          <a className="ecosystem-link" href="https://academy.muelleaudiovisuales.com" target="_blank" rel="noopener noreferrer">Academy · Formación técnica <span>↗</span></a>
        </div>
      </aside>

      {mobileOpen && <button className="scrim" onClick={() => setMobileOpen(false)} aria-label="Cerrar menú"/>}

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button>
          <div className="breadcrumb">SHOW OS <span>/</span> <b>{active}</b></div>
          <div className="top-actions">
            <span className="date-label">SÁBADO, 5 DICIEMBRE 2026</span>
            <button className="icon-btn" aria-label="Notificaciones"><Bell size={18}/><i/></button>
            <div className="top-avatar">M</div>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span/> CENTRO DE OPERACIONES</div>
              <h1>{active === 'Dashboard' ? 'Panel de control' : active}</h1>
              <p>{active === 'Dashboard' ? 'Visión general de la actividad y operaciones.' : `Área de trabajo de ${active}.`}</p>
            </div>
            <button className="primary-btn" onClick={() => alert('El módulo de creación se conectará en la siguiente fase.')}><Plus size={17}/> Nueva operación</button>
          </section>

          {active === 'Dashboard' ? <>
            <section className="metrics">
              <Metric icon={CalendarDays} label="Eventos activos" value="08" detail="Cartera de demostración" trend="+2 este mes"/>
              <Metric icon={BriefcaseBusiness} label="Proyectos" value="12" detail="Datos de ejemplo" trend="En seguimiento"/>
              <Metric icon={Users} label="Personal" value="24" detail="Capacidad de equipo" trend="Plantilla demo"/>
              <Metric icon={CircleAlert} label="Incidencias" value="02" detail="Pendientes de revisión" trend="Requieren atención" warning/>
            </section>

            <section className="dashboard-grid">
              <div className="panel events-panel">
                <div className="panel-heading"><div><span className="eyebrow">AGENDA OPERATIVA</span><h2>Próximos eventos</h2></div><button className="text-btn" onClick={() => setActive('Eventos')}>Ver todos <ArrowUpRight size={15}/></button></div>
                <div className="event-list">
                  {events.map((event,i) => <div className="event-row" key={event.title}>
                    <div className="event-date"><b>{event.date.split(' ')[0]}</b><small>{event.date.split(' ')[1]}</small></div>
                    <div className="event-info"><b>{event.title}</b><small>{event.client}</small></div>
                    <span className={`pill ${event.color}`}>{event.status}</span>
                    <ChevronRight size={16} className="event-arrow"/>
                  </div>)}
                </div>
                <div className="demo-note">Contenido de muestra · No representa operaciones reales</div>
              </div>

              <div className="panel activity-panel">
                <div className="panel-heading"><div><span className="eyebrow">ESTADO DEL SISTEMA</span><h2>Actividad</h2></div><Activity size={19} className="muted"/></div>
                <div className="activity-item"><span className="activity-icon green-bg"><CircleCheck size={16}/></span><div><b>Interfaz iniciada</b><small>Entorno local de desarrollo</small></div><Clock3 size={14}/></div>
                <div className="activity-item"><span className="activity-icon orange-bg"><ClipboardList size={16}/></span><div><b>Módulos preparados</b><small>Navegación inicial disponible</small></div><Clock3 size={14}/></div>
                <div className="activity-item"><span className="activity-icon blue-bg"><Settings size={16}/></span><div><b>Conexiones pendientes</b><small>Base de datos y autenticación</small></div><Clock3 size={14}/></div>
                <div className="system-card"><div className="system-card-top"><span>ENTORNO</span><span className="local-tag">LOCAL</span></div><b>SHOW OS Foundation</b><small>Primera versión · Sin datos reales</small></div>
              </div>
            </section>

            <section className="panel modules-panel">
              <div className="panel-heading"><div><span className="eyebrow">ECOSISTEMA SHOW OS</span><h2>Áreas de gestión</h2></div><span className="module-total">12 MÓDULOS</span></div>
              <div className="module-grid">
                {modules.slice(1).map(item => {const Icon=item.icon;return <button className="module-card" key={item.name} onClick={() => setActive(item.name)}>
                  <span className="module-icon"><Icon size={19}/></span><b>{item.name}</b><ArrowUpRight size={15} className="module-arrow"/>
                </button>;})}
              </div>
            </section>
          </> : active === 'CRM · Clientes' ? <CRM/> : active === 'Agente Web' ? <TinyFishAgent/> : <section className="panel placeholder">
            <div className="placeholder-icon"><ClipboardList size={27}/></div>
            <h2>Módulo {active}</h2>
            <p>La estructura de navegación está preparada. En la siguiente fase añadiremos formularios, registros, filtros, permisos y almacenamiento real.</p>
            <span className="pill orange">EN CONSTRUCCIÓN</span>
          </section>}

          <footer>SHOW OS <span>BY MUELLE</span><small>Plataforma independiente · Foundation 0.1.0</small></footer>
        </div>
      </main>
    </div>
  );
}



function TinyFishAgent() {
  const [endpoint,setEndpoint]=useState(()=>sessionStorage.getItem('showos_agent_endpoint')||'https://show-os-tinyfish-gateway.putomuelle.workers.dev/api/agent');
  const [accessCode,setAccessCode]=useState(()=>sessionStorage.getItem('showos_agent_access')||sessionStorage.getItem('showos_tinyfish_access')||'');
  const [query,setQuery]=useState('');
  const [pageUrl,setPageUrl]=useState('');
  const [taskUrl,setTaskUrl]=useState('');
  const [goal,setGoal]=useState('');
  const [browserUrl,setBrowserUrl]=useState('');
  const [browserGoal,setBrowserGoal]=useState('');
  const [history,setHistory]=useState([]);
  const [missionGoal,setMissionGoal]=useState('');
  const [missionPlan,setMissionPlan]=useState(null);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [result,setResult]=useState('');
  const save=()=>{
    const base=endpoint.trim().replace(/\/$/,'');
    if(!base.startsWith('https://')||!accessCode.trim())throw new Error('Indica la URL HTTPS del Worker terminada en /api/agent y el código de acceso.');
    sessionStorage.setItem('showos_agent_endpoint',base);
    sessionStorage.setItem('showos_agent_access',accessCode.trim());
    return base;
  };
  const call=async(path,body)=>{
    const base=save();
    const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'X-SHOWOS-ACCESS-CODE':accessCode.trim(),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
    const data=await response.json().catch(()=>({error:'Respuesta no válida del agente.'}));
    if(!response.ok)throw new Error(data.error||'Error '+response.status);
    return data;
  };
  const run=async(label,path,body)=>{
    setBusy(true);setStatus(label);setResult('');
    try{const data=await call(path,body);setResult(JSON.stringify(data,null,2));setStatus('SHOW OS Agent · solicitud completada');}
    catch(error){setStatus('No se pudo completar');setResult(error.message||'Error de conexión');}
    finally{setBusy(false);}
  };
  const createMissionPlan=async()=>{
    setBusy(true);setStatus('SHOW OS Agent está planificando la misión…');setMissionPlan(null);
    try{const data=await call('/plan',{goal:missionGoal});setMissionPlan(data);setStatus('Plan creado y guardado · '+data.id);const tasks=await call('/tasks');setHistory(tasks.tasks||[]);}
    catch(error){setStatus('No se pudo planificar');setResult(error.message||'Error de planificación.');}
    finally{setBusy(false);}
  };
  const refreshHistory=async()=>{
    setBusy(true);
    try{const data=await call('/tasks');setHistory(data.tasks||[]);setStatus('Historial de misiones actualizado.');}
    catch(error){setStatus(error.message||'No se pudo leer el historial.');}
    finally{setBusy(false);}
  };
  const runBrowserMission=async()=>{
    setBusy(true);setStatus('SHOW OS Agent está navegando y recopilando evidencias…');setResult('');
    try{
      const data=await call('/browser',{url:browserUrl,goal:browserGoal});
      setResult(JSON.stringify(data,null,2));
      setStatus('Misión completada · '+(data.taskId||'resultado recibido'));
      const tasks=await call('/tasks');setHistory(tasks.tasks||[]);
    }catch(error){setStatus('La misión no pudo completarse');setResult(error.message||'Error del navegador.');}
    finally{setBusy(false);}
  };
  const field={display:'block',width:'100%',boxSizing:'border-box',marginTop:7,marginBottom:15,padding:'12px 13px',borderRadius:9,border:'1px solid #34383d',background:'#151719',color:'#f4f4f4',font:'inherit'};
  const label={display:'block',fontSize:12,fontWeight:700,color:'#b7bdc4'};
  const panel={background:'#191c1f',border:'1px solid #30353a',borderRadius:14,padding:20,marginBottom:16};
  const button={border:0,borderRadius:9,padding:'11px 15px',background:'#d69a36',color:'#171717',fontWeight:800,cursor:'pointer',marginRight:8,marginBottom:8};
  return <section>
    <div className="panel" style={panel}>
      <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:16}}><img src="/show-os-agent-logo.svg" alt="SHOW OS CAMPUS" style={{width:104,height:104,objectFit:"contain",borderRadius:14,flexShrink:0}}/><div><div className="eyebrow">AGENTE WEB NATIVO · SHOW OS</div><h2 style={{margin:"6px 0"}}>SHOW OS Agent</h2><span style={{fontSize:12,color:"#d9b84e",letterSpacing:2,fontWeight:800}}>SHOW OS CAMPUS</span></div></div>
      <p>Agente propio para buscar, navegar hasta cinco páginas públicas, guardar misiones y generar informes con IA. Usa Cloudflare Browser Run y tareas persistentes; no necesita una API Key de TinyFish.</p>
      <label style={label}>URL del Worker<input style={field} type="url" value={endpoint} onChange={e=>setEndpoint(e.target.value)} placeholder="https://show-os-agent.tu-cuenta.workers.dev/api/agent"/></label>
      <label style={label}>Código de acceso privado<input style={field} type="password" value={accessCode} onChange={e=>setAccessCode(e.target.value)} placeholder="Código privado del Worker" autoComplete="off"/></label>
      <button style={button} disabled={busy} onClick={()=>{try{save();setStatus('Conexión SHOW OS guardada en esta sesión.');}catch(e){setStatus(e.message);}}}>Guardar conexión</button>
      <button style={{...button,background:'#3c444b',color:'#fff'}} disabled={busy} onClick={()=>run('Comprobando SHOW OS Agent…','/health')}>Comprobar conexión</button>
      <span role="status" style={{fontSize:12,color:'#c4cbd1'}}>{status}</span>
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">INVESTIGACIÓN WEB</div>
      <label style={label}>Qué quieres investigar<input style={field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ej.: manuales y novedades de NovaStar H9"/></label>
      <button style={button} disabled={busy} onClick={()=>run('Buscando en Internet…','/search',{query})}>Buscar en Internet</button>
      <label style={label}>Página pública que quieres leer<input style={field} type="url" value={pageUrl} onChange={e=>setPageUrl(e.target.value)} placeholder="https://…"/></label>
      <button style={{...button,background:'#3c444b',color:'#fff'}} disabled={busy} onClick={()=>run('Leyendo página…','/read',{url:pageUrl})}>Leer y extraer contenido</button>
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">ANÁLISIS ASISTIDO POR IA</div>
      <label style={label}>Página inicial<input style={field} type="url" value={taskUrl} onChange={e=>setTaskUrl(e.target.value)} placeholder="https://…"/></label>
      <label style={label}>Objetivo del análisis<textarea style={{...field,minHeight:110,resize:'vertical'}} value={goal} onChange={e=>setGoal(e.target.value)} placeholder="Ej.: extrae especificaciones oficiales, diferencias entre versiones y enlaces a manuales…"/></label>
      <button style={button} disabled={busy} onClick={()=>run('Investigando y analizando…','/run',{url:taskUrl,goal})}>Investigar con SHOW OS Agent</button>
      <p style={{fontSize:12,color:'#aeb5bc'}}>Esta versión lee y analiza contenido público. No inicia sesión, no envía formularios ni realiza compras o publicaciones.</p>
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">CENTRO DE MISIONES · PLANIFICACIÓN</div>
      <h3>Planificador de operaciones</h3>
      <p style={{fontSize:13,color:"#b7bdc4"}}>Describe el resultado que necesitas. El agente lo divide en pasos verificables, identifica riesgos y marca las acciones que requieren tu aprobación.</p>
      <label style={label}>Objetivo de la misión<textarea style={{...field,minHeight:100,resize:"vertical"}} value={missionGoal} onChange={e=>setMissionGoal(e.target.value)} placeholder="Ej.: preparar un informe técnico comparando tres procesadores LED para una producción…"/></label>
      <button style={button} disabled={busy||missionGoal.trim().length<8} onClick={createMissionPlan}>Planificar misión</button>
      {missionPlan&&<div style={{marginTop:12}}><button style={button} disabled={busy||!missionPlan.id} onClick={async()=>{setBusy(true);setStatus("Ejecutando pasos de investigación autorizados…");try{const data=await call("/execute",{taskId:missionPlan.id});setMissionPlan({...missionPlan,execution:data.execution,status:data.status});setResult(JSON.stringify(data,null,2));setStatus("Misión "+data.status);const tasks=await call("/tasks");setHistory(tasks.tasks||[]);}catch(error){setStatus("No se pudo ejecutar el plan");setResult(error.message||"Error de ejecución");}finally{setBusy(false);}}}>Ejecutar pasos permitidos</button><h4>{missionPlan.plan?.title||"Plan de misión"}</h4><p>{missionPlan.plan?.objective}</p>{(missionPlan.plan?.steps||[]).map((step,index)=><div key={step.id} style={{padding:"10px 0",borderBottom:"1px solid #34383d"}}><b>{index+1}. {step.title}</b><div style={{fontSize:12,color:"#aeb5bc",marginTop:4}}>{step.action} · {step.success_criteria}</div><div style={{fontSize:11,color:step.approval_required?"#f0c66a":"#9cc9a5",marginTop:4}}>{step.approval_required?"Requiere aprobación humana":"Investigación permitida"}</div></div>)}{(missionPlan.plan?.risks||[]).length>0&&<p style={{fontSize:12,color:"#e4c27a"}}>Riesgos: {missionPlan.plan.risks.join(" · ")}</p>}</div>}
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">MODO AUTÓNOMO · NAVEGADOR REAL</div>
      <h3>Misiones autónomas</h3>
      <p style={{fontSize:13,color:'#b7bdc4'}}>El agente abre un navegador remoto, recorre páginas públicas relevantes, recoge evidencias y redacta un informe. Las acciones de envío, compra, publicación o cambios de cuenta permanecen bloqueadas.</p>
      <label style={label}>Página inicial<input style={field} type="url" value={browserUrl} onChange={e=>setBrowserUrl(e.target.value)} placeholder="https://fabricante.com/soporte"/></label>
      <label style={label}>Misión que debe completar<textarea style={{...field,minHeight:100,resize:'vertical'}} value={browserGoal} onChange={e=>setBrowserGoal(e.target.value)} placeholder="Investiga manuales oficiales, especificaciones técnicas y procedimientos de configuración…"/></label>
      <button style={button} disabled={busy} onClick={runBrowserMission}>Iniciar misión autónoma</button>
      <button style={{...button,background:'#3c444b',color:'#fff'}} disabled={busy} onClick={refreshHistory}>Actualizar historial</button>
      {history.length>0&&<div style={{marginTop:12}}><strong>Últimas misiones</strong>{history.slice(0,8).map(task=><div key={task.id} style={{padding:'9px 0',borderBottom:'1px solid #34383d',fontSize:12}}><div style={{display:'flex',justifyContent:'space-between',gap:8}}><b>{task.goal}</b><span>{task.status}</span></div><small style={{color:'#aeb5bc'}}>{new Date(task.updatedAt||task.createdAt).toLocaleString()}</small></div>)}</div>}
    </div>
    {result&&<pre style={{...panel,whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:480,overflow:'auto',fontSize:12,color:'#e2e7eb'}}>{result}</pre>}
  </section>;
}

function CRM() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({name:'',company:'',email:'',phone:'',type:'Cliente',notes:''});

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    let alive = true;
    supabase.auth.getSession().then(({data, error}) => {
      if (!alive) return;
      if (error) setError(error.message);
      setSession(data?.session || null);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setError('');
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!session?.user?.id || !supabase) { setClients([]); return; }
    let cancelled = false;
    const loadContacts = async () => {
      setLoading(true); setError('');
      const { data, error: loadError } = await supabase.from('crm_contacts')
        .select('id,name,company,email,phone,type,notes,created_at')
        .eq('user_id', session.user.id).order('created_at', {ascending:false});
      if (cancelled) return;
      if (loadError) setError('No se pudieron cargar los contactos: ' + loadError.message);
      else setClients(data || []);
      setLoading(false);
    };
    loadContacts();
    return () => { cancelled = true; };
  }, [session]);

  const reset = () => {
    setForm({name:'',company:'',email:'',phone:'',type:'Cliente',notes:''});
    setEditing(null);
  };
  const authenticate = async e => {
    e.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setError(''); setNotice('');
    const result = authMode === 'login'
      ? await supabase.auth.signInWithPassword({email:authEmail.trim(),password:authPassword})
      : await supabase.auth.signUp({email:authEmail.trim(),password:authPassword});
    setAuthBusy(false);
    if (result.error) setError(result.error.message);
    else if (authMode === 'signup' && !result.data.session)
      setNotice('Cuenta creada. Revisa tu correo para confirmar el registro y después inicia sesión.');
    else setNotice('Sesión iniciada correctamente.');
  };
  const logout = async () => {
    const {error: signOutError} = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    reset();
  };
  const submit = async e => {
    e.preventDefault();
    if (!form.name.trim() || !session?.user?.id) return;
    setError(''); setNotice('');
    const payload = {
      name:form.name.trim(), company:form.company.trim() || null,
      email:form.email.trim() || null, phone:form.phone.trim() || null,
      type:form.type, notes:form.notes.trim() || null
    };
    const result = editing
      ? await supabase.from('crm_contacts').update(payload).eq('id',editing).eq('user_id',session.user.id).select().single()
      : await supabase.from('crm_contacts').insert({...payload,user_id:session.user.id}).select().single();
    if (result.error) { setError('No se pudo guardar: ' + result.error.message); return; }
    setClients(current => editing
      ? current.map(c => c.id === editing ? result.data : c)
      : [result.data, ...current]);
    setNotice(editing ? 'Contacto actualizado.' : 'Contacto creado.');
    reset();
  };
  const remove = async id => {
    if (!confirm('¿Eliminar este contacto?')) return;
    const {error: deleteError} = await supabase.from('crm_contacts').delete()
      .eq('id',id).eq('user_id',session.user.id);
    if (deleteError) setError('No se pudo eliminar: ' + deleteError.message);
    else { setClients(current => current.filter(c => c.id !== id)); setNotice('Contacto eliminado.'); }
  };
  const edit = c => {
    setForm({name:c.name || '',company:c.company || '',email:c.email || '',phone:c.phone || '',type:c.type || 'Cliente',notes:c.notes || ''});
    setEditing(c.id);
    document.getElementById('crm-form')?.scrollIntoView({behavior:'smooth'});
  };
  const filtered = clients.filter(c =>
    [c.name,c.company,c.email,c.phone,c.type].join(' ').toLowerCase().includes(search.toLowerCase())
  );

  if (!supabase) return <section className="panel placeholder"><h2>Falta configurar Supabase</h2><p>Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el entorno de compilación. No introduzcas aquí claves secretas.</p></section>;
  if (!authReady) return <section className="panel placeholder"><h2>Conectando con SHOW OS</h2><p>Comprobando la sesión segura…</p></section>;
  if (!session) return <section className="panel crm-auth">
    <div className="eyebrow">ACCESO SEGURO · SUPABASE</div>
    <h2>{authMode === 'login' ? 'Accede a SHOW OS' : 'Crear cuenta de SHOW OS'}</h2>
    <p>Los contactos se guardan en la nube y solo son visibles para tu usuario.</p>
    {error && <div className="crm-alert error">{error}</div>}
    {notice && <div className="crm-alert success">{notice}</div>}
    <form onSubmit={authenticate} className="crm-auth-form">
      <label>Correo electrónico<input type="email" required autoComplete="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="tu@empresa.com"/></label>
      <label>Contraseña<input type="password" required minLength="6" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="Mínimo 6 caracteres"/></label>
      <button className="primary-btn" type="submit" disabled={authBusy}>{authBusy ? 'Procesando…' : authMode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</button>
    </form>
    <button className="text-btn crm-auth-switch" onClick={()=>{setAuthMode(authMode === 'login' ? 'signup' : 'login');setError('');setNotice('');}}>
      {authMode === 'login' ? '¿Primera vez? Crear cuenta' : 'Ya tengo cuenta · Iniciar sesión'}
    </button>
  </section>;

  return <section className="crm">
    <div className="crm-account"><span>Conectado: <b>{session.user.email}</b></span><button onClick={logout}>Cerrar sesión</button></div>
    {error && <div className="crm-alert error">{error}</div>}
    {notice && <div className="crm-alert success">{notice}</div>}
    <div className="crm-summary">
      <div className="crm-stat"><small>TOTAL CONTACTOS</small><strong>{clients.length}</strong></div>
      <div className="crm-stat"><small>EMPRESAS</small><strong>{new Set(clients.map(c=>c.company).filter(Boolean)).size}</strong></div>
      <div className="crm-stat"><small>CLIENTES</small><strong>{clients.filter(c=>c.type==='Cliente').length}</strong></div>
    </div>
    <div className="panel crm-panel">
      <div className="crm-toolbar">
        <div><span className="eyebrow">GESTIÓN COMERCIAL · NUBE</span><h2>Directorio de clientes</h2></div>
        <button className="primary-btn" onClick={()=>{reset();document.getElementById('crm-form')?.scrollIntoView({behavior:'smooth'});}}>＋ Nuevo contacto</button>
      </div>
      <div className="crm-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nombre, empresa, correo o teléfono..."/></div>
      <div className="crm-table-wrap"><table className="crm-table">
        <thead><tr><th>CONTACTO</th><th>EMPRESA</th><th>TIPO</th><th>EMAIL</th><th>TELÉFONO</th><th>ACCIONES</th></tr></thead>
        <tbody>
          {filtered.map(c=><tr key={c.id}><td><b>{c.name}</b></td><td>{c.company || '—'}</td><td><span className="crm-type">{c.type}</span></td><td>{c.email || '—'}</td><td>{c.phone || '—'}</td><td><div className="crm-actions"><button onClick={()=>edit(c)}>Editar</button><button className="crm-delete" onClick={()=>remove(c.id)}>Eliminar</button></div></td></tr>)}
          {!filtered.length && <tr><td colSpan="6" className="crm-empty">{loading ? 'Cargando contactos…' : clients.length ? 'No hay resultados para esa búsqueda.' : 'Todavía no hay contactos. Crea el primero.'}</td></tr>}
        </tbody>
      </table></div>
      <div className="crm-foot">{filtered.length} contacto(s) mostrado(s) · Sincronizado con Supabase</div>
    </div>
    <form id="crm-form" className="panel crm-form" onSubmit={submit}>
      <div className="panel-heading"><div><span className="eyebrow">FICHA DE CONTACTO</span><h2>{editing ? 'Editar contacto' : 'Nuevo contacto'}</h2></div></div>
      <div className="crm-fields">
        <label>Nombre / persona *<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Nombre del contacto"/></label>
        <label>Empresa<input value={form.company} onChange={e=>setForm({...form,company:e.target.value})} placeholder="Nombre de empresa"/></label>
        <label>Correo electrónico<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="correo@empresa.com"/></label>
        <label>Teléfono<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+34..."/></label>
        <label>Tipo<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Cliente</option><option>Proveedor</option><option>Colaborador</option><option>Prospecto</option></select></label>
        <label className="crm-wide">Notas<textarea value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Información comercial, observaciones..."/></label>
      </div>
      <div className="crm-form-actions"><button type="button" className="crm-cancel" onClick={reset}>Cancelar</button><button className="primary-btn" type="submit">{editing ? 'Guardar cambios' : 'Crear contacto'}</button></div>
    </form>
  </section>;
}

function Metric({icon:Icon,label,value,detail,trend,warning}) {
  return <div className="metric-card">
    <div className="metric-top"><span>{label}</span><span className={`metric-icon ${warning?'warn':''}`}><Icon size={18}/></span></div>
    <div className="metric-value">{value}</div>
    <div className="metric-bottom"><small>{detail}</small><span className={warning?'warning-text':''}>{trend}</span></div>
  </div>;
}

export default App;
