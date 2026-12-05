import React, { useState } from 'react';
import {
  LayoutDashboard, Users, BriefcaseBusiness, CalendarDays,
  Package, Truck, ClipboardList, Wallet, Settings, Search,
  Bell, Plus, ArrowUpRight, Activity, Clock3, Menu, X,
  MonitorPlay, ChevronRight, CircleCheck, CircleAlert,
  HardHat, Building2, FileText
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

  const filtered = modules.filter(m => m.name.toLowerCase().includes(query.toLowerCase()));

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
          </> : <section className="panel placeholder">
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

function Metric({icon:Icon,label,value,detail,trend,warning}) {
  return <div className="metric-card">
    <div className="metric-top"><span>{label}</span><span className={`metric-icon ${warning?'warn':''}`}><Icon size={18}/></span></div>
    <div className="metric-value">{value}</div>
    <div className="metric-bottom"><small>{detail}</small><span className={warning?'warning-text':''}>{trend}</span></div>
  </div>;
}

export default App;
