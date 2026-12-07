$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (-not (Get-Command py -ErrorAction SilentlyContinue)) { throw "Instala Python 3.11+ y vuelve a ejecutar." }
py -3 -m venv .venv
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
& .\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-extra-desktop.txt
Write-Host "Instalación completada. Ejecuta .\run-agent.ps1"
