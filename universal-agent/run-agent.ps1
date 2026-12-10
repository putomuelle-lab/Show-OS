$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (-not (Test-Path ".\.venv\Scripts\python.exe")) { throw "Ejecuta primero .\install-windows.ps1" }
$secure = Read-Host "Token local del agente (no se guarda)" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $env:SHOWOS_AGENT_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
if ([string]::IsNullOrWhiteSpace($env:SHOWOS_AGENT_TOKEN)) { throw "Token vacío." }
try { & .\.venv\Scripts\python.exe .\agent.py }
finally { Remove-Item Env:\SHOWOS_AGENT_TOKEN -ErrorAction SilentlyContinue }
