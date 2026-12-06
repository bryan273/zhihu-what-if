"""Role-based LLM agents behind one orchestrator.

Analyst -> Researcher -> Architect (+Evaluator) -> Simulator (per choice) -> Strategist.
Every agent returns JSON validated against `schemas`. Evidence ids are checked in code,
so a model cannot cite a source that is not in the evidence pack.
"""
from __future__ import annotations

import json
import logging
import uuid
from typing import Any, TypeVar

from pydantic import BaseModel, ValidationError

from . import llm

log = logging.getLogger(__name__)
from .providers import DemoProvider, ProviderError, get_provider
from .schemas import (
    Blueprint, BlueprintResult, Choice, Consequence, DecisionProfile, EvidencePack, Evaluation,
    HistoryEntry, Scenario, ScenarioSet, SimEvent, SimState, SimStep,
)

T = TypeVar("T", bound=BaseModel)

LANG_NAME = {
    "en": "English",
    "zh": "Simplified Chinese (简体中文)",
    "vi": "Vietnamese (Tiếng Việt)",
    "id": "Bahasa Indonesia",
    "ja": "Japanese (日本語)",
    "ko": "Korean (한국어)",
    "es": "Spanish (Español)",
    "fr": "French (Français)",
    "de": "German (Deutsch)",
}
MAX_STAGES = 4

GUARDRAILS = """Rules you must follow:
- You help a person explore possible futures. You never predict the future and never decide for them.
- Separate what comes from the evidence pack (experiences, opinions, factual claims) from your own assumptions. Anything not supported by the evidence is hypothetical and must be treated as such.
- Cite sources only by the source_id values that appear in the evidence pack. Never invent sources, authors, links, statistics or probabilities.
- Do not give numeric success scores or probabilities.
- For immigration, legal, financial or medical points, say that the user must verify with an official source.
- Be concrete and specific to this person's situation. Avoid generic advice.
- Never invent new facts about the person (jobs, offers, family events, records, savings) that were not given in their answers or in the world state. If the story needs an unknown, put it in the assumptions list and phrase the event as a possibility ("if ...").
- Be concise: keep every string under about 35 words and lists short, so the JSON stays complete.
"""


def _lang_rule(lang: str) -> str:
    return (f"Write every user-facing string in {LANG_NAME.get(lang, LANG_NAME['en'])}. "
            "Keep JSON keys, ids and enum values (such as 'evidence_based') exactly as specified, in English. "
            "Reply with one JSON object only, no markdown.")


def _j(o: Any) -> str:
    if isinstance(o, BaseModel):
        o = o.model_dump()
    return json.dumps(o, ensure_ascii=False)


def ask(model: type[T], system: str, user: str, *, max_tokens: int = 3000,
        temperature: float = 0.7) -> T:
    """Call the LLM and validate the JSON against `model`; one repair retry."""
    last_err = ""
    for attempt in range(2):
        prompt = user if not last_err else (
            user + f"\n\nYour previous reply was rejected: {last_err}\nReturn corrected JSON only.")
        data = llm.chat_json(system, prompt, max_tokens=max_tokens, temperature=temperature)
        try:
            return model.model_validate(data)
        except ValidationError as e:
            last_err = "; ".join(f"{'.'.join(map(str, x['loc']))}: {x['msg']}" for x in e.errors()[:5])
    raise llm.LLMError(f"model output did not match the schema: {last_err}")


def _clip(ids: list[str], valid: set[str]) -> list[str]:
    seen, out = set(), []
    for i in ids:
        if i in valid and i not in seen:
            seen.add(i)
            out.append(i)
    return out


def _answers_text(profile: DecisionProfile, answers: dict[str, str]) -> list[dict]:
    qmap = {q.id: q.question for q in profile.questions}
    return [{"question": qmap.get(k, k), "answer": v} for k, v in answers.items() if str(v).strip()]


