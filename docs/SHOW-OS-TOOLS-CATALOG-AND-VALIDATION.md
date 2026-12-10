# SHOW OS — catálogo de herramientas y criterios de aceptación

**Versión de inventario:** 0.1 · **Rama de trabajo:** `feature/show-os-native-agent-20261209`

Este documento separa lo que existe y puede probarse de lo que solo está en navegación, roadmap o diseño. No se debe presentar una pantalla de menú como una herramienta terminada.

## 1. Herramientas técnicas identificadas en el código

| Herramienta | Función implementada | Persistencia/exportación | Límites y validación pendiente |
|---|---|---|---|
| LED Wall Designer PRO | Geometría de pared LED, cabinets, pitch, resolución estimada, potencia/peso estimados, circuitos y procesadores nominales | JSON/CSV, proyecto JSON, localStorage | La resolución automática es una aproximación; usar matriz real del fabricante. El cálculo eléctrico no sustituye diseño de distribución, fases, protecciones, PF, inrush ni cableado. |
| LED Multi-Screen | Agregación de pantallas, offsets X/Y, envolvente geométrica y totales | Incluida en proyecto JSON/CSV | La envolvente no valida solapes, huecos, continuidad de imagen, rigging ni alimentación. |
| Truss Designer PRO | Despiece geométrico por luz, módulo y líneas | JSON/CSV y guardado local | No calcula cargas, resistencia, flecha, estabilidad, uniones, apoyos, motores ni rigging. No apto para autorizar estructuras. |
| Projector Designer PRO | Throw ratio, rango de lente, formato, geometría e iluminancia idealizada | JSON/CSV y guardado local | No modela lens shift, offset, zoom real, blending, pérdidas, uniformidad ni luz ambiente. Confirmar lente exacta y medición real. |
| Universal Agent / Browser Lab | Runtime local de tareas y navegador Playwright de solo lectura, con pairing por código, tokens por dispositivo y revocación | SQLite local para tareas/auditoría | Falta instalación aislada, egress filtering y validación en dominios reales. No ejecutar control físico en producción. |
| Catálogo técnico de equipos | Consulta de modelos, fabricante, categoría, tipo, especificaciones y referencias de procedencia; búsqueda, filtros y paginación | Supabase: `equipment_products`, `equipment_manufacturers`, `equipment_specs`, `equipment_product_sources` | Consulta de solo lectura. En el inventario inspeccionado hay 190 productos, 61 fabricantes y 290 especificaciones; los productos consultados figuran como `unverified`. No presentar como compatibilidad o ficha confirmada. |
| CRM · Clientes | CRUD de contactos por usuario, búsqueda, filtro por tipo y exportación CSV de resultados | Supabase `crm_contacts`; CSV UTF-8 con BOM | RLS restringe cada fila a `auth.uid()`. Exportación neutraliza fórmulas de hoja de cálculo. Pendiente E2E multiusuario y pruebas reales de navegador. |
| Eventos | Agenda CRUD, cliente/promotor, recinto, inicio/fin, estado, notas, búsqueda y filtros | Supabase `showos_events`; migración `20261209233000_showos_events.sql` | RLS por `auth.uid()`, validación de fechas, trigger `updated_at`. Pendiente aplicar en staging y E2E multiusuario. |
| Empresas | Directorio CRUD, CIF/NIF, tipo, email, teléfono, web, dirección y notas | Supabase `showos_companies`; migración `20261209234000_showos_companies.sql` | RLS por `auth.uid()`, nombre único por usuario y trigger `updated_at`. Pendiente aplicar en staging y E2E multiusuario. |
| Proyectos | CRUD, código único, empresa/evento asociado, estado, prioridad, fechas, presupuesto estimado y notas | Supabase `showos_projects`; migración `20261209235000_showos_projects.sql` | RLS por `auth.uid()`, referencias de empresa/evento del mismo usuario mediante trigger seguro y FK compuestas. Depende de Eventos y Empresas; pendiente staging y E2E multiusuario. |
| Inventario · Movimientos | Entradas, salidas y ajustes de stock con motivo obligatorio y saldo anterior/posterior | Supabase `showos_inventory_movements`; migración `20261210004000_showos_inventory_movements.sql`; RPC transaccional | Libro inmutable para usuario, no permite escrituras directas, bloqueo de fila y rechazo de stock negativo o reservado. Artículos serializados excluidos. Migración pendiente de staging. |
| Inventario · Reservas | Reserva de cantidades por intervalo horario, evento opcional, cancelación y control de solapamientos | Supabase `showos_inventory_reservations`; migración `20261210004500_showos_inventory_reservations.sql`; RPCs de reserva/cancelación | Bloqueo de artículo para evitar concurrencia, suma de reservas solapadas, impide sobre-reserva y protege las unidades reservadas ante salidas/ajustes. Las reservas vencidas dejan de bloquear stock; serializados excluidos. Migración pendiente de staging. |
| Personal · Asignaciones | Asignación de profesionales a eventos con función, horario, notas y cancelación | Supabase `showos_staff_assignments`; migración `20261210005000_showos_staff_assignments.sql`; RPCs de asignación/cancelación | RLS de lectura, escritura solo por RPC, referencias del mismo usuario, bloqueo de fila y rechazo de turnos solapados. Cuadrante semanal navegable incluido; calendario de ausencias/vacaciones y exportación pendientes; migración pendiente de staging. |

