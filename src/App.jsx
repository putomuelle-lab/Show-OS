import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import { AVDesignSuite } from './design/AVDesignSuite.jsx';
import { contactsToCsv } from './crm/contacts-csv.js';
import { EquipmentCatalog } from './equipment/EquipmentCatalog.jsx';
import { EventsModule } from './events/EventsModule.jsx';
import { CompaniesModule } from './companies/CompaniesModule.jsx';
import { ProjectsModule } from './projects/ProjectsModule.jsx';
import { StaffModule } from './staff/StaffModule.jsx';
import { InventoryModule } from './inventory/InventoryModule.jsx';
import { IncidentsModule } from './incidents/IncidentsModule.jsx';
import { LogisticsModule } from './logistics/LogisticsModule.jsx';
import { FinanceModule } from './finance/FinanceModule.jsx';
import { ReportsModule } from './reports/ReportsModule.jsx';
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
  { name: 'Catálogo de equipos', icon: Package, group: 'GESTIÓN' },
  { name: 'Empresas', icon: Building2, group: 'GESTIÓN' },
  { name: 'Eventos', icon: CalendarDays, group: 'OPERACIONES' },
  { name: 'Proyectos', icon: BriefcaseBusiness, group: 'OPERACIONES' },
  { name: 'Personal', icon: HardHat, group: 'OPERACIONES' },
  { name: 'Inventario', icon: Package, group: 'RECURSOS' },
  { name: 'Logística', icon: Truck, group: 'RECURSOS' },
  { name: 'Incidencias', icon: ClipboardList, group: 'CONTROL' },
  { name: 'Finanzas', icon: Wallet, group: 'CONTROL' },
  { name: 'Informes', icon: FileText, group: 'CONTROL' },
  { name: 'Truss Designer PRO', icon: Package, group: 'DISEÑO TÉCNICO' },
  { name: 'LED Wall Designer PRO', icon: MonitorPlay, group: 'DISEÑO TÉCNICO' },
  { name: 'Projector Designer PRO', icon: Activity, group: 'DISEÑO TÉCNICO' },
  { name: 'Universal Agent', icon: Globe, group: 'SISTEMA' },
  { name: 'Configuración', icon: Settings, group: 'SISTEMA' }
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
          {['GENERAL','GESTIÓN','OPERACIONES','RECURSOS','CONTROL','DISEÑO TÉCNICO','SISTEMA'].map(group => {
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
          <div className="system-status"><span className="status-dot"/> Rama de desarrollo · No desplegada</div>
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
            <span className="date-label">{new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).toLocaleUpperCase('es-ES')}</span>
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
            <button className="primary-btn" onClick={() => setActive('Eventos')}><CalendarDays size={17}/> Abrir agenda</button>
          </section>

          {active === 'Dashboard' ? <>
            <DashboardMetrics session={adminSession}/>

            <section className="dashboard-grid">
              <DashboardUpcomingEvents session={adminSession} onViewAll={() => setActive('Eventos')}/>

              <div className="panel activity-panel">
                <div className="panel-heading"><div><span className="eyebrow">ESTADO DEL SISTEMA</span><h2>Actividad</h2></div><Activity size={19} className="muted"/></div>
                <div className="activity-item"><span className="activity-icon green-bg"><CircleCheck size={16}/></span><div><b>Sesión administradora</b><small>Autenticación activa</small></div><Clock3 size={14}/></div>
                <div className="activity-item"><span className="activity-icon orange-bg"><ClipboardList size={16}/></span><div><b>Módulos de operaciones</b><small>CRM, agenda, empresas, proyectos, personal e inventario</small></div><Clock3 size={14}/></div>
                <div className="activity-item"><span className="activity-icon blue-bg"><Settings size={16}/></span><div><b>Validación de datos</b><small>Migraciones nuevas pendientes de staging y RLS multiusuario</small></div><Clock3 size={14}/></div>
                <div className="system-card"><div className="system-card-top"><span>ESTADO DE RELEASE</span><span className="local-tag">DESARROLLO</span></div><b>SHOW OS · Foundation</b><small>Funciones en desarrollo · Sin despliegue de producción</small></div>
              </div>
            </section>

            <section className="panel modules-panel">
              <div className="panel-heading"><div><span className="eyebrow">ECOSISTEMA SHOW OS</span><h2>Áreas de gestión</h2></div><span className="module-total">{modules.length - 1} MÓDULOS</span></div>
              <div className="module-grid">
                {modules.slice(1).map(item => {const Icon=item.icon;return <button className="module-card" key={item.name} onClick={() => setActive(item.name)}>
                  <span className="module-icon"><Icon size={19}/></span><b>{item.name}</b><ArrowUpRight size={15} className="module-arrow"/>
                </button>;})}
              </div>
            </section>
          </> : active === 'CRM · Clientes' ? <CRM/> : active === 'Catálogo de equipos' ? <EquipmentCatalog/> : active === 'Eventos' ? <EventsModule session={adminSession}/> : active === 'Empresas' ? <CompaniesModule session={adminSession}/> : active === 'Proyectos' ? <ProjectsModule session={adminSession}/> : active === 'Personal' ? <StaffModule session={adminSession}/> : active === 'Inventario' ? <InventoryModule session={adminSession}/> : active === 'Incidencias' ? <IncidentsModule session={adminSession}/> : active === 'Logística' ? <LogisticsModule session={adminSession}/> : active === 'Finanzas' ? <FinanceModule session={adminSession}/> : active === 'Informes' ? <ReportsModule session={adminSession}/> : active === 'Universal Agent' ? <UniversalAgentPanel/> : ['Truss Designer PRO','LED Wall Designer PRO','Projector Designer PRO'].includes(active) ? <AVDesignSuite key={active} initialTool={active === 'Truss Designer PRO' ? 'truss' : active === 'Projector Designer PRO' ? 'projector' : 'led'}/> : <section className="panel placeholder">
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



function UniversalAgentPanel() {
  const panel = {background:'#191c1f',border:'1px solid #30353a',borderRadius:14,padding:20,marginBottom:16};
  const linkStyle = {display:'inline-block',padding:'11px 15px',background:'#d9a441',color:'#151515',fontWeight:700,borderRadius:8,textDecoration:'none',margin:'6px 8px 6px 0'};
  const branch = 'feature/show-os-native-agent-20261209';
  const [browserToken, setBrowserToken] = useState('');
  const [pairingCode, setPairingCode] = useState('');
  const [deviceName, setDeviceName] = useState('SHOW OS web panel');
  const [pairingStatus, setPairingStatus] = useState('');
  const [pairingBusy, setPairingBusy] = useState(false);
  const [browserUrl, setBrowserUrl] = useState('https://docs.novastar.tech/');
  const [browserStatus, setBrowserStatus] = useState('Introduce el token del servicio local para iniciar una lectura.');
  const [browserOutput, setBrowserOutput] = useState('');
  const [browserBusy, setBrowserBusy] = useState(false);
  const [agentGoal, setAgentGoal] = useState('Lee la documentación técnica indicada y resume los requisitos, compatibilidades y advertencias sin inventar datos.');
  const [agentPlan, setAgentPlan] = useState(null);
  const [agentPlanStatus, setAgentPlanStatus] = useState('Vincula el navegador y configura Ollama local para activar la planificación.');
  const [agentPlanBusy, setAgentPlanBusy] = useState(false);
  const [agentExecuteBusy, setAgentExecuteBusy] = useState(false);
  const [agentExecutionOutput, setAgentExecutionOutput] = useState('');
  const [automationGoal, setAutomationGoal] = useState('Revisa la documentación pública y resume cambios técnicos relevantes, compatibilidades y advertencias.');
  const [automationUrl, setAutomationUrl] = useState('https://docs.novastar.tech/');
  const [automationIntervalMinutes, setAutomationIntervalMinutes] = useState(60);
  const [automations, setAutomations] = useState([]);
  const [automationStatus, setAutomationStatus] = useState('Para administrar tareas programadas, vincula un dispositivo con el permiso automation:manage.');
  const [automationBusy, setAutomationBusy] = useState(false);
  const [automationCreateBusy, setAutomationCreateBusy] = useState(false);
  const pairBrowserDevice = async () => {
    if (!pairingCode.trim()) { setPairingStatus('Introduce el código de vinculación de un solo uso.'); return; }
    setPairingBusy(true); setPairingStatus('Vinculando este navegador…');
    try {
      const response = await fetch('http://127.0.0.1:8789/v1/pairing/exchange', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: pairingCode.trim(), deviceName: deviceName.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setBrowserToken(data.token); setPairingCode('');
      setPairingStatus('Dispositivo vinculado · permisos: ' + data.scopes.join(', ') + ' · caduca ' + data.expiresAt);
      if (data.scopes.includes('automation:manage')) await loadAutomations(data.token);
      else setAutomationStatus('Este token solo permite investigación. Para programar lecturas, vuelve a vincular con browser:read y automation:manage.');
    } catch (error) { setPairingStatus('No se pudo vincular: ' + String(error.message || error)); }
    finally { setPairingBusy(false); }
  };
  const runBrowserRead = async () => {
    if (!browserToken.trim()) { setBrowserStatus('Falta el token del navegador local.'); return; }
    if (!browserUrl.trim()) { setBrowserStatus('Introduce una URL pública autorizada.'); return; }
    setBrowserBusy(true); setBrowserStatus('Consultando página en modo de solo lectura…'); setBrowserOutput('');
    try {
      const response = await fetch('http://127.0.0.1:8789/v1/read', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + browserToken.trim(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: browserUrl.trim(), timeoutMs: 15000 })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setBrowserStatus('Lectura completada · tarea ' + data.taskId);
      setBrowserOutput(JSON.stringify(data.result || data, null, 2));
    } catch (error) {
      setBrowserStatus('No se pudo completar: ' + String(error.message || error) + '. Comprueba que el servicio está activo y que el origen de esta app está autorizado.');
    } finally { setBrowserBusy(false); }
  };
  const planWithLocalAI = async () => {
    if (!browserToken.trim()) { setAgentPlanStatus('Vincula primero este navegador con permiso browser:read.'); return; }
    if (!agentGoal.trim()) { setAgentPlanStatus('Describe el objetivo que debe planificar el agente.'); return; }
    setAgentPlanBusy(true); setAgentPlanStatus('Consultando el planificador Ollama local…'); setAgentPlan(null); setAgentExecutionOutput('');
    try {
      const sessionResult = supabase ? await supabase.auth.getSession() : null;
      const sessionToken = sessionResult?.data?.session?.access_token || null;
      const headers = { 'Authorization': 'Bearer ' + browserToken.trim(), 'Content-Type': 'application/json' };
      if (sessionToken) headers['X-ShowOS-Session'] = sessionToken;
      const response = await fetch('http://127.0.0.1:8789/v1/plan', {
        method: 'POST',
        headers,
        body: JSON.stringify({ goal: agentGoal.trim(), context: 'URL pública autorizada para consultar: ' + browserUrl.trim() + '. Sesión de SHOW OS autenticada disponible: ' + Boolean(sessionToken) + '. Solo investigación de lectura.' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setAgentPlan(data.plan);
      setAgentPlanStatus(data.executable ? 'Plan validado. Revísalo antes de ejecutar.' : 'El planificador necesita más información; no hay acciones ejecutables.');
    } catch (error) {
      setAgentPlanStatus('No se pudo planificar: ' + String(error.message || error) + '. Comprueba Ollama local, SHOWOS_OLLAMA_MODEL y el servicio.');
    } finally { setAgentPlanBusy(false); }
  };
  const executeLocalPlan = async () => {
    if (!browserToken.trim() || !agentPlan || agentPlan.needsClarification) return;
    setAgentExecuteBusy(true); setAgentPlanStatus('Ejecutando únicamente herramientas de lectura autorizadas…'); setAgentExecutionOutput('');
    try {
      const sessionResult = supabase ? await supabase.auth.getSession() : null;
      const sessionToken = sessionResult?.data?.session?.access_token || null;
      const headers = { 'Authorization': 'Bearer ' + browserToken.trim(), 'Content-Type': 'application/json' };
      if (sessionToken) headers['X-ShowOS-Session'] = sessionToken;
      const response = await fetch('http://127.0.0.1:8789/v1/execute-plan', {
        method: 'POST',
        headers,
        body: JSON.stringify({ plan: agentPlan })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setAgentExecutionOutput(JSON.stringify(data, null, 2));
      setAgentPlanStatus('Resultado del plan: ' + data.status + '. Tareas y auditoría guardadas localmente.');
    } catch (error) {
      setAgentPlanStatus('No se pudo ejecutar: ' + String(error.message || error));
    } finally { setAgentExecuteBusy(false); }
  };
  const loadAutomations = async (tokenOverride = browserToken) => {
    if (!tokenOverride) { setAutomationStatus('Vincula primero el dispositivo.'); return; }
    setAutomationBusy(true); setAutomationStatus('Consultando automatizaciones locales…');
    try {
      const response = await fetch('http://127.0.0.1:8789/v1/automations', {
        headers: { 'Authorization': 'Bearer ' + tokenOverride }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setAutomations(Array.isArray(data.automations) ? data.automations : []);
      setAutomationStatus('Automatizaciones cargadas · ' + (data.automations || []).length);
    } catch (error) {
      setAutomationStatus('No se pudieron consultar: ' + String(error.message || error));
    } finally { setAutomationBusy(false); }
  };
  const createAutomation = async () => {
    const intervalMinutes = Number(automationIntervalMinutes);
    if (!browserToken.trim()) { setAutomationStatus('Vincula un dispositivo con automation:manage.'); return; }
    if (automationPlan?.needsClarification) { setAutomationStatus('La propuesta necesita aclaraciones. Modifica el objetivo y vuelve a planificar.'); return; }
    if (!automationGoal.trim() || !automationUrl.trim() || !Number.isInteger(intervalMinutes) || intervalMinutes < 1 || intervalMinutes > 43200) {
      setAutomationStatus('Revisa objetivo, URL e intervalo (1 minuto a 30 días).'); return;
    }
    setAutomationCreateBusy(true); setAutomationStatus('Creando automatización local…');
    try {
      const intervalMs = intervalMinutes * 60_000;
      const response = await fetch('http://127.0.0.1:8789/v1/automations', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + browserToken.trim(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'auto-' + Date.now(),
          goal: automationGoal.trim(),
          toolId: 'browser.read',
          input: { url: automationUrl.trim(), timeoutMs: 15000 },
          permissions: ['browser:read'],
          intervalMs,
          nextRunAt: new Date(Date.now() + intervalMs).toISOString()
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setAutomationStatus('Automatización creada. Primera ejecución dentro de ' + intervalMinutes + ' minutos.');
      await loadAutomations();
    } catch (error) {
      setAutomationStatus('No se pudo crear: ' + String(error.message || error));
    } finally { setAutomationCreateBusy(false); }
  };
  const setAutomationEnabled = async (automation, enabled) => {
    try {
      const response = await fetch('http://127.0.0.1:8789/v1/automations/' + encodeURIComponent(automation.id), {
        method: 'PATCH',
        headers: { 'Authorization': 'Bearer ' + browserToken.trim(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setAutomationStatus(enabled ? 'Automatización reanudada.' : 'Automatización pausada.');
      await loadAutomations();
    } catch (error) { setAutomationStatus('No se pudo cambiar el estado: ' + String(error.message || error)); }
  };
  const removeAutomation = async (automation) => {
    if (!window.confirm('¿Eliminar la automatización "' + automation.goal + '"?')) return;
    try {
      const response = await fetch('http://127.0.0.1:8789/v1/automations/' + encodeURIComponent(automation.id), {
        method: 'DELETE', headers: { 'Authorization': 'Bearer ' + browserToken.trim() }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || ('HTTP ' + response.status));
      setAutomationStatus('Automatización eliminada.');
      await loadAutomations();
    } catch (error) { setAutomationStatus('No se pudo eliminar: ' + String(error.message || error)); }
  };
  const protocols = [
    ['LX · Iluminación','DMX512 · RDM · Art-Net · sACN · OSC · MIDI · GDTF/MVR'],
    ['SO · Sonido','OSC · MIDI · AES70/OCA · SNMP · APIs oficiales de consolas/DSP'],
    ['VÍDEO','REST/HTTP · PJLink · VISCA · NDI · TCP/serie documentado · APIs oficiales'],
    ['INFRAESTRUCTURA','SNMP · SSH allowlist · Modbus/TCP · APIs oficiales']
  ];
  return <section>
    <div className="panel" style={panel}>
      <div className="eyebrow">SHOW OS TINYFISH · BY MUELLE</div>
      <h2>Agente nativo del ecosistema SHOW OS</h2>
      <p>Motor propio de tareas, registro de herramientas, permisos, aprobaciones verificadas, cancelación y auditoría. Sin dependencia obligatoria de TinyFish ni cuotas por tarea.</p>
      <div className="system-card">
        <div className="system-card-top"><span>ESTADO DEL MOTOR</span><span className="local-tag">BASE INTEGRADA</span></div>
        <b>Native Agent Runtime · v1</b>
        <small>Contrato compartido con Academy. Panel de planificación Ollama y ejecución de lecturas ya integrados en esta rama; herramientas operativas de escritura y despliegue aún pendientes.</small>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10,marginTop:14}}>
        {['Registro de herramientas','Permisos deny-by-default','Aprobación de riesgo alto','Cancelación y auditoría'].map(label=><div className="system-card" key={label}><b>{label}</b><small>Incluido en el núcleo inicial</small></div>)}
      </div>
      <p style={{fontSize:12,color:'#e2b96e',marginTop:12}}>Navegador Playwright, SQLite, auditoría, emparejamiento limitado a browser:read y planificador Ollama local integrados. SHOW OS Companion ya consulta salud/capacidades; todavía no ejecuta acciones Android ni controla equipos. Los adaptadores de operaciones empresariales y los permisos de escritura supervisados siguen pendientes.</p>
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">BROWSER LAB · INVESTIGACIÓN LOCAL</div>
      <h2>Consultar documentación técnica</h2>
      <p>Ejecuta una lectura web desde el navegador local aislado. Solo devuelve texto y evidencia; no pulsa botones, no envía formularios ni descarga archivos. El token permanece únicamente en memoria mientras este panel está montado.</p>
      <label style={{display:'block',fontSize:12,marginTop:10}}>Código de vinculación (un solo uso · 5 minutos)</label>
      <input type="password" autoComplete="off" value={pairingCode} onChange={e=>setPairingCode(e.target.value)} placeholder="Pega aquí el código generado localmente" style={{width:'100%',padding:11,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7}} />
      <label style={{display:'block',fontSize:12,marginTop:10}}>Nombre de este dispositivo</label>
      <input type="text" maxLength={80} value={deviceName} onChange={e=>setDeviceName(e.target.value)} style={{width:'100%',padding:11,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7}} />
      <button type="button" disabled={pairingBusy} onClick={pairBrowserDevice} style={{marginTop:10,padding:'10px 16px',border:0,borderRadius:7,background:'#d9a441',color:'#151515',fontWeight:700}}>{pairingBusy?'Vinculando…':'Vincular este navegador'}</button>
      <p role="status" style={{fontSize:12,color:'#e2b96e',marginTop:8}}>{pairingStatus}</p>
      <label style={{display:'block',fontSize:12,marginTop:10}}>Token de dispositivo (solo memoria)</label>
      <input type="password" autoComplete="off" value={browserToken} readOnly placeholder="Vincula este navegador para obtener un token limitado" style={{width:'100%',padding:11,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7}} />
      <label style={{display:'block',fontSize:12,marginTop:10}}>URL pública autorizada</label>
      <input type="url" value={browserUrl} onChange={e=>setBrowserUrl(e.target.value)} placeholder="https://fabricante.com/manual" style={{width:'100%',padding:11,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7}} />
      <button type="button" disabled={browserBusy} onClick={runBrowserRead} style={{marginTop:12,padding:'10px 16px',border:0,borderRadius:7,background:'#d9a441',color:'#151515',fontWeight:700,opacity:browserBusy ? 0.65 : 1}}>{browserBusy?'Consultando…':'Leer página'}</button>
      <p role="status" style={{fontSize:12,color:'#e2b96e',marginTop:10}}>{browserStatus}</p>
      {browserOutput && <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:360,overflow:'auto',background:'#101214',padding:12,borderRadius:8,fontSize:11}}>{browserOutput}</pre>}
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">LOCAL AI PLANNER · OLLAMA</div>
      <h2>Planificar y ejecutar con IA local</h2>
      <p>El modelo se ejecuta en Ollama dentro del entorno local. El plan se valida contra el catálogo de herramientas y se muestra antes de ejecutarlo. Con el token vinculado, este panel solo puede usar <b>browser.read</b> y, si hay sesión activa, <b>supabase.read</b> sobre tablas operativas permitidas y protegidas por RLS. No puede escribir, consultar finanzas ni leer datos de contacto o números de serie.</p>
      <label style={{display:'block',fontSize:12,marginTop:10}}>Objetivo del agente</label>
      <textarea rows={3} value={agentGoal} onChange={e=>setAgentGoal(e.target.value)} style={{width:'100%',padding:11,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7,resize:'vertical'}} />
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}>
        <button type="button" disabled={agentPlanBusy || !browserToken} onClick={planWithLocalAI} style={{padding:'10px 16px',border:0,borderRadius:7,background:'#d9a441',color:'#151515',fontWeight:700,opacity:agentPlanBusy ? 0.65 : 1}}>{agentPlanBusy?'Planificando…':'Planificar con IA local'}</button>
        <button type="button" disabled={agentExecuteBusy || !agentPlan || agentPlan.needsClarification || !browserToken} onClick={executeLocalPlan} style={{padding:'10px 16px',border:0,borderRadius:7,background:'#3b8b68',color:'#fff',fontWeight:700,opacity:!agentPlan || agentPlan.needsClarification || agentExecuteBusy ? 0.5 : 1}}>{agentExecuteBusy?'Ejecutando…':'Ejecutar plan revisado'}</button>
      </div>
      <p role="status" style={{fontSize:12,color:'#e2b96e',marginTop:10}}>{agentPlanStatus}</p>
      {agentPlan && <><div className="eyebrow" style={{marginTop:12}}>PLAN VALIDADO · {agentPlan.steps?.length || 0} PASOS</div><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:280,overflow:'auto',background:'#101214',padding:12,borderRadius:8,fontSize:11}}>{JSON.stringify(agentPlan,null,2)}</pre></>}
      {agentExecutionOutput && <><div className="eyebrow" style={{marginTop:12}}>RESULTADO Y AUDITORÍA</div><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:360,overflow:'auto',background:'#101214',padding:12,borderRadius:8,fontSize:11}}>{agentExecutionOutput}</pre></>}
      <p style={{fontSize:11,color:'#b7bdc4'}}>Requiere Ollama instalado, un modelo descargado y SHOWOS_OLLAMA_MODEL configurado en el servicio local. No se envían prompts a una API comercial. El token de dispositivo se mantiene en memoria. El JWT de Supabase se envía solo en la cabecera de la petición local, no se guarda en el agente; las filas consultadas no se persisten en SQLite.</p>
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">AUTOMATIZACIONES LOCALES · SOLO LECTURA</div>
      <h2>Programar investigación técnica</h2>
      <p>Programa lecturas de documentación pública. Con Ollama local configurado, la IA puede planificar varios pasos y resumir el contenido; sin Ollama, el modo básico solo captura texto. No programa escrituras ni operaciones sobre equipos físicos. La primera ejecución se agenda después del intervalo indicado.</p>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10}}>
        <label style={{fontSize:12}}>Objetivo<input value={automationGoal} onChange={e=>{setAutomationGoal(e.target.value);setAutomationPlan(null);}} style={{display:'block',width:'100%',padding:10,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7}} /></label>
        <label style={{fontSize:12}}>URL pública autorizada<input type="url" value={automationUrl} onChange={e=>{setAutomationUrl(e.target.value);setAutomationPlan(null);}} style={{display:'block',width:'100%',padding:10,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7}} /></label>
        <label style={{fontSize:12}}>Intervalo en minutos<input type="number" min="1" max="43200" step="1" value={automationIntervalMinutes} onChange={e=>setAutomationIntervalMinutes(e.target.value)} style={{display:'block',width:'100%',padding:10,marginTop:5,background:'#111416',color:'#fff',border:'1px solid #3b4147',borderRadius:7}} /></label>
      </div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:12}}>
        <button type="button" disabled={automationCreateBusy || !browserToken} onClick={createAutomation} style={{padding:'10px 16px',border:0,borderRadius:7,background:'#d9a441',color:'#151515',fontWeight:700}}>{automationCreateBusy?'Creando…':'Crear automatización'}</button>
        <button type="button" disabled={automationBusy || !browserToken} onClick={()=>loadAutomations()} style={{padding:'10px 16px',border:'1px solid #626a72',borderRadius:7,background:'#252a2f',color:'#fff'}}>Actualizar lista</button>
      </div>
      <p role="status" style={{fontSize:12,color:'#e2b96e',marginTop:10}}>{automationStatus}</p>
      {automations.length > 0 && <div style={{display:'grid',gap:9,marginTop:12}}>
        {automations.map(item=><div key={item.id} className="system-card">
          <div className="system-card-top"><span>{item.enabled?'ACTIVA':'PAUSADA'} · {item.lastStatus || 'SIN EJECUCIONES'}</span><span className="local-tag">{Math.round(item.intervalMs/60000)} MIN</span></div>
          <b>{item.goal}</b>
          <small>{item.input?.url || item.toolId} · Próxima: {item.nextRunAt ? new Date(item.nextRunAt).toLocaleString('es-ES') : '—'}</small>
          <small>Última tarea: {item.lastTaskId || 'Todavía no ejecutada'}{item.lastError ? ' · '+item.lastError : ''}</small>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:8}}>
            <button type="button" onClick={()=>setAutomationEnabled(item,!item.enabled)} style={{padding:'7px 10px',border:0,borderRadius:6,background:'#30383e',color:'#fff'}}>{item.enabled?'Pausar':'Reanudar'}</button>
            <button type="button" onClick={()=>removeAutomation(item)} style={{padding:'7px 10px',border:0,borderRadius:6,background:'#542e2e',color:'#fff'}}>Eliminar</button>
          </div>
        </div>)}
      </div>}
      <details style={{marginTop:14}}>
        <summary style={{cursor:'pointer',color:'#e2b96e'}}>Cómo habilitar el permiso automation:manage de forma segura</summary>
        <p style={{fontSize:12,color:'#b7bdc4'}}>Desde el equipo local, genera un código de un solo uso con el token maestro. No pegues el token maestro en esta web:</p>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#101214',padding:12,borderRadius:8,fontSize:11}}>{String.raw`curl -sS -X POST http://127.0.0.1:8789/v1/pairing/code -H "Authorization: Bearer $SHOWOS_BROWSER_TOKEN" -H "Content-Type: application/json" -d '{"scopes":["browser:read","automation:manage"]}'`}</pre>
        <p style={{fontSize:12,color:'#b7bdc4'}}>El código dura cinco minutos y se consume una sola vez. El dispositivo vinculado obtiene únicamente lectura web y administración de tareas programadas de bajo riesgo. No obtiene permisos de escritura empresarial ni control físico.</p>
      </details>
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">EQUIPMENT INTELLIGENCE · MATRIZ DE PROTOCOLOS</div>
      <h2>Compatibilidad audiovisual</h2>
      {protocols.map(([domain,items])=><div className="activity-item" key={domain}><span className="activity-icon blue-bg"><MonitorPlay size={16}/></span><div><b>{domain}</b><small>{items}</small></div></div>)}
      <p style={{fontSize:12,color:'#b7bdc4'}}>Los protocolos son objetivos de integración, no una afirmación de que todos los modelos estén controlados. Cada driver debe verificarse por fabricante, modelo, firmware, interfaz y pruebas. Los no verificados quedan en modo asistente/simulación.</p>
      <a href={`https://github.com/putomuelle-lab/Show-OS/tree/${branch}/native-agent`} target="_blank" rel="noopener noreferrer" style={{color:'#e4b45e'}}>Ver runtime y contrato técnico ↗</a>
    </div>
    <div className="panel" style={panel}>
      <div className="eyebrow">AGENTE DE ESCRITORIO · UNIVERSAL AGENT</div>
      <h2>Instalación local</h2>
      <p>El puente de escritorio existente es independiente del nuevo orquestador. Mantiene el acceso limitado a localhost y requiere token local.</p>
      <div style={{margin:'14px 0'}}>
        <a style={linkStyle} href="https://github.com/putomuelle-lab/Show-OS/tree/feature/universal-agent-foundation-20261207/universal-agent" target="_blank" rel="noopener noreferrer">Código del agente de escritorio ↗</a>
        <a style={linkStyle} href={`https://github.com/putomuelle-lab/Show-OS/tree/${branch}/native-agent`} target="_blank" rel="noopener noreferrer">Runtime SHOW OS Native Agent ↗</a>
      </div>
      <ul>
        <li>No se abre ningún puerto público.</li>
        <li>No se ejecutan comandos arbitrarios generados por el modelo.</li>
        <li>No se eluden MFA, CAPTCHA ni controles de acceso.</li>
        <li>Las acciones sensibles y los cambios en equipos de directo requieren aprobación humana.</li>
      </ul>
    </div>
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
  const [filterType, setFilterType] = useState('Todos');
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
    [c.name,c.company,c.email,c.phone,c.type].join(' ').toLowerCase().includes(search.trim().toLowerCase())
    && (filterType === 'Todos' || c.type === filterType)
  );
  const exportContacts = () => {
    if (!filtered.length) return;
    const blob = new Blob([contactsToCsv(filtered)], {type:'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'show-os-contactos-' + new Date().toISOString().slice(0,10) + '.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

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
        <div className="crm-toolbar-actions">
          <button type="button" className="crm-cancel" onClick={exportContacts} disabled={!filtered.length}>Exportar CSV ({filtered.length})</button>
          <button className="primary-btn" onClick={()=>{reset();document.getElementById('crm-form')?.scrollIntoView({behavior:'smooth'});}}>＋ Nuevo contacto</button>
        </div>
      </div>
      <div className="crm-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nombre, empresa, correo o teléfono..."/>
        <select aria-label="Filtrar por tipo" value={filterType} onChange={e=>setFilterType(e.target.value)}>
          <option>Todos</option><option>Cliente</option><option>Proveedor</option><option>Colaborador</option><option>Prospecto</option>
        </select>
      </div>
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


function DashboardMetrics({session}) {
  const [stats,setStats]=useState(null);
  useEffect(()=>{
    let cancelled=false;
    const load=async()=>{
      if(!supabase||!session?.user?.id){setStats(null);return;}
      const tables=[
        ['events','showos_events',null],
        ['projects','showos_projects',null],
        ['staff','showos_staff',null],
        ['inventory','showos_inventory_items',null]
      ];
      const results=await Promise.all(tables.map(async([key,table])=>{
        const {count,error}=await supabase.from(table).select('id',{count:'exact',head:true}).eq('user_id',session.user.id);
        return [key,{count:error?null:count,error:!!error}];
      }));
      if(!cancelled)setStats(Object.fromEntries(results));
    };
    load();
    return()=>{cancelled=true;};
  },[session?.user?.id]);
  const value=key=>stats?.[key]?.count==null?'—':String(stats[key].count).padStart(2,'0');
  const detail=key=>!stats?'Consultando Supabase':stats[key]?.error?'Migración pendiente o error':'Registros reales';
  return <section className="metrics">
    <Metric icon={CalendarDays} label="Eventos" value={value('events')} detail={detail('events')} trend="Agenda operativa"/>
    <Metric icon={BriefcaseBusiness} label="Proyectos" value={value('projects')} detail={detail('projects')} trend="Seguimiento"/>
    <Metric icon={Users} label="Personal" value={value('staff')} detail={detail('staff')} trend="Equipo técnico"/>
    <Metric icon={Package} label="Referencias de inventario" value={value('inventory')} detail={detail('inventory')} trend="Control de material"/>
  </section>;
}

function DashboardUpcomingEvents({session,onViewAll}) {
  const [items,setItems]=useState([]);
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let cancelled=false;
    const load=async()=>{
      if(!supabase||!session?.user?.id){setLoading(false);setFailed(true);return;}
      const {data,error}=await supabase.from('showos_events')
        .select('id,title,client_name,starts_at,status')
        .eq('user_id',session.user.id).gte('starts_at',new Date().toISOString())
        .order('starts_at',{ascending:true}).limit(12);
      if(cancelled)return;
      setFailed(!!error);
      setItems((data||[]).filter(item=>!['cancelled','completed'].includes(item.status)).slice(0,3));
      setLoading(false);
    };
    load();
    return()=>{cancelled=true;};
  },[session?.user?.id]);
  const statusText={draft:'Borrador',confirmed:'Confirmado',in_progress:'En producción'};
  return <div className="panel events-panel">
    <div className="panel-heading"><div><span className="eyebrow">AGENDA OPERATIVA</span><h2>Próximos eventos</h2></div><button className="text-btn" onClick={onViewAll}>Ver todos <ArrowUpRight size={15}/></button></div>
    <div className="event-list">
      {loading?<div className="crm-empty">Consultando agenda…</div>:failed?<div className="crm-empty">Agenda no disponible. Comprueba la migración de Eventos y la conexión.</div>:!items.length?<div className="crm-empty">No hay próximos eventos activos.</div>:items.map(item=>{
        const date=new Date(item.starts_at);
        const color=item.status==='confirmed'?'green':item.status==='in_progress'?'blue':'orange';
        return <div className="event-row" key={item.id}>
          <div className="event-date"><b>{date.toLocaleDateString('es-ES',{day:'2-digit'})}</b><small>{date.toLocaleDateString('es-ES',{month:'short'}).replace('.','').toUpperCase()}</small></div>
          <div className="event-info"><b>{item.title}</b><small>{item.client_name||'Cliente sin asignar'} · {date.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</small></div>
          <span className={`pill ${color}`}>{statusText[item.status]||item.status}</span><ChevronRight size={16} className="event-arrow"/>
        </div>;
      })}
    </div>
    <div className="demo-note">Datos consultados desde Supabase · Visibilidad restringida al usuario conectado</div>
  </div>;
}

function Metric({icon:Icon,label,value,detail,trend,warning}) {
  return <div className="metric-card">
    <div className="metric-top"><span>{label}</span><span className={`metric-icon ${warning?'warn':''}`}><Icon size={18}/></span></div>
    <div className="metric-value">{value}</div>
    <div className="metric-bottom"><small>{detail}</small><span className={warning?'warning-text':''}>{trend}</span></div>
  </div>;
}

export default App;