# ------------------------------------------------------------------ 1. Analyst
def analyze(question: str, category: str, lang: str, provider=None) -> DecisionProfile:
    provider = provider or get_provider()
    topics = provider.topics() if provider.is_demo else {}
    topic_lines = "\n".join(f"- {k}: {v}" for k, v in topics.items()) or "- (none)"
    system = f"""You are the Decision Analyst of a decision simulation product.
Turn a person's decision into a structured decision profile and ask only the few questions that would materially change the simulation.
{GUARDRAILS}
{_lang_rule(lang)}"""
    user = f"""Decision (category: {category or 'other'}): {question}

Known evidence topics (choose the single best key for topic_hint, or "other" if none fits):
{topic_lines}

Return JSON:
{{
 "decision_statement": "one clear sentence",
 "options": [{{"id":"opt_a","label":"..."}}, ...],   // 2-4 realistic options, include an option to explore or delay when sensible
 "uncertainties": ["main unknowns"],
 "dimensions": ["what matters when comparing, 4-6 items, e.g. financial stability"],
 "topic_hint": "one key from the list or other",
 "search_queries": ["2-3 short Chinese search queries (4-12 characters each) that would find relevant Zhihu answers and articles for this decision"],
 "questions": [{{"id":"q1","question":"...","type":"choice"|"text","options":["..."]}}]   // 3-5 questions, 'options' only for type choice
}}"""
    prof = ask(DecisionProfile, system, user, max_tokens=1800, temperature=0.4)
    if topics and prof.topic_hint not in topics:
        prof.topic_hint = "other"
    prof.questions = prof.questions[:5]
    prof.search_queries = [q.strip() for q in prof.search_queries if q and q.strip()][:3]
    for n, q in enumerate(prof.questions, 1):
        q.id = f"q{n}"
        if q.type == "choice" and len(q.options) < 2:
            q.type = "text"
    if len(prof.options) < 2:
        raise llm.LLMError("analyst returned fewer than two options")
    for n, o in enumerate(prof.options, 1):
        o.id = f"opt_{n}"
    return prof


# ------------------------------------------------------------------ 2. Researcher
class _ResearchOut(BaseModel):
    relevant_ids: list[str] = []
    perspectives: list[dict] = []
    key_risks: list[str] = []
    key_opportunities: list[str] = []
    contradictions: list[str] = []
    gaps: list[str] = []


def research(profile: DecisionProfile, answers: dict[str, str], lang: str, provider=None) -> EvidencePack:
    provider = provider or get_provider()
    fallback = ""
    try:
        queries = profile.search_queries or [profile.decision_statement]
        items = provider.search(profile.topic_hint, lang, queries)
        is_demo = provider.is_demo
    except (NotImplementedError, ProviderError) as e:
        log.warning("evidence provider %s failed (%s), using the labelled demo dataset", provider.name, e)
        demo = DemoProvider()
        items, is_demo, fallback = demo.search(profile.topic_hint, lang), True, "ZHIHU_UNAVAILABLE"

    if not items:
        return EvidencePack(
            topic=profile.topic_hint, items=[], is_demo_data=is_demo,
            gaps=["No evidence is available for this topic in the current knowledge source."],
            note="NO_EVIDENCE" if not fallback else fallback)

    system = f"""You are the Knowledge Researcher. You structure retrieved community knowledge into an evidence pack for a decision.
{GUARDRAILS}
{_lang_rule(lang)}"""
    compact = [{"source_id": i.source_id, "title": i.title, "kind": i.kind, "stance": i.stance,
                "summary": i.summary, "claims": i.claims} for i in items]
    user = f"""Decision: {profile.decision_statement}
Person's situation: {_j(_answers_text(profile, answers))}
Dimensions that matter: {_j(profile.dimensions)}

Retrieved items (the ONLY sources you may cite):
{_j(compact)}

Return JSON:
{{
 "relevant_ids": ["source_ids that matter for THIS person"],
 "perspectives": [{{"stance":"positive|negative|mixed","claim":"one claim in your words","kind":"experience|opinion|fact_claim","source_ids":["..."]}}],   // 5-9 items, both sides
 "key_risks": ["..."],
 "key_opportunities": ["..."],
 "contradictions": ["where sources disagree"],
 "gaps": ["what the sources do not answer for this person"]
}}"""
    out = ask(_ResearchOut, system, user, max_tokens=3500, temperature=0.3)
    valid = {i.source_id for i in items}
    rel = _clip(out.relevant_ids, valid) or [i.source_id for i in items]
    persp = []
    for p in out.perspectives:
        p = dict(p)
        p["source_ids"] = _clip([str(x) for x in (p.get("source_ids") or [])], valid)
        if not p["source_ids"]:
            continue  # a perspective with no valid source is dropped, not shown as evidence
        persp.append(p)
    pack = EvidencePack.model_validate({
        "topic": profile.topic_hint,
        "items": [i for i in items if i.source_id in set(rel)],
        "perspectives": persp,
        "key_risks": out.key_risks, "key_opportunities": out.key_opportunities,
        "contradictions": out.contradictions, "gaps": out.gaps,
        "is_demo_data": is_demo,
        "note": fallback or ("DEMO_DATA" if is_demo else ""),
    })
    return pack


