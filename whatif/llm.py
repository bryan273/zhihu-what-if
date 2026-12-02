"""Thin LLM client for OpenAI-compatible chat endpoints.

Provider chain (first that works wins): RKAPI -> DeepSeek direct. Every call streams, because
RKAPI stalls non-streamed responses. A provider that fails is skipped for BREAKER_SECONDS so one
outage does not add its timeout to every call. `chat_json` returns a dict or raises LLMError.
Tests replace `chat_json` with a fake.
"""
from __future__ import annotations

import json
import logging
import os
import re
import time

import requests

log = logging.getLogger("whatif.llm")
BREAKER_SECONDS = 120
_broken_until: dict[str, float] = {}


class LLMError(RuntimeError):
    pass


def _split(v: str) -> list[str]:
    return [x.strip() for x in (v or "").split(",") if x.strip()]


def providers() -> list[dict]:
    out = []
    if os.environ.get("RKAPI_KEY"):
        out.append({"name": "rkapi", "base": os.environ.get("RKAPI_BASE", "https://rkapi.com/v1"),
                    "key": os.environ["RKAPI_KEY"],
                    "models": _split(os.environ.get("RKAPI_MODELS", "deepseek-v4.1-flash,deepseek-v4-flash"))})
    if os.environ.get("DEEPSEEK_KEY"):
        out.append({"name": "deepseek", "base": os.environ.get("DEEPSEEK_BASE", "https://api.deepseek.com"),
                    "key": os.environ["DEEPSEEK_KEY"],
                    "models": _split(os.environ.get("DEEPSEEK_MODELS", "deepseek-chat"))})
    order = _split(os.environ.get("LLM_PROVIDER_ORDER", ""))
    if order:
        out.sort(key=lambda p: order.index(p["name"]) if p["name"] in order else 99)
    return out


def _timeouts():
    return (float(os.environ.get("LLM_CONNECT_TIMEOUT", "10")),
            float(os.environ.get("LLM_IDLE_TIMEOUT", "25")),      # max silence between chunks
            float(os.environ.get("LLM_TOTAL_TIMEOUT", "120")))    # max time for one call


def _stream_one(p: dict, model: str, system: str, user: str, max_tokens: int, temperature: float) -> str:
    connect, idle, total = _timeouts()
    body = {"model": model, "stream": True, "max_tokens": max_tokens, "temperature": temperature,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
    t0 = time.time()
    try:
        r = requests.post(f"{p['base'].rstrip('/')}/chat/completions",
                          headers={"Authorization": f"Bearer {p['key']}", "Content-Type": "application/json"},
                          json=body, stream=True, timeout=(connect, idle))
    except requests.RequestException as e:
        raise LLMError(f"{p['name']}/{model}: network error {type(e).__name__}") from e
    if r.status_code != 200:
        msg = r.text[:140].replace("\n", " ")
        r.close()
        raise LLMError(f"{p['name']}/{model}: HTTP {r.status_code} {msg}")
    parts: list[str] = []
    try:
        for raw in r.iter_lines(decode_unicode=False):
            if time.time() - t0 > total:
                raise LLMError(f"{p['name']}/{model}: exceeded {total:.0f}s")
            if not raw:
                continue
            line = raw.decode("utf-8", "replace")
            if not line.startswith("data:"):
                continue
            data = line[5:].strip()
            if data == "[DONE]":
                break
            try:
                ch = json.loads(data)["choices"][0]
            except (ValueError, KeyError, IndexError):
                continue
            delta = (ch.get("delta") or {}).get("content")
            if delta:
                parts.append(delta)
    except requests.RequestException as e:
        raise LLMError(f"{p['name']}/{model}: stream broke {type(e).__name__}") from e
    finally:
        r.close()
    text = "".join(parts)
    if not text.strip():
        raise LLMError(f"{p['name']}/{model}: empty reply")
    return text


def complete(system: str, user: str, max_tokens: int = 3000, temperature: float = 0.7) -> str:
    chain = providers()
    if not chain:
        raise LLMError("no LLM key configured (RKAPI_KEY or DEEPSEEK_KEY)")
    errors: list[str] = []
    now = time.time()
    # providers that are not in the breaker window first; broken ones only as a last resort
    ready = [p for p in chain if _broken_until.get(p["name"], 0) <= now]
    resting = [p for p in chain if p not in ready]
    for p in ready + resting:
        for m in p["models"]:
            try:
                text = _stream_one(p, m, system, user, max_tokens, temperature)
                _broken_until.pop(p["name"], None)
                return text
            except LLMError as e:
                errors.append(str(e))
                log.warning("llm attempt failed: %s", e)
                if "HTTP 503" in str(e) or "network error" in str(e) or "stream broke" in str(e) or "exceeded" in str(e):
                    _broken_until[p["name"]] = time.time() + BREAKER_SECONDS
                    break  # other models of this provider share its channel; move on
    raise LLMError(" | ".join(errors)[:600])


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
