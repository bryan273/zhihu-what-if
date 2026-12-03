/* WHAT IF? v3 shell. Alpine data + hash routing. All simulation logic is in engine.js (pure), art in scenes.js. */
const CASE_IDS = ["career", "startup", "masters"];
const STORE_KEY = "wi3";
const API = (window.WHATIF_API === "none" ? "" : window.WHATIF_API || "").replace(/\/$/, "");
const OFFLINE = window.WHATIF_API === "none";
const VER = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
const E = window.WhatIfEngine, S = window.WhatIfScenes;
// Stubs so templates never see null while Alpine tears down a route (x-if removal is not instant).
const NULL_CASE = { id: "", title: "", question: "", blurb: "", category: "", minutes: 0, cover: {}, profile: [], indicators: [], paths: [], events: {}, endings: [], evidence: [], queries: [], stress: [] };
const NULL_RUN = { id: "", caseId: "", pathId: "", profile: {}, stress: false, status: "none", vars: {}, startVars: {}, flags: [], history: [], branch: null, endingId: null, eventId: null, createdAt: 0, updatedAt: 0 };

function app() {
  return {
    lang: "en", cases: {}, ready: false, loadErr: false, route: { name: "home", id: null, run: null }, menu: false,
    store: { profiles: {}, runs: {}, lang: null }, api: { ok: false, zhihu: false, llm: false },
    // per-page state
    draft: { caseId: "career", question: "", profile: {}, more: false },
    stressOn: false, sheet: false, ask: { open: false, msgs: [], q: "", busy: false },
    kFilter: "", credits: [], feedback: [], feedbackLabel: "", fbTimer: null, source: null, live: { state: "idle", items: [], n: 0, at: null }, cmpPick: [], copied: false, toast: "",

    async init() {
      this.load();
      const nav = (navigator.language || "en").toLowerCase();
      this.lang = this.store.lang || (nav.startsWith("zh") ? "zh" : nav.startsWith("vi") ? "vi" : "en");
      document.documentElement.lang = this.lang === "zh" ? "zh-CN" : this.lang;
      window.addEventListener("hashchange", () => this.parse());
      // keyboard: A-D or 1-4 picks a choice in the simulation (ignored while typing)
      window.addEventListener("keydown", (e) => {
        if (this.route.name !== "sim" || this.ask.open || this.source || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
        const i = "abcd".indexOf(e.key.toLowerCase()) >= 0 ? "abcd".indexOf(e.key.toLowerCase()) : "1234".indexOf(e.key);
        const cs = this.choices(); if (i >= 0 && cs[i]) { e.preventDefault(); this.choose(cs[i].id); }
      });
      await this.loadCases();
      this.parse();
      this.probe();
    },
    // ---- i18n ----
    t(k, v) {
      let s = (window.WI_I18N[this.lang] || {})[k] ?? window.WI_I18N.en[k] ?? k;
      if (v) for (const x in v) s = s.replace("{" + x + "}", v[x]);
      return s;
    },
    setLang(l) { this.lang = l; this.store.lang = l; this.save(); document.documentElement.lang = l === "zh" ? "zh-CN" : l; this.loadCases(); },
    // ---- persistence ----
    load() { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); if (s && s.runs) this.store = Object.assign({ profiles: {}, runs: {}, lang: null }, s); } catch (e) { /* private mode */ } },
    save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(this.store)); } catch (e) { /* ignore */ } },
    resetDemo() { if (!confirm(this.t("reset_confirm"))) return; this.store = { profiles: {}, runs: {}, lang: this.lang }; this.save(); this.menu = false; location.hash = "#/"; },
    // ---- data ----
    async loadCases() {
      this.ready = false; this.loadErr = false;
      try {
        const out = {};
        await Promise.all(CASE_IDS.map(async (id) => {
          let r = await fetch(`static/data/${this.lang}/${id}.json${VER}`);
          if (!r.ok && this.lang !== "en") r = await fetch(`static/data/en/${id}.json${VER}`);
          if (!r.ok) throw new Error(id);
          out[id] = await r.json();
        }));
        this.cases = out;
        this.ready = true;
      } catch (e) { this.loadErr = true; }
    },
    async probe() {
      if (OFFLINE) return;
      try {
        const r = await fetch(API + "/api/health", { cache: "no-store" });
        if (r.ok) { const j = await r.json(); this.api = { ok: true, zhihu: !j.demo_data, llm: !!j.llm_configured }; }
      } catch (e) { this.api = { ok: false, zhihu: false, llm: false }; }
    },
    // ---- routing ----
    parse() {
      const h = (location.hash || "#/").replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
      const name = h[0] || "home";
      this.route = { name, id: h[1] || null, run: h[2] || null };
      this.menu = false; this.ask.open = false; this.source = null; this.sheet = false; this.feedback = [];
      if (name === "credits" && !this.credits.length) fetch("static/img/credits.json" + VER).then((r) => r.ok ? r.json() : []).then((j) => (this.credits = j)).catch(() => {});
      if (name === "decision") this.prepDraft(new URLSearchParams((location.hash.split("?")[1]) || "").get("case"));
      if (name === "knowledge" && this.hasCase) { this.kFilter = ""; this.fetchLive(); }
      if (name === "compare" && this.hasCase) this.cmpPick = this.runsOf(this.route.id).filter((r) => r.history.length).map((r) => r.id).slice(0, 4);
      if (name === "sim") this.ask.msgs = [];
      window.scrollTo(0, 0);
      this.$nextTick && this.$nextTick(() => { const m = document.getElementById("main"); if (m) m.focus({ preventScroll: true }); });
    },
    go(p) { location.hash = p; },
    get kase() { return this.cases[this.route.id] || NULL_CASE; },
    get hasCase() { return !!this.cases[this.route.id]; },
    get run() { return (this.route.run && this.store.runs[this.route.run]) || NULL_RUN; },
    get hasRun() { return !!(this.route.run && this.store.runs[this.route.run]); },
    runsOf(cid) { return Object.values(this.store.runs).filter((r) => r.caseId === cid).sort((a, b) => a.createdAt - b.createdAt); },
    allRuns() { return Object.values(this.store.runs).sort((a, b) => b.updatedAt - a.updatedAt); },
    latestActive() { return this.allRuns().find((r) => r.status === "active" && this.cases[r.caseId]); },
    // ---- text filling ({home},{dest}) ----
    prof(cid) { return this.store.profiles[cid] || {}; },
    f(s, cid) {
      if (!s) return "";
      const p = this.prof(cid || this.route.id);
      const clean = (v) => (v && !/^(Home Country|Destination Country)$/.test(v.trim()) ? v.trim() : "");
      const blank = { zh: ["本国", "目的国"], vi: ["quê nhà", "nước đến"], en: ["your home country", "the destination country"] }[this.lang];
      const fill = (v, d) => (m, at, str) => { const x = clean(v) || d; return at === 0 || /[.!?]\s$/.test(str.slice(0, at)) ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
      return s.replace(/\{home\}/g, fill(p.home, blank[0])).replace(/\{dest\}/g, fill(p.dest, blank[1]));
    },
    scene(sc) { return this.media(sc); },
    // A real photo when the scene names one (self-hosted, licensed, see #/credits), otherwise procedural art.
    media(sc, eager) {
      sc = sc || {};
      if (!sc.photo) return S.render(sc);
      const al = (window.WI_ALT || {})[sc.photo]; const altText = al ? al[{ en: 0, zh: 1, vi: 2 }[this.lang] || 0] : sc.caption;
      const alt = String(altText || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
      const b = "static/img/" + sc.photo;
      return `<img src="${b}.jpg" srcset="${b}-800.jpg 800w, ${b}.jpg 1600w" sizes="(max-width: 800px) 100vw, 1600px" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
    },
    stageScene() {
      if (this.run.status === "active") { const ev = this.ev(); return ev ? ev.scene : this.kase.cover; }
      const last = this.run.history[this.run.history.length - 1];
      const p = this.pathOf(this.run); return (p && p.scene) || (last && this.kase.events[last.eventId].scene) || this.kase.cover;
    },
    // ---- decision setup ----
    prepDraft(cid) {
      cid = CASE_IDS.includes(cid) ? cid : this.draft.caseId || "career";
      const k = this.cases[cid]; if (!k) return;
      const saved = this.store.profiles[cid] || {};
      const p = {};
      for (const f of k.profile) p[f.id] = saved[f.id] !== undefined ? saved[f.id] : (Array.isArray(f.default) ? f.default.slice() : f.default);
      this.draft = { caseId: cid, question: k.question, profile: p, more: false };
    },
    pickSample(cid) { this.go("#/decision/new?case=" + cid); },
    toggleMulti(f, v) {
      const a = this.draft.profile[f.id] = Array.isArray(this.draft.profile[f.id]) ? this.draft.profile[f.id] : [];
      const i = a.indexOf(v);
      if (i >= 0) a.splice(i, 1); else if (!f.max || a.length < f.max) a.push(v);
    },
    visibleFields() { const k = this.cases[this.draft.caseId]; if (!k) return []; return k.profile.filter((f) => this.draft.more || !f.optional); },
    hasOptional() { const k = this.cases[this.draft.caseId]; return !!k && k.profile.some((f) => f.optional); },
    isCustomQuestion() { const k = this.cases[this.draft.caseId]; return !!k && this.draft.question.trim() !== "" && this.draft.question.trim() !== k.question; },
    submitProfile() {
      const cid = this.draft.caseId;
      this.store.profiles[cid] = JSON.parse(JSON.stringify(this.draft.profile));
      this.save(); this.go("#/knowledge/" + cid);
    },
    // ---- knowledge ----
    groups() {
      const k = this.kase; if (!k) return [];
      const order = ["opportunity", "challenge", "risk", "contradiction", "experience", "open_question"];
      return order.map((t) => ({ type: t, items: k.evidence.filter((e) => e.insight_type === t) })).filter((g) => g.items.length);
    },
    evById(id) { const k = this.hasCase ? this.kase : this.cases[this.run.caseId]; return k ? k.evidence.find((e) => e.id === id) : null; },
    openSource(e) { this.source = e; },
    async fetchLive() {
      this.live = { state: "idle", items: [], n: 0, at: null };
      if (!this.api.ok || !this.api.zhihu) { this.live.state = "off"; return; }
      this.live.state = "loading";
      try {
        const seen = new Set(), items = [];
        for (const q of (this.kase.queries || []).slice(0, 3)) {
          const r = await fetch(API + "/api/zhihu/search?q=" + encodeURIComponent(q));
          if (!r.ok) throw new Error("http " + r.status);
          const j = await r.json();
          for (const it of j.items || []) if (!seen.has(it.url || it.id)) { seen.add(it.url || it.id); items.push(it); }
        }
        this.live = { state: "ok", items: items.slice(0, 12), n: items.length, at: new Date().toISOString() };
      } catch (e) { this.live.state = "err"; }
    },
    // ---- paths + runs ----
    startPath(pid) {
      const k = this.kase;
      const run = E.startRun(k, pid, this.prof(k.id), { stress: this.stressOn });
      this.store.runs[run.id] = run; this.save();
      this.go(`#/sim/${k.id}/${run.id}`);
    },
    pathOf(run) { const k = this.cases[run.caseId]; return k ? k.paths.find((p) => p.id === run.pathId) : null; },
    ev() { return this.run && this.kase && this.run.status === "active" ? E.currentEvent(this.kase, this.run) : null; },
    choices() { return this.run && this.kase && this.run.status === "active" ? E.visibleChoices(this.kase, this.run) : []; },
    choose(cid) {
      const next = E.choose(this.kase, this.run, cid);
      this.store.runs[next.id] = next; this.save();
      const h = next.history[next.history.length - 1]; const lbl = Object.fromEntries(this.kase.indicators.map((i) => [i.id, i.label]));
      this.feedback = Object.entries(h.deltas).filter(([, v]) => v).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([id, v]) => ({ id, v, label: lbl[id] }));
      this.feedbackLabel = h.label; clearTimeout(this.fbTimer); this.fbTimer = setTimeout(() => { this.feedback = []; }, 7000);
      this.ask.msgs = []; this.sheet = false;
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    },
    deltaOf(ind) { const h = this.run && this.run.history[this.run.history.length - 1]; return h && h.deltas[ind] ? h.deltas[ind] : 0; },
    ending() { return this.run && this.run.endingId ? this.kase.endings.find((e) => e.id === this.run.endingId) : null; },
    eventTitle(run, eid, vid) {
      const k = this.cases[run.caseId]; const ev = k.events[eid]; if (!ev) return eid;
      const v = vid && (ev.variants || []).find((x) => x.id === vid); return v && v.title ? v.title : ev.title;
    },
    replayFrom(i) {
      if (!confirm(this.t("replay_confirm"))) return;
      const b = E.branchFrom(this.kase, this.run, i);
      this.store.runs[b.id] = b; this.save(); this.go(`#/sim/${this.kase.id}/${b.id}`);
    },
    delRun(id) { delete this.store.runs[id]; this.save(); if (this.route.name === "sim" && this.route.run === id) this.go("#/"); },
    // ---- chain / drivers ----
    drivers() { return this.run ? E.drivers(this.kase, this.run, 3) : []; },
    // Sparklines share one y-range per indicator across the compared runs, so differences are visible and fair.
    sparkRange(ind) {
      let lo = 100, hi = 0;
      for (const r of this.cmpRuns()) for (const v of E.series(this.cases[r.caseId], r)[ind]) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
      lo = Math.max(0, lo - 6); hi = Math.min(100, hi + 6); if (hi - lo < 20) { const m = (hi + lo) / 2; lo = Math.max(0, m - 10); hi = Math.min(100, m + 10); }
      return [lo, hi];
    },
    runSeries(run, ind) {
      const k = this.cases[run.caseId]; const s = E.series(k, run)[ind]; const n = Math.max(s.length - 1, 1); const [lo, hi] = this.sparkRange(ind);
      return s.map((v, i) => `${(i / n * 100).toFixed(1)},${(30 - (v - lo) / (hi - lo) * 28).toFixed(1)}`).join(" ");
    },
    runLabel(r) { const i = this.runsOf(r.caseId).findIndex((x) => x.id === r.id) + 1; const p = this.pathOf(r); return "#" + i + " " + (p ? p.title : ""); },
    seriesEnd(run, ind) { const s = E.series(this.cases[run.caseId], run)[ind]; return s[s.length - 1]; },
    // ---- compare ----
    cmpRuns() { return this.cmpPick.map((id) => this.store.runs[id]).filter(Boolean); },
    toggleCmp(id) { const i = this.cmpPick.indexOf(id); if (i >= 0) this.cmpPick.splice(i, 1); else if (this.cmpPick.length < 4) this.cmpPick.push(id); },
    tagTitles(run, tags) {
      const k = this.cases[run.caseId]; const out = [];
      for (const h of run.history) { const ev = k.events[h.eventId]; if (ev && (ev.tags || []).some((t) => tags.includes(t)) && !out.includes(this.eventTitle(run, h.eventId, h.variantId))) out.push(this.eventTitle(run, h.eventId, h.variantId)); }
      return out;
    },
    diverge(a, b) {
      const k = this.cases[a.caseId]; const n = Math.min(a.history.length, b.history.length);
      if (a.pathId !== b.pathId) return { path: true, a: this.pathOf(a).title, b: this.pathOf(b).title };
      for (let i = 0; i < n; i++) if (a.history[i].choiceId !== b.history[i].choiceId) return { i, e: this.eventTitle(a, a.history[i].eventId, a.history[i].variantId), a: a.history[i].label, b: b.history[i].label };
      return null;
    },
    // ---- blueprint ----
    bpRun() { const runs = this.runsOf(this.route.id).filter((r) => r.history.length); return runs.filter((r) => r.status === "ended").pop() || runs.pop() || null; },
    bpOthers(main) { return this.runsOf(this.route.id).filter((r) => r.id !== main.id && r.history.length); },
    bpVerify(run) {
      const k = this.cases[run.caseId]; const ids = new Set(); const out = [];
      for (const h of run.history) for (const id of ((k.events[h.eventId] || {}).why || {}).evidence || []) ids.add(id);
      for (const id of ids) { const e = k.evidence.find((x) => x.id === id); if (e) out.push(e); }
      return out;
    },
    bpTradeoffs(run) {
      const k = this.cases[run.caseId]; const pr = this.prof(run.caseId); const pri = Array.isArray(pr.priorities) ? pr.priorities : [];
      const field = k.profile.find((f) => f.id === "priorities"); const label = (v) => ((field && field.options.find((o) => o[0] === v)) || [v, v])[1];
      const first = run.history[0], last = run.history[run.history.length - 1];
      const out = k.indicators.map((i) => ({ label: i.label, from: run.startVars[i.id], to: run.vars[i.id] }));
      return { priorities: pri.map(label), inds: out, first, last };
    },
    experiments(run) {
      const k = this.cases[run.caseId]; const L = this.lang;
      const t = {
        career: { en: [["7", "Write down the three facts you most need about the role (terms, timeline, support) and ask for each in writing."], ["30", "Talk to two people who made a similar move, and ask what surprised them about cost and language."], ["90", "Set a dated checkpoint: what evidence would make you commit, and what would make you stop?"]],
          zh: [["7", "写下你最需要确认的三件事（条款、时间线、支持），并要求对方书面回复。"], ["30", "找两位做过类似选择的人聊聊，问他们在成本和语言上最意外的是什么。"], ["90", "设一个有日期的检查点：什么证据会让你投入，什么会让你停下？"]],
          vi: [["7", "Viết ra ba điều bạn cần biết nhất về vị trí (điều khoản, thời gian, hỗ trợ) và yêu cầu trả lời bằng văn bản."], ["30", "Trò chuyện với hai người từng có lựa chọn tương tự, hỏi họ bất ngờ điều gì về chi phí và ngôn ngữ."], ["90", "Đặt một mốc kiểm tra có ngày: bằng chứng nào khiến bạn cam kết, bằng chứng nào khiến bạn dừng?"]] },
        startup: { en: [["7", "Book five customer conversations and ask about what they did last time they had this problem."], ["30", "Run the smallest paid test you can: a pre-order, a pilot, or a manual version of the service."], ["90", "Write the number that would make you stop and the number that would make you go full time, and a date to look."]],
          zh: [["7", "约五次客户访谈，问他们上一次遇到这个问题时做了什么。"], ["30", "做最小的付费测试：预订、试点，或服务的人工版本。"], ["90", "写下让你停下的数字和让你全职投入的数字，再定一个查看日期。"]],
          vi: [["7", "Đặt lịch năm cuộc trò chuyện với khách hàng, hỏi họ đã làm gì lần gần nhất gặp vấn đề này."], ["30", "Chạy thử nghiệm trả phí nhỏ nhất có thể: đặt trước, thí điểm hoặc bản thủ công của dịch vụ."], ["90", "Viết ra con số khiến bạn dừng và con số khiến bạn toàn thời gian, kèm ngày xem lại."]] },
        masters: { en: [["7", "Email two alumni and ask where graduates actually end up and what the total cost was."], ["30", "Build a one-page budget with your own numbers and a funding plan with a plan B."], ["90", "Compare two programmes on the same five criteria and decide what would change your mind."]],
          zh: [["7", "给两位校友发邮件，问毕业生实际去向和总花费。"], ["30", "用你自己的数字做一页预算和资金方案，并准备备选方案。"], ["90", "用同样的五项标准比较两个项目，并写下什么会让你改变主意。"]],
          vi: [["7", "Gửi email cho hai cựu sinh viên, hỏi sinh viên tốt nghiệp thực tế đi đâu và tổng chi phí là bao nhiêu."], ["30", "Lập ngân sách một trang bằng số của bạn và kế hoạch tài chính có phương án B."], ["90", "So sánh hai chương trình theo cùng năm tiêu chí và quyết định điều gì sẽ làm bạn đổi ý."]] },
      };
      return ((t[run.caseId] || t.career)[L] || (t[run.caseId] || t.career).en).map((x) => ({ d: x[0], text: x[1] }));
    },
    bpText() {
      const run = this.bpRun(); if (!run) return "";
      const k = this.cases[run.caseId]; const p = this.pathOf(run); const e = this.ending(run) || (run.endingId && k.endings.find((x) => x.id === run.endingId));
      const L = [];
      L.push("# " + this.t("bp_h") + ": " + this.f(k.title, run.caseId));
      L.push("\n## " + this.t("bp_explored")); L.push("- " + p.title);
      for (const h of run.history) L.push(`- ${this.eventTitle(run, h.eventId, h.variantId)}: ${this.f(h.label, run.caseId)}`);
      if (e) { L.push("\n" + e.title + ". " + e.summary); }
      L.push("\n## " + this.t("bp_verify")); for (const x of this.bpVerify(run)) L.push("- " + x.claim + " (" + this.t("prov_" + x.provenance) + ")");
      L.push("\n## " + this.t("bp_unanswered")); for (const u of (e && e.uncertain) || []) L.push("- " + u);
      L.push("\n## " + this.t("bp_next")); for (const x of this.experiments(run)) L.push(`- ${x.d}: ` + x.text);
      L.push("\n" + this.t("bp_disclaimer"));
      return L.join("\n");
    },
    async copyBp() { try { await navigator.clipboard.writeText(this.bpText()); this.copied = true; setTimeout(() => (this.copied = false), 1800); } catch (e) { window.prompt("", this.bpText()); } },
    // ---- Ask AI ----
    askOpen() { this.ask.open = true; this.$nextTick(() => { const i = document.getElementById("askq"); if (i) i.focus(); }); },
    quick(n) { const qs = [this.t("ask_q1"), this.t("ask_q2"), this.t("ask_q3"), this.t("ask_q4")]; this.askSend(qs[n], n); },
    localAnswer(kind, q) {
      const ev = this.ev() || (this.run && this.kase.events[this.run.history[this.run.history.length - 1].eventId]); if (!ev) return { text: this.t("ask_none"), cites: [] };
      const ids = ((ev.why || {}).evidence) || []; const last = this.run.history[this.run.history.length - 1];
      if (kind === 0) return { text: ((ev.why || {}).text || "") + (last ? " " + this.t("you_chose") + ": " + this.f(last.label) + "." : ""), cites: ids };
      if (kind === 1) { const k = this.kase; const lim = ids.map((i) => this.evById(i)).filter(Boolean).map((e) => e.limitations).filter(Boolean); const path = this.pathOf(this.run);
        return { text: [...(path ? path.assumptions : []).slice(0, 2), ...lim.slice(0, 2)].join(" "), cites: ids }; }
      if (kind === 2) return { text: ids.length ? ids.map((i) => (this.evById(i) || {}).claim).filter(Boolean).join(" ") : this.t("ask_none"), cites: ids };
      if (kind === 3) { const cs = this.choices(); return { text: cs.map((c) => `${this.f(c.label)}: ${c.tradeoff}`).join("  "), cites: ids }; }
      const lq = (q || "").toLowerCase();
      if (/why|因为|为什么|vì sao|tại sao/.test(lq)) return this.localAnswer(0);
      if (/miss|missing|verify|缺|核实|thiếu|kiểm chứng/.test(lq)) return this.localAnswer(1);
      if (/evidence|source|证据|来源|bằng chứng|nguồn/.test(lq)) return this.localAnswer(2);
      if (/other|another|change|if i|选|另一|khác|nếu/.test(lq)) return this.localAnswer(3);
      return { text: this.t("ask_none"), cites: [] };
    },
    async askSend(q, kind) {
      q = (q || this.ask.q || "").trim(); if (!q) return;
      this.ask.q = ""; this.ask.msgs.push({ role: "user", text: q });
      if (kind === undefined && this.api.ok && this.api.llm) {
        this.ask.busy = true;
        try {
          const ev = this.ev(); const h = this.run.history.map((x) => ({ event: x.eventId, choice: x.label }));
          const r = await fetch(API + "/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: this.lang, question: q, case_id: this.kase.id, event: ev && { id: ev.id, title: ev.title, narrative: this.f(ev.narrative), why: ev.why, choices: ev.choices.map((c) => ({ label: this.f(c.label), tradeoff: c.tradeoff })) }, evidence: ((ev && ev.why && ev.why.evidence) || []).map((i) => this.evById(i)).filter(Boolean), profile: this.prof(this.kase.id), history: h }) });
          if (r.ok) { const j = await r.json(); this.ask.msgs.push({ role: "ai", text: j.answer, cites: j.citations || [] }); this.ask.busy = false; return; }
        } catch (e) { /* fall through */ }
        this.ask.busy = false;
      }
      const a = this.localAnswer(kind === undefined ? 4 : kind, q); this.ask.msgs.push({ role: "ai", text: a.text, cites: a.cites });
    },
    // ---- misc ----
    bar(v) { return Math.max(0, Math.min(100, v)) + "%"; },
    fmtDate(ts) { try { return new Date(ts).toLocaleDateString(this.lang === "zh" ? "zh-CN" : this.lang === "vi" ? "vi-VN" : "en-GB", { day: "numeric", month: "short" }); } catch (e) { return ""; } },
    sign(n) { return (n > 0 ? "▲ +" : "▼ ") + n; },
    sceneOf(run) { const k = this.cases[run.caseId]; const ev = run.status === "active" ? E.currentEvent(k, run) : null; return (ev && ev.scene) || k.cover; },
  };
}
window.app = app;