def _pack_for_prompt(pack: EvidencePack) -> dict:
    return {
        "sources": [{"source_id": i.source_id, "title": i.title, "stance": i.stance, "kind": i.kind,
                     "summary": i.summary} for i in pack.items],
        "perspectives": [p.model_dump() for p in pack.perspectives],
        "key_risks": pack.key_risks, "key_opportunities": pack.key_opportunities,
        "contradictions": pack.contradictions, "gaps": pack.gaps,
        "has_evidence": bool(pack.items),
    }


def _context(profile: DecisionProfile, answers: dict[str, str], pack: EvidencePack) -> str:
    return (f"Decision: {profile.decision_statement}\n"
            f"Options considered: {_j([o.label for o in profile.options])}\n"
            f"Person's situation: {_j(_answers_text(profile, answers))}\n"
            f"Evidence pack: {_j(_pack_for_prompt(pack))}")


# ------------------------------------------------------------------ 3. Architect + Evaluator
def _sanitize_scenarios(s: ScenarioSet, pack: EvidencePack) -> ScenarioSet:
    valid = {i.source_id for i in pack.items}
    s.scenarios = s.scenarios[:3]
    for n, sc in enumerate(s.scenarios):
        sc.scenario_id = f"scenario_{'abc'[n]}"
        sc.evidence_ids = _clip(sc.evidence_ids, valid)
    return s


def _det_issues(s: ScenarioSet) -> list[str]:
    issues = []
    if len(s.scenarios) != 3:
        issues.append(f"expected 3 scenarios, got {len(s.scenarios)}")
    for sc in s.scenarios:
        if not sc.assumptions:
            issues.append(f"{sc.title}: no assumptions listed")
        if len(sc.timeline) < 3:
            issues.append(f"{sc.title}: timeline has fewer than 3 milestones")
    titles = [sc.title.strip().lower() for sc in s.scenarios]
    if len(set(titles)) != len(titles):
        issues.append("scenario titles are not distinct")
    return issues


def _evaluate(profile, answers, pack, s: ScenarioSet, lang) -> Evaluation:
    system = f"""You are the Critical Evaluator. Review decision scenarios before the user sees them.
Check: (1) the three paths are meaningfully different, not variants of one recommendation; (2) they reflect this person's circumstances; (3) nothing is stated as fact without support in the evidence pack, and assumptions are labelled; (4) no outcome is deterministic or promised; (5) no invented sources or numbers.
{_lang_rule(lang)}"""
    user = f"""{_context(profile, answers, pack)}

Scenarios to review: {_j([sc.model_dump() for sc in s.scenarios])}

Return JSON: {{"verdict":"pass"|"fail","issues":["short, specific problems; empty if pass"]}}
Use "fail" only for real problems that would mislead the user."""
    return ask(Evaluation, system, user, max_tokens=800, temperature=0.2)


