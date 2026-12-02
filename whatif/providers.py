"""Evidence providers. The retrieval layer is replaceable.

`DemoProvider` serves the labelled demo dataset. `ZhihuProvider` is a stub that stays
inactive unless an authorised API is configured; the product never scrapes Zhihu.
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
    def search(self, topic_hint: str, lang: str = "en") -> list[EvidenceItem]: ...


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

    def search(self, topic_hint: str, lang: str = "en") -> list[EvidenceItem]:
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


class ZhihuProvider:
    """Placeholder for an authorised Zhihu data source.

    Active only when ZHIHU_API_BASE and ZHIHU_API_TOKEN are set AND an implementation of
    `search` exists. Until the official API terms are confirmed it raises, and the
    orchestrator falls back to the demo provider (clearly labelled in the UI).
    """
    name = "zhihu"
    is_demo = False

    def topics(self) -> dict[str, str]:
        return {}

    def search(self, topic_hint: str, lang: str = "en") -> list[EvidenceItem]:
        raise NotImplementedError("Zhihu provider is not enabled: no authorised API configured")


def get_provider() -> Provider:
    if os.environ.get("ZHIHU_API_BASE") and os.environ.get("ZHIHU_API_TOKEN"):
        return ZhihuProvider()
    return DemoProvider()
