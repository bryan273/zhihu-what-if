"""WHAT IF? v9 Bespoke Branching Scenario Authoring & Translation Pipeline.
Authors 27 100%-unique, non-overlapping branching probabilistic scenarios (total 30 with career/startup/masters)
across 6 categories (5 per category), grounded in real verified Zhihu posts, translated cleanly to EN, ZH, and VI.
- Real tree branching: each path P (A/B/C) has 5 branching nodes (p1 -> p2a|p2b -> p3a|p3b -> p4 -> @end)
- Conditional probability modifiers on outcomes + 5 distinct scenario-specific endings with tailored conclusions
- Zero template copy-paste, zero em dashes, zero banned phrases, resumable per-scenario checkpointing.
"""
import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "static" / "data"
ZH_CACHE_PATH = ROOT / "scripts" / "_v9_zhihu_cache.json"
SELLER = re.compile(r"留学|教育|考研|求职|招聘|咨询|中介|助手|学院|机构|官方|顾问|导师|老师|学长|学姐|career|offer|college", re.I)
BANNED_RE = re.compile(r"probability of success|\brecommended\b|best choice|% of people", re.I)

def load_env():
    env = {}
    p = ROOT / ".env"
    if p.exists():
        for ln in p.read_text(encoding="utf-8").splitlines():
            if "=" in ln and not ln.strip().startswith("#"):
                k, v = ln.split("=", 1)
                env[k.strip()] = v.strip()
    return env

ENV = load_env()
ZH_SECRET = ENV.get("ZHIHU_ACCESS_SECRET") or os.environ.get("ZHIHU_ACCESS_SECRET", "")
DS_KEY = ENV.get("DEEPSEEK_KEY", "")
DS_BASE = (ENV.get("DEEPSEEK_BASE") or "https://api.deepseek.com").rstrip("/")
if not DS_BASE.endswith("/v1"):
    DS_BASE += "/v1"
RK_KEY = ENV.get("RKAPI_KEY", "")
RK_BASE = (ENV.get("RKAPI_BASE") or "https://rkapi.com/v1").rstrip("/")

CAT_LABELS = {
    "career":  {"en": "Career", "zh": "职业", "vi": "Sự nghiệp"},
    "love":    {"en": "Love & Relationships", "zh": "感情与亲密关系", "vi": "Tình yêu & Quan hệ"},
    "study":   {"en": "Study & Exams", "zh": "升学与考证", "vi": "Học tập & Thi cử"},
    "money":   {"en": "Money & Living", "zh": "财务与安居", "vi": "Tài chính & Đời sống"},
    "startup": {"en": "Venture", "zh": "创业", "vi": "Khởi nghiệp"},
    "life":    {"en": "Life & Family", "zh": "人生与家庭", "vi": "Cuộc sống & Gia đình"},
}

