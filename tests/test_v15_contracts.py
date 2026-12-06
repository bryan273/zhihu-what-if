"""v15 Acceptance & Regression Contract Tests (Backend, Scenarios, Frontend, Ombre Identity, 3D)."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "static" / "data"
EDGE_INDEX = Path(r"C:\w\v2push\supabase\functions\whatif-ai\index.ts")

SPOTLIGHT_IDS = [
    "accounting_to_dev",
    "ex_return",
    "masters",
    "inlaw_boundary",
    "buy_rent",
    "aging_parents",
]
DEMOTED_IDS = ["jaycent_elyssa", "sam_board_coup", "elan_split_bet"]
REWRITTEN_V15 = [
    "ex_return",
    "inlaw_boundary",
    "buy_rent",
    "love_money",
    "aging_parents",
    "ldr_move",
    "toxic_boss",
    "ai_pivot",
]


def _run_node(script: str, timeout: int = 30):
    res = subprocess.run(
        ["node", "-e", script],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=timeout,
    )
    assert res.returncode == 0, f"node failed:\nSTDOUT:\n{res.stdout}\nSTDERR:\n{res.stderr}"
    lines = [ln for ln in res.stdout.strip().splitlines() if ln.strip()]
    return json.loads(lines[-1])


def _extract_cost_usd_calls(ts_src: str) -> list[str]:
    calls = []
    idx = 0
    while True:
        pos = ts_src.find("costUsd(", idx)
        if pos == -1:
            break
        # Skip the function/arrow declaration itself
        prefix = ts_src[max(0, pos - 24):pos]
        if "function " in prefix or re.search(r"costUsd\s*=\s*$", ts_src[max(0, pos - 20):pos + 8]):
            idx = pos + 8
            continue
        depth = 0
        end = pos + len("costUsd(")
        in_str = None
        escape = False
        for i in range(pos + len("costUsd"), len(ts_src)):
            ch = ts_src[i]
            if escape:
                escape = False
                continue
            if ch == "\\" and in_str:
                escape = True
                continue
            if in_str:
                if ch == in_str:
                    in_str = None
                continue
            if ch in ("'", '"', "`"):
                in_str = ch
            elif ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
                if depth == 0:
                    end = i
                    break
        calls.append(ts_src[pos + len("costUsd("):end])
        idx = end + 1
    return calls


def _split_top_level_args(arg_str: str) -> list[str]:
    args, cur, depth, in_str, esc = [], [], 0, None, False
    for ch in arg_str:
        if esc:
            cur.append(ch)
            esc = False
            continue
        if ch == "\\" and in_str:
            cur.append(ch)
            esc = True
            continue
        if in_str:
            cur.append(ch)
            if ch == in_str:
                in_str = None
            continue
        if ch in ("'", '"', "`"):
            in_str = ch
            cur.append(ch)
        elif ch in ("(", "[", "{"):
            depth += 1
            cur.append(ch)
        elif ch in (")", "]", "}"):
            depth -= 1
            cur.append(ch)
        elif ch == "," and depth == 0:
            args.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
    if cur:
        args.append("".join(cur).strip())
    return [a for a in args if a]


# =========================================================================
# 1. Backend Contract Tests (C:\w\v2push\supabase\functions\whatif-ai\index.ts)
# =========================================================================

def test_v15_backend_model_tiering_sequential_cost_and_oauth_contracts():
    if not EDGE_INDEX.exists():
        pytest.skip(f"Edge function not present at {EDGE_INDEX}")
    src = EDGE_INDEX.read_text(encoding="utf-8")

    # Zero em-dashes
    assert "\u2014" not in src, "Forbidden em dash U+2014 found in whatif-ai/index.ts"

    # Health version 15 & RKAPI key fallback chain
    assert re.search(r"\bv\s*:\s*15\b", src), "Health response must report v: 15"
    for env_key in ("WHATIF_RKAPI_KEY", "RKAPI_API_KEY", "SPROUT_RKAPI_KEY"):
        assert env_key in src, f"Missing RKAPI env resolution key {env_key}"

    # Two-tier models: Tier 1 Sonnet + GPT-5.2 + DeepSeek-Reasoner; Tier 2 Haiku + DeepSeek-Chat
    assert "claude-sonnet-4-6" in src
    assert "gpt-5.2" in src
    assert "deepseek-reasoner" in src
    assert "claude-haiku-4-5-20251001" in src
    assert "deepseek-chat" in src

    # Tier 2 route tags must exist and route to Tier 2 chain
    for tag in ("sources_q", "sources_synthesis", "contribute", "hot"):
        assert tag in src, f"Missing route tag {tag}"

    # Sequential failover in streamed() (must NOT run all providers concurrently via PROVIDERS.map((_, i) => run(i)))
    assert "PROVIDERS.map((_, i) => run(i))" not in src, "streamed() must not fan out to all providers concurrently"
    assert re.search(r"24_?000", src), "24,000ms primary timeout guard missing"

    # Thinking disable only applied to deepseek models
    assert re.search(r"/deepseek/i\.test\(", src) or re.search(r"isDeepSeek", src), (
        "thinking disable must be gated strictly for deepseek models"
    )

    # costUsd(..., model) signature and 4-arg call sites across all 4 locations
    assert re.search(r"(?:function\s+costUsd\s*\(|const\s+costUsd\s*=\s*\()[^)]*model", src), (
        "costUsd() must accept model parameter"
    )
    calls = _extract_cost_usd_calls(src)
    assert len(calls) >= 4, f"Expected >= 4 costUsd() call sites, got {len(calls)}: {calls}"
    for call_args in calls:
        parts = _split_top_level_args(call_args)
        assert len(parts) == 4, f"costUsd() call site missing model arg (expected 4 args): costUsd({call_args})"

    # /sources zh fallback must NOT return unfiltered posts.slice(0, 8) without relevance filtering
    assert "0.75" in src, "0.75 relevance threshold missing in /sources"
    sources_pos = src.find('"/sources"')
    if sources_pos == -1:
        sources_pos = src.find("case \"/sources\"")
    sources_scope = src[sources_pos:sources_pos + 6000] if sources_pos != -1 else src
    zh_in_sources = sources_scope.find('L === "zh"')
    if zh_in_sources != -1:
        zh_fallback_block = sources_scope[zh_in_sources:zh_in_sources + 1200]
        assert "posts.slice(0, 8)" not in zh_fallback_block or "relevance" in zh_fallback_block.lower(), (
            "/sources zh fallback appears to bypass relevance filtering"
        )

    # /intake v15 fields & domain purity rules
    assert "hiddenTensions" in src
    assert "coreTradeoffMatrix" in src
    assert re.search(r"(relationship|marriage|family)", src, re.I)

    # OAuth /access_token, Bearer + X-OAuth-Token user profile fetch, developer.zhihu.com failover, whatif_zhihu_user persistence
    assert 'ZHIHU_OAUTH_OPENAPI = "https://openapi.zhihu.com"' in src
    assert "${ZHIHU_OAUTH_OPENAPI}/access_token" in src
    assert "${ZHIHU_OAUTH_OPENAPI}/user" in src
    assert "https://developer.zhihu.com" in src and "/api/v1/user/profile" in src
    assert "X-OAuth-Token" in src
    assert "whatif_zhihu_user" in src
    assert "zhihu_users" in src and "zhihu_users_count" in src
    assert "upstream_code" in src and "upstream_msg" in src
    assert "ap-northeast-1" in src and "x-whatif-oauth-hop" in src

    # Hoisted team admin allowlist & helper
    for sym in ("TEAM_ZHIHU_ADMIN_EXACT", "TEAM_ZHIHU_ADMIN_UIDS", "isZhihuTeamAdmin"):
        assert sym in src, f"Missing module-level OAuth admin symbol {sym}"
    for admin_name in (
        "bryan 郑明恩",
        "郑明恩",
        "bryan tjandra",
        "知乎用户mia",
        "mia",
        "phan ngoc anh",
        "绘星",
        "刁峻",
    ):
        assert admin_name in src.lower(), f"Missing team admin name {admin_name} in index.ts"


# =========================================================================
# 2. Scenario Catalog, Evidence Audit & Continuity Tests (en, zh, vi)
# =========================================================================

@pytest.mark.parametrize("lang", ["en", "zh", "vi"])
def test_v15_catalog_curation_and_demotions(lang):
    cat_path = DATA / lang / "catalog.json"
    cat = json.loads(cat_path.read_text(encoding="utf-8"))
    assert len(cat) == 34
    assert cat[0]["id"] == "accounting_to_dev"

    featured = [x["id"] for x in cat if x.get("featured") is True]
    assert featured == SPOTLIGHT_IDS, f"{lang} featured mismatch: {featured}"
    for item in cat:
        if item["id"] in SPOTLIGHT_IDS:
            assert item.get("featured") is True and item.get("popular") is True
        if item["id"] in DEMOTED_IDS:
            assert item.get("featured") is False, f"{lang}/{item['id']} must have featured=false"
            assert item.get("popular") is False, f"{lang}/{item['id']} must have popular=false"
            assert (DATA / lang / f"{item['id']}.json").exists()


@pytest.mark.parametrize("lang", ["en", "zh", "vi"])
def test_v15_ex_return_noisy_e3_removed_and_evidence_clean(lang):
    p = DATA / lang / "ex_return.json"
    raw = p.read_text(encoding="utf-8")
    assert "留着给我买花圈" not in raw
    assert "u r my unicorn" not in raw.lower()
    k = json.loads(raw)
    ev_ids = {e["id"] for e in k["evidence"]}
    for e in k["evidence"]:
        assert e["source_url"].startswith("https://") and "zhihu.com/" in e["source_url"]
    for eid, ev in k["events"].items():
        for ref in (ev.get("why") or {}).get("evidence") or []:
            assert ref in ev_ids, f"{lang}/ex_return/{eid} has dangling evidence ref {ref}"


@pytest.mark.parametrize("lang", ["en", "zh", "vi"])
def test_v15_rewritten_cases_no_sibling_state_amnesia_collapse(lang):
    for cid in REWRITTEN_V15:
        k = json.loads((DATA / lang / f"{cid}.json").read_text(encoding="utf-8"))
        events = k["events"]
        shared = {se["eventId"] for se in k.get("sharedEvents") or []}
        shared.update(s["event"] for s in k.get("stress") or [] if "event" in s)

        def non_end_targets(ev):
            ts = set()
            for ch in ev.get("choices") or []:
                for o in ch.get("outcomes") or []:
                    nxt = o.get("next")
                    if nxt and nxt not in ("@end", "@return"):
                        ts.add(nxt)
                if ch.get("next") and ch["next"] not in ("@end", "@return"):
                    ts.add(ch["next"])
            return ts

        for eid_a in events:
            m = re.match(r"^(.+?\d+)a$", eid_a)
            if not m:
                continue
            eid_b = f"{m.group(1)}b"
            if eid_b not in events:
                continue
            ta = non_end_targets(events[eid_a])
            tb = non_end_targets(events[eid_b])
            if len(ta) == 1 and len(tb) == 1:
                only_a = next(iter(ta))
                only_b = next(iter(tb))
                assert not (only_a == only_b and only_a not in shared), (
                    f"{lang}/{cid}: state-amnesia collapse ({eid_a} & {eid_b} both merge exclusively into {only_a})"
                )

        # When a *3b node exists in the same road, *2b negative/failure outcomes must not skip *3b straight to *4
        for eid_2b, ev_2b in events.items():
            m2 = re.match(r"^([a-z]+)2b$", eid_2b)
            if not m2:
                continue
            road = m2.group(1)
            eid_3b = f"{road}3b"
            eid_4 = f"{road}4"
            if eid_3b not in events:
                continue
            for ch in ev_2b.get("choices") or []:
                for o in ch.get("outcomes") or []:
                    if o.get("next") == eid_4:
                        delta_sum = sum((o.get("deltas") or {}).values())
                        assert delta_sum >= 0, (
                            f"{lang}/{cid}/{eid_2b}/{ch['id']}/{o['id']}: negative outcome (deltas={delta_sum}) skips {eid_3b} straight to {eid_4}"
                        )


# =========================================================================
# 3. Frontend Contracts: Adaptive Setup, OAuth Resume, 4-Stage Prog, Ombre, 3D
# =========================================================================

@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_v15_frontend_adaptive_setup_featured_and_storage_contracts():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');

    const loadJson = (cid) => JSON.parse(fs.readFileSync(`./static/data/en/${cid}.json`, 'utf8'));
    const catalog = JSON.parse(fs.readFileSync('./static/data/en/catalog.json', 'utf8'));
    const relCases = ['ex_return', 'inlaw_boundary', 'love_money', 'aging_parents', 'ldr_move', 'childfree_kids'];
    const nonRelCases = ['masters', 'accounting_to_dev', 'buy_rent', 'toxic_boss', 'ai_pivot'];

    const memLocal = {};
    const memSess = {};
    let replacedUrl = '';
    const ctx = vm.createContext({
      console, setTimeout, clearTimeout, URLSearchParams, AbortController,
      navigator: { language: 'en-US' },
      document: { documentElement: { lang: 'en' } },
      location: {
        origin: 'https://getunfoldia.com',
        hostname: 'getunfoldia.com',
        pathname: '/whatif/',
        search: '',
        hash: '#/',
      },
      history: { replaceState: (_s, _t, u) => { replacedUrl = u; } },
      localStorage: {
        getItem: (k) => (k in memLocal ? memLocal[k] : null),
        setItem: (k, v) => { memLocal[k] = String(v); },
        removeItem: (k) => { delete memLocal[k]; },
      },
      sessionStorage: {
        getItem: (k) => (k in memSess ? memSess[k] : null),
        setItem: (k, v) => { memSess[k] = String(v); },
        removeItem: (k) => { delete memSess[k]; },
      },
      fetch: async () => { throw new Error('offline'); },
    });
    ctx.window = ctx;
    for (const rel of ['static/art.js', 'static/world3d.js', 'static/viz.js', 'static/story.js', 'static/i18n4.js', 'static/share.js']) {
      vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx);
    }
    ctx.window.WhatIfEngine = E;
    vm.runInContext(fs.readFileSync('static/game.js', 'utf8'), ctx);

    const a = ctx.app();
    a.lang = 'en';
    a.catalog = catalog;
    a.cases = { accounting_to_dev: loadJson('accounting_to_dev') };

    const setupMap = {};
    for (const cid of [...relCases, ...nonRelCases]) {
      setupMap[cid] = a.setupConfigFor(loadJson(cid));
    }
    setupMap.u_rel_vi = a.setupConfigFor({ id: 'u_rel_vi', custom: true, category: 'Tình cảm', profile: [] });
    setupMap.u_love_money = a.setupConfigFor({ id: 'u_love_money', custom: true, category: 'Love & Money', profile: [] });

    (async () => {
      // Verify parse() preserves customPath.open / customPath.generated when customPath.busy === true
      a.customPath = Object.assign({}, a.customPath, {
        open: true,
        busy: true,
        stage: 'transition',
        generated: { id: 'cp_keep', pathObj: { id: 'CP1', title: 'Keep Me' } },
      });
      await a.parse('#/roads/accounting_to_dev');
      const customPathBusyPreserved = Boolean(
        a.customPath && a.customPath.open === true && a.customPath.busy === true &&
        a.customPath.generated && a.customPath.generated.id === 'cp_keep'
      );
      a.customPath.busy = false;
      await a.parse('#/roads/accounting_to_dev');
      const customPathIdleReset = Boolean(a.customPath && a.customPath.open === false && a.customPath.generated === null);

      const featuredIds = a.featuredItems().map((x) => x.id);

      // Verify 4-stage progress helper
      let progSnapshot = null;
      if (typeof a.setProgStage === 'function') {
        a.setProgStage(2, 42, 'Searching Zhihu...');
        progSnapshot = {
          stageNum: a.prog.stageNum,
          pct: a.prog.pct,
          label: a.prog.label,
          hasElapsed: 'elapsed' in a.prog,
        };
      }

      console.log(JSON.stringify({
        setupMap,
        featuredIds,
        progSnapshot,
        customPathBusyPreserved,
        customPathIdleReset,
        hasResumeMethod: typeof a.resumePendingOwnAction === 'function',
      }));
    })();
    """)

    for cid in ("ex_return", "inlaw_boundary", "love_money", "aging_parents", "ldr_move", "childfree_kids", "u_rel_vi", "u_love_money"):
        cfg = out["setupMap"][cid]
        if cid not in ("u_rel_vi", "u_love_money"):
            assert cfg["showRunway"] is False, f"{cid} must hide showRunway: {cfg}"
            assert cfg["showNetwork"] is False, f"{cid} must hide showNetwork: {cfg}"
        assert cfg["showObligations"] is False, f"{cid} must hide corporate showObligations: {cfg}"
        assert (
            cfg.get("isRelationship") is True
            or cfg.get("isRel") is True
            or cfg.get("showRelationshipBoundaries") is True
        ), f"{cid} must mark relationship/family mode: {cfg}"

    assert out["customPathBusyPreserved"] is True
    assert out["customPathIdleReset"] is True

    # Critical existing invariant from SPEC.md: masters.showRunway MUST remain True
    assert out["setupMap"]["masters"]["showRunway"] is True
    assert not out["setupMap"]["masters"].get("isRelationship")
    assert not out["setupMap"]["masters"].get("isRel")
    for cid in ("accounting_to_dev", "buy_rent", "toxic_boss", "ai_pivot"):
        assert not out["setupMap"][cid].get("isRelationship")
        assert not out["setupMap"][cid].get("isRel")

    assert out["featuredIds"] == SPOTLIGHT_IDS
    assert out["hasResumeMethod"] is True
    assert out["progSnapshot"] is not None
    assert out["progSnapshot"]["stageNum"] == 2
    assert out["progSnapshot"]["pct"] == 42
    assert out["progSnapshot"]["hasElapsed"] is True


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_v15_oauth_admin_dual_persistence_and_deferred_pending_resume():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const catalog = JSON.parse(fs.readFileSync('./static/data/en/catalog.json', 'utf8'));
    const callOrder = [];

    const memLocal = {};
    const memSess = {
      wi_pending_own_q: JSON.stringify({
        question: 'Should I move to another city for my partner?',
        category: 'love_relationships',
        mode: 'own',
        ts: Date.now(),
      }),
    };

    const makeCtx = () => {
      const ctx = vm.createContext({
        console, setTimeout, clearTimeout, URLSearchParams, AbortController,
        navigator: { language: 'en-US' },
        document: { documentElement: { lang: 'en' } },
        location: {
          origin: 'https://getunfoldia.com',
          hostname: 'getunfoldia.com',
          pathname: '/whatif/',
          search: '?authorization_code=code_admin_15&state=st15',
          hash: '#/own',
        },
        history: { replaceState: () => {} },
        localStorage: {
          getItem: (k) => (k in memLocal ? memLocal[k] : null),
          setItem: (k, v) => { memLocal[k] = String(v); },
          removeItem: (k) => { delete memLocal[k]; },
        },
        sessionStorage: {
          getItem: (k) => (k in memSess ? memSess[k] : null),
          setItem: (k, v) => { memSess[k] = String(v); },
          removeItem: (k) => { delete memSess[k]; },
        },
        fetch: async (url) => {
          const s = String(url);
          if (s.includes('/oauth/exchange')) {
            callOrder.push('oauth_exchange');
            return {
              ok: true, status: 200,
              json: async () => ({
                ok: true,
                oauth_token_session: 'zos1.admin.test',
                expires_in: 7200,
                profile: { name: 'Bryan 郑明恩', uid: 'bryan_uid', avatar_url: '', headline: '' },
                profile_ok: true,
                is_admin: true,
                admin_token: 'adm_tok_v15_test',
              }),
            };
          }
          if (s.includes('/health')) {
            callOrder.push('health');
            return { ok: true, status: 200, json: async () => ({ ok: true, v: 15, llm: true, zhihu_oauth: true }) };
          }
          if (s.includes('catalog.json')) {
            callOrder.push('load_catalog');
            return { ok: true, status: 200, json: async () => catalog };
          }
          if (s.includes('/intake')) {
            callOrder.push('intake');
            return {
              ok: true, status: 200,
              json: async () => ({
                reframedTitle: 'Moving cities for love',
                category: 'love_relationships',
                contextNote: 'Testing deferred resume',
                hiddenTensions: ['career vs proximity'],
                coreTradeoffMatrix: [{ pathLabel: 'A', upside: 'u', sacrifice: 's', hiddenCost: 'h' }],
                indicators: [{ id: 'trust', label: 'Trust', icon: 'heart', hint: '' }],
                profile: [],
              }),
            };
          }
          return { ok: true, status: 200, json: async () => ({ ok: true, items: [] }) };
        },
      });
      ctx.window = ctx;
      for (const rel of ['static/art.js', 'static/world3d.js', 'static/viz.js', 'static/story.js', 'static/i18n4.js', 'static/share.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx);
      }
      ctx.window.WhatIfEngine = E;
      vm.runInContext(fs.readFileSync('static/game.js', 'utf8'), ctx);
      return ctx;
    };

    (async () => {
      const ctx1 = makeCtx();
      const a1 = ctx1.app();
      // Wrap buildOwn to track exact invocation order vs loadCases/health
      const origBuildOwn = a1.buildOwn.bind(a1);
      let resumedQuestion = '';
      a1.buildOwn = async () => {
        callOrder.push('buildOwn');
        resumedQuestion = a1.own.q;
      };
      a1.loadCases = async () => {
        callOrder.push('loadCases');
        a1.catalog = catalog;
      };
      await a1.init();

      const localZh = memLocal.wi_zh_oauth || null;
      const sessZh = memSess.wi_zh_oauth || null;
      const localAdm = memLocal.wi_adm_tok || null;
      const sessAdm = memSess.wi_adm_tok || null;

      // Simulate fresh page reload (sessionStorage cleared, localStorage kept)
      delete memSess.wi_zh_oauth;
      delete memSess.wi_adm_tok;
      const ctx2 = makeCtx();
      ctx2.location.search = '';
      const a2 = ctx2.app();
      a2.loadZhihuOAuthSession();
      a2.loadAdmin();
      const reloadIsAdmin = a2.zhAuth.isAdmin;
      const reloadAdmTok = a2.adm.token;

      // Sign out must clear both localStorage and sessionStorage
      a2.signOutZhihu();
      console.log(JSON.stringify({
        callOrder,
        resumedQuestion,
        hasLocalZh: Boolean(localZh),
        hasSessZh: Boolean(sessZh),
        localAdm,
        sessAdm,
        reloadIsAdmin,
        reloadAdmTok,
        afterSignOutLocalZh: memLocal.wi_zh_oauth || null,
        afterSignOutSessZh: memSess.wi_zh_oauth || null,
        afterSignOutLocalAdm: memLocal.wi_adm_tok || null,
        afterSignOutSessAdm: memSess.wi_adm_tok || null,
      }));
    })();
    """)

    order = out["callOrder"]
    assert "oauth_exchange" in order
    assert "loadCases" in order
    assert "health" in order
    assert "buildOwn" in order
    assert order.index("loadCases") < order.index("buildOwn"), f"buildOwn ran before loadCases: {order}"
    assert order.index("health") < order.index("buildOwn"), f"buildOwn ran before health: {order}"
    assert out["resumedQuestion"] == "Should I move to another city for my partner?"
    assert out["hasLocalZh"] is True and out["hasSessZh"] is True
    assert out["localAdm"] == "adm_tok_v15_test" and out["sessAdm"] == "adm_tok_v15_test"
    assert out["reloadIsAdmin"] is True and out["reloadAdmTok"] == "adm_tok_v15_test"
    assert out["afterSignOutLocalZh"] is None and out["afterSignOutSessZh"] is None
    assert out["afterSignOutLocalAdm"] is None and out["afterSignOutSessAdm"] is None


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_v15_oauth_exchange_failure_no_infinite_loop_and_guest_bypass():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const catalog = JSON.parse(fs.readFileSync('./static/data/en/catalog.json', 'utf8'));

    const makeHarness = (mode) => {
      const memLocal = {};
      const memSess = {
        wi_pending_own_q: JSON.stringify({
          question: 'Should I leave my stable role for an early AI startup?',
          category: 'career',
          mode: 'own',
          ts: Date.now(),
        }),
      };
      const events = [];
      let replacedUrl = '';
      const ctx = vm.createContext({
        console, setTimeout, clearTimeout, URLSearchParams, AbortController,
        navigator: { language: 'en-US' },
        document: { documentElement: { lang: 'en' } },
        location: {
          origin: 'https://getunfoldia.com',
          hostname: 'getunfoldia.com',
          pathname: '/whatif/',
          search: mode === 'denied' ? '?error=access_denied' : '?authorization_code=code_fail_test&state=st1',
          hash: '#/own',
        },
        history: { replaceState: (_s, _t, u) => { replacedUrl = u; events.push('replaceState'); } },
        localStorage: {
          getItem: (k) => (k in memLocal ? memLocal[k] : null),
          setItem: (k, v) => { memLocal[k] = String(v); },
          removeItem: (k) => { delete memLocal[k]; },
        },
        sessionStorage: {
          getItem: (k) => (k in memSess ? memSess[k] : null),
          setItem: (k, v) => { memSess[k] = String(v); },
          removeItem: (k) => { delete memSess[k]; },
        },
        fetch: async (url) => {
          const s = String(url);
          if (s.includes('/oauth/exchange')) {
            events.push('exchange_start:' + (s.includes('ap-northeast-1') ? 'nrt' : 'other'));
            if (replacedUrl) events.push('URL_STRIPPED_TOO_EARLY');
            if (mode === '502') {
              return {
                ok: false, status: 502,
                json: async () => ({ error: 'ZHIHU_OAUTH_EXCHANGE_FAILED', upstream_status: 200, upstream_code: 20001 }),
              };
            }
            if (mode === '400') {
              return { ok: false, status: 400, json: async () => ({ error: 'invalid_code' }) };
            }
            throw new Error('network timeout');
          }
          if (s.includes('/health')) {
            return { ok: true, status: 200, json: async () => ({ ok: true, v: 15, llm: true, zhihu_oauth: true }) };
          }
          if (s.includes('catalog.json')) {
            return { ok: true, status: 200, json: async () => catalog };
          }
          return { ok: true, status: 200, json: async () => ({ ok: true, items: [] }) };
        },
      });
      ctx.window = ctx;
      for (const rel of ['static/art.js', 'static/world3d.js', 'static/viz.js', 'static/story.js', 'static/i18n4.js', 'static/share.js']) {
        vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx);
      }
      ctx.window.WhatIfEngine = E;
      vm.runInContext(fs.readFileSync('static/game.js', 'utf8'), ctx);
      const a = ctx.app();
      a.loadCases = async () => { a.catalog = catalog; };
      let built = false;
      a.buildOwn = async () => {
        if (!a.isZhihuGateBypassed()) {
          a.zhGate = { open: true, mode: 'own' };
          return;
        }
        built = true;
      };
      return { a, events, memSess, getBuilt: () => built, getReplacedUrl: () => replacedUrl };
    };

    (async () => {
      // 1) 502 upstream failure: clean fallback guest bypass, no infinite loop, URL stripped AFTER exchange, pending resumed
      const h502 = makeHarness('502');
      await h502.a.init();

      // 2) Network exception / timeout: tries fallback region, enables guest bypass, no infinite loop
      const hNet = makeHarness('timeout');
      await hNet.a.init();

      // 3) 400 / denied: preserves own.q, opens gate with err + Continue as Guest escape hatch
      const h400 = makeHarness('400');
      await h400.a.init();
      const gateOpenBeforeGuest = h400.a.zhGate.open;
      const bypassedBeforeGuest = h400.a.isZhihuGateBypassed();
      await h400.a.continueAsGuestFromZhGate();

      console.log(JSON.stringify({
        s502: {
          signedIn: h502.a.zhAuth.signedIn,
          guestBypass: h502.a.zhAuth.guestBypass,
          bypassed: h502.a.isZhihuGateBypassed(),
          gateOpen: h502.a.zhGate.open,
          built: h502.getBuilt(),
          err: h502.a.zhAuth.err,
          notice: h502.a.zhAuth.notice,
          offlineHintText: h502.a.t('zh_oauth_offline_hint'),
          replacedUrl: h502.getReplacedUrl(),
          strippedEarly: h502.events.includes('URL_STRIPPED_TOO_EARLY'),
          usedNrt: h502.events.includes('exchange_start:nrt'),
        },
        sNet: {
          bypassed: hNet.a.isZhihuGateBypassed(),
          built: hNet.getBuilt(),
          exchangeTries: hNet.events.filter((e) => e.startsWith('exchange_start:')).length,
          errNonEmpty: Boolean(hNet.a.zhAuth.err),
        },
        s400: {
          gateOpenBeforeGuest,
          bypassedBeforeGuest,
          restoredQ: h400.a.own.q,
          bypassedAfterGuest: h400.a.isZhihuGateBypassed(),
          builtAfterGuest: h400.getBuilt(),
          gateOpenAfterGuest: h400.a.zhGate.open,
        },
      }));
    })();
    """)

    s502 = out["s502"]
    assert s502["signedIn"] is False
    assert s502["guestBypass"] is True
    assert s502["bypassed"] is True
    assert s502["gateOpen"] is False
    assert s502["built"] is True
    assert s502["err"] and s502["notice"] != s502["offlineHintText"]
    assert s502["replacedUrl"] == "/whatif/#/own"
    assert s502["strippedEarly"] is False
    assert s502["usedNrt"] is True

    snet = out["sNet"]
    assert snet["bypassed"] is True
    assert snet["built"] is True
    assert snet["exchangeTries"] == 2
    assert snet["errNonEmpty"] is True

    s400 = out["s400"]
    assert s400["gateOpenBeforeGuest"] is True
    assert s400["bypassedBeforeGuest"] is False
    assert "early AI startup" in s400["restoredQ"]
    assert s400["bypassedAfterGuest"] is True
    assert s400["builtAfterGuest"] is True
    assert s400["gateOpenAfterGuest"] is False


