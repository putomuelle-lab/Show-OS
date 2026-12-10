# SHOW OS Native Agent — producto y arquitectura

**Nombre:** SHOW OS TINYFISH · BY MUELLE  
**Estado:** arquitectura y plan de implementación; no declarar producción hasta superar las pruebas y despliegues.

## Objetivo
Construir un agente autónomo propio, inspirado en la categoría de automatización web de TinyFish, sin copiar código, APIs privadas, marca ni propiedad intelectual de terceros. Debe investigar, navegar, observar interfaces, proponer acciones, ejecutarlas bajo permisos y devolver evidencia verificable.

## Capacidades del producto
1. **Web Research:** búsqueda, lectura de páginas, extracción estructurada, comparación de documentación y trazabilidad de fuentes.
2. **Browser Operator:** navegador aislado con Playwright; navegación, formularios, descargas y flujos multi-paso en sesiones autorizadas.
3. **Computer Operator:** adaptadores de escritorio y Android; captura de estado y acciones de interfaz con permiso del usuario.
4. **Workflow Studio:** flujos visuales, disparadores, pasos, condiciones, reintentos, cancelación y registros.
5. **Agent Studio:** agentes por especialidad con instrucciones versionadas, herramientas permitidas y límites.
6. **SHOW OS Copilot:** operar CRM, eventos, inventario, planificación, incidencias y documentación mediante APIs propias.
7. **Equipment Intelligence:** consultar catálogo, manuales, perfiles y capacidades; generar procedimientos basados en fuentes verificadas.

## Arquitectura
- **Control plane:** UI React existente; proyectos, usuarios, roles, tareas, aprobaciones y auditoría.
- **Orchestrator:** servicio independiente que mantiene estado de ejecución, plan, presupuesto, cancelación y pasos.
- **Browser workers:** contenedores efímeros aislados por ejecución; Playwright; sin acceso a secretos salvo credenciales delegadas y aprobadas.
- **Tool registry:** herramientas tipadas, versionadas, con JSON Schema, permisos, timeout y política de reintento.
- **Device adapters:** Windows/macOS UI Automation, Android Companion/Accessibility, iOS Shortcuts/App Intents; no prometer control universal fuera de APIs permitidas.
- **Integration gateway:** GitHub, Cloudflare, Supabase y APIs empresariales; OAuth/token vault, scopes mínimos y rotación.
- **Evidence store:** capturas, URLs, resultados, hashes y eventos; retención configurable y redacción de datos sensibles.
- **Shared contract:** OpenAPI/JSON Schema versionado para SHOW OS, Academy y Android. Las apps conservan despliegues, bases de datos y secretos separados.

## Ciclo de una tarea
1. Recibir objetivo y contexto autorizado.
2. Clasificar riesgo, sitio, dispositivo y permisos.
3. Preparar plan explícito y herramientas permitidas.
4. Ejecutar pasos reversibles en sandbox.
5. Pausar y pedir aprobación antes de enviar, publicar, comprar, borrar, sobrescribir, cambiar ajustes o afectar un show en directo.
6. Verificar resultado y guardar evidencia.
7. Entregar resumen, errores, rollback disponible y registro auditable.

## Contrato de herramienta
Cada herramienta declara: `id`, `version`, `input_schema`, `output_schema`, `permissions`, `risk_level`, `timeout_ms`, `idempotent`, `audit_fields`. No se ejecutan comandos arbitrarios generados por el modelo.

## Seguridad obligatoria
- Nunca eludir MFA, CAPTCHA, paywalls, controles anti-bot ni permisos de sistemas.
- No guardar contraseñas en prompts, repositorios, logs ni capturas.
- Secretos solo en vault/secret manager y backend.
- Acciones críticas requieren aprobación humana contextual.
- Botón de parada, cancelación, límites de tiempo/coste y revocación por dispositivo.
- Separar datos por organización/usuario; RLS y pruebas de autorización.
- Navegador aislado: bloquear localhost, redes privadas, metadata endpoints y protocolos no permitidos para evitar SSRF.
- Lista de dominios permitidos configurable; descargas analizadas y límites de tamaño.
- Registrar quién, qué, cuándo, dónde, permiso, resultado y evidencia.

