"""Stand-in for Supabase REST tables (agent_usage, explainer_events), in memory, for local testing."""
import json
import urllib.parse
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TABLES = {"agent_usage": [], "explainer_events": []}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _table(self):
        path = urllib.parse.urlsplit(self.path).path.rstrip("/")
        name = path.rsplit("/", 1)[-1] if path else "agent_usage"
        return TABLES.setdefault(name, [])

    def do_GET(self):
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(self.path).query))
        rows = list(self._table())
        for k in ("app", "provider", "visitor", "type", "actor"):
            if k in q and q[k].startswith("eq."):
                want = q[k][3:]
                rows = [r for r in rows if str(r.get(k, "")) == want]
        if q.get("order") == "created_at.desc":
            rows = list(reversed(rows))
        offset = int(q.get("offset", 0) or 0)
        limit = int(q.get("limit", 1000) or 1000)
        rows = rows[offset : offset + limit]
        b = json.dumps(rows).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(b)

    def do_POST(self):
        table = self._table()
        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        r = json.loads(raw.decode("utf-8"))
        if isinstance(r, dict):
            r.setdefault("id", len(table) + 1)
            r.setdefault("created_at", datetime.now(timezone.utc).isoformat())
            r.setdefault("prompt_tokens", 0)
            r.setdefault("completion_tokens", 0)
            table.append(r)
        self.send_response(201)
        self.end_headers()


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8798), H).serve_forever()