def make_scenarios(profile: DecisionProfile, answers: dict[str, str], pack: EvidencePack, lang: str) -> ScenarioSet:
    system = f"""You are the Scenario Architect. Create exactly three meaningfully different future paths for a decision.
{GUARDRAILS}
{_lang_rule(lang)}"""
    base = f"""{_context(profile, answers, pack)}

Create exactly 3 paths. Make them genuinely different in strategy (for example commit, return/alternative, and a staged exploration), and tailor them to this person.
For each path return:
{{
 "scenario_id":"scenario_a|scenario_b|scenario_c",
 "title":"short memorable title",
 "summary":"2-3 sentences",
 "initial_decision":"what the person chooses",
 "starting_conditions":["relevant facts about the person"],
 "timeline":[{{"when":"Month 1-3","what":"..."}}, ...],   // 3-5 milestones
 "key_events":["plausible events"],
 "challenges":["..."], "opportunities":["..."], "risks":["..."],
 "decision_points":["moments where the person must choose"],
 "evidence_ids":["source_ids from the pack that support this path; empty if none"],
 "assumptions":["things you assume that are NOT verified facts"]   // at least 2
}}
Return: {{"scenarios":[ ...3 paths... ]}}"""
    last_issues: list[str] = []
    result: ScenarioSet | None = None
    for attempt in range(2):
        user = base if not last_issues else base + "\n\nFix these problems from the previous attempt:\n- " + "\n- ".join(last_issues)
        result = _sanitize_scenarios(ask(ScenarioSet, system, user, max_tokens=8000, temperature=0.7), pack)
        issues = _det_issues(result)
        if not issues:
            ev = _evaluate(profile, answers, pack, result, lang)
            result.evaluation = ev
            if ev.verdict == "pass":
                return result
            issues = ev.issues
        last_issues = issues
    assert result is not None
    if len(result.scenarios) != 3:
        raise llm.LLMError("could not produce three scenarios")
    result.evaluation = Evaluation(verdict="fail", issues=last_issues)  # shown to the user honestly
    return result


# ------------------------------------------------------------------ 4. Simulator
def _norm_event(ev: SimEvent, scenario_id: str, stage: int, pack: EvidencePack) -> SimEvent:
    valid = {i.source_id for i in pack.items}
    ev.event_id = f"{scenario_id}_e{stage}"
    ev.stage = stage
    ev.evidence_ids = _clip(ev.evidence_ids, valid)
    if ev.provenance == "evidence_based" and not ev.evidence_ids:
        ev.provenance = "hypothetical"  # cannot claim evidence without a valid source
    ev.choices = ev.choices[:4]
    for n, c in enumerate(ev.choices, 1):
        c.id = f"c{n}"
    if len(ev.choices) < 2:
        raise llm.LLMError("event has fewer than two choices")
    return ev


_EVENT_SHAPE = """{
 "event_id":"...", "stage":N, "title":"short",
 "narrative":"3-5 sentences, second person ('you'), concrete details of what is happening now",
 "provenance":"evidence_based" | "hypothetical",   // evidence_based only if the situation reflects experiences in the evidence pack
 "evidence_ids":["source_ids that inspired this situation"],
 "assumptions":["what is assumed here"],
 "choices":[{"id":"c1","label":"short action","description":"one sentence"}, ...]   // 3-4 choices with genuinely different trade-offs
}"""


def sim_start(profile, answers, pack, scenario: Scenario, lang) -> tuple[SimState, SimEvent]:
    system = f"""You are the Simulation Engine of an interactive decision simulation. You run a short branching story (up to {MAX_STAGES} decision points) for ONE path.
{GUARDRAILS}
{_lang_rule(lang)}"""
    user = f"""{_context(profile, answers, pack)}

Path to simulate: {_j(scenario.model_dump())}

Write the FIRST event (stage 1): the opening situation where this person must make a real choice.
Return JSON for the event:
{_EVENT_SHAPE}"""
    ev = ask(SimEvent, system, user, max_tokens=2500, temperature=0.8)
    ev = _norm_event(ev, scenario.scenario_id, 1, pack)
    state = SimState(simulation_id=f"sim_{uuid.uuid4().hex[:8]}", scenario_id=scenario.scenario_id,
                     stage=1, max_stages=MAX_STAGES, status="active",
                     world_state=scenario.starting_conditions[:4] or [scenario.title],
                     open_risks=scenario.risks[:3], history=[])
    return state, ev


