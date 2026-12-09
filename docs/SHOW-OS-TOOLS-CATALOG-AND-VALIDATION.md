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
| Universal Agent / Browser Lab | Runtime local de tareas y navegador Playwright de solo lectura, sujeto a configuración local | SQLite local para tareas/auditoría | Falta pairing seguro con UI, instalación aislada y validación de egress. No ejecutar control físico en producción. |

## 2. Módulos de gestión presentes en navegación

Dashboard, CRM, Empresas, Eventos, Proyectos, Personal, Inventario, Logística, Incidencias, Finanzas e Informes aparecen en la navegación. En la revisión del código de esta rama, varios siguen mostrando una pantalla genérica de construcción y/o datos demostrativos. No se contabilizan como módulos operativos hasta que tengan modelo de datos, permisos, CRUD, validación, persistencia, auditoría y pruebas.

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
- **P1:** completar pairing del agente y bridge Android con permisos explícitos.
- **P2:** catálogo de equipos con procedencia, fuente, fecha de revisión, modelo exacto y firmware; importar únicamente datasets con licencia compatible.
- **P2:** drivers por equipo y versión, probados en simulador y banco antes de cualquier control físico.

## 6. Criterio de publicación

No fusionar ni desplegar este inventario como prueba de que todo SHOW OS está terminado. La publicación exige CI verde, revisión de seguridad, staging, backup, rollback y verificación funcional de cada módulo incluido en el release.