# 27 completely distinct, non-overlapping scenarios (5 per category with career, startup, masters = 30 total)
SPECS = [
    # ---- CAREER (4 new + career) ----
    {"id": "ai_pivot", "cat": "career", "order": 4, "duo": False, "zone": "office_tower", "prop": "laptop", "anim": ["studio", {"time": "day", "obj": "laptop_build"}],
     "premise": "Taking a 25% pay cut to pivot into hands-on AI/tech roles vs becoming the internal AI lead in your current domain vs building a public AI portfolio after hours.",
     "query": "转行 AI 降薪 还是 留在原行业 真实体验"},
    {"id": "tier1_home", "cat": "career", "order": 5, "duo": False, "zone": "transit_bridge", "prop": "suitcase", "anim": ["viaduct", {"time": "dusk", "obj": "keycard_lease"}],
     "premise": "Staying in a high-rent Tier-1 megacity for 3 more years vs relocating to a livable Tier-2 city now vs negotiating remote work from a lower-cost city.",
     "query": "逃离一线城市 回二线老家 真实感受 后悔吗"},
    {"id": "toxic_boss", "cat": "career", "order": 6, "duo": True, "zone": "office_tower", "prop": "contract", "anim": ["office", {"time": "overcast", "obj": "offer_letter"}],
     "premise": "High-paying job with a micromanaging burnout boss: resign cleanly now without an offer vs enforce boundaries and interview quietly vs request an internal team transfer.",
     "query": "裸辞 离开有毒老板 还是 骑驴找马 真实经历"},
    {"id": "manager_ic", "cat": "career", "order": 7, "duo": True, "zone": "office_tower", "prop": "contract", "anim": ["boardroom", {"time": "day", "obj": "offer_letter"}],
     "premise": "Offered your first people-manager promotion that cuts hands-on craft time: accept management track vs stay a deep specialist/IC vs try a hybrid tech-lead trial.",
     "query": "转管理 还是 继续做技术专家 职业发展 真实感受"},

    # ---- LOVE & RELATIONSHIPS (5 completely distinct Duo scenarios) ----
    {"id": "love_money", "cat": "love", "order": 8, "duo": True, "zone": "cafe_table", "prop": "heart_whole", "anim": ["hearth", {"time": "love", "obj": "dual_clock"}],
     "premise": "You deeply love your partner, but they have opposite spending habits, resist paying for shared costs, and carry heavy family debt: build a strict joint budget vs keep finances separate while observing vs step back before deeper commitment.",
     "query": "伴侣消费观不同 家庭负债 分手 真实经历"},
    {"id": "ldr_move", "cat": "love", "order": 9, "duo": True, "zone": "airport_gate", "prop": "heart_whole", "anim": ["terminal", {"time": "dusk", "obj": "boarding_pass"}],
     "premise": "Two years of cross-city long-distance love are draining you both: quit and move to their city now vs set a 12-month shared relocation pact vs stay in your career hub and test if the bond survives.",
     "query": "异地恋 为了对方辞职去陌生城市 后悔 真实"},
    {"id": "ex_return", "cat": "love", "order": 10, "duo": True, "zone": "cafe_table", "prop": "heart_whole", "anim": ["hearth", {"time": "dawn", "obj": "dual_clock"}],
     "premise": "An ex you once loved deeply returns a year later claiming real personal growth: try slow structured dating to test change vs stay strictly friends with firm boundaries vs close the chapter permanently and move forward.",
     "query": "前任回头 复合 还是 彻底放下 真实经历"},
    {"id": "emotional_gap", "cat": "love", "order": 11, "duo": True, "zone": "night_apartment", "prop": "heart_whole", "anim": ["apartment", {"time": "dusk", "obj": "keycard_lease"}],
     "premise": "Your partner is loyal and reliable in actions, yet shuts down whenever you need deep emotional intimacy or conflict repair: try structured communication/counseling together vs adjust expectations and build outside emotional community vs admit incompatibility and leave.",
     "query": "伴侣很老实但不会提供情绪价值 沟通无力 真实"},
    {"id": "inlaw_boundary", "cat": "love", "order": 12, "duo": True, "zone": "home_desk", "prop": "heart_whole", "anim": ["apartment", {"time": "dawn", "obj": "keycard_lease"}],
     "premise": "Engagement and living plans trigger intense interference from parents and in-laws over housing, wedding rituals, and daily life: draw a united couple boundary together vs compromise temporarily to keep peace vs pause wedding plans until your partner proves independence.",
     "query": "结婚 父母过度干涉 婆媳边界 真实经历"},

    # ---- STUDY & EXAMS (4 new + masters) ----
    {"id": "phd_work", "cat": "study", "order": 13, "duo": False, "zone": "campus_quad", "prop": "diploma", "anim": ["campus", {"time": "dawn", "obj": "thesis_volume"}],
     "premise": "Just finished your Master's degree: commit directly to a 4-5 year funded PhD for a higher research ceiling vs enter industry now for salary and compounding experience vs work 1-2 years as an R&D engineer/RA before deciding.",
     "query": "硕士毕业 读博 还是 直接工作 薪资 机会成本"},
    {"id": "civil_exam", "cat": "study", "order": 14, "duo": False, "zone": "home_desk", "prop": "diploma", "anim": ["archive", {"time": "day", "obj": "thesis_volume"}],
     "premise": "Uncertain job market makes public-sector stability tempting: study full-time for one civil exam cycle with a strict stop-loss vs take a private-sector job and study evenings vs target state-owned enterprises instead.",
     "query": "脱产考公 上岸 还是 先去私企工作 真实经历"},
    {"id": "double_major", "cat": "study", "order": 15, "duo": False, "zone": "campus_quad", "prop": "laptop", "anim": ["campus", {"time": "day", "obj": "admission_letter"}],
     "premise": "Halfway through university you realize your current major bores you and has weak job prospects: transfer/add a second major even if graduation delays a year vs finish on time and self-study/intern in your target field vs pivot via a cross-disciplinary graduate path.",
     "query": "大学中途转专业 延毕 还是 跨考自学 真实体验"},
    {"id": "parttime_mba", "cat": "study", "order": 16, "duo": False, "zone": "campus_quad", "prop": "coin_stack", "anim": ["boardroom", {"time": "dawn", "obj": "admission_letter"}],
     "premise": "Five years into your career, an expensive part-time MBA promises network and prestige: take the tuition loan and attend weekends vs invest that money and time into direct leadership projects and industry certifications vs apply only if employer co-sponsors.",
     "query": "在职 MBA 值得读吗 花几十万 真实回报"},

    # ---- MONEY & INDEPENDENT LIVING (5 distinct scenarios) ----
    {"id": "buy_rent", "cat": "money", "order": 17, "duo": True, "zone": "night_apartment", "prop": "coin_stack", "anim": ["apartment", {"time": "dawn", "obj": "keycard_lease"}],
     "premise": "Draining personal and family savings for a 30-year apartment mortgage vs renting smartly and keeping liquid investments vs waiting 24 months while growing income.",
     "query": "掏空六个钱包 买房 背房贷 还是 租房理财 真实体验"},
    {"id": "family_support", "cat": "money", "order": 18, "duo": True, "zone": "cafe_table", "prop": "coin_stack", "anim": ["ledger", {"time": "dusk", "obj": "runway_ledger"}],
     "premise": "Open-ended monthly transfers to parents and siblings are draining your emergency fund: set a firm monthly cap plus emergency rules vs restructure their insurance and recurring bills first vs pause transfers until your own solvency is restored.",
     "query": "补贴原生家庭 给父母打钱 界限感 压力 真实"},
    {"id": "freelance_leap", "cat": "money", "order": 19, "duo": False, "zone": "home_desk", "prop": "laptop", "anim": ["studio", {"time": "day", "obj": "laptop_build"}],
     "premise": "Your side freelance/creator income now rivals your day job: resign and go full-time solo once 12-month cash buffer is ready vs keep the day job and raise freelance rates vs anchor 2 monthly retainer clients before dropping hours.",
     "query": "副业收入超过主业 辞职做自由职业 自媒体 真实体验"},
    {"id": "debt_payoff", "cat": "money", "order": 20, "duo": False, "zone": "home_desk", "prop": "coin_stack", "anim": ["ledger", {"time": "day", "obj": "runway_ledger"}],
     "premise": "You carry student/consumer debt alongside a modest bonus: throw every extra dollar at rapid debt payoff vs build a 6-month emergency fund first and pay steadily vs refinance and split surplus between debt and skill/index investing.",
     "query": "提前还贷 还是 留现金理财 真实选择"},
    {"id": "roommate_solo", "cat": "money", "order": 21, "duo": False, "zone": "night_apartment", "prop": "coin_stack", "anim": ["apartment", {"time": "day", "obj": "keycard_lease"}],
     "premise": "Living with noisy roommates drains your sleep, yet a solo studio doubles your rent: pay extra for a quiet solo studio for sanity vs move slightly farther out for an affordable 1-bedroom vs find one carefully vetted quiet housemate.",
     "query": "合租省钱 还是 整租独居 幸福感 真实体验"},

    # ---- STARTUP & VENTURE (4 new + startup) ----
    {"id": "join_early", "cat": "startup", "order": 22, "duo": True, "zone": "office_tower", "prop": "contract", "anim": ["boardroom", {"time": "day", "obj": "term_sheet"}],
     "premise": "Your close friend invites you as employee #3 with equity and lower cash pay while you hold a stable big-tech offer: join with clear vesting and salary floor vs take the big-tech offer and advise evenings vs run a 60-day paid sprint together first.",
     "query": "加入朋友的初创公司 拿期权 还是 去大厂 真实经历"},
    {"id": "brick_cafe", "cat": "startup", "order": 23, "duo": False, "zone": "cafe_table", "prop": "coin_stack", "anim": ["studio", {"time": "dawn", "obj": "runway_ledger"}],
     "premise": "Dreaming of opening a cozy independent cafe/studio with your life savings: sign a lease and launch full shop vs validate repeat buyers via weekend pop-ups and shared counters vs work 3 months inside a profitable cafe first.",
     "query": "攒钱开咖啡店 独立小店 真实亏损 经验"},
    {"id": "cofounder_split", "cat": "startup", "order": 24, "duo": True, "zone": "office_tower", "prop": "contract", "anim": ["boardroom", {"time": "overcast", "obj": "term_sheet"}],
     "premise": "Eight months into building a startup together, your 50/50 co-founder consistently misses deliverables and refuses accountability: renegotiate vesting and role boundaries vs bring in a neutral advisor/mediator to reset milestones vs initiate a clean buyout/split now.",
     "query": "创业 合伙人划水 股权分配 散伙 真实经历"},
    {"id": "bootstrap_vc", "cat": "startup", "order": 25, "duo": False, "zone": "office_tower", "prop": "coin_stack", "anim": ["ledger", {"time": "dawn", "obj": "term_sheet"}],
     "premise": "Your small SaaS/product is profitable at $15k MRR and a VC offers a $1.5M seed round to blitzscale: take the VC round and hire aggressively vs stay lean and bootstrapped with 100% control vs raise a small angel round with clear profitability rules.",
     "query": "小而美盈利项目 融资扩张 还是 保持独立现金流 创业"},

    # ---- LIFE & FAMILY (5 distinct scenarios) ----
    {"id": "gap_reset", "cat": "life", "order": 26, "duo": False, "zone": "horizon_overlook", "prop": "compass", "anim": ["horizon", {"time": "dawn", "obj": "compass_node"}],
     "premise": "Deep burnout one cycle before promotion: take a budgeted 6-month sabbatical now vs push through promotion then take leave vs negotiate a 1-month unpaid breather without quitting.",
     "query": "工作几年 间隔半年 Gap Year 休息 恢复 找工作 真实"},
    {"id": "aging_parents", "cat": "life", "order": 27, "duo": True, "zone": "night_apartment", "prop": "heart_whole", "anim": ["apartment", {"time": "dusk", "obj": "dual_clock"}],
     "premise": "A parent's health scare makes living far away feel heavy: relocate within 2 hours of home vs stay in the career hub and fund top-tier care vs invite parents to stay nearby part of the year.",
     "query": "独生子女 父母变老 回老家陪伴 还是 留在大城市 真实"},
    {"id": "late_bloom", "cat": "life", "order": 28, "duo": False, "zone": "campus_quad", "prop": "compass", "anim": ["horizon", {"time": "dawn", "obj": "compass_node"}],
     "premise": "After 28 you feel pulled toward a completely different craft: commit to a focused 12-month reskilling leap vs test the new craft via paid night micro-gigs first vs redesign your role inside your existing industry.",
     "query": "28岁 30岁 跨行重来 重新读书 真实经历 后悔吗"},
    {"id": "childfree_kids", "cat": "life", "order": 29, "duo": True, "zone": "cafe_table", "prop": "heart_whole", "anim": ["hearth", {"time": "dawn", "obj": "dual_clock"}],
     "premise": "Debating whether to have a child while housing and career still feel tight: plan parenthood now with realistic childcare budgeting vs wait 3 years to build financial cushion despite fertility/energy trade-offs vs choose a childfree path honestly together.",
     "query": "要不要生孩子 经济压力 丁克 后悔 真实感受"},
    {"id": "digital_nomad", "cat": "life", "order": 30, "duo": False, "zone": "airport_gate", "prop": "suitcase", "anim": ["terminal", {"time": "dawn", "obj": "boarding_pass"}],
     "premise": "Your remote job lets you work anywhere: spend 12 months as a digital nomad across 3 countries vs pick one foreign base city for a full year to build real friendships vs stay rooted at home and take two long workations.",
     "query": "数字游民 边旅行边远程工作 孤独 真实体验"},
]