## 2. Módulos de gestión presentes en navegación

Dashboard, Finanzas dispone de un registro económico interno de ingresos/gastos, pero no es un sistema de facturación, contabilidad fiscal ni VeriFactu. Informes ya muestra recuentos en vivo y exportación CSV; no incluye todavía reporting financiero, analítica avanzada ni informes fiscales. Logística ya permite planificar movimientos de transporte; aún no integra asignación de material, optimización de rutas ni seguimiento GPS. Incidencias ya dispone de registro operativo enlazable con eventos, proyectos, inventario y personal; requiere las migraciones relacionadas y validación en staging. Personal dispone de directorio privado de profesionales y habilidades, con asignación de turnos a eventos, función/puesto, horarios, notas, cancelación y bloqueo de solapamientos por profesional. La migración usa RPC transaccional y referencias del mismo usuario; el cuadrante semanal es navegable, mientras que la gestión de ausencias/vacaciones y la exportación de turnos siguen pendientes. Inventario dispone de registro de stock y libro de movimientos inmutable con RPC transaccional, control de entradas/salidas/ajustes, bloqueo de stock negativo y trazabilidad de saldo anterior/posterior. Los artículos con número de serie quedan excluidos del libro agregado hasta disponer de ciclo de vida por unidad; las referencias con movimientos históricos no se pueden borrar, deben retirarse para conservar auditoría. Reservas por evento ya están implementadas mediante RPC transaccional con comprobación de ocupación concurrente máxima (no suma reservas que ocurren en tramos distintos), asociación opcional a eventos, cancelación y protección del stock reservado frente a salidas/ajustes. Artículos serializados disponen de ciclo de vida individual auditado (disponible/mantenimiento/retirado), historial inmutable y trigger que impide cambiar su estado directamente fuera del RPC autorizado; siguen excluidos de reservas y salidas agregadas hasta completar la gestión de asignaciones por unidad. Eventos, Empresas y Proyectos ya tienen módulos de gestión con migraciones RLS versionadas, pendientes de aplicar al Supabase remoto y validar en staging. Las migraciones operativas completas están ordenadas en `supabase/migrations/README.md`. CRM ya dispone de CRUD de contactos con RLS y exportación CSV. El Catálogo técnico permite consultar el inventario existente, pero no editarlo ni certificar compatibilidad. No se contabilizan como módulos operativos los módulos de gestión que aún no tienen modelo de datos, permisos, CRUD, validación, persistencia, auditoría y pruebas.

## 3. Estado de validación técnica

- Los cálculos de LED, composición multi-pantalla, truss y proyección disponen ahora de pruebas de regresión con `node:test`.
- Las pruebas verifican fórmulas de referencia y casos de rango de lente inválido.
- Los valores de ejemplo no equivalen a especificaciones de un fabricante ni a una certificación.
- Los drivers físicos no se consideran disponibles por el mero hecho de enumerar DMX, Art-Net, sACN, OSC, PJLink, VISCA, SNMP, Modbus o APIs.

