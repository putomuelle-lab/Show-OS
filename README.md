# SHOW OS

Sistema operativo de gestión para operaciones y producción audiovisual.

## Estado actual
Foundation 0.1.0 — interfaz inicial navegable.

## Módulos previstos
- Dashboard
- CRM y clientes
- Empresas y contactos
- Eventos y proyectos
- Personal y departamentos
- Inventario y logística
- Incidencias
- Finanzas e informes
- Configuración y permisos

## Desarrollo local
```bash
npm install
npm run dev
```

## Compilación
```bash
npm run build
```

Los datos visibles en esta versión son demostrativos. No hay todavía autenticación, persistencia ni integraciones activas.

SHOW OS es un proyecto independiente de SHOW OS Academy.


## Universal Agent

SHOW OS includes its own Universal Agent foundation. The previous third-party web-agent gateway has been retired. The local desktop bridge is in `universal-agent/` and supports authenticated screen capture plus a restricted set of approved input actions on Windows, macOS and Linux.

The bridge binds only to `127.0.0.1`, requires `SHOWOS_AGENT_TOKEN`, and does not execute arbitrary shell commands. It is not yet remotely paired with the Cloudflare Worker and does not yet include Android/iOS clients or browser Playwright automation. See `universal-agent/README.md` and `universal-agent/PLATFORM-ROADMAP.md`.