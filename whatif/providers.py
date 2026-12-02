"""Evidence providers. The retrieval layer is replaceable.

`DemoProvider` serves the labelled demo dataset. `ZhihuProvider` calls the official Zhihu open platform
search API when an Access Secret is configured; the product never scrapes Zhihu.
"""
from __future__ import annotations

import datetime as dt
import json
import os
from pathlib import Path
from typing import Protocol

from .schemas import EvidenceItem

DATA = Path(__file__).resolve().parent.parent / "data" / "evidence_demo.json"
I18N = DATA.with_name("evidence_demo.i18n.json")


class Provider(Protocol):
    name: str
    is_demo: bool

    def topics(self) -> dict[str, str]: ...
    def search(self, topic_hint: str, lang: str = "en", queries: list[str] | None = None) -> list[EvidenceItem]: ...


class DemoProvider:
    name = "demo"
    is_demo = True

    def __init__(self, path: Path = DATA):
        raw = json.loads(path.read_text(encoding="utf-8"))
        self._topics: dict[str, str] = raw["topics"]
        self._items = raw["items"]
        try:
            self._i18n = json.loads(I18N.read_text(encoding="utf-8")) if path == DATA else {}
        except OSError:
            self._i18n = {}

    def topics(self) -> dict[str, str]:
        return dict(self._topics)

    def search(self, topic_hint: str, lang: str = "en", queries: list[str] | None = None) -> list[EvidenceItem]:
        tr = self._i18n.get(lang, {})
        now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
        out = []
        for it in self._items:
            if it["topic"] != topic_hint:
                continue
            t = tr.get(it["source_id"], {})
            out.append(EvidenceItem(
                source_id=it["source_id"], title=t.get("title", it["title"]), platform="demo", is_demo=True,
                url=None, summary=t.get("summary", it["summary"]), kind=it["kind"], stance=it["stance"],
                claims=t.get("claims", it["claims"]), retrieved_at=now))
        return out


class ProviderError(RuntimeError):
    """The evidence source failed (auth, quota, network). The caller falls back, labelled."""


class ZhihuProvider:
    """Zhihu open platform search (zhihu_search), documented in the official hackathon skill.

    GET {base}/api/v1/content/zhihu_search  Query, Count<=10
    Authorization: Bearer <Access Secret>, X-Request-Timestamp: <unix seconds>
    The secret stays on the server. Results are cached and de-duplicated, and a daily
    budget keeps one public demo from using up the account's quota (5000 searches/day).
    """
    name = "zhihu"
    is_demo = False
    PATH = "/api/v1/content/zhihu_search"
    TTL = 6 * 3600
    MAX_ITEMS = 12

    def __init__(self, secret: str, base: str = "https://developer.zhihu.com", daily_budget: int = 3000,
                 http=None):
        self._secret = secret
        self._base = base.rstrip("/")
        self._budget = daily_budget
        self._http = http          # injectable for tests
        self._cache: dict[str, tuple[float, list[dict]]] = {}
        self._day = ""
        self._used = 0

    def topics(self) -> dict[str, str]:
        return {}

    # -- HTTP
    def _count_call(self):
        today = dt.date.today().isoformat()
        if today != self._day:
            self._day, self._used = today, 0
        if self._used >= self._budget:
            raise ProviderError("daily search budget used up")
        self._used += 1

    def _fetch(self, query: str) -> list[dict]:
        import time

        key = query.strip().lower()
        hit = self._cache.get(key)
        if hit and time.time() - hit[0] < self.TTL:
            return hit[1]
        self._count_call()
        http = self._http
        if http is None:
            import requests as http  # noqa: PLC0415
        try:
            r = http.get(self._base + self.PATH, params={"Query": query, "Count": 10}, timeout=(5, 15),
                         headers={"Authorization": f"Bearer {self._secret}",
                                  "X-Request-Timestamp": str(int(time.time())),
                                  "Content-Type": "application/json"})
        except Exception as e:  # network
            raise ProviderError(f"network error: {type(e).__name__}") from e
        if r.status_code != 200:
            raise ProviderError(f"HTTP {r.status_code}")
        try:
            j = r.json()
        except ValueError as e:
            raise ProviderError("invalid JSON") from e
        if j.get("Code") != 0:
            raise ProviderError(f"API code {j.get('Code')}: {str(j.get('Message'))[:80]}")
        items = (j.get("Data") or {}).get("Items") or []
        self._cache[key] = (time.time(), items)
        return items

    # -- mapping
    @staticmethod
    def _clean_url(u: str) -> str:
        # drop the tracking parameters Zhihu appends; keep the plain link
        return (u or "").split("?")[0]

    def search(self, topic_hint: str, lang: str = "en", queries: list[str] | None = None) -> list[EvidenceItem]:
        now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
        seen: set[str] = set()
        out: list[EvidenceItem] = []
        errors = 0
        for q in (queries or [])[:3]:
            try:
                raw = self._fetch(q)
            except ProviderError:
                errors += 1
                continue
            for it in raw:
                cid = str(it.get("ContentID") or "")
                text = (it.get("ContentText") or "").strip()
                if not cid or cid in seen or not text:
                    continue
                seen.add(cid)
                out.append(EvidenceItem(
                    source_id=f"zh_{cid}", title=(it.get("Title") or "")[:120], platform="zhihu", is_demo=False,
                    url=self._clean_url(it.get("Url") or "") or None, summary=text[:420], kind="experience",
                    stance="mixed", claims=[], retrieved_at=now, author=(it.get("AuthorName") or None),
                    votes=int(it.get("VoteUpCount") or 0), authority=str(it.get("AuthorityLevel") or "") or None))
        if not out and errors:
            raise ProviderError("every search failed")
        out.sort(key=lambda x: -(x.votes or 0))
        return out[: self.MAX_ITEMS]


def get_provider() -> Provider:
    secret = os.environ.get("ZHIHU_ACCESS_SECRET", "").strip()
    if secret:
        return _zhihu(secret)
    return DemoProvider()


_ZH: ZhihuProvider | None = None


def _zhihu(secret: str) -> ZhihuProvider:
    global _ZH            # one instance so its cache and daily budget are shared
    if _ZH is None or _ZH._secret != secret:
        _ZH = ZhihuProvider(secret, os.environ.get("ZHIHU_API_BASE", "https://developer.zhihu.com"),
                            int(os.environ.get("ZHIHU_DAILY_BUDGET", "3000")))
    return _ZH