def sim_choice(profile, answers, pack, scenario: Scenario, state: SimState, event: SimEvent,
               choice_id: str, lang) -> tuple[SimState, SimStep]:
    if state.status != "active":
        raise ValueError("simulation already finished")
    if event.stage != state.stage:
        raise ValueError("stale event: the simulation moved on")
    choice = next((c for c in event.choices if c.id == choice_id), None)
    if choice is None:
        raise ValueError("unknown choice")
    if any(h.event_id == event.event_id for h in state.history):
        raise ValueError("this event was already answered")

    last = state.stage >= state.max_stages
    system = f"""You are the Simulation Engine. You continue a branching story for ONE path and keep it consistent with everything the person already chose.
{GUARDRAILS}
Causality rules: the consequence must follow from the chosen action, the person's circumstances and the path's assumptions. Do not reward or punish randomly. Do not repeat earlier events. The next event must build on the updated world state.
{_lang_rule(lang)}"""
    hist = [h.model_dump() for h in state.history] + [{
        "stage": state.stage, "event_title": event.title, "choice_label": choice.label}]
    tail = ("This was the FINAL decision point. Do not create a next event. Write an ending_summary (3-5 sentences) of where this path leaves the person, what remains uncertain, and what they should verify."
            if last else
            f"Then write the next event for stage {state.stage + 1}. Return it in next_event.")
    user = f"""{_context(profile, answers, pack)}

Path: {_j({'title': scenario.title, 'summary': scenario.summary, 'assumptions': scenario.assumptions, 'risks': scenario.risks})}
Current world state: {_j(state.world_state)}
Open risks: {_j(state.open_risks)}
History so far: {_j(hist)}

Current event (stage {state.stage}): {_j({'title': event.title, 'narrative': event.narrative})}
The person chose: "{choice.label}" ({choice.description})

Write the consequence of this choice. {tail}
Return JSON:
{{
 "consequence": {{"text":"2-4 sentences: what happens","causal_link":"one sentence: why it follows from the choice and the person's situation","provenance":"evidence_based|hypothetical","evidence_ids":[]}},
 "state_update": {{"world_state":["updated key facts, 3-6 short items"],"open_risks":["risks still open"]}},
 "next_event": {_EVENT_SHAPE if not last else 'null'},
 "ending_summary": "{'text' if last else ''}"
}}"""
    step = ask(SimStep, system, user, max_tokens=3500, temperature=0.8)
    valid = {i.source_id for i in pack.items}
    step.consequence.evidence_ids = _clip(step.consequence.evidence_ids, valid)
    if step.consequence.provenance == "evidence_based" and not step.consequence.evidence_ids:
        step.consequence.provenance = "hypothetical"

    new = state.model_copy(deep=True)
    new.history.append(HistoryEntry(
        stage=state.stage, event_id=event.event_id, event_title=event.title, choice_id=choice.id,
        choice_label=choice.label, consequence=step.consequence.text))
    if step.state_update.world_state:
        new.world_state = step.state_update.world_state[:8]
    if step.state_update.open_risks or last:
        new.open_risks = step.state_update.open_risks[:6]
    if last:
        new.status = "finished"
        step.next_event = None
        if not step.ending_summary.strip():
            raise llm.LLMError("missing ending summary")
    else:
        if step.next_event is None:
            raise llm.LLMError("missing next event")
        new.stage = state.stage + 1
        step.next_event = _norm_event(step.next_event, scenario.scenario_id, new.stage, pack)
        step.ending_summary = ""
    return new, step


