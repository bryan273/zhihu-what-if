"""Run the whatif-ai function locally on 127.0.0.1:8799 with keys from the gitignored zhihu-what-if/.env. Prints no key."""
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
env = dict(os.environ)
local = {}
env_file = ROOT / ".env"
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.strip().split("=", 1)
            local[k.strip()] = v.strip().strip('"').strip("'")

env.update(
    SUPABASE_URL="http://127.0.0.1:8798",
    SUPABASE_SERVICE_ROLE_KEY="local",
    ZHIHU_ACCESS_SECRET=local.get("ZHIHU_ACCESS_SECRET", env.get("ZHIHU_ACCESS_SECRET", "")),
    ZHIHU_ACCESS_SECRET_BACKUP=local.get("ZHIHU_ACCESS_SECRET_BACKUP", env.get("ZHIHU_ACCESS_SECRET_BACKUP", "")),
    ZHIHU_APP_ID=local.get("ZHIHU_APP_ID", env.get("ZHIHU_APP_ID", "")),
    ZHIHU_APP_KEY=local.get("ZHIHU_APP_KEY", env.get("ZHIHU_APP_KEY", "")),
    DEEPSEEK_API_KEY=local.get("DEEPSEEK_KEY", local.get("DEEPSEEK_API_KEY", env.get("DEEPSEEK_API_KEY", ""))),
    WHATIF_RKAPI_KEY=local.get("RKAPI_KEY", local.get("WHATIF_RKAPI_KEY", env.get("WHATIF_RKAPI_KEY", ""))),
    PARATERA_API_KEY=local.get("PARATERA_API_KEY", env.get("PARATERA_API_KEY", "")),
    DENO_SERVE_ADDRESS="tcp:127.0.0.1:8799",
)
for opt_k in ("WHATIF_DEEPSEEK_MODEL", "WHATIF_RKAPI_MODEL", "WHATIF_PARATERA_MODEL", "WHATIF_NO_THINK"):
    if opt_k in local and local[opt_k]:
        env[opt_k] = local[opt_k]

db = subprocess.Popen([sys.executable, str(Path(__file__).resolve().parent / "fakedb.py")])
try:
    deadline = time.time() + 2.5
    while time.time() < deadline:
        try:
            with socket.create_connection(("127.0.0.1", 8798), timeout=0.2):
                break
        except OSError:
            time.sleep(0.05)
    subprocess.run(
        "npx --yes deno@2.5.6 run --no-config --allow-net --allow-env C:/w/v2push/supabase/functions/whatif-ai/index.ts",
        shell=True,
        env=env,
    )
finally:
    db.kill()
