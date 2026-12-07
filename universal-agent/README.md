# SHOW OS Universal Agent — instalación local

## Requisitos
Windows 10/11 o macOS 13+, Python 3.11+ y una sesión iniciada en el ordenador.

## Windows
1. Abre PowerShell en esta carpeta.
2. Ejecuta `Set-ExecutionPolicy -Scope Process Bypass`.
3. Ejecuta `./install-windows.ps1`.
4. Ejecuta `./run-agent.ps1` e introduce el token local.

## macOS
1. Abre Terminal en esta carpeta.
2. Ejecuta `chmod +x install-macos.command run-agent.command`.
3. Ejecuta `./install-macos.command`.
4. Ejecuta `./run-agent.command` e introduce el token local.

## Comprobar
Con el agente abierto, ejecuta `python smoke-test.py` (macOS: `python3 smoke-test.py`) e introduce el mismo token. Solo consulta el estado; no ejecuta acciones.

## Seguridad
- Solo escucha en 127.0.0.1:8765; no abras el puerto en el router.
- Los scripts piden el token en cada inicio y no lo guardan.
- Cierra la terminal para detener el agente.
- La captura de pantalla puede contener información privada.
- En macOS quizá debas conceder Accesibilidad y Grabación de pantalla.
- El control genérico no garantiza compatibilidad con todas las aplicaciones.
- El control remoto y las apps Android/iOS todavía no están habilitados.
- No se permite eludir MFA, CAPTCHA, permisos ni controles de acceso.
