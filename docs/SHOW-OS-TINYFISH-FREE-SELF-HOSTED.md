# SHOW OS TINYFISH — política gratuita y autoalojada

## Compromiso de producto
SHOW OS TINYFISH será una herramienta de desarrollo propio, gratuita para usar e integrar dentro del ecosistema SHOW OS. No habrá suscripción obligatoria, precio por tarea, créditos propietarios ni dependencia obligatoria de TinyFish.

## Qué significa "gratis"
- El software y los conectores propios se distribuirán sin cuota de licencia para uso en SHOW OS.
- Las tareas no consumirán créditos de un proveedor propietario de agentes.
- Se priorizarán componentes open source y ejecución local/autoalojada.
- El usuario podrá elegir motores locales y desactivar servicios externos.
- No se impondrá un límite comercial artificial de tareas; sí habrá límites técnicos configurables de concurrencia, memoria, tiempo y seguridad para proteger el dispositivo.

## Stack gratuito preferido
- Automatización web: Playwright y Chromium en navegador aislado.
- Orquestación/API: Python/FastAPI o Node.js, según el runtime ya presente en cada aplicación.
- Motor local opcional: Ollama con modelos compatibles, ejecutados en hardware del usuario.
- Extracción y parsing: librerías open source con licencias revisadas.
- Almacenamiento: SQLite local para modo individual; PostgreSQL/Supabase autoalojado para instalaciones mayores.
- Integraciones: APIs oficiales y conectores propios; OAuth y credenciales del usuario.
- Observabilidad: logs locales redactados y exportables.

## Costes que no se pueden prometer a cero
"Gratis" no significa que toda infraestructura sea gratuita. Un PC/servidor encendido, electricidad, conexión a Internet, dominio, almacenamiento externo, alojamiento cloud, modelos alojados de terceros o APIs comerciales pueden tener costes propios. Las funciones básicas deberán poder ejecutarse localmente sin contratar esos servicios. Los proveedores externos serán opcionales y mostrarán claramente sus posibles costes antes de activarse.

## Modos de funcionamiento
1. **Local gratuito:** navegador y agente en el equipo del usuario; motor local opcional. Sin API comercial obligatoria.
2. **Autoalojado:** el usuario instala el servicio en su propio servidor y controla datos, capacidad y disponibilidad.
3. **Conectores externos opcionales:** se activan solo por decisión del usuario, con aviso de coste, permisos y límites.
4. **Modo degradado:** si no hay modelo local ni proveedor externo, el sistema conserva herramientas deterministas (búsqueda configurada, lectura, extracción, flujos y automatizaciones predefinidas) e informa de sus límites.

## Seguridad y uso responsable
- No se eluden MFA, CAPTCHA, controles de acceso, paywalls ni políticas de los sitios.
- No se almacenan contraseñas en prompts, repositorios ni logs.
- Acciones sensibles requieren aprobación explícita.
- Los límites de seguridad no se eliminan por ser una instalación gratuita.
- El usuario puede parar tareas, revocar conectores y borrar los datos locales.

## Criterios de aceptación
- Arranque en modo local sin clave de API comercial.
- Navegación y lectura de páginas de prueba mediante Playwright.
- Pruebas que demuestren que no se llama a TinyFish ni a APIs comerciales en modo gratuito.
- Aviso claro antes de activar cualquier servicio que pueda facturar.
- Documentación de instalación, requisitos mínimos, consumo aproximado de recursos y desinstalación.
- Ninguna afirmación de "coste total cero" para servicios de terceros o infraestructura no controlada por SHOW OS.