def test_v15_ombre_css_html_i18n_and_world3d_resize_observer():
    css = (ROOT / "static" / "game.css").read_text(encoding="utf-8")
    html = (ROOT / "static" / "index.html").read_text(encoding="utf-8")
    i18n = (ROOT / "static" / "i18n4.js").read_text(encoding="utf-8")
    w3d = (ROOT / "static" / "world3d.js").read_text(encoding="utf-8")

    # Multicolor Ombre tokens in game.css
    for token in (
        "--ombre-signature",
        "#7C83D8",
        "#A58BC4",
        "#D9A6B8",
        "#E8A78F",
        "#E8C69B",
        "#5B5EA6",
        "#494C8E",
        "#7D5472",
        "#FAF7F1",
        "#F3E9DC",
        "#231E29",
    ):
        assert token.lower() in css.lower(), f"Missing v15 ombre token {token} in static/game.css"

    # #1772F6 and rgb(23, 114, 246) / rgba(23, 114, 246...) allowed ONLY for --zhihu-blue declaration in :root and Zhihu brand badge / OAuth indicator rules
    css_no_comments = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    for m in re.finditer(r"(#1772f6|var\(--zhihu-blue\)|rgba?\(\s*23\s*,\s*114\s*,\s*246\b)", css_no_comments, re.I):
        idx = m.start()
        brace_open = css_no_comments.rfind("{", 0, idx)
        rule_start = max(css_no_comments.rfind("}", 0, brace_open), 0)
        selector = css_no_comments[rule_start:brace_open].lstrip("} \t\r\n").lower()
        line_start = css_no_comments.rfind("\n", 0, idx) + 1
        line_end = css_no_comments.find("\n", idx)
        line_txt = css_no_comments[line_start:(line_end if line_end != -1 else len(css_no_comments))].strip().lower()
        if ":root" in selector and line_txt.startswith("--zhihu-blue:"):
            continue
        assert "zh" in selector or "zhihu" in selector, (
            f"#1772F6 / --zhihu-blue used outside Zhihu badge rule selector: {selector.strip()} ({line_txt})"
        )

    # Shared Wave CSS classes
    for cls in (
        ".ed-feat-grid",
        ".ed-feat-mini",
        ".zh-gate-card",
        ".ai-prog-stage",
        ".dz-tensions",
        ".dz-matrix",
        ".foot",
        ".adm-zh-users",
    ):
        assert cls in css, f"Missing shared Wave CSS class {cls} in static/game.css"

    # HTML contracts: 6 featured spotlights slice(1, 6), 4-stage prog, tensions/matrix, gate card, footer
    assert "featuredItems().slice(1, 6)" in html
    assert "ai-prog-stage" in html and "ai-prog-timer" in html
    assert "dz-tensions" in html and "dz-matrix" in html
    assert "zh-gate-card" in html
    assert "adm-zh-users" in html

    # Relationship boundary i18n keys present for en, zh, vi
    for key in ("rel_bound_partner", "rel_bound_family", "rel_bound_living", "rel_bound_time"):
        assert key in html, f"Missing adaptive relationship boundary chip {key} in index.html"
        assert key in i18n, f"Missing i18n key {key} in static/i18n4.js"

    # ResizeObserver in world3d.js mountHero + disconnect in dispose
    assert "ResizeObserver" in w3d, "world3d.js must attach ResizeObserver in mountHero"
    assert ".disconnect()" in w3d, "world3d.js must disconnect ResizeObserver in dispose()"
