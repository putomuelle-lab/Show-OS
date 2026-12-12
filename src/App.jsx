import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import {
  LayoutDashboard, Users, BriefcaseBusiness, CalendarDays,
  Package, Truck, ClipboardList, Wallet, Settings, Search,
  Bell, Plus, ArrowUpRight, Activity, Clock3, Menu, X,
  MonitorPlay, ChevronRight, CircleCheck, CircleAlert,
  HardHat, Building2, FileText, Globe, Cable, RadioTower,
  Server, ShieldCheck, Wrench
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
  { name: 'Centro técnico · Equipos', icon: Cable, group: 'CONTROL' },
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
            <span className="date-label">{new Date().toLocaleDateString('es-ES',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}).toUpperCase()}</span>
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
                  {events.map(event => <div className="event-row" key={event.title}>
                    <div className="event-date"><b>{event.date.split(' ')[0]}</b><small>{event.date.split(' ')[1]}</small></div>
                    <div className="event-info"><b>{event.title}</b><small>{event.client}</small></div>
                    <span className={`pill ${event.color}`}>{event.status}</span><ChevronRight size={16} className="event-arrow"/>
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
              <div className="panel-heading"><div><span className="eyebrow">ECOSISTEMA SHOW OS</span><h2>Áreas de gestión</h2></div><span className="module-total">13 MÓDULOS</span></div>
              <div className="module-grid">
                {modules.slice(1).map(item => {const Icon=item.icon;return <button className="module-card" key={item.name} onClick={() => setActive(item.name)}>
                  <span className="module-icon"><Icon size={19}/></span><b>{item.name}</b><ArrowUpRight size={15} className="module-arrow"/>
                </button>;})}
              </div>
            </section>
          </> : active === 'CRM · Clientes' ? <CRM/> : active === 'Agente Web' ? <TinyFishAgent/> : active === 'Centro técnico · Equipos' ? <EquipmentCenter/> : <section className="panel placeholder">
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

function EquipmentCenter() {
  const [assets, setAssets] = useState(() => {
    try { return JSON.parse(localStorage.getItem('showos_equipment_assets') || '[]'); } catch { return []; }
  });
  const [form, setForm] = useState({name:'',domain:'video',manufacturer:'',model:'',serialNumber:'',firmwareVersion:'',location:'',notes:''});
  const [agentUrl, setAgentUrl] = useState(() => sessionStorage.getItem('showos_edge_url') || 'http://127.0.0.1:8787');
  const [agentToken, setAgentToken] = useState(() => sessionStorage.getItem('showos_edge_token') || '');
  const [agentStatus, setAgentStatus] = useState('Sin comprobar');
  const [agentInfo, setAgentInfo] = useState(null);
  const [virtualDomain, setVirtualDomain] = useState('video');
  const [virtualId, setVirtualId] = useState('');
  const [operation, setOperation] = useState('set-demo-state');
  const [operationValue, setOperationValue] = useState('ready');
  const [dryRun, setDryRun] = useState(null);
  const [agentMessage, setAgentMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [remoteUserId, setRemoteUserId] = useState(null);
  const [syncStatus, setSyncStatus] = useState('Comprobando sincronización…');

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!supabase) { if (alive) setSyncStatus('Supabase no está configurado: inventario local'); return; }
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) { if (alive) setSyncStatus('Sin sesión autenticada: inventario local'); return; }
      if (!alive) return;
      setRemoteUserId(userData.user.id);
      const { data, error } = await supabase.from('equipment_assets').select('*').order('created_at', { ascending: false });
      if (error) { if (alive) setSyncStatus(error.code === '42P01' || error.code === 'PGRST205' ? 'Pendiente aplicar migración equipment_assets en Supabase' : 'Supabase no disponible: ' + error.message); return; }
      const remote = (data || []).map(row => ({ id: row.id, name: row.name, domain: row.domain, manufacturer: row.manufacturer || '', model: row.model, serialNumber: row.serial_number || '', firmwareVersion: row.firmware_version || '', location: row.location || '', notes: row.notes || '', status: row.status || 'inventariado', createdAt: row.created_at }));
      if (alive) {
        setAssets(current => {
          const remoteIds = new Set(remote.map(item => item.id));
          const merged = [...remote, ...current.filter(item => !remoteIds.has(item.id))];
          try { localStorage.setItem('showos_equipment_assets', JSON.stringify(merged)); } catch {}
          return merged;
        });
        setSyncStatus('Conectado · inventario privado sincronizado');
      }
    })().catch(error => { if (alive) setSyncStatus('Error de sincronización: ' + error.message); });
    return () => { alive = false; };
  }, []);

  const syncAsset = async asset => {
    if (!supabase || !remoteUserId) return;
    const { error } = await supabase.from('equipment_assets').upsert({
      id: asset.id, user_id: remoteUserId, name: asset.name, domain: asset.domain,
      manufacturer: asset.manufacturer || null, model: asset.model,
      serial_number: asset.serialNumber || null, firmware_version: asset.firmwareVersion || null,
      location: asset.location || null, notes: asset.notes || null, status: asset.status || 'inventariado'
    }, { onConflict: 'id' });
    if (error) throw error;
  };
  const syncAllLocalAssets = async () => {
    if (!remoteUserId || !assets.length) return;
    setBusy(true);
    try {
      for (const asset of assets) await syncAsset(asset);
      setSyncStatus('Sincronizado · ' + assets.length + ' equipos');
    } catch (error) { setSyncStatus('No se pudo sincronizar: ' + error.message); }
    finally { setBusy(false); }
  };
  const removeAsset = async asset => {
    saveAssets(assets.filter(item => item.id !== asset.id));
    if (supabase && remoteUserId) {
      const { error } = await supabase.from('equipment_assets').delete().eq('id', asset.id);
      if (error) setSyncStatus('Eliminado del navegador; error al borrar en Supabase: ' + error.message);
    }
  };

  const saveAssets = next => {
    setAssets(next);
    try { localStorage.setItem('showos_equipment_assets', JSON.stringify(next)); } catch {}
  };
  const domains = [
    ['sound','Sonido'],['lighting','Iluminación / LX'],['video','Vídeo'],['led','Pantallas LED'],
    ['network','Redes'],['show-control','Show control'],['intercom','Intercom'],['infrastructure','Infraestructura'],['other','Otros']
  ];
  const domainName = value => domains.find(item => item[0] === value)?.[1] || value;
  const styles = {
    grid:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:12},
    field:{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,marginBottom:12,padding:'11px 12px',borderRadius:8,border:'1px solid #34383d',background:'#111416',color:'#f4f4f4',font:'inherit'},
    label:{display:'block',fontSize:12,fontWeight:700,color:'#b7bdc4'},
    panel:{background:'#191c1f',border:'1px solid #30353a',borderRadius:14,padding:18,marginBottom:16},
    button:{border:0,borderRadius:8,padding:'10px 14px',background:'#d69a36',color:'#171717',fontWeight:800,cursor:'pointer',marginRight:8,marginBottom:8},
    secondary:{border:'1px solid #4b535b',borderRadius:8,padding:'10px 14px',background:'#30373d',color:'#f4f4f4',fontWeight:700,cursor:'pointer',marginRight:8,marginBottom:8}
  };
  const edgeFetch = async (path, body) => {
    const base = agentUrl.trim().replace(/\/+$/, '');
    if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base)) throw new Error('Por seguridad, el Edge Agent solo admite una dirección local (127.0.0.1 o localhost).');
    if (!agentToken.trim()) throw new Error('Introduce el token local del Edge Agent.');
    const response = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers:{'Authorization':'Bearer '+agentToken.trim(),...(body?{'Content-Type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.error || 'Error HTTP '+response.status);
    return data;
  };
  const testAgent = async () => {
    setBusy(true);setAgentMessage('');setAgentStatus('Comprobando…');
    try {
      sessionStorage.setItem('showos_edge_url',agentUrl.trim());
      sessionStorage.setItem('showos_edge_token',agentToken.trim());
      const data=await edgeFetch('/health');
      if(data.mode!=='simulator-only'||data.hardwareWritesEnabled!==false) throw new Error('El agente no presenta el modo de seguridad esperado.');
      setAgentInfo(data);setAgentStatus('Conectado · solo simulación');
    } catch(error) {setAgentInfo(null);setAgentStatus('Sin conexión');setAgentMessage(error.message||'Error de conexión');}
    finally {setBusy(false);}
  };
  const addAsset = event => {
    event.preventDefault();
    if(!form.name.trim()||!form.model.trim())return;
    const asset={...form,id:crypto.randomUUID(),createdAt:new Date().toISOString(),status:'inventariado'};
    saveAssets([asset,...assets]);
    if (remoteUserId) syncAsset(asset).then(() => setSyncStatus('Guardado en Supabase')).catch(error => setSyncStatus('Guardado local; error Supabase: ' + error.message));
    setForm({name:'',domain:'video',manufacturer:'',model:'',serialNumber:'',firmwareVersion:'',location:'',notes:''});
  };
  const profileFor = () => ({
    schemaVersion:'1.0.0',
    deviceId:virtualId.trim(),
    domain:virtualDomain,
    manufacturer:'SHOW OS',
    model:'Perfil virtual de entrenamiento · '+domainName(virtualDomain),
    adapter:{adapterId:'showos.simulator.v1',version:'1.0.0',transport:'simulator',supportStatus:'simulated'},
    capabilities:[
      {capabilityId:'set-demo-state',operation:'Cambiar estado virtual',access:'write',safetyClass:'R1',description:'Cambia una variable ficticia del simulador.',parameters:[{name:'state',type:'enum',enum:['ready','standby','test','fault-demo']}]},
      {capabilityId:'read-demo-state',operation:'Consultar estado virtual',access:'read',safetyClass:'R0',description:'Consulta el estado ficticio del simulador.'}
    ],
    safety:{class:'R1',humanApprovalRequired:true,secondApprovalRequired:false,localOverrideRequired:true,notes:'Perfil de simulación. No representa equipo físico ni controla señales, potencia o movimiento.'}
  });
  const registerVirtual = async () => {
    setBusy(true);setAgentMessage('');setDryRun(null);
    try {
      if(!/^[A-Za-z0-9._:-]{1,128}$/.test(virtualId.trim())) throw new Error('El ID debe tener entre 1 y 128 caracteres: letras, números, punto, guion, dos puntos o guion bajo.');
      const data=await edgeFetch('/devices/register',profileFor());
      setAgentMessage('Perfil virtual registrado: '+data.deviceId);
    } catch(error) {setAgentMessage(error.message||'No se pudo registrar');}
    finally {setBusy(false);}
  };
  const previewOperation = async () => {
    setBusy(true);setAgentMessage('');setDryRun(null);
    try {
      if(operation==='read-demo-state'){
        const data=await edgeFetch('/devices/read?'+new URLSearchParams({deviceId:virtualId.trim(),operation}));
        setDryRun({plan:data.result,requiresHumanApproval:false,readOnly:true});
        setAgentMessage('Lectura del estado virtual completada. No se ha modificado ningún parámetro.');
      } else {
        const data=await edgeFetch('/jobs/dry-run',{deviceId:virtualId.trim(),operation,parameters:{state:operationValue}});
        setDryRun(data);
        setAgentMessage('Plan de simulación preparado. Requiere aprobación humana local.');
      }
    } catch(error) {setAgentMessage(error.message||'No se pudo preparar');}
    finally {setBusy(false);}
  };
  const executeSimulation = async () => {
    if(!dryRun?.requiresHumanApproval||!window.confirm('Vas a ejecutar únicamente una simulación local. No se enviará ninguna orden a hardware real. ¿Continuar?'))return;
    setBusy(true);
    try {
      const data=await edgeFetch('/jobs/execute',{deviceId:virtualId.trim(),operation,parameters:operation==='set-demo-state'?{state:operationValue}:{},approval:'LOCAL_SIMULATION_APPROVED'});
      setAgentMessage('Simulación ejecutada. Registro: '+JSON.stringify(data.audit));
      setDryRun(null);
    } catch(error) {setAgentMessage(error.message||'Ejecución bloqueada');}
    finally {setBusy(false);}
  };

  return <section>
    <div className="panel" style={styles.panel}>
      <div className="eyebrow">SHOW OS · INVENTARIO TÉCNICO UNIVERSAL</div>
      <h2>Centro técnico de equipos</h2>
      <p>Registro unificado para sonido (SO), iluminación (LX), vídeo, LED, redes, show control, intercom e infraestructura. El inventario describe equipos; no implica que exista un driver ni que estén conectados.</p>
      <div style={styles.grid}>
        {domains.slice(0,6).map(([key,label])=><div key={key} style={{padding:14,border:'1px solid #34383d',borderRadius:10,background:'#151719'}}><b>{label}</b><div style={{fontSize:22,fontWeight:800,marginTop:6}}>{assets.filter(item=>item.domain===key).length}</div><small style={{color:'#aeb5bc'}}>equipos registrados</small></div>)}
      </div>
    </div>
    <div className="panel" style={styles.panel}>
      <div className="panel-heading"><div><span className="eyebrow">ALTA DE EQUIPOS</span><h2>Inventario de material</h2></div><Package size={20}/></div>
      <form onSubmit={addAsset}>
        <div style={styles.grid}>
          <label style={styles.label}>Nombre de inventario<input style={styles.field} required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ej. Mesa FOH"/></label>
          <label style={styles.label}>Especialidad<select style={styles.field} value={form.domain} onChange={e=>setForm({...form,domain:e.target.value})}>{domains.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          <label style={styles.label}>Fabricante<input style={styles.field} value={form.manufacturer} onChange={e=>setForm({...form,manufacturer:e.target.value})} placeholder="Fabricante"/></label>
          <label style={styles.label}>Modelo (obligatorio)<input style={styles.field} required value={form.model} onChange={e=>setForm({...form,model:e.target.value})} placeholder="Modelo exacto"/></label>
          <label style={styles.label}>Número de serie<input style={styles.field} value={form.serialNumber} onChange={e=>setForm({...form,serialNumber:e.target.value})}/></label>
          <label style={styles.label}>Firmware<input style={styles.field} value={form.firmwareVersion} onChange={e=>setForm({...form,firmwareVersion:e.target.value})}/></label>
          <label style={styles.label}>Ubicación<input style={styles.field} value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="Almacén, rack, FOH…"/></label>
          <label style={styles.label}>Notas<input style={styles.field} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
        </div>
        <button style={styles.button} type="submit"><Plus size={15} style={{verticalAlign:'middle'}}/> Añadir al inventario</button>
      </form>
      {assets.length===0?<p style={{color:'#aeb5bc'}}>Todavía no hay equipos inventariados en este navegador.</p>:<div style={{display:'grid',gap:8,marginTop:12}}>
        {assets.map(asset=><div key={asset.id} style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center',padding:12,border:'1px solid #34383d',borderRadius:9,flexWrap:'wrap'}}>
          <div><b>{asset.name}</b><div style={{fontSize:12,color:'#aeb5bc'}}>{domainName(asset.domain)} · {asset.manufacturer||'Fabricante sin indicar'} {asset.model} · {asset.location||'Ubicación pendiente'}</div><small style={{color:'#8f9aa3'}}>Serie: {asset.serialNumber||'—'} · Firmware: {asset.firmwareVersion||'—'}</small></div>
          <button type="button" style={styles.secondary} onClick={()=>removeAsset(asset)}>Eliminar</button>
        </div>)}
      </div>}
      <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',marginTop:12}}><small style={{fontSize:11,color:'#aeb5bc'}}>{syncStatus}</small>{remoteUserId&&<button type="button" style={styles.secondary} disabled={busy||!assets.length} onClick={syncAllLocalAssets}>Sincronizar inventario local</button>}</div><p style={{fontSize:11,color:'#8f9aa3',marginTop:8}}>Los registros quedan aislados por usuario mediante RLS. Si la tabla aún no existe, el módulo conserva el inventario local hasta aplicar la migración incluida en supabase/migrations.</p>
    </div>
    <div className="panel" style={styles.panel}>
      <div className="panel-heading"><div><span className="eyebrow">AGENTE LOCAL · EDGE AGENT</span><h2>Puente con equipos y simuladores</h2></div><RadioTower size={20}/></div>
      <div style={{padding:12,border:'1px solid #7b622d',background:'#211c12',borderRadius:9,marginBottom:14,fontSize:13}}>
        <b><ShieldCheck size={15} style={{verticalAlign:'middle'}}/> Seguridad activa: simulador únicamente</b>
        <p style={{margin:'6px 0 0'}}>El agente actual no controla equipos físicos. No admite adaptadores de fabricantes, ni órdenes de potencia, rigging o sistemas de emergencia. No publiques el puerto 8787 en Internet.</p>
      </div>
      <div style={styles.grid}>
        <label style={styles.label}>Dirección local del agente<input style={styles.field} value={agentUrl} onChange={e=>setAgentUrl(e.target.value)} placeholder="http://127.0.0.1:8787"/></label>
        <label style={styles.label}>Token local del agente<input style={styles.field} type="password" autoComplete="off" value={agentToken} onChange={e=>setAgentToken(e.target.value)} placeholder="EDGE_AGENT_TOKEN"/></label>
      </div>
      <button style={styles.button} disabled={busy} onClick={testAgent}>Comprobar agente local</button>
      <span style={{fontSize:12,color:agentStatus.startsWith('Conectado')?'#8dd7a1':'#c6a86a'}}>{agentStatus}</span>
      {agentInfo&&<p style={{fontSize:12,color:'#aeb5bc'}}>Servicio: {agentInfo.service} · Adaptadores: {(agentInfo.adapters||[]).join(', ')||'ninguno'} · Escrituras físicas: desactivadas.</p>}
      <div style={{borderTop:'1px solid #34383d',paddingTop:14,marginTop:14}}>
        <h3>Registrar un perfil virtual</h3>
        <div style={styles.grid}>
          <label style={styles.label}>Familia<select style={styles.field} value={virtualDomain} onChange={e=>setVirtualDomain(e.target.value)}>{domains.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          <label style={styles.label}>ID del perfil virtual<input style={styles.field} value={virtualId} onChange={e=>setVirtualId(e.target.value)} placeholder="sim-video-01"/></label>
        </div>
        <button style={styles.secondary} disabled={busy||!agentInfo} onClick={registerVirtual}>Registrar perfil de simulación</button>
        <div style={{borderTop:'1px solid #34383d',paddingTop:12,marginTop:12}}>
          <h3>Prueba controlada</h3>
          <div style={styles.grid}>
            <label style={styles.label}>Operación<select style={styles.field} value={operation} onChange={e=>{setOperation(e.target.value);setDryRun(null);}}><option value="set-demo-state">Cambiar estado virtual</option><option value="read-demo-state">Consultar estado virtual (solo lectura)</option></select></label>
            {operation==='set-demo-state'&&<label style={styles.label}>Estado ficticio<select style={styles.field} value={operationValue} onChange={e=>setOperationValue(e.target.value)}><option value="ready">Ready</option><option value="standby">Standby</option><option value="test">Test</option><option value="fault-demo">Fallo de demostración</option></select></label>}
          </div>
          <button style={styles.secondary} disabled={busy||!agentInfo||!virtualId.trim()} onClick={previewOperation}>Preparar dry-run</button>
          {dryRun&&<div style={{padding:12,background:'#111416',borderRadius:8,marginTop:10}}><b>Plan revisado · {dryRun.plan?.safetyClass||'R0'}</b><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:11}}>{JSON.stringify(dryRun.plan,null,2)}</pre>{dryRun.requiresHumanApproval&&<button style={styles.button} disabled={busy} onClick={executeSimulation}>Aprobar y ejecutar simulación local</button>}{dryRun.readOnly&&<small style={{color:'#8dd7a1'}}>Consulta de solo lectura · sin cambios</small>}</div>}
        </div>
      </div>
      {agentMessage&&<div role="status" style={{padding:11,marginTop:12,background:'#111416',borderRadius:8,overflowWrap:'anywhere'}}>{agentMessage}</div>}
    </div>
    <div className="panel" style={styles.panel}>
      <div className="eyebrow">SIGUIENTE NIVEL DE INTEGRACIÓN</div>
      <h3>Drivers reales pendientes de homologación</h3>
      <p style={{color:'#aeb5bc'}}>Para pasar del inventario al control real habrá que implementar y probar cada adaptador contra fabricante, modelo y firmware exactos; documentar permisos, límites, confirmación de estado, auditoría y reversión. Hasta entonces, el equipo físico solo se registra y consulta como inventario.</p>
    </div>
  </section>;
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