## Interfaz propuesta
- Command Center: tareas activas, agentes, dispositivos, estado y consumo.
- Agent Studio: crear y versionar agentes.
- Browser Lab: sesión web aislada con vista de actividad y aprobación.
- Workflow Builder: pasos, condiciones y disparadores.
- Tool & Connector Hub: integraciones, scopes y salud.
- Equipment Hub: búsqueda de equipo y documentación.
- Audit & Safety: historial, aprobaciones, revocación y parada.

## Integración con SHOW OS y Academy
- SHOW OS: agentes de producción, CRM, eventos, logística, inventario, incidencias y operaciones.
- Academy: tutor, simuladores, prácticas de navegador, evaluaciones y agentes de profesor/evaluador. Las notas y aprobados solo cambian mediante backend autorizado.
- Android Companion: estado, notificaciones, aprobaciones, captura/acciones permitidas y parada de emergencia.
- Identidad compartida mediante contrato y proveedor de identidad, no mediante copia de sesiones ni secretos entre apps.

## Cobertura de equipos audiovisuales
No existe un protocolo universal para controlar cualquier equipo. Se construirá una matriz de compatibilidad por fabricante/modelo, protocolo, firmware, interfaz, permisos y pruebas. Adaptadores previstos:
- Iluminación: DMX512, RDM, Art-Net, sACN, OSC, MIDI y perfiles GDTF/MVR.
- Sonido: OSC, MIDI, AES70/OCA cuando el fabricante lo soporte, SNMP y APIs de consolas/DSP; Dante mediante herramientas/API autorizadas.
- Vídeo: REST/HTTP, TCP/serial documentado, PJLink, VISCA, NDI y APIs oficiales de procesadores, matrices, cámaras y media servers.
- Infraestructura: SNMP, SSH solo con comandos allowlisted, Modbus/TCP o APIs oficiales cuando proceda.
- Equipos sin API: modo asistente/manual, guía de operación y validación humana; nunca fingir control directo.
- Cada acción de control en directo empieza en simulación/solo lectura; escritura requiere entorno de pruebas y aprobación.

## Plan de siete días (9–16 diciembre 2026)
1. Día 1: inventario de repos, ramas, servicios, secretos referenciados, arquitectura y amenazas.
2. Día 2: contrato común, registro de herramientas, modelo de tareas y auditoría.
3. Día 3: orquestador MVP y herramientas de investigación/lectura.
4. Día 4: navegador aislado Playwright, permisos, SSRF guard y evidencias.
5. Día 5: panel SHOW OS, integración Academy y API Android.
6. Día 6: adaptadores de equipo iniciales en simulación/solo lectura, pruebas y documentación.
7. Día 7: pruebas end-to-end, hardening, despliegue de staging, rollback y checklist de operación.

## Criterios de aceptación
- Tests unitarios e integración verdes; build reproducible.
- Ninguna credencial expuesta en cliente, logs o commits.
- Rechazo probado de SSRF, dominios no permitidos, acciones sin permiso y payloads inválidos.
- Aprobación humana probada para acciones sensibles.
- Cancelación, timeout, rollback y auditoría probados.
- SHOW OS, Academy y Companion consumen el mismo contrato versionado sin compartir secretos.
- No anunciar "control universal" ni "listo para directo" sin pruebas por modelo, firmware y protocolo.

## Alcance realista
El 16/12 puede fijarse como objetivo de una beta operativa limitada y verificable. No se puede garantizar una automatización web universal ni control físico de todos los equipos de todos los fabricantes en una semana. La matriz de compatibilidad crecerá por adaptadores y pruebas reales.
\n\n## Implementación inicial añadida a la rama\n\nLa rama incorpora ahora `native-agent/core/agent-core.mjs`, pruebas con Node Test Runner, `native-agent/contract.json` y una matriz inicial en `native-agent/compatibility/catalog.json`. El panel Universal Agent muestra el estado real del runtime y separa protocolos objetivo de drivers probados. CI ejecuta pruebas, suite existente y build. El runtime aún es una librería local: no tiene persistencia, workers Playwright, pairing remoto ni drivers físicos activos.\n