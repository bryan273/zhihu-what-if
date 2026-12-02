"""Thin LLM client (OpenAI-compatible chat endpoint, RKAPI by default).

`chat_json` returns a parsed dict or raises LLMError. Tests replace `complete` with a fake.
"""
from __future__ import annotations

import json
import os
import re
import time

import requests


class LLMError(RuntimeError):
    pass


def _cfg():
    return {
        "key": os.environ.get("RKAPI_KEY", ""),
        "base": os.environ.get("RKAPI_BASE", "https://rkapi.com/v1").rstrip("/"),
        "model": os.environ.get("LLM_MODEL", "deepseek-v4.1-flash"),
        "timeout": float(os.environ.get("LLM_TIMEOUT", "90")),
    }


def complete(system: str, user: str, max_tokens: int = 3000, temperature: float = 0.7) -> str:
    """One chat completion. Returns the text. Raises LLMError on any failure."""
    c = _cfg()
    if not c["key"]:
        raise LLMError("LLM key is not configured (RKAPI_KEY)")
    body = {
        "model": c["model"],
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "max_tokens": max_tokens,
        "temperature": temperature,
    }
    try:
        r = requests.post(
            f"{c['base']}/chat/completions",
            headers={"Authorization": f"Bearer {c['key']}", "Content-Type": "application/json"},
            json=body, timeout=c["timeout"])
    except requests.RequestException as e:
        raise LLMError(f"network error: {type(e).__name__}") from e
    if r.status_code != 200:
        raise LLMError(f"HTTP {r.status_code}: {r.text[:200]}")
    try:
        text = r.json()["choices"][0]["message"]["content"]
    except (KeyError, IndexError, ValueError) as e:
        raise LLMError("unexpected response shape") from e
    if not text or not text.strip():
        raise LLMError("empty reply")
    return text


_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.I)


def parse_json(text: str) -> dict:
    """Extract one JSON object from model text (tolerates fences and leading prose)."""
    t = _FENCE.sub("", text.strip())
    try:
        v = json.loads(t)
    except ValueError:
        a, b = t.find("{"), t.rfind("}")
        if a < 0 or b <= a:
            raise LLMError("no JSON object in reply")
        try:
            v = json.loads(t[a:b + 1])
        except ValueError as e:
            raise LLMError("invalid JSON in reply") from e
    if not isinstance(v, dict):
        raise LLMError("JSON reply is not an object")
    return v


def chat_json(system: str, user: str, *, max_tokens: int = 3000, temperature: float = 0.7,
              retries: int = 1) -> dict:
    last: Exception | None = None
    for attempt in range(retries + 1):
        try:
            return parse_json(complete(system, user, max_tokens, temperature))
        except LLMError as e:
            last = e
            if attempt < retries:
                time.sleep(1.0)
    raise LLMError(str(last))
