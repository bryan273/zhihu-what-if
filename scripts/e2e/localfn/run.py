"""Run the whatif-ai function locally on 127.0.0.1:8799 with keys from the gitignored zhihu-what-if/.env. Prints no key."""
import os, subprocess, sys
env = dict(os.environ)
local = {}
for line in open(".env", encoding="utf-8"):
    if "=" in line and not line.startswith("#"):
        k, v = line.strip().split("=", 1); local[k] = v.strip().strip('"')
env.update(SUPABASE_URL="http://127.0.0.1:8798", SUPABASE_SERVICE_ROLE_KEY="local", ZHIHU_ACCESS_SECRET=local["ZHIHU_ACCESS_SECRET"],
           DEEPSEEK_API_KEY=local.get("DEEPSEEK_KEY", ""), WHATIF_RKAPI_KEY=local.get("RKAPI_KEY", ""), DENO_SERVE_ADDRESS="tcp:127.0.0.1:8799")
db = subprocess.Popen([sys.executable, os.path.join(os.path.dirname(__file__), "fakedb.py")])
try:
    subprocess.run("npx --yes deno@2.5.6 run --no-config --allow-net --allow-env C:/w/v2push/supabase/functions/whatif-ai/index.ts", shell=True, env=env)
finally:
    db.kill()
