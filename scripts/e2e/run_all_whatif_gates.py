#!/usr/bin/env python3
r"""
Unified Gate 1 + Gate 2 Runner for WHAT IF (`C:\w\zhihu-what-if`).
1. Runs `node scripts/check_cases.js` (en, zh, vi)
2. Runs `pytest -q` (via `.venv` if present)
3. Builds `dist/whatif` (`scripts/build_static.py`)
4. Serves `dist/` on port 8766 and runs `whatif_blind_user_video_qa.py` (via Playwright Python)
"""

from __future__ import annotations

import argparse
import functools
import http.server
import shutil
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
E2E_DIR = Path(__file__).resolve().parent


def find_pytest_python() -> str:
    venv_py = REPO_ROOT / ".venv" / "Scripts" / "python.exe"
    return str(venv_py) if venv_py.exists() else sys.executable


def find_playwright_python() -> str:
    candidates = [sys.executable]
    sys_py = shutil.which("python")
    if sys_py and sys_py not in candidates:
        candidates.append(sys_py)
    for cand in candidates:
        res = subprocess.run([cand, "-c", "import playwright"], capture_output=True)
        if res.returncode == 0:
            return cand
    return sys.executable


def run_step(label: str, cmd: list[str]) -> int:
    print(f">>> [{label}] {' '.join(cmd)}")
    proc = subprocess.run(cmd, cwd=str(REPO_ROOT))
    return proc.returncode


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def main() -> int:
    parser = argparse.ArgumentParser(description="Run all mechanical + AI accuracy gates for WHAT IF")
    parser.add_argument("--skip-live-ai", action="store_true", help="Run layout/UX video check without live LLM calls")
    parser.add_argument("--live-url", default="", help="Optional deployed URL instead of local dist server")
    args = parser.parse_args()

    pytest_py = find_pytest_python()
    pw_py = find_playwright_python()

    # Gate 1: Static Graph, Unit Tests & Build
    for lang in ("en", "zh", "vi"):
        if run_step(f"GATE 1: check_cases ({lang})", ["node", "scripts/check_cases.js", lang]) != 0:
            return 1

    if run_step("GATE 1: pytest", [pytest_py, "-m", "pytest", "-q"]) != 0:
        return 1

    if run_step("GATE 1: build_static", [pytest_py, "scripts/build_static.py"]) != 0:
        return 1

    # Gate 2: Blind User Video + UX & AI Accuracy Suite
    if args.live_url:
        target_url = args.live_url
        qa_cmd = [pw_py, str(E2E_DIR / "whatif_blind_user_video_qa.py"), target_url]
        if args.skip_live_ai:
            qa_cmd.append("--skip-live-ai")
        return run_step("GATE 2: blind_user_video_qa (live)", qa_cmd)

    dist_dir = REPO_ROOT / "dist"
    handler = functools.partial(QuietHandler, directory=str(dist_dir))

    # Bind 8766 if free so Supabase Edge Function CORS accepts local origin seamlessly
    bind_port = 8766
    try:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", bind_port), handler)
    except OSError:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        bind_port = srv.server_address[1]

    with srv:
        t = threading.Thread(target=srv.serve_forever, daemon=True)
        t.start()
        try:
            target_url = f"http://127.0.0.1:{bind_port}/whatif/"
            qa_cmd = [pw_py, str(E2E_DIR / "whatif_blind_user_video_qa.py"), target_url]
            if args.skip_live_ai:
                qa_cmd.append("--skip-live-ai")
            rc = run_step("GATE 2: blind_user_video_qa", qa_cmd)
        finally:
            srv.shutdown()

    return rc


if __name__ == "__main__":
    sys.exit(main())