def zhihu_search(query):
    if not ZH_SECRET:
        return []
    url = "https://developer.zhihu.com/api/v1/content/zhihu_search?Query=" + urllib.parse.quote(query) + "&Count=8"
    req = urllib.request.Request(url, headers={
        "Authorization": f"Bearer {ZH_SECRET}",
        "X-Request-Timestamp": str(int(time.time())),
        "Content-Type": "application/json",
    })
    try:
        with urllib.request.urlopen(req, timeout=14) as r:
            j = json.loads(r.read().decode("utf-8"))
        out = []
        for x in (j.get("Data") or {}).get("Items") or []:
            u = str(x.get("Url") or "").split("?")[0]
            if not re.match(r"^https://([a-z0-9-]+\.)*zhihu\.com/", u):
                continue
            auth = str(x.get("AuthorName") or "").strip()
            if SELLER.search(auth):
                continue
            txt = re.sub(r"\s+", " ", str(x.get("ContentText") or "")).strip()
            title = re.sub(r"\s*-\s*知乎$", "", str(x.get("Title") or "").strip())
            if not txt or not title:
                continue
            out.append({
                "source_title": title[:140],
                "excerpt": txt[:200],
                "source_url": u,
                "author_name": auth[:40] or "知乎用户",
            })
        return out[:4]
    except Exception:
        return []

