# SHOW OS Universal Agent — instalación local

## Windows y macOS
Usa los instaladores de escritorio de la raíz del repositorio. Requiere Python 3.11+.

## Android (Termux)
1. Instala Termux desde F-Droid o el repositorio oficial de GitHub. Evita versiones antiguas de Play Store.
2. Abre Termux y ejecuta:
   `curl -fsSL https://raw.githubusercontent.com/putomuelle-lab/Show-OS/feature/universal-agent-foundation-20261207/install-universal-agent-android.sh -o install-agent.sh`
3. Ejecuta:
   `bash install-agent.sh`
4. El instalador prepara Python, descarga el paquete, crea un token local y arranca el servicio.
5. Para volver a iniciarlo: `~/.show-os-universal-agent/start-agent.sh`

## Android: alcance actual
El agente Android funciona como servicio local autenticado en 127.0.0.1:8767 y permite comprobar su estado. **Todavía no puede ver ni tocar la interfaz de Android.** Eso requiere una aplicación Android complementaria con Accessibility Service, permisos explícitos y controles de aprobación. Termux por sí solo no proporciona ese control de interfaz.

## Seguridad
- No abras el puerto 8767 a Internet ni configures reenvío en el router.
- El token se genera en el dispositivo y se guarda con permisos privados.
- Mantén Termux activo mientras uses el servicio; Android puede detener procesos en segundo plano.
- No compartas el token ni la salida de diagnóstico si contiene datos privados.
- No se permite eludir MFA, CAPTCHA, permisos ni controles de acceso.
