#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

if [ -z "${PREFIX:-}" ] || [[ "$PREFIX" != *com.termux* ]]; then
  echo "Este instalador está diseñado para Termux en Android."
  echo "Instala Termux desde F-Droid o GitHub oficial y vuelve a ejecutarlo."
  exit 1
fi

APP_DIR="$HOME/.show-os-universal-agent"
TMP_DIR="$TMPDIR/show-os-agent-install"
ZIP="$TMP_DIR/source.zip"
SOURCE_URL="https://github.com/putomuelle-lab/Show-OS/archive/refs/heads/feature/universal-agent-foundation-20261207.zip"

echo "== SHOW OS Universal Agent · Android / Termux =="
pkg update -y
pkg install -y python curl unzip
mkdir -p "$TMP_DIR" "$APP_DIR"
curl -fL "$SOURCE_URL" -o "$ZIP"
unzip -oq "$ZIP" -d "$TMP_DIR"
SOURCE="$(find "$TMP_DIR" -type f -path '*/universal-agent/agent.py' -print -quit)"
if [ -z "$SOURCE" ]; then
  echo "No se encontró el paquete del agente."
  exit 1
fi
SOURCE_DIR="$(dirname "$SOURCE")"
cp -R "$SOURCE_DIR/." "$APP_DIR/"
python -m venv "$APP_DIR/.venv"
"$APP_DIR/.venv/bin/python" -m pip install --upgrade pip
# Android/Termux: no instalar PyAutoGUI; Android necesita un cliente nativo
# con Accessibility Service para acciones sobre la interfaz.
if [ ! -f "$APP_DIR/.agent-token" ]; then
  "$APP_DIR/.venv/bin/python" -c 'import secrets; print(secrets.token_urlsafe(36))' > "$APP_DIR/.agent-token"
  chmod 600 "$APP_DIR/.agent-token"
fi
cat > "$APP_DIR/start-agent.sh" <<'RUN'
#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
export SHOWOS_AGENT_TOKEN="$(cat "$HERE/.agent-token")"
export SHOWOS_AGENT_PORT="8767"
exec "$HERE/.venv/bin/python" "$HERE/agent.py"
RUN
chmod 700 "$APP_DIR/start-agent.sh" "$APP_DIR/.agent-token"
cat > "$APP_DIR/check-agent.sh" <<'CHECK'
#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
export SHOWOS_AGENT_TOKEN="$(cat "$HERE/.agent-token")"
export SHOWOS_AGENT_PORT="8767"
export SHOWOS_AGENT_URL="http://127.0.0.1:8767"
exec "$HERE/.venv/bin/python" "$HERE/smoke-test.py"
CHECK
chmod 700 "$APP_DIR/check-agent.sh"
echo
echo "Instalación completada: $APP_DIR"
echo "Inicia el servicio con:"
echo "  $APP_DIR/start-agent.sh"
echo "En otra sesión Termux, comprueba con:"
echo "  $APP_DIR/check-agent.sh"
echo
echo "NOTA: el servicio Android solo ofrece el puente local autenticado."
echo "Control de pantalla/toques no disponible todavía: requiere una app Android"
echo "nativa con Accessibility Service y consentimiento explícito."
echo "No abras el puerto 8767 a Internet."
"$APP_DIR/start-agent.sh"