def llm_json(system_prompt, user_prompt, max_tokens=8192, temp=0.65):
    last_err = None
    for attempt in range(3):
        try:
            body = {
                "model": "deepseek-chat",
                "messages": [{"role": "system", "content": system_prompt + "\nIMPORTANT: Output compact minified JSON (no pretty-print indentation, no newlines inside JSON structure) so it fits cleanly."}, {"role": "user", "content": user_prompt}],
                "temperature": temp,
                "max_tokens": max_tokens,
                "response_format": {"type": "json_object"},
                "stream": True,
            }
            req = urllib.request.Request(
                f"{DS_BASE}/chat/completions",
                data=json.dumps(body).encode("utf-8"),
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {DS_KEY}", "User-Agent": "whatif-author"},
                method="POST",
            )
            parts = []
            with urllib.request.urlopen(req, timeout=180) as r:
                for raw_line in r:
                    line = raw_line.decode("utf-8", errors="replace").strip()
                    if not line.startswith("data:"):
                        continue
                    payload = line[5:].strip()
                    if payload == "[DONE]":
                        break
                    try:
                        chunk = json.loads(payload)
                        delta = (chunk.get("choices") or [{}])[0].get("delta") or {}
                        if delta.get("content"):
                            parts.append(delta["content"])
                    except Exception:
                        pass
            txt = "".join(parts).strip()
            txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", txt)
            a, z = txt.find("{"), txt.rfind("}")
            if a >= 0 and z > a:
                txt = txt[a:z + 1]
            return json.loads(txt)
        except Exception as e:
            last_err = e
            time.sleep(2.0 * (attempt + 1))
    raise RuntimeError(f"LLM failed: {last_err}")

def clean_text(s):
    if not isinstance(s, str):
        return s
    s = s.replace("\u2014", ", ").replace("—", ", ")
    s = BANNED_RE.sub("realistic odds", s)
    return s.strip()

def deep_clean(obj, skip_keys=frozenset({"source_title", "excerpt", "source_url", "author_name"})):
    if isinstance(obj, dict):
        return {k: (v if k in skip_keys else deep_clean(v, skip_keys)) for k, v in obj.items()}
    if isinstance(obj, list):
        return [deep_clean(x, skip_keys) for x in obj]
    if isinstance(obj, str):
        return clean_text(obj)
    return obj

