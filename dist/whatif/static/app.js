const STORE_KEY = "whatif_session_v1";
const MAX_SAVED = 400000;

function whatIf() {
  return {
    // ---- state (persisted) ----
    lang: "en", step: 1,
    question: "", category: "career",
    decision: null, answers: {},
    evidence: null, scenarios: null, evaluation: null,
    sims: {},            // scenario_id -> {state, event, consequence, next, ending}
    activeId: null,
    blueprint: null,
    // ---- ui only ----
    busy: "", error: null, canRetry: false, resumable: false, showHow: false, recorded: false,

    init() {
      try {
        const q = new URLSearchParams(location.search).get("lang");
        const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
        this.lang = (q && I18N[q]) ? q : (saved && saved.lang) || this.guessLang();
        this.resumable = !!(saved && saved.decision && saved.step > 1);
        this._saved = saved;
      } catch (e) { this.lang = this.guessLang(); }
      document.documentElement.lang = this.lang === "zh" ? "zh-CN" : this.lang;
      window.addEventListener("beforeunload", () => this.save());
    },
    guessLang() {
      const l = (navigator.language || "en").toLowerCase();
      return l.startsWith("zh") ? "zh" : l.startsWith("vi") ? "vi" : "en";
    },
    setLang(l) { this.lang = l; document.documentElement.lang = l === "zh" ? "zh-CN" : l; this.save(); },
    t(key, ...a) {
      const v = (I18N[this.lang] || I18N.en)[key] ?? I18N.en[key] ?? key;
      return typeof v === "function" ? v(...a) : v;
    },
    save() {
      try {
        const data = JSON.stringify({
          lang: this.lang, step: this.step, question: this.question, category: this.category,
          recorded: this.recorded, decision: this.decision, answers: this.answers, evidence: this.evidence, scenarios: this.scenarios,
          evaluation: this.evaluation, sims: this.sims, activeId: this.activeId, blueprint: this.blueprint });
        if (data.length < MAX_SAVED) localStorage.setItem(STORE_KEY, data);
      } catch (e) { /* storage may be blocked; the app works without it */ }
    },
    resume() {
      const s = this._saved; if (!s) return;
      ["step", "recorded", "question", "category", "decision", "answers", "evidence", "scenarios", "evaluation", "sims", "activeId", "blueprint"]
        .forEach(k => { if (s[k] !== undefined) this[k] = s[k]; });
      this.resumable = false; this.scrollTop();
    },
    async loadRecorded() {
      this.error = null;
      try {
        const r = await fetch(`${window.WHATIF_STATIC || "/static/"}recorded/${this.lang}.json`);
        if (!r.ok) throw new Error("missing");
        const s = await r.json();
        ["question", "category", "decision", "answers", "evidence", "scenarios", "evaluation", "sims", "activeId", "blueprint"]
          .forEach(k => { if (s[k] !== undefined) this[k] = s[k]; });
        this.recorded = true; this.resumable = false; this.step = 4; this.scrollTop();
      } catch (e) { this.error = this.t("err"); }
    },
    discard() { try { localStorage.removeItem(STORE_KEY); } catch (e) {} this.resumable = false; },
    reset() {
      this.step = 1; this.question = ""; this.decision = null; this.answers = {}; this.evidence = null;
      this.scenarios = null; this.evaluation = null; this.sims = {}; this.activeId = null; this.blueprint = null;
      this.error = null; this.recorded = false; this.discard(); this.scrollTop();
    },
    scrollTop() { window.scrollTo({ top: 0, behavior: "smooth" }); },
    go(n) { if (n <= this.maxStep()) { this.step = n; this.save(); this.scrollTop(); } },
    maxStep() {
      if (this.blueprint) return 6;
      if (Object.keys(this.sims).length) return 5;
      if (this.scenarios) return 4;
      if (this.evidence) return 3;
      if (this.decision) return 2;
      return 1;
    },

    // ---- API ----
    async api(path, body) {
      let r;
      try {
        r = await fetch((window.WHATIF_API || "") + path, { method: "POST", headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ ...body, lang: this.lang }) });
      } catch (e) { throw { code: "network" }; }
      let j = null; try { j = await r.json(); } catch (e) {}
      if (!r.ok) throw { code: (j && j.error && j.error.code) || "llm_unavailable", message: j && j.error && j.error.message };
      return j;
    },
    async run(label, fn) {
      // NOTE: never keep a function in reactive state: Alpine calls function values it evaluates.
      this.error = null; this.busy = label; this.canRetry = false; this._retry = [label, fn];
      try { await fn(); this._retry = null; }
      catch (e) { this.error = (I18N[this.lang].err_codes[e.code]) || e.message || this.t("err"); this.canRetry = !!this._retry; }
      finally { this.busy = ""; this.save(); }
    },
    retry() { const r = this._retry; if (r) { this.canRetry = false; this.run(r[0], r[1]); } },

    // ---- step 1 -> 2 ----
    useExample(i) { this.question = this.t("examples")[i]; this.category = ["career", "business", "education"][i] || "other"; },
    analyze() {
      if (!this.question.trim()) { this.error = this.t("need_answer"); return; }
      return this.run("analyzing", async () => {
        const j = await this.api("/api/analyze", { question: this.question.trim(), category: this.category });
        this.recorded = false;
        this.decision = j.decision; this.answers = {}; this.evidence = null; this.scenarios = null;
        this.sims = {}; this.activeId = null; this.blueprint = null;
        this.step = 2; this.scrollTop();
      });
    },
    // ---- step 2 -> 3 ----
    toEvidence() {
      this.step = 3; this.scrollTop();
      if (this.evidence) return;
      return this.run("researching", async () => {
        const j = await this.api("/api/research", { decision: this.decision, answers: this.answers });
        this.evidence = j.evidence;
      });
    },
    // ---- step 3 -> 4 ----
    toPaths() {
      if (this.scenarios) { this.go(4); return; }
      return this.run("building_paths", async () => {
        const j = await this.api("/api/scenarios", { decision: this.decision, answers: this.answers, evidence: this.evidence });
        this.scenarios = j.scenarios; this.evaluation = j.evaluation;
        this.step = 4; this.scrollTop();
      });
    },
    // ---- step 5 ----
    scenario(id) { return (this.scenarios || []).find(s => s.scenario_id === id); },
    get sim() { return this.activeId ? this.sims[this.activeId] : null; },
    get activeScenario() { return this.activeId ? this.scenario(this.activeId) : null; },
    ctx() { return { decision: this.decision, answers: this.answers, evidence: this.evidence }; },
    simStatus(id) { const s = this.sims[id]; return !s ? "" : s.state.status === "finished" && !s.consequence ? "finished" : "explored"; },
    explore(id) {
      this.activeId = id;
      if (this.sims[id]) { this.step = 5; this.save(); this.scrollTop(); return; }
      return this.run("starting", async () => {
        const j = await this.api("/api/sim/start", { ...this.ctx(), scenario: this.scenario(id) });
        this.sims[id] = { state: j.state, event: j.event, consequence: null, next: null, ending: "" };
        this.step = 5; this.scrollTop();
      });
    },
    restartPath(id) { delete this.sims[id]; this.blueprint = null; return this.explore(id); },
    choose(choice) {
      const s = this.sim; if (!s || this.busy || s.consequence) return;
      const id = this.activeId;
      return this.run("thinking", async () => {
        const j = await this.api("/api/sim/choice", { ...this.ctx(), scenario: this.scenario(id),
          state: s.state, event: s.event, choice_id: choice.id });
        s.picked = choice.id;
        s.state = j.state; s.consequence = j.step.consequence; s.next = j.step.next_event; s.ending = j.step.ending_summary;
        this.blueprint = null;
      });
    },
    continueSim() {
      const s = this.sim; if (!s || !s.consequence) return;
      s.consequence = null; s.picked = null;
      if (s.next) { s.event = s.next; s.next = null; }
      this.save(); this.scrollTop();
    },
    get finishedSim() { const s = this.sim; return !!(s && s.state.status === "finished" && !s.consequence); },
    anyExplored() { return Object.keys(this.sims).length > 0; },
    evidenceFor(ids) {
      const items = (this.evidence && this.evidence.items) || [];
      return (ids || []).map(i => items.find(x => x.source_id === i)).filter(Boolean);
    },
    // ---- step 6 ----
    toBlueprint() {
      if (this.blueprint) { this.go(6); return; }
      return this.run("building_bp", async () => {
        const j = await this.api("/api/blueprint", { ...this.ctx(), scenarios: this.scenarios,
          simulations: Object.values(this.sims).map(x => x.state) });
        this.blueprint = j; this.step = 6; this.scrollTop();
      });
    },
    cellsFor(row) { return (this.scenarios || []).map(s => row.cells[s.scenario_id] || "-"); },
    exportMd() {
      const b = this.blueprint.blueprint, T = k => this.t(k), L = a => (a || []).map(x => `- ${x}`).join("\n");
      const plan = (b.action_plan || []).map(p => `### ${T({ "7_days": "d7", "30_days": "d30", "90_days": "d90" }[p.horizon])}\n${L(p.actions)}`).join("\n\n");
      const cmp = (this.blueprint.comparison || []).map(r => `| ${r.dimension} | ${this.cellsFor(r).join(" | ")} |`);
      const head = `| | ${(this.scenarios || []).map(s => s.title).join(" | ")} |\n|---|${(this.scenarios || []).map(() => "---").join("|")}|`;
      const md = [`# ${T("bp_title")}`, `> ${this.decision.decision_statement}`, `## ${T("summary")}`, b.decision_summary,
        `## ${T("paths")}`, L(b.paths_summary), `## ${T("compare")}`, head, cmp.join("\n"),
        `## ${T("crit")}`, L(b.critical_risks), `## ${T("keyass")}`, L(b.key_assumptions),
        `## ${T("infogaps")}`, L(b.information_gaps), `## ${T("exps")}`, L(b.experiments),
        `## ${T("plan")}`, plan, `## ${T("checkpoint")}`, b.checkpoint, `## ${T("irrev")}`, L(b.irreversible_points),
        `---\n${b.disclaimer || T("disclaimer")}`].join("\n\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
      a.download = "decision-blueprint.md"; a.click(); URL.revokeObjectURL(a.href);
    },
    kindLabel(k) { return this.t("kind_" + k); },
    stanceClass(s) { return s === "positive" ? "pos" : s === "negative" ? "neg" : "mix"; },
  };
}
window.whatIf = whatIf;