# ------------------------------------------------------------------ 5. Strategist
def make_blueprint(profile, answers, pack, scenarios: list[Scenario], sims: list[SimState], lang) -> BlueprintResult:
    system = f"""You are the Decision Strategist. You turn an exploration of possible futures into a practical plan, without deciding for the person.
{GUARDRAILS}
Do not recommend one path as "the answer". Describe trade-offs, what to verify and small low-risk experiments. Qualitative comparison only.
{_lang_rule(lang)}"""
    explored = [{
        "scenario_id": s.scenario_id,
        "choices_made": [{"event": h.event_title, "chose": h.choice_label, "result": h.consequence} for h in s.history],
        "open_risks": s.open_risks, "finished": s.status == "finished"} for s in sims]
    user = f"""{_context(profile, answers, pack)}

Paths: {_j([{'scenario_id': s.scenario_id, 'title': s.title, 'summary': s.summary, 'risks': s.risks, 'opportunities': s.opportunities, 'assumptions': s.assumptions} for s in scenarios])}
Paths the person actually simulated: {_j(explored)}   // if empty, base the plan on the path definitions only and say so

Return JSON:
{{
 "comparison": [{{"dimension":"one of the dimensions that matter","cells":{{"scenario_a":"short text","scenario_b":"...","scenario_c":"..."}}}}],   // 5-7 rows, qualitative text, no scores
 "blueprint": {{
  "decision_summary":"2-3 sentences incl. the person's priorities",
  "paths_summary":["one line per path: trade-off"],
  "critical_risks":["..."],
  "key_assumptions":["what the person currently assumes but has not verified"],
  "information_gaps":["what to find out before a real decision"],
  "experiments":["small, low-risk, concrete actions that test the main assumptions"],
  "action_plan":[{{"horizon":"7_days","actions":["..."]}},{{"horizon":"30_days","actions":["..."]}},{{"horizon":"90_days","actions":["..."]}}],
  "checkpoint":"a date or condition to revisit the decision, with measurable conditions",
  "irreversible_points":["choices that are hard to undo"],
  "disclaimer":"one sentence: this is exploration, not a prediction or professional advice; verify legal/financial/immigration points with official sources"
 }}
}}"""
    res = ask(BlueprintResult, system, user, max_tokens=7000, temperature=0.5)
    ids = {s.scenario_id for s in scenarios}
    for row in res.comparison:
        row.cells = {k: v for k, v in row.cells.items() if k in ids}
    if not res.blueprint.disclaimer:
        res.blueprint.disclaimer = {
            "en": "This is an exploration, not a prediction or professional advice. Verify legal, financial and immigration points with official sources.",
            "zh": "这只是探索，不是预测，也不是专业建议。法律、财务和移民相关事项请向官方渠道核实。",
            "vi": "Đây là công cụ khám phá, không phải dự đoán hay tư vấn chuyên môn. Hãy kiểm tra thông tin pháp lý, tài chính, nhập cư với nguồn chính thức.",
            "id": "Ini adalah eksplorasi, bukan ramalan atau nasihat profesional. Verifikasi hal hukum, keuangan, dan imigrasi melalui sumber resmi.",
            "ja": "これは探索ツールであり、予測や専門的助言ではありません。法律・財務・ビザ関連の事項は公式情報をご確認ください。",
            "ko": "이것은 탐색 도구일 뿐 예측이나 전문 자문이 아닙니다. 법률, 재무, 이민 관련 사항은 공식 출처에서 확인하세요.",
            "es": "Esto es una exploración, no una predicción ni asesoramiento profesional. Verifica los aspectos legales, financieros y migratorios en fuentes oficiales.",
            "fr": "Il s'agit d'une exploration, pas d'une prédiction ni d'un conseil professionnel. Vérifiez les points juridiques, financiers et migratoires auprès de sources officielles.",
            "de": "Dies ist eine Erkundung, keine Prognose oder professionelle Beratung. Prüfe rechtliche, finanzielle und aufenthaltsrechtliche Punkte bei offiziellen Stellen.",
        }.get(lang, "")
    return res
