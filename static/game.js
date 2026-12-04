/* WHAT IF? v5 Application Shell (Alpine.js + Hash Routes).
 * Engine: static/engine.js (seeded probabilistic v2). Art: static/art.js (non-human 2.5D isometric).
 * Viz: static/viz.js (generative trajectory cones). AI: whatif-ai Edge Function (live Zhihu + single-language custom runs). */
const CASE_IDS = ["career", "startup", "masters"];
const STORE = "wi5";
const AI_URL = (window.WHATIF_AI || "https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/whatif-ai").replace(/\/$/, "");
const REGION = "forceFunctionRegion=ap-southeast-1";
const E = window.WhatIfEngine, ART = window.WhatIfArt, VIZ = window.WhatIfViz, STORY = window.WI_STORY || {};
const NULL_CASE = { id: "", title: "", question: "", blurb: "", category: "", minutes: 0, profile: [], indicators: [], paths: [], events: {}, endings: [], evidence: [], queries: [], stress: [] };
const NULL_RUN = { id: "", caseId: "", pathId: "", mode: "standard", seed: 0, worldSeed: 0, worldContext: null, statusMap: {}, profile: {}, stress: false, status: "none", vars: {}, startVars: {}, flags: [], history: [], branch: null, endingId: null, eventId: null, createdAt: 0, updatedAt: 0 };
const COUNTRIES = {
  en: ["China", "Indonesia", "Vietnam", "Singapore", "Malaysia", "Japan", "Germany", "Australia", "Canada", "UK"],
  zh: ["中国", "印度尼西亚", "越南", "新加坡", "马来西亚", "日本", "德国", "澳大利亚", "加拿大", "英国"],
  vi: ["Trung Quốc", "Indonesia", "Việt Nam", "Singapore", "Malaysia", "Nhật Bản", "Đức", "Úc", "Canada", "Anh"],
};

async function zhCall(path, body) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 60000);
  try {
    const r = await fetch(`${AI_URL}/${path}${path.includes("?") ? "&" : "?"}${REGION}`, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal } : { signal: ctrl.signal });
    if (!r.ok) { const e = new Error("http " + r.status); e.limit = r.status === 429; throw e; }
    return await r.json();
  } finally { clearTimeout(t); }
}