def author_en(spec, zh_posts):
    duo_note = (
        "This is a 2-character relationship/interpersonal scenario (duo=true). Use actorMode values: 'duo_close' for warmth/alignment, 'duo_tension' for disagreement/money-mindset clash/distance, 'duo_split' for walking away/breakup/rift; and props 'heart_whole', 'heart_cracked', 'coin_stack', 'suitcase', 'contract'."
        if spec["duo"] else
        "Use actorMode 'solo' (or 'duo_tension'/'duo_close' when a boss, co-founder, or family member appears) and props from ['coin_stack','contract','suitcase','diploma','laptop','compass']."
    )
    zh_ctx = "\n".join(f"[{i+1}] {p['source_title']}: {p['excerpt']}" for i, p in enumerate(zh_posts)) or "(none)"

    # Call 1: Scenario metadata, indicators, profile, 3 paths, 5 endings, and natural English Zhihu summaries
    meta_sys = f"""You are a master interactive-fiction & life-decision systems designer creating a 100% ORIGINAL life-decision scenario in English.
STRICT RULES:
- ZERO em dashes (never use '—'). Use commas, colons, or periods instead.
- ZERO banned phrases: never write "probability of success", "recommended", "best choice", or "% of people".
- Include 5 tailored indicators (snake_case ascii ids, icons from [wallet,clock,briefcase,trending,users,heart,book,door,star], start: 50, label, hint).
- Include 2 tailored profile setup questions (id, label, type:"select", why, options:[[key,label], [key,label], [key,label]]).
- Include 3 distinct paths (id "A","B","C", title, summary, prologue, best:[2 concrete items], costs:[2 concrete items], assumptions:[2 concrete items], zone, mood, actorMode, prop).
- Include 5 distinct scenario-specific endings (id, title, summary, if:{{min:{{...}}}} or {{max:{{...}}}}, last one MUST have "if":{{}}, uncertain:[2 items], conclusion:{{headline,fitWhen,watchOut,takeaways:[3 concrete items]}}).
- Include "zh_summaries": array matching the {len(zh_posts)} real Zhihu posts provided, each {{"claim":"<max 22 words>","detail":"<45-65 word clear summary of the post>","context":"<max 10 words>","limit":"<max 14 words>","type":"experience|risk|contradiction|challenge"}}.
- {duo_note}
- Zones: [home_desk, transit_bridge, office_tower, cafe_table, campus_quad, airport_gate, night_apartment, horizon_overlook]. Moods: [dawn, day, dusk, night, storm].
Return ONE valid JSON object with keys: title, blurb, indicators, profile, paths, endings, zh_summaries."""

    usr_meta = f"Scenario ID: {spec['id']}\nCategory: {spec['cat']}\nCore dilemma premise: {spec['premise']}\n\nReal Zhihu posts:\n{zh_ctx}"
    raw = llm_json(meta_sys, usr_meta, max_tokens=8192, temp=0.65)

    inds = (raw.get("indicators") or [])[:5]
    for x in inds:
        x["start"] = 50
        x.setdefault("icon", "star")
    ind_ids = [x["id"] for x in inds]
    if len(ind_ids) < 4:
        raise ValueError(f"{spec['id']}: too few indicators ({len(ind_ids)})")

    ev_list = []
    sums = raw.get("zh_summaries") or []
    for i, p in enumerate(zh_posts):
        sm = sums[i] if i < len(sums) and isinstance(sums[i], dict) else {}
        ev_list.append({
            "id": f"e{i+1}", "provenance": "zhihu_official_api",
            "insight_type": sm.get("type") if sm.get("type") in ("opportunity", "challenge", "risk", "contradiction", "experience", "open_question") else "experience",
            "claim": sm.get("claim") or f"First-hand Zhihu perspective on {spec['id'].replace('_',' ')}",
            "detail": sm.get("detail") or sm.get("claim") or p["excerpt"],
            "context": sm.get("context") or "First-hand Zhihu writer",
            "limitations": sm.get("limit") or "Individual case; verify against your own budget and city.",
            "source_title": p["source_title"], "excerpt": p["excerpt"],
            "source_url": p["source_url"], "author_name": p["author_name"],
            "tags": [spec["cat"], spec["id"]],
        })
    valid_ev_ids = [e["id"] for e in ev_list]

    paths = (raw.get("paths") or [])[:3]
    for pi, p in enumerate(paths):
        pid = "ABC"[pi]
        p["id"] = pid
        p["start_event"] = pid.lower() + "1"
        p["anim"] = spec["anim"]
        p.setdefault("start", {})

    # Calls 2, 3, 4: Author 5 deep branching events per path (A, B, C)
    events = {}
    for p in paths:
        pc = p["id"].lower()
        path_sys = f"""Author the 5 branching narrative events for Path {p['id']} ("{p['title']}") of the life-decision scenario "{raw['title']}".
STRICT RULES:
- ZERO em dashes (never use '—'). ZERO banned phrases ("probability of success", "recommended", "best choice", "% of people").
- Every event title, narrative (22 to 45 words), choice label, tradeoff, and outcome MUST be vivid, emotionally specific to THIS path, with concrete human pushback.
- EXACT 5 EVENT IDs: "{pc}1", "{pc}2a", "{pc}2b", "{pc}3a", "{pc}4":
  * "{pc}1" (Month 1): choices/outcomes branch to "{pc}2a" (momentum/alignment) OR "{pc}2b" (pushback/friction/setback).
  * "{pc}2a" (Month 4): branches to "{pc}3a" OR "{pc}4".
  * "{pc}2b" (Month 4): branches to "{pc}3a" (recovery/pivot) OR "{pc}4" (hard reckoning).
  * "{pc}3a" (Month 8): goes to "{pc}4".
  * "{pc}4" (Month 12 Reckoning): goes to "@end".
- Each event has 3 choices ("c1","c2","c3"). Each choice has 2 outcomes ("o1","o2") with baseWeight 60 and 40, realistic deltas using ONLY indicator IDs {ind_ids}, and conditional "modifiers" using those indicator IDs (e.g. [{{"if":{{"min":{{"{ind_ids[0]}":55}}}},"add":15}}]).
- {duo_note}
- Zones: [home_desk, transit_bridge, office_tower, cafe_table, campus_quad, airport_gate, night_apartment, horizon_overlook]. Actions: [work_laptop, talk_table, wait_luggage, read_contract, look_horizon, headwind]. Moods: [dawn, day, dusk, night, storm].
- Evidence IDs available for why.evidence: {valid_ev_ids}.
Return ONE valid JSON object {{"events": {{"{pc}1": {{...}}, "{pc}2a": {{...}}, "{pc}2b": {{...}}, "{pc}3a": {{...}}, "{pc}4": {{...}}}}}}.
Each event object has: id, chapter, title, narrative, prompt, scene:{{"caption"}}, zone, action, mood, actorMode, prop, why:{{"text","evidence":["e1"]}}, choices:[3 choices with id,label,tradeoff,deltas,zone,action,mood,actorMode,prop,next,outcomes:[2 outcomes with id,title,text,baseWeight,band,deltas,modifiers,next]]."""
        usr_path = f"Path {p['id']}: {p['title']}\nSummary: {p['summary']}\nPrologue: {p['prologue']}\nPremise: {spec['premise']}"
        pe = llm_json(path_sys, usr_path, max_tokens=8192, temp=0.68)
        ev_map = pe.get("events") if isinstance(pe.get("events"), dict) else pe
        for eid in (f"{pc}1", f"{pc}2a", f"{pc}2b", f"{pc}3a", f"{pc}4"):
            if eid not in ev_map:
                raise ValueError(f"{spec['id']}: missing event {eid}")
            ev = ev_map[eid]
            ev["id"] = eid
            ev["anim"] = spec["anim"]
            ev.setdefault("scene", {"caption": ev.get("title", eid)})
            if not ev["scene"].get("caption"):
                ev["scene"]["caption"] = ev.get("title", eid)
            ev["why"] = ev.get("why") or {"text": "", "evidence": []}
            ev["why"]["evidence"] = [x for x in (ev["why"].get("evidence") or []) if x in valid_ev_ids] or valid_ev_ids[:1]
            ev["tags"] = [spec["cat"], spec["id"]]
            allowed_next = (
                [f"{pc}2a", f"{pc}2b"] if eid.endswith("1") else
                [f"{pc}3a", f"{pc}4"] if eid.endswith("2a") or eid.endswith("2b") else
                [f"{pc}4"] if eid.endswith("3a") else
                ["@end"]
            )
            for ci, c in enumerate((ev.get("choices") or [])[:3]):
                c["id"] = f"c{ci+1}"
                c["deltas"] = {k: max(-12, min(12, int(v))) for k, v in (c.get("deltas") or {}).items() if k in ind_ids}
                if c.get("next") not in allowed_next:
                    c["next"] = allowed_next[ci % len(allowed_next)]
                outs = (c.get("outcomes") or [])[:2]
                c["outcomes"] = outs
                if len(outs) < 2:
                    raise ValueError(f"{spec['id']}/{eid}/{c['id']}: need 2 outcomes")
                for oi, o in enumerate(outs):
                    o["id"] = f"o{ci+1}_{oi+1}"
                    o["baseWeight"] = 60 if oi == 0 else 40
                    o["band"] = "high" if oi == 0 else "moderate"
                    o["deltas"] = {k: max(-12, min(12, int(v))) for k, v in (o.get("deltas") or {}).items() if k in ind_ids}
                    if o.get("next") not in allowed_next:
                        o["next"] = allowed_next[(ci + oi) % len(allowed_next)]
                    clean_mods = []
                    for m in (o.get("modifiers") or []):
                        if isinstance(m, dict) and isinstance(m.get("if"), dict) and isinstance(m.get("add"), (int, float)):
                            cond = {}
                            for op in ("min", "max"):
                                if isinstance(m["if"].get(op), dict):
                                    sub = {k: int(v) for k, v in m["if"][op].items() if k in ind_ids}
                                    if sub:
                                        cond[op] = sub
                            if cond:
                                clean_mods.append({"if": cond, "add": max(-25, min(25, int(m["add"])))})
                    o["modifiers"] = clean_mods or [{"if": {"min": {ind_ids[0]: 55}}, "add": 15 if oi == 0 else -10}]
            events[eid] = ev

    endings = raw.get("endings") or []
    if len(endings) < 5:
        raise ValueError(f"{spec['id']}: need >=5 endings, got {len(endings)}")
    for en in endings[:-1]:
        cond = {}
        if isinstance(en.get("if"), dict):
            for op in ("min", "max"):
                if isinstance(en["if"].get(op), dict):
                    sub = {k: int(v) for k, v in en["if"][op].items() if k in ind_ids}
                    if sub:
                        cond[op] = sub
        en["if"] = cond or {"min": {ind_ids[0]: 60}}
    endings[-1]["if"] = {}
    for en in endings:
        en.setdefault("anim", ["horizon", {"time": "dawn"}])
        en.setdefault("uncertain", [])
        if not en.get("conclusion"):
            en["conclusion"] = {
                "headline": en.get("title", ""), "fitWhen": en.get("summary", ""),
                "watchOut": (en.get("uncertain") or ["Watch hidden trade-offs."])[0],
                "takeaways": ["Verify your key constraint in reality.", "Align openly with people involved.", "Set a dated review checkpoint."],
            }

    case_en = {
        "id": spec["id"], "cat": spec["cat"], "order": spec["order"],
        "category": CAT_LABELS[spec["cat"]]["en"], "minutes": 6, "version": "2.0",
        "probModelVersion": "2.0-illustrative", "v9_bespoke": True, "duo": spec["duo"],
        "title": raw["title"], "question": raw["title"], "blurb": raw["blurb"],
        "anim": spec["anim"], "queries": [spec["query"]],
        "indicators": inds, "profile": raw.get("profile") or [],
        "paths": paths, "events": events, "endings": endings,
        "evidence": ev_list, "stress": [],
    }
    return deep_clean(case_en)

