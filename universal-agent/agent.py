#!/usr/bin/env python3
"""SHOW OS Universal Agent — local desktop bridge (Windows/macOS/Linux).

Safety model:
- Binds to 127.0.0.1 only; never expose this port directly to the Internet.
- Requires SHOWOS_AGENT_TOKEN on every API request.
- No shell execution, arbitrary scripts, file deletion, or process launching.
- Every input action requires explicit approved=true from the trusted client.
"""
from __future__ import annotations
import base64, hmac, json, os, platform
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

HOST = "127.0.0.1"
PORT = int(os.environ.get("SHOWOS_AGENT_PORT", "8765"))
TOKEN = os.environ.get("SHOWOS_AGENT_TOKEN", "")
MAX_BODY = 16_384
ALLOWED_HOTKEYS = {
    ("ctrl", "s"), ("ctrl", "o"), ("ctrl", "z"), ("ctrl", "y"),
    ("ctrl", "c"), ("ctrl", "v"), ("ctrl", "a"),
    ("alt", "tab"), ("esc",), ("enter",), ("space",),
    ("command", "s"), ("command", "o"), ("command", "z"),
    ("command", "c"), ("command", "v"), ("command", "a"),
}

try:
    import pyautogui
    pyautogui.FAILSAFE = True
    pyautogui.PAUSE = 0.12
except Exception as exc:
    pyautogui = None
    IMPORT_ERROR = str(exc)
else:
    IMPORT_ERROR = ""

def response(handler, status, payload):
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(raw)))
    handler.send_header("Cache-Control", "no-store")
    handler.send_header("X-Content-Type-Options", "nosniff")
    handler.end_headers()
    handler.wfile.write(raw)

class Handler(BaseHTTPRequestHandler):
    server_version = "SHOWOS-Agent/0.1"
    def log_message(self, fmt, *args):
        print("[SHOWOS-Agent]", fmt % args)

    def authorized(self):
        supplied = self.headers.get("Authorization", "")
        expected = "Bearer " + TOKEN
        return bool(TOKEN) and hmac.compare_digest(supplied, expected)

    def do_GET(self):
        if not self.authorized():
            return response(self, 401, {"ok": False, "error": "Unauthorized"})
        path = urlparse(self.path).path
        if path == "/v1/health":
            return response(self, 200, {
                "ok": True, "agent": "SHOW OS Universal Agent",
                "version": "0.1.0", "platform": platform.platform(),
                "desktop_control": pyautogui is not None,
                "control_error": IMPORT_ERROR or None,
                "capabilities": ["screen", "click", "type_text", "hotkey", "scroll"]
            })
        if path == "/v1/screen":
            if pyautogui is None:
                return response(self, 503, {"ok": False, "error": "Install desktop dependencies"})
            shot = pyautogui.screenshot()
            from io import BytesIO
            buf = BytesIO()
            shot.save(buf, format="PNG")
            return response(self, 200, {
                "ok": True, "mime": "image/png",
                "width": shot.width, "height": shot.height,
                "image_base64": base64.b64encode(buf.getvalue()).decode("ascii")
            })
        return response(self, 404, {"ok": False, "error": "Not found"})

    def do_POST(self):
        if not self.authorized():
            return response(self, 401, {"ok": False, "error": "Unauthorized"})
        if urlparse(self.path).path != "/v1/action":
            return response(self, 404, {"ok": False, "error": "Not found"})
        if pyautogui is None:
            return response(self, 503, {"ok": False, "error": "Install desktop dependencies"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 2 or length > MAX_BODY:
                return response(self, 413, {"ok": False, "error": "Invalid request size"})
            data = json.loads(self.rfile.read(length))
        except Exception:
            return response(self, 400, {"ok": False, "error": "Invalid JSON"})
        if data.get("approved") is not True:
            return response(self, 403, {"ok": False, "error": "User approval required"})
        action = data.get("action")
        try:
            if action == "click":
                x, y = int(data["x"]), int(data["y"])
                width, height = pyautogui.size()
                if not (0 <= x < width and 0 <= y < height):
                    return response(self, 400, {"ok": False, "error": "Coordinates out of bounds"})
                pyautogui.click(x, y)
            elif action == "type_text":
                value = str(data.get("text", ""))
                if not value or len(value) > 2000:
                    return response(self, 400, {"ok": False, "error": "Text must be 1–2000 characters"})
                pyautogui.write(value, interval=0.01)
            elif action == "hotkey":
                keys = tuple(str(k).lower() for k in data.get("keys", []))
                if keys not in ALLOWED_HOTKEYS:
                    return response(self, 403, {"ok": False, "error": "Hotkey not allowlisted"})
                pyautogui.hotkey(*keys)
            elif action == "scroll":
                amount = int(data.get("amount", 0))
                if not -8 <= amount <= 8 or amount == 0:
                    return response(self, 400, {"ok": False, "error": "Scroll amount must be between -8 and 8"})
                pyautogui.scroll(amount)
            else:
                return response(self, 400, {"ok": False, "error": "Unsupported action"})
        except Exception as exc:
            return response(self, 500, {"ok": False, "error": type(exc).__name__})
        return response(self, 200, {"ok": True, "action": action})

if __name__ == "__main__":
    if not TOKEN:
        raise SystemExit("Set SHOWOS_AGENT_TOKEN to a long random secret before starting.")
    print(f"SHOW OS Universal Agent listening on http://{HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
