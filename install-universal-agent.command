#!/bin/bash
set -euo pipefail
ROOT="${HOME}/.show-os-universal-agent"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
command -v python3 >/dev/null || { echo "Instala Python 3.11+ desde python.org o Homebrew."; exit 1; }
python3 - <<'PY' "$TMP"
import sys, urllib.request, zipfile, io, os
url="https://github.com/putomuelle-lab/Show-OS/archive/refs/heads/feature/universal-agent-foundation-20261207.zip"
data=urllib.request.urlopen(url,timeout=60).read()
with zipfile.ZipFile(io.BytesIO(data)) as z:
    names=[n for n in z.namelist() if "/universal-agent/" in n]
    for name in names:
        rel=name.split("/universal-agent/",1)[1]
        if not rel or name.endswith("/"): continue
        target=os.path.join(sys.argv[1],"agent",rel)
        os.makedirs(os.path.dirname(target),exist_ok=True)
        with z.open(name) as src, open(target,"wb") as dst: dst.write(src.read())
PY
mkdir -p "$ROOT"
cp -R "$TMP/agent/." "$ROOT/"
python3 -m venv "$ROOT/.venv"
"$ROOT/.venv/bin/python" -m pip install --upgrade pip
"$ROOT/.venv/bin/python" -m pip install -r "$ROOT/requirements.txt" -r "$ROOT/requirements-extra-desktop.txt"
if [ ! -f "$ROOT/.agent-token" ]; then
  "$ROOT/.venv/bin/python" -c 'import secrets; print(secrets.token_urlsafe(36))' > "$ROOT/.agent-token"
  chmod 600 "$ROOT/.agent-token"
fi
chmod 600 "$ROOT/.agent-token"
echo "Instalación completada en $ROOT"
echo "Token creado y guardado con permisos privados."
export SHOWOS_AGENT_TOKEN="$(cat "$ROOT/.agent-token")"
echo "Iniciando agente. Pulsa Ctrl+C para detenerlo."
exec "$ROOT/.venv/bin/python" "$ROOT/agent.py"