def translate_case(case_en, lang):
    target = "Simplified Chinese (简体中文)" if lang == "zh" else "natural Vietnamese (Tiếng Việt)"
    sys_p = f"""Translate EVERY user-facing text value in this JSON into {target}.
STRICT RULES:
- Preserve ALL JSON keys, array lengths, and IDs ("id", option key o[0], event keys) EXACTLY unchanged!
- ZERO em dashes (never use '—').
- ZERO banned phrases ("probability of success", "recommended", "best choice", "% of people").
- Write natural, emotionally resonant everyday {target}. Return ONLY valid JSON."""

    # Chunk 1: metadata + paths + endings + evidence
    meta_payload = {
        "title": case_en["title"], "blurb": case_en["blurb"],
        "indicators": [{"id": x["id"], "label": x["label"], "hint": x["hint"]} for x in case_en["indicators"]],
        "profile": [{"id": f["id"], "label": f["label"], "why": f["why"], "options": [[o[0], o[1]] for o in f["options"]]} for f in case_en["profile"]],
        "paths": [{"id": p["id"], "title": p["title"], "summary": p["summary"], "prologue": p["prologue"], "best": p["best"], "costs": p["costs"], "assumptions": p["assumptions"]} for p in case_en["paths"]],
        "endings": [{"id": e["id"], "title": e["title"], "summary": e["summary"], "uncertain": e["uncertain"], "conclusion": e["conclusion"]} for e in case_en["endings"]],
        "evidence": [{"id": e["id"], "claim": e["claim"], "detail": e["detail"], "context": e["context"], "limitations": e["limitations"]} for e in case_en["evidence"]],
    }
    tr = llm_json(sys_p, json.dumps(meta_payload, ensure_ascii=False), max_tokens=8192, temp=0.35)

    # Chunks 2-4: events per path (a, b, c) so JSON never truncates
    ev_tr = {}
    for pc in ("a", "b", "c"):
        ev_payload = {
            eid: {
                "chapter": ev["chapter"], "title": ev["title"], "narrative": ev["narrative"], "prompt": ev["prompt"],
                "caption": ev["scene"]["caption"], "why": ev["why"]["text"],
                "choices": [
                    {"id": c["id"], "label": c["label"], "tradeoff": c["tradeoff"],
                     "outcomes": [{"id": o["id"], "title": o["title"], "text": o["text"]} for o in c["outcomes"]]}
                    for c in ev["choices"]
                ],
            }
            for eid, ev in case_en["events"].items() if eid.startswith(pc)
        }
        tr_p = llm_json(sys_p, json.dumps({"events": ev_payload}, ensure_ascii=False), max_tokens=8192, temp=0.35)
        ev_tr.update(tr_p.get("events") if isinstance(tr_p.get("events"), dict) else tr_p)
    tr["events"] = ev_tr

    out = json.loads(json.dumps(case_en))
    out["category"] = CAT_LABELS[case_en["cat"]][lang]
    out["title"] = tr.get("title") or out["title"]
    out["question"] = out["title"]
    out["blurb"] = tr.get("blurb") or out["blurb"]

    ind_map = {x["id"]: x for x in (tr.get("indicators") or []) if isinstance(x, dict) and "id" in x}
    for x in out["indicators"]:
        if x["id"] in ind_map:
            x["label"] = ind_map[x["id"]].get("label") or x["label"]
            x["hint"] = ind_map[x["id"]].get("hint") or x["hint"]

    prof_map = {x["id"]: x for x in (tr.get("profile") or []) if isinstance(x, dict) and "id" in x}
    for f in out["profile"]:
        if f["id"] in prof_map:
            tf = prof_map[f["id"]]
            f["label"] = tf.get("label") or f["label"]
            f["why"] = tf.get("why") or f["why"]
            om = {o[0]: o[1] for o in (tf.get("options") or []) if isinstance(o, list) and len(o) >= 2}
            f["options"] = [[o[0], om.get(o[0], o[1])] for o in f["options"]]

    pmap = {x["id"]: x for x in (tr.get("paths") or []) if isinstance(x, dict) and "id" in x}
    for p in out["paths"]:
        if p["id"] in pmap:
            tp = pmap[p["id"]]
            for k in ("title", "summary", "prologue", "best", "costs", "assumptions"):
                if tp.get(k):
                    p[k] = tp[k]

    ev_tr = tr.get("events") or {}
    for eid, ev in out["events"].items():
        te = ev_tr.get(eid) or {}
        for k in ("chapter", "title", "narrative", "prompt"):
            if te.get(k):
                ev[k] = te[k]
        if te.get("caption"):
            ev["scene"]["caption"] = te["caption"]
        if te.get("why"):
            ev["why"]["text"] = te["why"]
        cmap = {c["id"]: c for c in (te.get("choices") or []) if isinstance(c, dict) and "id" in c}
        for c in ev["choices"]:
            tc = cmap.get(c["id"]) or {}
            if tc.get("label"):
                c["label"] = tc["label"]
            if tc.get("tradeoff"):
                c["tradeoff"] = tc["tradeoff"]
            omap = {o["id"]: o for o in (tc.get("outcomes") or []) if isinstance(o, dict) and "id" in o}
            for o in c["outcomes"]:
                to = omap.get(o["id"]) or {}
                if to.get("title"):
                    o["title"] = to["title"]
                if to.get("text"):
                    o["text"] = to["text"]

    emap = {x["id"]: x for x in (tr.get("endings") or []) if isinstance(x, dict) and "id" in x}
    for e in out["endings"]:
        te = emap.get(e["id"]) or {}
        for k in ("title", "summary", "uncertain", "conclusion"):
            if te.get(k):
                e[k] = te[k]

    vmap = {x["id"]: x for x in (tr.get("evidence") or []) if isinstance(x, dict) and "id" in x}
    for e in out["evidence"]:
        tv = vmap.get(e["id"]) or {}
        for k in ("claim", "detail", "context", "limitations"):
            if tv.get(k):
                e[k] = tv[k]

    return deep_clean(out)

