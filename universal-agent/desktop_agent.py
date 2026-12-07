"""SHOW OS Universal Agent - local desktop companion foundation.
Binds to loopback only. No arbitrary shell execution or remote listener.
"""
from __future__ import annotations
import os, platform, secrets, time
from typing import Optional
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

APP_NAME = "SHOW OS Universal Agent"
TOKEN = os.environ.get("SHOWOS_AGENT_TOKEN", "")
ALLOWED_ORIGINS = [x.strip() for x in os.environ.get("SHOWOS_AGENT_ORIGINS", "http://localhost:5173").split(",") if x.strip()]
app = FastAPI(title=APP_NAME, version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=False,
                   allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])

def require_token(authorization: Optional[str]):
    if not TOKEN:
        raise HTTPException(503, "SHOWOS_AGENT_TOKEN no está configurado")
    supplied = (authorization or "").removeprefix("Bearer ").strip()
    if not secrets.compare_digest(supplied, TOKEN):
        raise HTTPException(401, "Token de agente no válido")

class LaunchRequest(BaseModel):
    app_id: str = Field(min_length=1, max_length=80)

class ActionRequest(BaseModel):
    action: str
    confirmed: bool = False
    text: Optional[str] = Field(default=None, max_length=2000)
    key: Optional[str] = Field(default=None, max_length=40)
    x: Optional[int] = Field(default=None, ge=0, le=20000)
    y: Optional[int] = Field(default=None, ge=0, le=20000)

@app.get("/health")
def health():
    return {"ok": True, "service": APP_NAME, "version": "0.1.0", "platform": platform.system()}

@app.get("/capabilities")
def capabilities(authorization: Optional[str] = Header(default=None)):
    require_token(authorization)
    return {"platform": platform.system(), "features": {
        "browser": "playwright_optional", "desktop_input": "pyautogui_optional",
        "app_launch": "allowlist_only", "mobile": "companion_clients_planned"
    }, "safety": ["loopback_only", "bearer_token", "explicit_action_confirmation", "no_arbitrary_shell"]}

@app.post("/desktop/launch")
def launch(req: LaunchRequest, authorization: Optional[str] = Header(default=None)):
    require_token(authorization)
    # Deliberately do not execute arbitrary commands. Configure app IDs in a future
    # per-device allowlist after pairing and user consent.
    raise HTTPException(501, "El lanzamiento de aplicaciones requiere configurar la lista local de aplicaciones permitidas.")

@app.post("/desktop/action")
def desktop_action(req: ActionRequest, authorization: Optional[str] = Header(default=None)):
    require_token(authorization)
    if not req.confirmed:
        raise HTTPException(428, "La acción requiere confirmación explícita.")
    if req.action not in {"click", "type", "press"}:
        raise HTTPException(400, "Acción no permitida.")
    try:
        import pyautogui
    except ImportError:
        raise HTTPException(501, "Instala el extra desktop para habilitar control de teclado y ratón.")
    if req.action == "click":
        if req.x is None or req.y is None: raise HTTPException(400, "Faltan coordenadas.")
        pyautogui.click(req.x, req.y)
    elif req.action == "type":
        if req.text is None: raise HTTPException(400, "Falta el texto.")
        pyautogui.write(req.text, interval=0.01)
    elif req.action == "press":
        if not req.key: raise HTTPException(400, "Falta la tecla.")
        allowed = {"enter","esc","tab","space","up","down","left","right","backspace"}
        if req.key.lower() not in allowed: raise HTTPException(400, "Tecla fuera de la lista segura.")
        pyautogui.press(req.key.lower())
    return {"ok": True, "action": req.action}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("desktop_agent:app", host="127.0.0.1", port=8765, reload=False)
