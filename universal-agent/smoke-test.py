#!/usr/bin/env python3
"""Authenticated local health check; does not execute desktop actions."""
import getpass, json, os, urllib.request
base = os.environ.get("SHOWOS_AGENT_URL", "http://127.0.0.1:8765").rstrip("/")
token = os.environ.get("SHOWOS_AGENT_TOKEN") or getpass.getpass("Token local: ")
req = urllib.request.Request(base + "/v1/health", headers={"Authorization": "Bearer " + token})
try:
    with urllib.request.urlopen(req, timeout=5) as response:
        data = json.loads(response.read().decode("utf-8"))
        print("Conexión correcta")
        print("Agente:", data.get("agent"))
        print("Plataforma:", data.get("platform"))
        print("Control de escritorio:", "disponible" if data.get("desktop_control") else "no disponible")
        if data.get("control_error"): print("Detalle:", data["control_error"])
except Exception as exc:
    print("No se pudo conectar:", type(exc).__name__)
    raise SystemExit(1)