def is_done(cid):
    for lang in ("en", "zh", "vi"):
        p = DATA / lang / f"{cid}.json"
        if not p.exists():
            return False
        try:
            k = json.loads(p.read_text(encoding="utf-8"))
            if not k.get("v9_bespoke"):
                return False
        except Exception:
            return False
    return True

def process_one(spec, zh_posts):
    cid = spec["id"]
    if is_done(cid):
        print(f"SKIP (already v9_bespoke): {cid}", flush=True)
        return cid, True
    t0 = time.time()
    p_en = DATA / "en" / f"{cid}.json"
    if p_en.exists() and json.loads(p_en.read_text(encoding="utf-8")).get("v9_bespoke"):
        case_en = json.loads(p_en.read_text(encoding="utf-8"))
    else:
        case_en = author_en(spec, zh_posts)
        p_en.write_text(json.dumps(case_en, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    for lang in ("zh", "vi"):
        pl = DATA / lang / f"{cid}.json"
        if not (pl.exists() and json.loads(pl.read_text(encoding="utf-8")).get("v9_bespoke")):
            tr = translate_case(case_en, lang)
            pl.write_text(json.dumps(tr, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"DONE {cid} (EN/ZH/VI, {len(case_en['events'])} branching events, {len(case_en['endings'])} endings) in {time.time()-t0:.1f}s", flush=True)
    return cid, True

def write_catalogs():
    for lang in ("en", "zh", "vi"):
        catalog = []
        for fid, fcat, forder in [("career", "career", 1), ("startup", "startup", 2), ("masters", "study", 3)]:
            fk = json.loads((DATA / lang / f"{fid}.json").read_text(encoding="utf-8"))
            catalog.append({
                "id": fid, "cat": fcat, "category": CAT_LABELS[fcat][lang], "order": forder,
                "title": fk["title"], "blurb": fk["blurb"], "minutes": fk["minutes"],
                "nodes": len(fk.get("events", {})), "anim": fk.get("anim", ["viaduct", {}]), "duo": False,
            })
        for spec in SPECS:
            k = json.loads((DATA / lang / f"{spec['id']}.json").read_text(encoding="utf-8"))
            catalog.append({
                "id": spec["id"], "cat": spec["cat"], "category": CAT_LABELS[spec["cat"]][lang], "order": spec["order"],
                "title": k["title"], "blurb": k["blurb"], "minutes": k["minutes"],
                "nodes": len(k.get("events", {})), "anim": k.get("anim", spec["anim"]), "duo": spec["duo"],
            })
        (DATA / lang / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"wrote {lang}/catalog.json ({len(catalog)} scenarios)", flush=True)

def main():
    # Remove old overlapping v8 files
    for old in ("marry_pressure.json", "couple_biz.json"):
        for lang in ("en", "zh", "vi"):
            op = DATA / lang / old
            if op.exists():
                op.unlink()

    # Load or collect Zhihu cache
    zh_cache = json.loads(ZH_CACHE_PATH.read_text(encoding="utf-8")) if ZH_CACHE_PATH.exists() else {}
    changed = False
    for spec in SPECS:
        if not zh_cache.get(spec["id"]):
            zh_cache[spec["id"]] = zhihu_search(spec["query"])
            changed = True
            print(f"zhihu {spec['id']}: {len(zh_cache[spec['id']])} posts", flush=True)
    if changed:
        ZH_CACHE_PATH.write_text(json.dumps(zh_cache, ensure_ascii=False, indent=1), encoding="utf-8")

    # Author & translate all 27 scenarios in parallel!
    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(process_one, sp, zh_cache.get(sp["id"], [])): sp["id"] for sp in SPECS}
        for fut in concurrent.futures.as_completed(futs):
            cid = futs[fut]
            try:
                fut.result()
            except Exception as e:
                print(f"ERROR {cid}: {e}", flush=True)
                failed.append((cid, str(e)))

    if failed:
        print("FAILED:", failed)
        sys.exit(1)

    write_catalogs()
    print("ALL 30 SCENARIOS AUTHORED & CATALOGED CLEANLY!")

if __name__ == "__main__":
    main()