## 4. Requisitos mínimos para declarar una herramienta terminada

1. Entradas con unidades, límites y validación; rechazar datos incoherentes en lugar de ocultarlos mediante valores por defecto.
2. Fórmulas documentadas, casos de referencia y pruebas automatizadas.
3. Resultado explicable, unidades visibles y advertencias para estimaciones.
4. Guardado, recuperación, importación/exportación con esquema versionado y validación de archivos.
5. Historial de cambios y trazabilidad de quién creó/aprobó una operación cuando haya cuentas.
6. Accesibilidad, diseño responsive y estados vacíos/error/carga.
7. Seguridad por rol y aprobación humana para operaciones de riesgo.
8. Prueba end-to-end con los servicios de destino antes de producción.

## 5. Prioridad de trabajo

- **P0:** corregir y probar cálculos; inventario real de todas las herramientas y distinguir prototipo de operativo.
- **P1:** terminar el ciclo de proyecto de AV Design (validación, guardado/importación versionados, informes técnicos).
- **P1:** implementar módulos de gestión con Supabase/RLS sin usar datos ficticios como si fueran reales.
- **P1:** completar integración de datos operativos y approvals de escritura del agente; el pairing browser/Supabase de solo lectura ya está implementado.
- **P1:** completar bridge Android de acciones nativas con permisos explícitos; por ahora Companion solo consulta salud y capacidades.
- **P2:** catálogo de equipos con procedencia, fuente, fecha de revisión, modelo exacto y firmware; importar únicamente datasets con licencia compatible.
- **P2:** drivers por equipo y versión, probados en simulador y banco antes de cualquier control físico.

## 6. Criterio de publicación

No fusionar ni desplegar este inventario como prueba de que todo SHOW OS está terminado. La publicación exige CI verde, revisión de seguridad, staging, backup, rollback y verificación funcional de cada módulo incluido en el release.


## 7. Agente IA local y automatización

La rama de desarrollo incorpora un primer runtime de automatización independiente de TinyFish y de APIs comerciales obligatorias:

- **Planificación:** adaptador opcional a Ollama en loopback. El modelo propone un plan JSON; el runtime valida IDs de herramientas registradas, dependencias, límites y claves de idempotencia. Planificar no ejecuta nada.
- **Ejecución:** orquestador secuencial con tareas persistentes, cancelación, reintentos explícitos y auditoría. Toda herramienta que no sea de riesgo bajo requiere aprobación humana verificada.
- **Investigación web:** \`browser.read\`, solo lectura, con allowlist de hosts, validación DNS/IP, límites de tiempo/texto y sin descargas, formularios ni scripts arbitrarios.
- **Datos operativos:** \`supabase.read\`, opcional, solo si se configura URL y clave anon/publicable. Usa el JWT de la sesión activa del usuario, políticas RLS y un allowlist de columnas en Eventos, Empresas, Proyectos, Personal, Inventario, Incidencias y Logística. Excluye Finanzas, notas, datos de contacto y números de serie. No existe ningún método de escritura en esta herramienta.
- **Privacidad:** el JWT de usuario solo se transmite en la petición local; no se guarda en tareas ni auditoría. Los resultados de \`supabase.read\` se devuelven al panel pero se redactan de la persistencia SQLite.
- **Automatización recurrente:** scheduler SQLite con intervalos acotados, idempotencia y comandos locales. Solo se permite programar \`browser.read\`; las tareas de riesgo superior no se ejecutan sin aprobación.
- **Companion Android:** consulta autenticada de salud y capacidades en el endpoint local \`showos-agent/v1\`. No opera equipos, no pulsa controles, no captura otras apps ni ejecuta acciones Android.

**Pendiente antes de operación automática real:** adaptadores tipados para acciones de SHOW OS (reservas, asignaciones, cambios de estado, incidencias y operaciones económicas), aprobación firmada y vinculada al contenido exacto de cada cambio, pruebas de RLS/grants en staging, E2E multirol, observabilidad, backups y rollback. No se debe considerar el agente como sistema de operación automática de equipos físicos ni de escritura empresarial hasta completar esas barreras.
