#!/usr/bin/env python3
"""Static server for the repo root plus two POST sinks used by the card e2e page:
POST /save/<name> writes e2e/out/<name>; POST /report writes e2e/out/report.json."""
import http.server, os, sys, json
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'e2e', 'out'); os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def do_POST(s):
        n = int(s.headers.get('Content-Length', 0)); body = s.rfile.read(n)
        if s.path.startswith('/save/'):
            name = os.path.basename(s.path[6:]); open(os.path.join(OUT, name), 'wb').write(body)
        elif s.path.startswith('/result/'):
            open(os.path.join(OUT, os.path.basename(s.path[8:]) + '.json'), 'wb').write(body)
        elif s.path == '/report':
            open(os.path.join(OUT, 'report.json'), 'wb').write(body)
        s.send_response(204); s.end_headers()
    def log_message(s, *a): pass
if __name__ == '__main__':
    http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8765), H).serve_forever()
