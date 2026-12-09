#!/usr/bin/env bash
set -euo pipefail

REPO="putomuelle-lab/Show-OS"

command -v gh >/dev/null 2>&1 || { echo "Falta GitHub CLI (gh)."; exit 1; }
gh auth status >/dev/null || { echo "Autentica gh con permisos de Actions/Secrets antes de continuar."; exit 1; }

if [[ -z "${SUPABASE_URL:-}" ]]; then
  read -r -p "URL del proyecto Supabase: " SUPABASE_URL
fi
if [[ -z "${SUPABASE_SERVICE_ROLE_KEY:-}" ]]; then
  read -r -s -p "Supabase service_role key (entrada oculta): " SUPABASE_SERVICE_ROLE_KEY
  printf '\n'
fi

[[ "$SUPABASE_URL" =~ ^https://[A-Za-z0-9.-]+$ ]] || { echo "La URL no tiene un formato HTTPS válido."; unset SUPABASE_SERVICE_ROLE_KEY; exit 1; }
[[ "${#SUPABASE_SERVICE_ROLE_KEY}" -ge 40 ]] || { echo "La clave parece incompleta."; unset SUPABASE_SERVICE_ROLE_KEY; exit 1; }

printf '%s' "$SUPABASE_URL" | gh secret set SUPABASE_URL --repo "$REPO"
printf '%s' "$SUPABASE_SERVICE_ROLE_KEY" | gh secret set SUPABASE_SERVICE_ROLE_KEY --repo "$REPO"

unset SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY
echo "Secrets configurados en $REPO. Los valores no se han mostrado ni guardado en el repositorio."
