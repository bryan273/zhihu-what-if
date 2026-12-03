"""Stand-in for the agent_usage table, in memory, for running the function on this laptop."""
import json, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
ROWS = []
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(self.path).query))
        rows = ROWS
        for k in ("app", "provider", "visitor"):
            if k in q: rows = [r for r in rows if str(r.get(k)) == q[k][3:]]
        rows = rows[int(q.get("offset", 0)):][:int(q.get("limit", 1000))]
        b = json.dumps(rows).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        r = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        r.setdefault("prompt_tokens", 0); r.setdefault("completion_tokens", 0); ROWS.append(r)
        self.send_response(201); self.end_headers()
ThreadingHTTPServer(("127.0.0.1", 8798), H).serve_forever()
