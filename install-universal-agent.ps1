$ErrorActionPreference = "Stop"
$Root = Join-Path $env:LOCALAPPDATA "show-os-universal-agent"
New-Item -ItemType Directory -Force -Path $Root | Out-Null
$Zip = Join-Path $env:TEMP "show-os-universal-agent.zip"
$Extract = Join-Path $env:TEMP "show-os-universal-agent-src"
Invoke-WebRequest -Uri "https://github.com/putomuelle-lab/Show-OS/archive/refs/heads/feature/universal-agent-foundation-20261207.zip" -OutFile $Zip
if (Test-Path $Extract) { Remove-Item $Extract -Recurse -Force }
Expand-Archive -Path $Zip -DestinationPath $Extract -Force
$Source = Get-ChildItem $Extract -Directory | ForEach-Object { Join-Path $_.FullName "universal-agent" } | Where-Object { Test-Path (Join-Path $_ "agent.py") } | Select-Object -First 1
if (-not $Source) { throw "No se encontró el paquete del agente." }
Copy-Item (Join-Path $Source "*") $Root -Recurse -Force
if (-not (Get-Command py -ErrorAction SilentlyContinue)) { throw "Instala Python 3.11+ desde python.org y vuelve a ejecutar." }
py -3 -m venv (Join-Path $Root ".venv")
$Python = Join-Path $Root ".venv\Scripts\python.exe"
& $Python -m pip install --upgrade pip
& $Python -m pip install -r (Join-Path $Root "requirements.txt") -r (Join-Path $Root "requirements-extra-desktop.txt")
$TokenFile = Join-Path $Root ".agent-token"
if (-not (Test-Path $TokenFile)) {
  $Token = & $Python -c "import secrets; print(secrets.token_urlsafe(36))"
  [IO.File]::WriteAllText($TokenFile,$Token,[Text.Encoding]::ASCII)
  icacls $TokenFile /inheritance:r /grant:r "$($env:USERNAME):(R,W)" | Out-Null
}
$Run = Join-Path $Root "run-agent.ps1"
@'
$ErrorActionPreference = "Stop"
$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:SHOWOS_AGENT_TOKEN = [IO.File]::ReadAllText((Join-Path $Here ".agent-token")).Trim()
try { & (Join-Path $Here ".venv\Scripts\python.exe") (Join-Path $Here "agent.py") }
finally { Remove-Item Env:SHOWOS_AGENT_TOKEN -ErrorAction SilentlyContinue }
'@ | Set-Content -Encoding UTF8 $Run
Write-Host "Instalación completada en $Root"
Write-Host "Token generado y guardado con permisos de usuario."
Write-Host "Iniciando agente. Cierra esta ventana para detenerlo."
& $Run
