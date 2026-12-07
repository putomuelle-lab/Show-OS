#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
[ -x .venv/bin/python ] || { echo "Ejecuta primero ./install-macos.command"; exit 1; }
read -rsp "Token local del agente (no se guarda): " SHOWOS_AGENT_TOKEN
echo
export SHOWOS_AGENT_TOKEN
exec .venv/bin/python ./agent.py