async function aiCall(kind, body, timeout) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), timeout || 60000);
  try {
    const r = await fetch(`${AI_URL}/${kind}?${REGION}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.data) throw new Error(j.error || "http " + r.status);
    return j.data;
  } finally { clearTimeout(t); }
}

function app() {
  return {
    lang: "en", cases: {}, ready: false, loadErr: false, route: { name: "home", id: null, run: null }, menu: false,
    store: { profiles: {}, runs: {}, custom: {}, lang: null, quests: {} },
    ai: { ok: false, zhihu: false, checked: false }, srcs: {}, hots: {}, zd: { key: "", state: "idle", text: "" },
    setup: { step: 0, draft: {} }, stress: false, starting: null, roadErr: null, pend: {},
    beat: null, waitNext: false, hoverChoice: null, more: false, worldOpen: false,
    ask: { open: false, msgs: [], q: "", busy: false },
    own: { q: "", lang: "en", busy: false, step: 0, err: "", caseId: null, stop: null },
    cmpPick: [], copied: false,

    async init() {
      this.load();
      const nav = (navigator.language || "en").toLowerCase();
      this.lang = this.store.lang || (nav.startsWith("zh") ? "zh" : nav.startsWith("vi") ? "vi" : "en");
      this.own.lang = this.lang;
      document.documentElement.lang = this.lang === "zh" ? "zh-CN" : this.lang;
      window.addEventListener("hashchange", () => this.parse());
      window.addEventListener("keydown", (e) => this.key(e));
      this.recover();
      await this.loadCases();
      this.parse();
      this.health();
    },
    t(k, v) {
      let s = (window.WI4[this.lang] || {})[k] ?? window.WI4.en[k] ?? k;
      if (v) for (const x in v) s = s.replace("{" + x + "}", v[x]);
      return s;
    },
    langBadge(l) { return { en: "EN", zh: "中文", vi: "VI" }[l] || "EN"; },
    setLang(l) {
      this.lang = l; this.store.lang = l; this.save();
      if (!this.own.busy && !this.own.q.trim()) this.own.lang = l;
      document.documentElement.lang = l === "zh" ? "zh-CN" : l;
      this.loadCases().then(() => this.parse());
    },
    load() {
      try {
        const s = JSON.parse(localStorage.getItem(STORE) || "null");
        if (s && s.runs) this.store = Object.assign(this.store, s);
      } catch (e) { /* private mode */ }
    },
    save() {
      try { localStorage.setItem(STORE, JSON.stringify(this.store)); } catch (e) { /* blocked */ }
    },
    recover() {
      const all = Object.assign({}, this.store.custom);
      for (const [id, k] of Object.entries(all)) {
        if (!k.streaming) continue;
        if (k.paths.length) k.streaming = false;
        else delete all[id];
      }
      this.store.custom = all; this.save();
    },
    async loadCases() {
      this.ready = false; this.loadErr = false;
      try {
        const out = {}; const v = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
        await Promise.all(CASE_IDS.map(async (id) => {
          let r = await fetch(`static/data/${this.lang}/${id}.json${v}`);
          if (!r.ok && this.lang !== "en") r = await fetch(`static/data/en/${id}.json${v}`);
          if (!r.ok) throw new Error(id);
          out[id] = await r.json();
        }));
        this.cases = out; this.ready = true;
      } catch (e) { this.loadErr = true; }
    },
    async health() {
      try {
        const r = await fetch(AI_URL + "/health?" + REGION, { cache: "no-store" });
        const j = await r.json();
        this.ai = { ok: !!j.llm, zhihu: !!j.zhihu, checked: true };
      } catch (e) {
        this.ai = { ok: false, zhihu: false, checked: true };
      }
      this.zhihuFor(this.route.name);
    },

    // ---------- Routing ----------
    parse() {
      const parts = (location.hash || "#/").replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
      const name = parts[0] || "home";
      this.route = { name, id: parts[1] || null, run: parts[2] || null };
      this.menu = false; this.ask.open = false; this.beat = null; this.waitNext = false;
      this.hoverChoice = null; this.more = false; this.worldOpen = false;
      if (name === "setup" && this.hasCase) this.startSetup();
      if (name === "own" && !this.own.q.trim() && !this.own.busy) this.own.lang = this.lang;
      this.zhihuFor(name);
      if (name === "compare" && this.hasCase) {
        this.cmpPick = this.runsOf(this.route.id).filter((r) => r.history.length).slice(-3).map((r) => r.id);
      }
      if (name === "play" && this.hasRun) {
        this.ask.msgs = [];
        this.prefetchCustom();
      }
      window.scrollTo(0, 0);
      this.$nextTick && this.$nextTick(() => { const m = document.getElementById("main"); if (m) m.focus({ preventScroll: true }); });
    },
    go(p) { location.hash = p; },
    caseById(id) { return this.cases[id] || (this.store.custom || {})[id] || null; },
    get kase() { return this.caseById(this.route.id) || NULL_CASE; },
    get hasCase() { return !!this.caseById(this.route.id); },
    get run() { return (this.route.run && this.store.runs[this.route.run]) || NULL_RUN; },
    get hasRun() { return !!(this.route.run && this.store.runs[this.route.run]) && this.hasCase; },
    runsOf(cid) { return Object.values(this.store.runs).filter((r) => r.caseId === cid).sort((a, b) => a.createdAt - b.createdAt); },
    allRuns() { return Object.values(this.store.runs).filter((r) => this.caseById(r.caseId)).sort((a, b) => b.updatedAt - a.updatedAt); },
    latestActive() { return this.allRuns().find((r) => r.status === "active"); },

    // ---------- Scenes & Generative Visualizations ----------
    heroViz() { return VIZ ? VIZ.heroCanvas() : ""; },
    trajectorySvg() { return VIZ && this.hasRun ? VIZ.trajectoryMap(this.kase, this.run, this.runsOf(this.kase.id)) : ""; },
    cmpSpark(indId) {
      if (!VIZ) return "";
      const rs = this.cmpRuns();
      const colors = ["#1E5EFF", "#0E8A64", "#D4822A"];
      return VIZ.sparkline(rs.map((r) => E.series(this.kase, r)[indId] || []), colors);
    },
    prof(cid) { return this.store.profiles[cid] || {}; },
    f(s, cid) {
      if (!s) return "";
      const p = this.prof(cid || this.route.id);
      const L = this.caseById(cid || this.route.id)?.lang || this.lang;
      const blank = { zh: ["本国", "目的国"], vi: ["quê nhà", "nước đến"], en: ["your home country", "the destination country"] }[L] || ["your home country", "the destination country"];
      const clean = (v) => (v && v.trim()) || "";
      const fill = (v, d) => (m, at, str) => { const x = clean(v) || d; return at === 0 || /[.!?]\s$/.test(str.slice(0, at)) ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
      return s.replace(/\{home\}/g, fill(p.home, blank[0])).replace(/\{dest\}/g, fill(p.dest, blank[1]));
    },
    sceneFor(k, which, key, extra) {
      if (!k) return ART.scene("viaduct", null, {});
      const st = STORY[k.id] || {};
      let spec = null;
      if (which === "cover") spec = st.cover || k.anim;
      else if (which === "path") { const p = k.paths.find((x) => x.id === key); spec = (p && p.anim) || (st.paths || {})[key]; }
      else if (which === "event") { const ev = k.events[key]; spec = (ev && ev.anim) || (st.events || {})[key]; }
      else if (which === "ending") { const en = k.endings.find((x) => x.id === key); spec = (en && en.anim) || (st.endings || {})[key]; }
      spec = Array.isArray(spec) ? spec : [spec || "viaduct", {}];
      return ART.scene(spec[0], null, Object.assign({}, spec[1] || {}, extra || {}), "");
    },
    stage() {
      const k = this.kase, r = this.run;
      const extra = {};
      if (this.beat && this.beat.outcomeBand) {
        extra.react = this.beat.outcomeBand;
      } else if (this.hoverChoice) {
        const ds = Object.values(this.hoverChoice.deltas || {}).filter(Boolean);
        const pos = ds.filter((v) => v > 0).length;
        const neg = ds.filter((v) => v < 0).length;
        extra.react = pos && !neg ? "up" : neg && !pos ? "down" : ds.length ? "mix" : "";
      }
      if (r.status === "active") return this.sceneFor(k, "event", r.eventId, extra);
      if (!r.endingId) return this.sceneFor(k, "cover", null, extra);
      return this.sceneFor(k, "ending", r.endingId, extra);
    },
    hoverPreview(indId) {
      if (this.beat || !this.hoverChoice) return 0;
      return Number((this.hoverChoice.deltas || {})[indId] || 0);
    },
    shortNarrative(text) {
      if (!text) return "";
      const s = String(text).trim();
      const parts = s.match(/[^.!?。！？]+[.!?。！？]+/g);
      if (parts && parts.length > 2) return parts.slice(0, 2).join(" ").trim();
      if (parts && parts.length === 2 && s.length > 170) return parts[0].trim();
      if (s.length > 170) return s.slice(0, 168).trim() + "...";
      return s;
    },
    hasLongNarrative(text) {
      if (!text) return false;
      return this.shortNarrative(text).length + 12 < String(text).trim().length;
    },
    stageCaption() {
      const ev = this.ev();
      return ev && ev.scene && ev.scene.caption ? this.f(ev.scene.caption) : "";
    },
    icon(ind, size) { const kind = ART.kindOf(ind); return `<span class="si" style="color:${ART.COLOR[kind] || "#2563EB"}">${ART.icon(kind, size)}</span>`; },
    wiIcon() { return ART.wiIcon(); },

    // ---------- Setup (Snappy 1-Question-Per-Screen Flow) ----------
    startSetup() {
      const k = this.kase; const saved = this.prof(k.id);
      const d = {};
      for (const f of k.profile || []) d[f.id] = saved[f.id] !== undefined ? saved[f.id] : (Array.isArray(f.default) ? f.default.slice() : f.default);
      this.setup = { step: 0, draft: d };
    },
    setupFields() { return this.kase.profile || []; },
    curField() { return this.setupFields()[this.setup.step] || null; },
    setupPct() {
      const n = Math.max(1, this.setupFields().length);
      return Math.round(((this.setup.step + 1) / n) * 100) + "%";
    },
    setOpt(fl, v) {
      this.setup.draft[fl.id] = v;
      if (fl.type === "select") {
        setTimeout(() => { if (this.route.name === "setup" && this.curField()?.id === fl.id) this.setupNext(); }, 180);
      }
    },
    setupNext() {
      if (this.setup.step + 1 < this.setupFields().length) this.setup.step += 1;
      else this.finishSetup();
    },
    setupBack() {
      if (this.setup.step > 0) this.setup.step -= 1;
      else this.go("#/");
    },
    toggleMulti(f, v) {
      const a = Array.isArray(this.setup.draft[f.id]) ? this.setup.draft[f.id] : (this.setup.draft[f.id] = []);
      const i = a.indexOf(v);
      if (i >= 0) a.splice(i, 1);
      else if (!f.max || a.length < f.max) a.push(v);
    },
    countries() { return COUNTRIES[this.lang] || COUNTRIES.en; },
    finishSetup() {
      this.store.profiles[this.kase.id] = JSON.parse(JSON.stringify(this.setup.draft));
      this.save();
      this.go("#/voices/" + this.kase.id);
    },
    beginCase(id) { const k = this.caseById(id); if (!k) return; if (k.custom) this.go("#/voices/" + id); else this.go("#/setup/" + id); },

    // ---------- Zhihu APIs ----------
    voiceTypeColor(t) { return { opportunity: "#1E5EFF", challenge: "#D4822A", risk: "#C73A40", contradiction: "#6366F1", experience: "#0E8A64", open_question: "#64748B" }[t] || "#64748B"; },
    zhihuFor(name) {
      if (!this.ai.zhihu) return;
      if (name === "home") this.loadHot();
      if (["voices", "roads", "play"].includes(name) && this.hasCase) this.loadSources(this.route.id);
    },
    srcKey(cid) {
      const k = this.caseById(cid);
      return cid + "|" + (k && k.custom ? k.lang : this.lang);
    },
    src() {
      const k = this.kase;
      if (k.custom && k.zh) return { state: "ok", items: k.zh.items, at: k.zh.at };
      return this.srcs[this.srcKey(k.id)] || { state: this.ai.checked && !this.ai.zhihu ? "off" : "loading", items: [] };
    },
    putSrc(key, v) { this.srcs = Object.assign({}, this.srcs, { [key]: v }); },
    async loadSources(cid, retry) {
      const k = this.caseById(cid); if (!k || !this.ai.zhihu || (k.custom && k.zh)) return;
      const key = this.srcKey(cid), cur = this.srcs[key];
      if (cur && (cur.state === "loading" || cur.state === "ok" || !retry)) return;
      this.putSrc(key, { state: "loading", items: [] });
      try {
        const d = await zhCall("sources", { lang: k.custom ? k.lang : this.lang, question: k.question || k.title, queries: k.custom ? [] : (k.queries || []).slice(0, 2) });
        const items = (d.items || []).filter((x) => /^https:\/\//.test(x.url)).slice(0, 6);
        this.putSrc(key, { state: items.length ? "ok" : "empty", items, at: d.at });
        if (k.custom && items.length) this.putCase(cid, (c) => { c.zh = { items, at: d.at }; });
      } catch (e) { this.putSrc(key, { state: e.limit ? "limit" : "err", items: [] }); }
    },
    srcNotes(k) {
      const s = k.custom && k.zh ? k.zh.items : (this.srcs[this.srcKey(k.id)] || {}).items || [];
      return (s.length ? s : this.cardPosts(k)).filter((x) => x.claim).slice(0, 4).map((x) => x.claim).join(" | ").slice(0, 800);
    },
    cardPosts(k) { return (k.evidence || []).filter((e) => e.source_url).map((e) => ({ url: e.source_url, title: e.source_title, claim: e.claim, author: e.author_name })); },
    showAngles() { return !this.kase.custom || ["off", "empty", "err", "limit"].includes(this.src().state); },
    postNow() {
      let s = this.src().items.filter((x) => x.claim);
      if (!s.length) s = this.cardPosts(this.kase);
      return s.length ? s[this.run.history.length % s.length] : null;
    },
    async loadHot() {
      const L = this.lang; if (this.hots[L]) return;
      this.hots = Object.assign({}, this.hots, { [L]: { items: [] } });
      try {
        const d = await zhCall("hot?lang=" + L);
        this.hots = Object.assign({}, this.hots, { [L]: { items: (d.items || []).filter((x) => /^https:\/\//.test(x.url)) } });
      } catch (e) { delete this.hots[L]; }
    },
    hotItems() { return (this.hots[this.lang] || {}).items || []; },
    pickHot(h) { this.own = { q: h.ask, lang: this.lang, busy: false, step: 0, err: "", caseId: null, stop: null }; this.go("#/own"); },
    zdNow() {
      const L = this.kase.custom ? this.kase.lang : this.lang;
      return this.zd.key === this.run.id + "|" + L ? this.zd : { key: "", state: "idle", text: "" };
    },
    async askZhida() {
      const k = this.kase, L = k.custom ? k.lang : this.lang, key = this.run.id + "|" + L;
      if (this.zd.key === key && this.zd.state === "loading") return;
      this.zd = { key, state: "loading", text: "" };
      try {
        const d = await zhCall("zhida", { lang: L, question: k.question || k.title, road: (this.pathOf(this.run) || {}).title || "" });
        if (this.zd.key === key) this.zd = { key, state: "ok", text: String(d.answer || "").replace(/\*\*/g, "").trim() };
      } catch (e) { if (this.zd.key === key) this.zd = { key, state: e.limit ? "limit" : "err", text: "" }; }
    },

    // ---------- Roads & Play ----------
    async startRoad(pid) {
      let k = this.kase; const p = k.paths.find((x) => x.id === pid); if (!p || this.starting) return;
      if (k.custom && !k.events[p.start_event]) {
        this.starting = pid; this.roadErr = null;
        try { await this.genMoment(k.id, p.start_event); } catch (e) { /* retry */ }
        this.starting = null; k = this.caseById(k.id);
        if (!k.events[p.start_event]) { this.roadErr = pid; return; }
      }
      const mode = this.stress ? "stress_test" : "standard";
      const run = E.startRun(k, pid, this.prof(k.id), { mode, stress: this.stress });
      this.store.runs[run.id] = run; this.save();
      this.go(`#/play/${k.id}/${run.id}`);
    },
    ev() { return this.hasRun && this.run.status === "active" ? E.currentEvent(this.kase, this.run) : null; },
    choices() { return this.ev() ? E.visibleChoices(this.kase, this.run) : []; },
    prefetchCustom() {
      const ev = this.ev();
      if (ev && this.kase.custom) for (const c of ev.choices || []) if (c.next !== "@end") this.genMoment(this.kase.id, c.next).catch(() => {});
    },
    dots(c) {
      const k = this.kase;
      return Object.entries(c.deltas || {}).filter(([, v]) => v).map(([id, v]) => ({ ind: k.indicators.find((i) => i.id === id), big: Math.abs(v) >= 8 })).filter((x) => x.ind);
    },
    statusEntries() {
      const sm = this.run.statusMap || {};
      return Object.entries(sm).filter(([, v]) => v && v !== "none" && v !== "unassessed").map(([k, v]) => {
        const key = "sv_" + String(v);
        const tr = this.t(key);
        return { k, label: this.t("st_" + k), v: tr !== key ? tr : String(v).replace(/_/g, " ") };
      });
    },
    async choose(cid) {
      if (this.beat || this.waitNext) return;
      this.hoverChoice = null; this.more = false; this.worldOpen = false;
      const k = this.kase, run = this.run, ev = this.ev(); if (!ev) return;
      const c = this.choices().find((x) => x.id === cid); if (!c) return;
      const defer = k.custom && c.next !== "@end";
      if (defer) this.genMoment(k.id, c.next).catch(() => {});
      let deltas, h = null;
      if (defer) {
        deltas = Object.entries(c.deltas || {}).filter(([, v]) => v).map(([id, v]) => ({ ind: k.indicators.find((i) => i.id === id), v })).filter((x) => x.ind).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
      } else {
        const next = E.choose(this.caseById(k.id), run, cid);
        this.store.runs[next.id] = next; this.save();
        h = next.history[next.history.length - 1];
        deltas = Object.entries(h.deltas).filter(([, v]) => v).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([id, v]) => ({ ind: k.indicators.find((i) => i.id === id), v })).filter((x) => x.ind);
      }
      const why = ((ev.why || {}).text || "");
      this.beat = {
        cid: defer ? cid : null,
        wait: false,
        label: this.f(c.label),
        tradeoff: this.f(c.tradeoff),
        outcomeTitle: h ? h.outcomeTitle : null,
        outcomeText: h ? h.outcomeText : "",
        outcomeBand: h ? h.outcomeBand : null,
        snapshot: h ? h.probabilitySnapshot : null,
        deltas,
        wi: "",
        wiAi: false,
        wiBusy: this.ai.ok && k.custom,
        fallback: why,
      };
      if (this.ai.ok && k.custom) {
        const myBeat = this.beat;
        aiCall("react", { lang: k.lang || this.lang, case: k.title, event: this.f(ev.title), text: this.f(ev.narrative), choice: this.f(c.label), tradeoff: this.f(c.tradeoff), effects: deltas.map((d) => `${d.ind.label} ${d.v > 0 ? "+" : ""}${d.v}`).join(", "), profile: this.profileText(k) }, 15000)
          .then((d) => { if (this.beat === myBeat) { myBeat.wi = String(d.text || "").slice(0, 300); myBeat.wiAi = !!myBeat.wi; myBeat.wiBusy = false; } })
          .catch(() => { if (this.beat === myBeat) myBeat.wiBusy = false; });
      }
    },
    async nextMoment() {
      const b = this.beat; if (!b || b.wait) return;
      if (b.cid) {
        const k = this.kase, c = this.choices().find((x) => x.id === b.cid);
        if (c && !this.caseById(k.id).events[c.next]) {
          b.wait = true; b.failed = false;
          try { await this.genMoment(k.id, c.next); } catch (e) { /* handled */ }
          b.wait = false;
          if (!this.caseById(k.id).events[c.next]) { b.failed = true; return; }
        }
        if (this.beat !== b) return;
        const next = E.choose(this.caseById(k.id), this.run, b.cid);
        this.store.runs[next.id] = next; this.save();
      }
      this.beat = null;
      this.hoverChoice = null; this.more = false;
      this.prefetchCustom();
    },
    replay(mode) {
      if (!this.hasRun) return;
      const r = E.replayRun(this.kase, this.run, mode);
      this.store.runs[r.id] = r; this.save();
      this.go(`#/play/${this.kase.id}/${r.id}`);
    },
    key(e) {
      if (this.route.name !== "play" || this.ask.open || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
      if (this.beat && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.nextMoment(); return; }
      const i = "1234".indexOf(e.key);
      const cs = this.choices();
      if (!this.beat && i >= 0 && cs[i]) { e.preventDefault(); this.choose(cs[i].id); }
    },
    profileText(k) {
      const p = this.prof(k.id), out = [];
      for (const f of k.profile || []) {
        const v = p[f.id]; if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
        const lab = (x) => ((f.options || []).find((o) => o[0] === x) || [x, x])[1];
        out.push(`${f.label}: ${Array.isArray(v) ? v.map(lab).join(", ") : f.options ? lab(v) : v}`);
      }
      return out.join("; ").slice(0, 280);
    },
    journey() {
      const r = this.run, k = this.kase; if (!this.hasRun) return [];
      const done = r.history.map((h, i) => ({ i, title: this.eventTitle(r, h.eventId, h.variantId), label: this.f(h.label), state: "done", stress: !!h.shock || !!h.stress }));
      if (r.status === "active") {
        const ev = this.ev();
        done.push({ i: done.length, title: ev ? this.f(ev.title) : "", state: "now" });
        done.push({ i: -1, state: "future" }, { i: -2, state: "future" });
      } else {
        done.push({ i: done.length, title: this.t("ending"), state: "end" });
      }
      return done;
    },
    eventTitle(run, eid, vid) {
      const k = this.caseById(run.caseId); const ev = k && k.events[eid]; if (!ev) return eid;
      const v = vid && (ev.variants || []).find((x) => x.id === vid);
      return this.f(v && v.title ? v.title : ev.title, run.caseId);
    },
    rewind(i) {
      if (i < 0 || i >= this.run.history.length || !confirm(this.t("rewind_q"))) return;
      const b = E.replayRun(this.kase, this.run, "branch_here", { atIndex: i });
      this.store.runs[b.id] = b; this.save();
      this.go(`#/play/${this.kase.id}/${b.id}`);
    },
    ending() { return this.run.endingId ? this.kase.endings.find((e) => e.id === this.run.endingId) : null; },
    drivers() { return this.hasRun ? E.drivers(this.kase, this.run, 3) : []; },
    chapter() { const ev = this.ev(); return ev ? this.f(ev.chapter) : this.t("ending"); },
    bar(v) { return Math.max(2, Math.min(100, v)) + "%"; },
    sign(n) { return (n > 0 ? "+" : "") + n; },
    pathOf(run) { const k = this.caseById(run.caseId); return k ? k.paths.find((p) => p.id === run.pathId) : null; },
    delRun(id) { delete this.store.runs[id]; this.save(); },
    resetAll() { if (!confirm(this.t("reset_q"))) return; this.store = { profiles: {}, runs: {}, custom: {}, lang: this.lang, quests: {} }; this.save(); this.go("#/"); },

    // ---------- Scenario Analyst Drawer ----------
    askOpen() { this.ask.open = true; this.$nextTick(() => { const i = document.getElementById("askq"); if (i) i.focus(); }); },
    evNow() { return this.ev() || (this.run.history.length ? this.kase.events[this.run.history[this.run.history.length - 1].eventId] : null); },
    notes(ev) { return (((ev || {}).why || {}).evidence || []).map((id) => this.kase.evidence.find((e) => e.id === id)).filter(Boolean); },
    localAnswer(n) {
      const ev = this.evNow(); if (!ev) return this.t("ask_none");
      const notes = this.notes(ev);
      if (n === 0) return this.f((ev.why || {}).text) || this.t("ask_none");
      if (n === 1) { const p = this.pathOf(this.run); return [...((p && p.assumptions) || []).slice(0, 2), ...notes.map((x) => x.limitations).filter(Boolean).slice(0, 1)].join(" ") || this.t("ask_none"); }
      if (n === 2) return notes.map((x) => x.claim + (x.source_url ? ` (${x.author_name || "Zhihu"}, Zhihu)` : "")).join(" ") || this.t("ask_none");
      if (n === 3) return this.choices().map((c) => `${this.f(c.label)}: ${this.f(c.tradeoff)}`).join(" | ") || this.t("ask_none");
      return this.t("ask_none");
    },
    async askSend(q, n) {
      q = (q || this.ask.q || "").trim(); if (!q || this.ask.busy) return;
      this.ask.q = ""; this.ask.msgs.push({ me: true, text: q });
      if (n === undefined && this.ai.ok) {
        this.ask.busy = true;
        const ev = this.evNow();
        const L = this.kase.custom ? this.kase.lang : this.lang;
        try {
          const d = await aiCall("ask", {
            lang: L,
            question: q,
            scene: ev ? `${this.f(ev.title)}. ${this.f(ev.narrative)} ${this.f((ev.why || {}).text)}` : "",
            notes: [...this.notes(ev).map((x) => `${x.source_url ? "[summary of a real Zhihu post] " : ""}${x.claim} (${x.limitations || ""})`), ...this.src().items.filter((x) => x.claim).slice(0, 3).map((x) => `[summary of a real Zhihu post] ${x.claim}`)].join(" | "),
            history: this.run.history.map((h) => this.f(h.label)).join(" > "),
          }, 20000);
          this.ask.msgs.push({ text: d.answer, ai: true });
        } catch (e) { this.ask.msgs.push({ text: this.t("ask_none") }); }
        this.ask.busy = false; return;
      }
      this.ask.msgs.push({ text: this.localAnswer(n === undefined ? 9 : n) });
    },

    // ---------- Custom Scenario (Single-Language Lock) ----------
    customInds(L) {
      const dict = window.WI4[L] || window.WI4.en;
      return [["progress", "rise"], ["money", "coin"], ["readiness", "check"], ["wellbeing", "heart"], ["options", "door"]].map(([id, icon]) => ({ id, icon, label: dict["ind_" + id] || id, hint: "", start: 50 }));
    },
    putCase(cid, fn) { const cur = this.store.custom[cid]; if (!cur) return; fn(cur); this.store.custom = Object.assign({}, this.store.custom, { [cid]: Object.assign({}, cur) }); this.save(); },
    genMoment(cid, eid) {
      const key = cid + "|" + eid; const k0 = this.caseById(cid);
      if (!k0 || k0.events[eid]) return Promise.resolve();
      if (this.pend[key]) return this.pend[key];
      const parts = eid.split("."), P = parts[0].replace(/\d+$/, ""), n = parts.length;
      const path = k0.paths.find((x) => x.id === P); if (!path) return Promise.reject(new Error("path"));
      const story = [];
      for (let i = 1; i < n; i++) {
        const anc = k0.events[parts.slice(0, i).join(".")]; if (!anc) continue;
        const ch = anc.choices.find((c) => c.id === parts[i]);
        story.push(`${anc.title}: ${anc.narrative} -> chose "${ch ? ch.label : "?"}" (${ch ? ch.tradeoff : ""})`);
      }
      const last = n >= 4;
      const L = k0.lang || "en";
      const job = async () => {
        let d = null;
        for (let tries = 0; tries < 2 && !d; tries++) {
          try { d = await aiCall("moment", { lang: L, n, question: k0.question, title: path.title, summary: path.summary, story: story.join(" | "), notes: this.srcNotes(this.caseById(cid) || k0) }, 40000); } catch (e) { if (tries) throw e; }
          if (d && (!Array.isArray(d.choices) || d.choices.length < 2)) d = null;
        }
        const ids = this.customInds(L).map((x) => x.id);
        const choices = d.choices.slice(0, 4).map((c, j) => {
          const dd = {}; for (const [kk, v] of Object.entries(c.d || {})) if (ids.includes(kk)) dd[kk] = Math.max(-10, Math.min(10, Math.round(Number(v) || 0)));
          return { id: "c" + (j + 1), label: String(c.label || "").slice(0, 70), tradeoff: String(c.tradeoff || "").slice(0, 130) || "...", deltas: dd, next: last ? "@end" : eid + ".c" + (j + 1) };
        }).filter((c) => c.label);
        const ev = { id: eid, chapter: String(d.chapter || "").slice(0, 30), title: String(d.title || "").slice(0, 60), narrative: String(d.text || "").slice(0, 420), prompt: String(d.prompt || "").slice(0, 90), anim: [ART.NAMES.includes(d.anim) ? d.anim : "viaduct", {}], choices, why: { text: "", evidence: [] }, tags: [] };
        const mid = last ? (d.endings || []).find((x) => x.kind === "mid" && x.title) : null;
        const ends = last ? (d.endings || []).filter((x) => x.kind !== "mid" && ids.includes(x.ind)).slice(0, 2).map((x) => ({ id: eid + "_" + (x.kind === "high" ? "h" : "l"), title: String(x.title || "").slice(0, 70), summary: String(x.summary || "").slice(0, 240), uncertain: [], if: x.kind === "high" ? { path: P, visited: eid, min: { [x.ind]: 55 } } : { path: P, visited: eid, max: { [x.ind]: 45 } }, anim: [x.kind === "high" ? "horizon" : "viaduct", { time: x.kind === "high" ? "dawn" : "overcast" }] })) : [];
        if (mid) ends.push({ id: eid + "_m", title: String(mid.title).slice(0, 70), summary: String(mid.summary || "").slice(0, 240), uncertain: [], if: { path: P, visited: eid }, anim: ["viaduct", {}] });
        this.putCase(cid, (cur) => { cur.events = Object.assign({}, cur.events, { [eid]: ev }); if (ends.length) cur.endings = [...ends, ...cur.endings]; });
      };
      const pr = job().finally(() => { delete this.pend[key]; });
      this.pend[key] = pr; return pr;
    },
    async buildOwn() {
      const q = this.own.q.trim(); if (q.length < 8 || this.own.busy) return;
      const L = this.own.lang || this.lang;
      const dict = window.WI4[L] || window.WI4.en;
      this.own = { q, lang: L, busy: true, step: 1, err: "", caseId: null, stop: null };
      const id = "u" + Date.now().toString(36);
      const k = {
        id, custom: true, lang: L, title: q.slice(0, 90), question: q, category: dict.own_h, minutes: 4, blurb: q, profile: [], indicators: this.customInds(L), stress: [], queries: [],
        anim: ["viaduct", {}], paths: [], events: {}, evidence: [], streaming: true,
        endings: [{ id: "mixed", title: dict.mixed_t, summary: dict.mixed_s, uncertain: [], anim: ["horizon", { time: "night" }] }],
      };
      this.store.custom = Object.assign({}, this.store.custom, { [id]: k }); this.save(); this.own.caseId = id;
      aiCall("voices", { lang: L, question: q }, 45000).then((v) => this.putCase(id, (cur) => {
        cur.evidence = (v.voices || []).slice(0, 6).map((x, i) => ({ id: "v" + i, provenance: "ai_generated", insight_type: ["opportunity", "challenge", "risk", "contradiction", "experience", "open_question"].includes(x.type) ? x.type : "experience", claim: String(x.claim || "").slice(0, 160), context: String(x.context || "").slice(0, 100), limitations: String(x.limit || "").slice(0, 140), confidence_label: "hypothesis" }));
      })).catch(() => {});
      this.loadSources(id);
      let went = false, buf = "", n = 0, stop = null, limited = false;
      const take = (line) => {
        let o; try { o = JSON.parse(line.trim().replace(/^```(json)?|```$/g, "")); } catch (e) { return; }
        if (o.t === "stop" && !n) stop = { reason: ["crisis", "harm", "medical", "unclear"].includes(o.reason) ? o.reason : "unclear", try: String(o.try || "").slice(0, 120) };
        if (stop) return;
        if (o.t === "meta") { this.putCase(id, (cur) => { cur.title = String(o.title || q).slice(0, 90); cur.category = String(o.category || "").slice(0, 20) || cur.category; }); this.own.step = 2; }
        if (o.t === "road" && n < 3) {
          const P = "ABC"[n++];
          this.putCase(id, (cur) => { cur.paths = [...cur.paths, { id: P, title: String(o.title || "").slice(0, 60), summary: String(o.summary || "").slice(0, 150), best: [o.best].filter(Boolean), costs: [o.cost].filter(Boolean), assumptions: [o.assume].filter(Boolean), start_event: P + "1", anim: [ART.NAMES.includes(o.anim) ? o.anim : "viaduct", {}], start: {} }]; });
          this.genMoment(id, P + "1").catch(() => {});
          this.own.step = 3;
          if (!went) { went = true; this.go("#/roads/" + id); }
        }
      };
      try {
        const r = await fetch(`${AI_URL}/roads?${REGION}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: L, question: q }) });
        if (r.status === 429) limited = true;
        if (!r.ok || !r.body) throw new Error("http " + r.status);
        const rd = r.body.getReader(), dec = new TextDecoder();
        for (;;) {
          const { value, done } = await rd.read(); if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n"); buf = lines.pop(); lines.forEach(take);
        }
        if (buf.trim()) take(buf);
      } catch (e) { /* handled below */ }
      this.putCase(id, (cur) => { cur.streaming = false; });
      this.own.busy = false;
      if (stop) { delete this.store.custom[id]; this.own.stop = stop; if (stop.reason === "crisis") this.own.q = ""; this.save(); return; }
      if (n === 0) { delete this.store.custom[id]; this.save(); this.own.err = this.t(limited ? "busy_err" : "gen_err"); if (went) this.go("#/own"); }
    },

    // ---------- Compare & Plan ----------
    cmpRuns() { return this.cmpPick.map((id) => this.store.runs[id]).filter(Boolean); },
    toggleCmp(id) { const i = this.cmpPick.indexOf(id); if (i >= 0) this.cmpPick.splice(i, 1); else if (this.cmpPick.length < 3) this.cmpPick.push(id); },
    endTitle(r) { const k = this.caseById(r.caseId); const e = r.endingId && k.endings.find((x) => x.id === r.endingId); return e ? e.title : this.t("in_progress"); },
    split(runs) {
      if (runs.length < 2) return null; const [a, b] = runs;
      if (a.pathId !== b.pathId) return { at: this.t("roads_h"), a: this.pathOf(a).title, b: this.pathOf(b).title };
      for (let i = 0; i < Math.min(a.history.length, b.history.length); i++) {
        if (a.history[i].choiceId !== b.history[i].choiceId) {
          return { at: this.eventTitle(a, a.history[i].eventId), a: this.f(a.history[i].label), b: this.f(b.history[i].label) };
        }
        if (a.history[i].outcomeId !== b.history[i].outcomeId) {
          return { at: this.eventTitle(a, a.history[i].eventId), a: this.f(a.history[i].outcomeTitle || a.history[i].label), b: this.f(b.history[i].outcomeTitle || b.history[i].label) };
        }
      }
      return null;
    },
    planRun() { const rs = this.runsOf(this.route.id).filter((r) => r.history.length); return rs.filter((r) => r.status === "ended").pop() || rs.pop() || null; },
    quests() {
      const L = this.kase.custom ? this.kase.lang : this.lang, id = this.route.id;
      const T = {
        career: {
          en: ["Write down the three non-negotiable terms you need (visa sponsorship, net pay, probation scope) and ask for each in writing.", "Speak with two peers who relocated in the last two years; ask what surprised them about taxes, housing, and meetings.", "Set a dated decision checkpoint: define what concrete offer evidence makes you move and what makes you stay."],
          zh: ["写下三条不可妥协的条款（工签担保、税后净收入、试用期职责），并要求书面确认。", "找两位近两年出境工作的同行交流，重点了解税费、租房与英文会议中的真实摩擦。", "设定带日期的决策检查点：写清哪些具体证据会让你出发，哪些会让你留下。"],
          vi: ["Viết ra ba điều khoản cốt lõi cần xác minh (bảo lãnh thị thực, thu nhập ròng, phạm vi thử việc) và yêu cầu xác nhận bằng văn bản.", "Trò chuyện với hai người đã chuyển ra nước ngoài trong hai năm qua về thuế, nhà ở và giao tiếp công việc.", "Đặt mốc thời gian cụ thể: bằng chứng nào đủ để bạn đi, và điều kiện nào khiến bạn ở lại."],
        },
        startup: {
          en: ["Schedule five problem-discovery calls with target buyers and ask how much they spent solving this last quarter.", "Run the smallest paid test possible (pre-order, pilot invoice, or manual service) before writing more code.", "Write your hard cash-runway floor and your Go/No-Go validation threshold with a fixed calendar review date."],
          zh: ["约五位目标付费用户做需求访谈，重点核实他们上季度为此花了多少钱。", "在继续写代码前，先做最小付费验证（预售、试点发票或人工交付）。", "写下个人现金流底线和全职投入的验证门槛，并绑定固定复盘日期。"],
          vi: ["Hẹn năm cuộc phỏng vấn khách hàng mục tiêu và hỏi họ đã chi bao nhiêu cho vấn đề này trong quý trước.", "Chạy thử nghiệm trả phí nhỏ nhất (đặt cọc, hóa đơn thí điểm hoặc làm thủ công) trước khi viết thêm tính năng.", "Ghi rõ mức dự phòng tài chính tối thiểu và ngưỡng xác thực Go/No-Go kèm ngày đánh giá cố định."],
        },
        masters: {
          en: ["Contact two recent graduates from your target program to verify real employment outcomes and hidden living expenses.", "Build a one-page all-in funding ledger (tuition, housing, insurance, visa, emergency buffer) with a Plan B if aid is partial.", "Compare two programs against one realistic Work-First alternative on identical criteria before paying application fees."],
          zh: ["联系目标项目的两位近届校友，核实真实就业去向与隐性生活开支。", "制作一页全口径预算表（学费、房租、保险、签证与应急储备），并准备奖学金未中时的备选方案。", "在支付申请费前，用同一套标准把两个硕士项目与“先工作一年”方案并排对比。"],
          vi: ["Liên hệ hai cựu sinh viên mới tốt nghiệp của chương trình mục tiêu để kiểm chứng đầu ra việc làm và chi phí ẩn.", "Lập bảng ngân sách tổng thể một trang (học phí, sinh hoạt, bảo hiểm, visa, quỹ dự phòng) kèm phương án B nếu chỉ có học bổng bán phần.", "So sánh hai chương trình với phương án đi làm trước theo cùng bộ tiêu chí trước khi nộp lệ phí."],
        },
        any: {
          en: ["Write down the single assumption that would reverse your decision, and find a primary source to verify it.", "Run a small, reversible two-week experiment on one path before burning bridges.", "Pick a fixed date to decide and list the exact observations you will review on that day."],
          zh: ["写下最可能推翻你当前想法的一条假设，并找到一手信息源核实。", "在做出不可逆承诺前，先用两周时间测试一个可撤回的小版本。", "定好决策日期，并写下届时用来判断的具体依据。"],
          vi: ["Viết ra một giả định có thể đảo ngược quyết định của bạn và tìm nguồn tin chính thống để kiểm chứng.", "Thử một phiên bản nhỏ, có thể quay lại trong hai tuần trước khi cam kết hoàn toàn.", "Chọn ngày ra quyết định cụ thể và liệt kê bằng chứng bạn sẽ xem xét vào ngày đó."],
        },
      };
      const k = this.kase, run = k.custom && this.planRun();
      if (run) {
        const road = this.pathOf(run) || {};
        const dict = window.WI4[L] || window.WI4.en;
        const rep = (key, a) => (dict[key] || "").replace("{a}", a);
        const mine = [["q_check", (road.assumptions || [])[0]], ["q_try", road.title], ["q_cost", (road.costs || [])[0]]];
        return mine.map(([key, a], i) => ({ id: i, when: [dict.d7, dict.d30, dict.d90][i], text: a ? rep(key, a) : (T.any[L] || T.any.en)[i] }));
      }
      const set = T[id] || T.any;
      return (set[L] || set.en).map((text, i) => ({ id: i, when: [this.t("d7"), this.t("d30"), this.t("d90")][i], text }));
    },
    questDone(i) { return !!((this.store.quests || {})[this.route.id] || {})[i]; },
    toggleQuest(i) { this.store.quests = this.store.quests || {}; const q = this.store.quests[this.route.id] = this.store.quests[this.route.id] || {}; q[i] = !q[i]; this.store.quests = Object.assign({}, this.store.quests); this.save(); },
    checks(run) {
      const k = this.caseById(run.caseId), ids = new Set();
      for (const h of run.history) for (const id of ((k.events[h.eventId] || {}).why || {}).evidence || []) ids.add(id);
      return [...ids].map((id) => k.evidence.find((e) => e.id === id)).filter(Boolean).slice(0, 5);
    },
    planText() {
      const r = this.planRun(), k = this.kase; if (!r) return "";
      const L = ["WHAT IF? · " + this.f(k.title), "", (this.pathOf(r)?.title || r.pathId) + " -> " + this.endTitle(r)];
      for (const h of r.history) L.push("- " + this.eventTitle(r, h.eventId) + ": " + this.f(h.label) + (h.outcomeTitle ? " [" + h.outcomeTitle + "]" : ""));
      L.push("", this.t("plan_h"));
      for (const q of this.quests()) L.push(`[ ] ${q.when}: ${q.text}`);
      const c = this.checks(r);
      if (c.length) { L.push("", this.t("check_h")); for (const x of c) L.push("- " + x.claim); }
      L.push("", this.t("plan_disclaimer"));
      return L.join("\n");
    },
    async copyPlan() {
      try { await navigator.clipboard.writeText(this.planText()); this.copied = true; setTimeout(() => (this.copied = false), 1600); }
      catch (e) { window.prompt("", this.planText()); }
    },
  };
}
window.app = app;
