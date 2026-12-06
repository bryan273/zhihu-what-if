"""Shared data contracts. Every agent output is validated against these models.

Models are lenient on purpose (defaults, extra ignored): the LLM sometimes drops a
field, and a missing optional field must not break the user's session.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

Lang = Literal["en", "zh", "vi", "id", "ja", "ko", "es", "fr", "de"]
Provenance = Literal["evidence_based", "hypothetical"]


class _M(BaseModel):
    model_config = ConfigDict(extra="ignore")


def _as_list(v):
    if v is None:
        return []
    if isinstance(v, (list, tuple)):
        return list(v)
    return [v]


# ---------- Analyst ----------
class Option(_M):
    id: str
    label: str


class Question(_M):
    id: str
    question: str
    type: Literal["choice", "text"] = "text"
    options: list[str] = Field(default_factory=list)

    @field_validator("options", mode="before")
    @classmethod
    def _opts(cls, v):
        return [str(x) for x in _as_list(v)]


class DecisionProfile(_M):
    decision_statement: str
    options: list[Option] = Field(default_factory=list)
    uncertainties: list[str] = Field(default_factory=list)
    dimensions: list[str] = Field(default_factory=list)
    topic_hint: str = ""
    search_queries: list[str] = Field(default_factory=list)
    questions: list[Question] = Field(default_factory=list)

    @field_validator("uncertainties", "dimensions", "search_queries", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


# ---------- Researcher ----------
class EvidenceItem(_M):
    source_id: str
    title: str = ""
    platform: str = "demo"
    is_demo: bool = True
    url: Optional[str] = None
    summary: str = ""
    kind: Literal["experience", "opinion", "fact_claim"] = "experience"
    stance: Literal["positive", "negative", "mixed"] = "mixed"
    claims: list[str] = Field(default_factory=list)
    retrieved_at: str = ""
    author: Optional[str] = None
    votes: Optional[int] = None
    authority: Optional[str] = None

    @field_validator("claims", mode="before")
    @classmethod
    def _c(cls, v):
        return [str(x) for x in _as_list(v)]


class Perspective(_M):
    stance: Literal["positive", "negative", "mixed"] = "mixed"
    claim: str
    kind: Literal["experience", "opinion", "fact_claim"] = "experience"
    source_ids: list[str] = Field(default_factory=list)

    @field_validator("source_ids", mode="before")
    @classmethod
    def _s(cls, v):
        return [str(x) for x in _as_list(v)]


class EvidencePack(_M):
    topic: str = ""
    items: list[EvidenceItem] = Field(default_factory=list)
    perspectives: list[Perspective] = Field(default_factory=list)
    key_risks: list[str] = Field(default_factory=list)
    key_opportunities: list[str] = Field(default_factory=list)
    contradictions: list[str] = Field(default_factory=list)
    gaps: list[str] = Field(default_factory=list)
    is_demo_data: bool = True
    note: str = ""

    @field_validator("key_risks", "key_opportunities", "contradictions", "gaps", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


# ---------- Architect ----------
class Milestone(_M):
    when: str = ""
    what: str = ""


class Scenario(_M):
    scenario_id: str
    title: str
    summary: str
    initial_decision: str = ""
    starting_conditions: list[str] = Field(default_factory=list)
    timeline: list[Milestone] = Field(default_factory=list)
    key_events: list[str] = Field(default_factory=list)
    challenges: list[str] = Field(default_factory=list)
    opportunities: list[str] = Field(default_factory=list)
    risks: list[str] = Field(default_factory=list)
    decision_points: list[str] = Field(default_factory=list)
    evidence_ids: list[str] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)

    @field_validator(
        "starting_conditions", "key_events", "challenges", "opportunities", "risks",
        "decision_points", "evidence_ids", "assumptions", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


class Evaluation(_M):
    verdict: Literal["pass", "fail"] = "pass"
    issues: list[str] = Field(default_factory=list)

    @field_validator("issues", mode="before")
    @classmethod
    def _i(cls, v):
        return [str(x) for x in _as_list(v)]


class ScenarioSet(_M):
    scenarios: list[Scenario]
    evaluation: Evaluation = Field(default_factory=Evaluation)


# ---------- Simulator ----------
class Choice(_M):
    id: str
    label: str
    description: str = ""


class SimEvent(_M):
    event_id: str
    stage: int
    title: str
    narrative: str
    provenance: Provenance = "hypothetical"
    evidence_ids: list[str] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    choices: list[Choice] = Field(default_factory=list)

    @field_validator("evidence_ids", "assumptions", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


class HistoryEntry(_M):
    stage: int
    event_id: str
    event_title: str
    choice_id: str
    choice_label: str
    consequence: str = ""


class SimState(_M):
    simulation_id: str
    scenario_id: str
    stage: int = 1
    max_stages: int = 4
    status: Literal["active", "finished"] = "active"
    world_state: list[str] = Field(default_factory=list)
    open_risks: list[str] = Field(default_factory=list)
    history: list[HistoryEntry] = Field(default_factory=list)

    @field_validator("world_state", "open_risks", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


class Consequence(_M):
    text: str
    causal_link: str = ""
    provenance: Provenance = "hypothetical"
    evidence_ids: list[str] = Field(default_factory=list)

    @field_validator("evidence_ids", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


class StateUpdate(_M):
    world_state: list[str] = Field(default_factory=list)
    open_risks: list[str] = Field(default_factory=list)

    @field_validator("world_state", "open_risks", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


class SimStep(_M):
    """What the Simulator returns for one turn."""
    consequence: Consequence
    state_update: StateUpdate = Field(default_factory=StateUpdate)
    next_event: Optional[SimEvent] = None
    ending_summary: str = ""


# ---------- Strategist ----------
class ComparisonRow(_M):
    dimension: str
    cells: dict[str, str] = Field(default_factory=dict)  # scenario_id -> text


class PlanStep(_M):
    horizon: Literal["7_days", "30_days", "90_days"]
    actions: list[str] = Field(default_factory=list)

    @field_validator("actions", mode="before")
    @classmethod
    def _a(cls, v):
        return [str(x) for x in _as_list(v)]


class Blueprint(_M):
    decision_summary: str
    paths_summary: list[str] = Field(default_factory=list)
    critical_risks: list[str] = Field(default_factory=list)
    key_assumptions: list[str] = Field(default_factory=list)
    information_gaps: list[str] = Field(default_factory=list)
    experiments: list[str] = Field(default_factory=list)
    action_plan: list[PlanStep] = Field(default_factory=list)
    checkpoint: str = ""
    irreversible_points: list[str] = Field(default_factory=list)
    disclaimer: str = ""

    @field_validator(
        "paths_summary", "critical_risks", "key_assumptions", "information_gaps",
        "experiments", "irreversible_points", mode="before")
    @classmethod
    def _l(cls, v):
        return [str(x) for x in _as_list(v)]


class BlueprintResult(_M):
    comparison: list[ComparisonRow] = Field(default_factory=list)
    blueprint: Blueprint
