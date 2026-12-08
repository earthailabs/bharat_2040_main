"""Local preview server for the member site.

Serves the static files and saves waitlist registrations to data/registrations.json.
Run: python3 server.py   then open http://127.0.0.1:8766/
"""
import json
import re
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).parent
DATA = ROOT / 'data' / 'registrations.json'
PORT = 8766
ALLOWED = {'Diabetes', 'BP', 'Cholesterol', 'Weight', 'Not sure'}
lock = threading.Lock()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def do_GET(self):
        # Registrations hold names and phone numbers, so never serve them.
        if self.path.startswith('/data') or self.path.startswith('/server.py'):
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        if self.path != '/api/register':
            return self.send_error(404)
        try:
            n = int(self.headers.get('Content-Length', 0))
            if n > 4000:
                raise ValueError('too large')
            body = json.loads(self.rfile.read(n))
            name = str(body.get('name', '')).strip()[:100]
            phone = re.sub(r'\D', '', str(body.get('phone', '')))
            conditions = [c for c in body.get('conditions', []) if c in ALLOWED]
            if not name or not re.fullmatch(r'[6-9]\d{9}', phone) or not conditions:
                raise ValueError('invalid')
        except (ValueError, json.JSONDecodeError):
            return self._json(400, {'ok': False})

        entry = {'name': name, 'phone': phone, 'conditions': conditions,
                 'receivedAt': datetime.now(timezone.utc).isoformat()}
        with lock:
            DATA.parent.mkdir(exist_ok=True)
            rows = json.loads(DATA.read_text()) if DATA.exists() else []
            rows.append(entry)
            DATA.write_text(json.dumps(rows, indent=2, ensure_ascii=False))
        return self._json(200, {'ok': True})

    def _json(self, code, obj):
        out = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(out)))
        self.end_headers()
        self.wfile.write(out)


if __name__ == '__main__':
    print(f'Serving on http://127.0.0.1:{PORT}/')
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
