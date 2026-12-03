/* WHAT IF? game shell. Alpine data + hash routes. Rules: engine.js (pure). Scenes: art.js (code-drawn 2D). AI: a Supabase edge
   function with fixed prompts (whatif-ai); everything except "your own question" works without it. */
const CASE_IDS = ["career", "startup", "masters"];
const STORE = "wi4";
const AI_URL = (window.WHATIF_AI || "https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/whatif-ai").replace(/\/$/, "");
// The function runs in a region close to the model provider (much faster than the default region).
const REGION = "forceFunctionRegion=ap-southeast-1";
const E = window.WhatIfEngine, ART = window.WhatIfArt, STORY = window.WI_STORY || {};
const NULL_CASE = { id: "", title: "", question: "", blurb: "", category: "", minutes: 0, profile: [], indicators: [], paths: [], events: {}, endings: [], evidence: [], queries: [], stress: [] };
const NULL_RUN = { id: "", caseId: "", pathId: "", profile: {}, stress: false, status: "none", vars: {}, startVars: {}, flags: [], history: [], branch: null, endingId: null, eventId: null, createdAt: 0, updatedAt: 0 };
const COUNTRIES = { en: ["China", "Indonesia", "Vietnam", "Singapore", "Malaysia", "Japan", "Germany", "Australia", "Canada", "UK"], zh: ["中国", "印度尼西亚", "越南", "新加坡", "马来西亚", "日本", "德国", "澳大利亚", "加拿大", "英国"], vi: ["Trung Quốc", "Indonesia", "Việt Nam", "Singapore", "Malaysia", "Nhật Bản", "Đức", "Úc", "Canada", "Anh"] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    store: { profiles: {}, runs: {}, custom: {}, avatar: 0, nick: "", lang: null, quests: {} },
    ai: { ok: false, zhihu: false, checked: false }, srcs: {}, hots: {}, zd: { key: "", state: "idle", text: "" },
    setup: { step: 0, fields: [], draft: {} }, stress: false, starting: null, roadErr: null, pend: {}, openRoad: null, flipped: {}, source: null,
    beat: null, typing: "", typeTimer: null, more: false, waitNext: false, stageKey: 0,
    ask: { open: false, msgs: [], q: "", busy: false }, own: { q: "", busy: false, step: 0, err: "", caseId: null, stop: null }, cmpPick: [], copied: false,

    async init() {
      this.load();
      const nav = (navigator.language || "en").toLowerCase();
      this.lang = this.store.lang || (nav.startsWith("zh") ? "zh" : nav.startsWith("vi") ? "vi" : "en");
      document.documentElement.lang = this.lang === "zh" ? "zh-CN" : this.lang;
      window.addEventListener("hashchange", () => this.parse());
      window.addEventListener("keydown", (e) => this.key(e));
      this.recover();
      await this.loadCases();
      this.parse();
      this.health();
    },
    t(k, v) { let s = (window.WI4[this.lang] || {})[k] ?? window.WI4.en[k] ?? k; if (v) for (const x in v) s = s.replace("{" + x + "}", v[x]); return s; },
    setLang(l) { this.lang = l; this.store.lang = l; this.save(); document.documentElement.lang = l === "zh" ? "zh-CN" : l; this.loadCases().then(() => this.parse()); },
    load() { try { const s = JSON.parse(localStorage.getItem(STORE) || "null"); if (s && s.runs) this.store = Object.assign(this.store, s); } catch (e) { /* private mode */ } },
    save() { try { localStorage.setItem(STORE, JSON.stringify(this.store)); } catch (e) { /* storage full or blocked */ } },
    // A reload in the middle of building leaves a half-written story: keep what has at least one road, drop the rest.
    recover() {
      const all = Object.assign({}, this.store.custom);
      for (const [id, k] of Object.entries(all)) { if (!k.streaming) continue; if (k.paths.length) k.streaming = false; else delete all[id]; }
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
      try { const r = await fetch(AI_URL + "/health?" + REGION, { cache: "no-store" }); const j = await r.json(); this.ai = { ok: !!j.llm, zhihu: !!j.zhihu, checked: true }; }
      catch (e) { this.ai = { ok: false, zhihu: false, checked: true }; }
      this.zhihuFor(this.route.name);
    },

    // ---------- routing ----------
    parse() {
      const parts = (location.hash || "#/").replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
      const name = parts[0] || "home";
      this.route = { name, id: parts[1] || null, run: parts[2] || null };
      this.menu = false; this.ask.open = false; this.source = null; this.beat = null; this.openRoad = null; this.more = false; this.waitNext = false;
      if (name === "setup" && this.hasCase) this.startSetup();
      if (name === "voices") this.flipped = {};
      this.zhihuFor(name);
      if (name === "compare" && this.hasCase) this.cmpPick = this.runsOf(this.route.id).filter((r) => r.history.length).slice(-3).map((r) => r.id);
      if (name === "play" && this.hasRun) { this.ask.msgs = []; this.typeLine(); }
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

    // ---------- scenes ----------
    avatar() { return ART.AVATARS[this.store.avatar] || ART.AVATARS[0]; },
    prof(cid) { return this.store.profiles[cid] || {}; },
    f(s, cid) {
      if (!s) return "";
      const p = this.prof(cid || this.route.id);
      const blank = { zh: ["本国", "目的国"], vi: ["quê nhà", "nước đến"], en: ["your home country", "the destination country"] }[this.lang];
      const clean = (v) => (v && v.trim()) || "";
      const fill = (v, d) => (m, at, str) => { const x = clean(v) || d; return at === 0 || /[.!?]\s$/.test(str.slice(0, at)) ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
      return s.replace(/\{home\}/g, fill(p.home, blank[0])).replace(/\{dest\}/g, fill(p.dest, blank[1]));
    },
    sceneFor(k, which, key, extra) {
      if (!k) return ART.scene("crossroads", this.avatar(), {});
      const st = STORY[k.id] || {};
      let spec = null;
      if (which === "cover") spec = st.cover || k.anim;
      else if (which === "path") { const p = k.paths.find((x) => x.id === key); spec = (st.paths || {})[key] || (p && p.anim); }
      else if (which === "event") { const ev = k.events[key]; spec = (st.events || {})[key] || (ev && ev.anim); }
      else if (which === "ending") { const en = k.endings.find((x) => x.id === key); spec = (st.endings || {})[key] || (en && en.anim); }
      spec = Array.isArray(spec) ? spec : [spec || "crossroads", {}];
      const p = Object.assign({}, spec[1] || {}, extra || {});
      if (spec[0] === "fly") { const pr = this.prof(k.id); p.from = p.from || (pr.home || "").slice(0, 11); p.to = p.to || (pr.dest || "").slice(0, 11); if (p.to && p.to === p.from) p.to = "?"; }
      return ART.scene(spec[0], this.avatar(), p, "");
    },
    stage() {
      if (this.beat && this.beat.scene) return this.beat.scene;
      const k = this.kase, r = this.run;
      if (r.status === "active") return this.sceneFor(k, "event", r.eventId);
      if (!r.endingId) return this.sceneFor(k, "cover");
      return this.sceneFor(k, "ending", r.endingId);
    },
    icon(ind, size) { const kind = ART.kindOf(ind); return `<span class="si" style="color:${ART.COLOR[kind] || "#1772F6"}">${ART.icon(kind, size)}</span>`; },
    portrait() { return ART.portrait(this.avatar()); },
    head() { return ART.head(this.avatar()); },
    wiIcon(m) { return ART.wiIcon(m); },
    avatarSvg(i) { return ART.portrait(ART.AVATARS[i]); },

    // ---------- setup (character + a few questions, one per screen) ----------
    startSetup() {
      const k = this.kase; const saved = this.prof(k.id);
      const fields = (k.profile || []).filter((f) => !f.optional);
      const d = {};
      for (const f of k.profile || []) d[f.id] = saved[f.id] !== undefined ? saved[f.id] : (Array.isArray(f.default) ? f.default.slice() : f.default);
      this.setup = { step: 0, fields, draft: d };
    },
    get setupTotal() { return 1 + this.setup.fields.length; },
    get field() { return this.setup.fields[this.setup.step - 1] || null; },
    pickAvatar(i) { this.store.avatar = i; this.save(); },
    setOpt(f, v) { this.setup.draft[f.id] = v; setTimeout(() => this.setupNext(), reduced() ? 0 : 220); },
    toggleMulti(f, v) {
      const a = Array.isArray(this.setup.draft[f.id]) ? this.setup.draft[f.id] : (this.setup.draft[f.id] = []);
      const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (!f.max || a.length < f.max) a.push(v);
    },
    countries() { return COUNTRIES[this.lang] || COUNTRIES.en; },
    setupNext() {
      if (this.setup.step < this.setup.fields.length) { this.setup.step++; return; }
      this.store.profiles[this.kase.id] = JSON.parse(JSON.stringify(this.setup.draft)); this.save();
      this.go("#/voices/" + this.kase.id);
    },
    setupBack() { if (this.setup.step > 0) this.setup.step--; else this.go("#/"); },
    beginCase(id) { const k = this.caseById(id); if (!k) return; if (k.custom) this.go("#/voices/" + id); else this.go("#/setup/" + id); },

    // ---------- voices ----------
    voiceTypeColor(t) { return { opportunity: "#1772F6", challenge: "#E58A00", risk: "#E2483D", contradiction: "#7B61FF", experience: "#14A37F", open_question: "#5B6B8C" }[t] || "#5B6B8C"; },
    // ---------- Zhihu: real posts, hot topics, Zhida (official APIs, through our function) ----------
    zhihuFor(name) {
      if (!this.ai.zhihu) return;
      if (name === "home") this.loadHot();
      if (["voices", "roads", "play"].includes(name) && this.hasCase) this.loadSources(this.route.id);
    },
    srcKey(cid) { return cid + "|" + this.lang; },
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
    /** The stored evidence cards of a story as posts: real, and available even when live search is not. */
    cardPosts(k) { return (k.evidence || []).filter((e) => e.source_url).map((e) => ({ url: e.source_url, title: e.source_title, claim: e.claim, author: e.author_name })); },
    showAngles() { return !this.kase.custom || ["off", "empty", "err", "limit"].includes(this.src().state); },
    /** One real post to read beside the story; it changes as the road goes on. */
    postNow() {
      let s = this.src().items.filter((x) => x.claim);
      if (!s.length) s = this.cardPosts(this.kase);
      return s.length ? s[this.run.history.length % s.length] : null;
    },
    async loadHot() {
      const L = this.lang; if (this.hots[L]) return;
      this.hots = Object.assign({}, this.hots, { [L]: { items: [] } });
      try { const d = await zhCall("hot?lang=" + L); this.hots = Object.assign({}, this.hots, { [L]: { items: (d.items || []).filter((x) => /^https:\/\//.test(x.url)) } }); }
      catch (e) { delete this.hots[L]; }
    },
    hotItems() { return (this.hots[this.lang] || {}).items || []; },
    pickHot(h) { this.own = { q: h.ask, busy: false, step: 0, err: "", caseId: null, stop: null }; this.go("#/own"); },
    when(at) { return at ? new Date(at).toLocaleDateString(this.lang === "zh" ? "zh-CN" : this.lang) : ""; },
    when(at) { return at ? new Date(at).toLocaleDateString(this.lang === "zh" ? "zh-CN" : this.lang) : ""; },
    zdNow() { return this.zd.key === this.run.id + "|" + this.lang ? this.zd : { key: "", state: "idle", text: "" }; },
    async askZhida() {
      const k = this.kase, key = this.run.id + "|" + this.lang; if (this.zd.key === key && this.zd.state === "loading") return;
      this.zd = { key, state: "loading", text: "" };
      try {
        const d = await zhCall("zhida", { lang: this.lang, question: k.question || k.title, road: (this.pathOf(this.run) || {}).title || "" });
        if (this.zd.key === key) this.zd = { key, state: "ok", text: String(d.answer || "").replace(/\*\*/g, "").trim() };
      } catch (e) { if (this.zd.key === key) this.zd = { key, state: e.limit ? "limit" : "err", text: "" }; }
    },

    // ---------- roads ----------
    roadReady(p) { const k = this.kase; return !k.custom || !!k.events[p.start_event]; },
    async startRoad(pid) {
      let k = this.kase; const p = k.paths.find((x) => x.id === pid); if (!p || this.starting) return;
      if (k.custom && !k.events[p.start_event]) {
        this.starting = pid; this.roadErr = null;
        try { await this.genMoment(k.id, p.start_event); } catch (e) { /* retry by tapping again */ }
        this.starting = null; k = this.caseById(k.id);
        if (!k.events[p.start_event]) { this.roadErr = pid; return; }
      }
      const run = E.startRun(k, pid, this.prof(k.id), { stress: this.stress && (k.stress || []).length > 0 });
      this.store.runs[run.id] = run; this.save();
      this.go(`#/play/${k.id}/${run.id}`);
    },

    // ---------- play ----------
    ev() { return this.hasRun && this.run.status === "active" ? E.currentEvent(this.kase, this.run) : null; },
    choices() { return this.ev() ? E.visibleChoices(this.kase, this.run) : []; },
    short(text) {
      const s = this.f(text || ""); const parts = s.match(/[^.!?。！？]+[.!?。！？]+["”」]?\s*/g) || [s];
      let out = ""; for (const p of parts) { if (out && (out + p).split(/\s+/).length > 30) break; out += p; if (out.split(/\s+/).length >= 14 || /[。！？]/.test(p) && out.length > 40) break; }
      return out.trim() || s;
    },
    typeLine() {
      clearInterval(this.typeTimer);
      const ev = this.ev(); const full = ev ? this.short(ev.narrative) : "";
      if (ev && this.kase.custom) for (const c of ev.choices || []) if (c.next !== "@end") this.genMoment(this.kase.id, c.next).catch(() => {});
      if (reduced() || !full) { this.typing = full; return; }
      let i = 0; this.typing = "";
      this.typeTimer = setInterval(() => { i += Math.max(1, Math.round(full.length / 70)); this.typing = full.slice(0, i); if (i >= full.length) clearInterval(this.typeTimer); }, 18);
    },
    skipType() { const ev = this.ev(); if (ev) { clearInterval(this.typeTimer); this.typing = this.short(ev.narrative); } },
    dots(c) { const k = this.kase; return Object.entries(c.deltas || {}).filter(([, v]) => v).map(([id, v]) => ({ ind: k.indicators.find((i) => i.id === id), big: Math.abs(v) >= 8 })).filter((x) => x.ind); },
    async choose(cid) {
      if (this.beat || this.waitNext) return;
      const k = this.kase, run = this.run; const ev = this.ev(); if (!ev) return;
      const c = this.choices().find((x) => x.id === cid); if (!c) return;
      const evId = run.eventId;
      // a custom road writes its next moment from this choice; the engine moves on when that moment exists (on Next)
      const defer = k.custom && c.next !== "@end";
      if (defer) this.genMoment(k.id, c.next).catch(() => {});
      let deltas;
      if (defer) deltas = Object.entries(c.deltas || {}).filter(([, v]) => v).map(([id, v]) => ({ ind: k.indicators.find((i) => i.id === id), v })).filter((x) => x.ind).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
      else {
        const next = E.choose(this.caseById(k.id), run, cid);
        this.store.runs[next.id] = next; this.save();
        const h = next.history[next.history.length - 1];
        deltas = Object.entries(h.deltas).filter(([, v]) => v).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([id, v]) => ({ ind: k.indicators.find((i) => i.id === id), v })).filter((x) => x.ind);
      }
      const net = deltas.reduce((s, d) => s + d.v, 0);
      const why = ((ev.why || {}).text || "");
      const prevScene = this.sceneFor(k, "event", evId, { react: net >= 0 ? "happy" : "worried" });
      this.beat = { scene: prevScene, cid: defer ? cid : null, wait: false, label: this.f(c.label), tradeoff: this.f(c.tradeoff), deltas, mood: net >= 0 ? "happy" : "worried", wi: "", wiAi: false, wiBusy: this.ai.ok, fallback: why ? this.short(why) : "" };
      if (this.ai.ok) {
        const myBeat = this.beat;
        aiCall("react", { lang: this.lang, case: k.title, event: this.f(ev.title), text: this.f(ev.narrative), choice: this.f(c.label), tradeoff: this.f(c.tradeoff), effects: deltas.map((d) => `${d.ind.label} ${d.v > 0 ? "+" : ""}${d.v}`).join(", "), profile: this.profileText(k) }, 15000)
          .then((d) => { if (this.beat === myBeat) { myBeat.wi = String(d.text || "").slice(0, 300); myBeat.wiAi = !!myBeat.wi; myBeat.wiBusy = false; } })
          .catch(() => { if (this.beat === myBeat) myBeat.wiBusy = false; });
      }
    },
    async nextMoment() {
      const b = this.beat; if (!b || b.wait) return;
      if (b.cid) {
        const k = this.kase; const c = this.choices().find((x) => x.id === b.cid);
        if (c && !this.caseById(k.id).events[c.next]) {
          b.wait = true; b.failed = false;
          try { await this.genMoment(k.id, c.next); } catch (e) { /* shown below */ }
          b.wait = false;
          if (!this.caseById(k.id).events[c.next]) { b.failed = true; return; }
        }
        if (this.beat !== b) return;
        const next = E.choose(this.caseById(k.id), this.run, b.cid);
        this.store.runs[next.id] = next; this.save();
      }
      this.beat = null; this.more = false; this.stageKey++; this.typeLine();
      this.$nextTick(() => { const x = document.querySelector(".choice"); if (x) x.focus({ preventScroll: true }); });
    },
    key(e) {
      if (this.route.name !== "play" || this.ask.open || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
      if (this.beat && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.nextMoment(); return; }
      const i = "abcd".indexOf(e.key.toLowerCase()) >= 0 ? "abcd".indexOf(e.key.toLowerCase()) : "1234".indexOf(e.key);
      const cs = this.choices(); if (!this.beat && i >= 0 && cs[i]) { e.preventDefault(); this.choose(cs[i].id); }
    },
    profileText(k) {
      const p = this.prof(k.id); const out = [];
      for (const f of k.profile || []) { const v = p[f.id]; if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue; const lab = (x) => ((f.options || []).find((o) => o[0] === x) || [x, x])[1]; out.push(`${f.label}: ${Array.isArray(v) ? v.map(lab).join(", ") : f.options ? lab(v) : v}`); }
      return out.join("; ").slice(0, 280);
    },
    journey() {
      const r = this.run, k = this.kase; if (!this.hasRun) return [];
      const done = r.history.map((h, i) => ({ i, title: this.eventTitle(r, h.eventId, h.variantId), label: this.f(h.label), state: "done", stress: (k.stress || []).some((s) => s.event === h.eventId) }));
      if (r.status === "active") { const ev = this.ev(); done.push({ i: done.length, title: ev ? this.f(ev.title) : "", state: "now" }); done.push({ i: -1, state: "future" }, { i: -2, state: "future" }); }
      else done.push({ i: done.length, title: this.t("ending"), state: "end" });
      return done;
    },
    eventTitle(run, eid, vid) { const k = this.caseById(run.caseId); const ev = k && k.events[eid]; if (!ev) return eid; const v = vid && (ev.variants || []).find((x) => x.id === vid); return this.f(v && v.title ? v.title : ev.title, run.caseId); },
    rewind(i) {
      if (i < 0 || i >= this.run.history.length || !confirm(this.t("rewind_q"))) return;
      const b = E.branchFrom(this.kase, this.run, i); this.store.runs[b.id] = b; this.save(); this.go(`#/play/${this.kase.id}/${b.id}`);
    },
    ending() { return this.run.endingId ? this.kase.endings.find((e) => e.id === this.run.endingId) : null; },
    drivers() { return this.hasRun ? E.drivers(this.kase, this.run, 3) : []; },
    chapter() { const ev = this.ev(); return ev ? this.f(ev.chapter) : this.t("ending"); },
    bar(v) { return Math.max(2, Math.min(100, v)) + "%"; },
    sign(n) { return (n > 0 ? "+" : "") + n; },
    pathOf(run) { const k = this.caseById(run.caseId); return k ? k.paths.find((p) => p.id === run.pathId) : null; },
    delRun(id) { delete this.store.runs[id]; this.save(); },
    resetAll() { if (!confirm(this.t("reset_q"))) return; this.store = { profiles: {}, runs: {}, custom: {}, avatar: this.store.avatar, nick: "", lang: this.lang, quests: {} }; this.save(); this.go("#/"); },

    // ---------- ask Wi ----------
    askOpen() { this.ask.open = true; this.$nextTick(() => { const i = document.getElementById("askq"); if (i) i.focus(); }); },
    evNow() { return this.ev() || (this.run.history.length ? this.kase.events[this.run.history[this.run.history.length - 1].eventId] : null); },
    notes(ev) { return (((ev || {}).why || {}).evidence || []).map((id) => this.kase.evidence.find((e) => e.id === id)).filter(Boolean); },
    localAnswer(n) {
      const ev = this.evNow(); if (!ev) return this.t("ask_none");
      const notes = this.notes(ev);
      if (n === 0) return this.f((ev.why || {}).text) || this.t("ask_none");
      if (n === 1) { const p = this.pathOf(this.run); return [...((p && p.assumptions) || []).slice(0, 2), ...notes.map((x) => x.limitations).filter(Boolean).slice(0, 1)].join(" ") || this.t("ask_none"); }
      if (n === 2) return notes.map((x) => x.claim + (x.source_url ? ` (${x.author_name || "Zhihu"}, Zhihu)` : "")).join(" ") || this.t("ask_none");
      if (n === 3) return this.choices().map((c) => `${this.f(c.label)}: ${this.f(c.tradeoff)}`).join(" · ") || this.t("ask_none");
      return this.t("ask_none");
    },
    async askSend(q, n) {
      q = (q || this.ask.q || "").trim(); if (!q || this.ask.busy) return;
      this.ask.q = ""; this.ask.msgs.push({ me: true, text: q });
      if (n === undefined && this.ai.ok) {
        this.ask.busy = true;
        const ev = this.evNow();
        try {
          const d = await aiCall("ask", { lang: this.lang, question: q, scene: ev ? `${this.f(ev.title)}. ${this.f(ev.narrative)} ${this.f((ev.why || {}).text)}` : "", notes: [...this.notes(ev).map((x) => `${x.source_url ? "[summary of a real Zhihu post] " : ""}${x.claim} (${x.limitations || ""})`), ...this.src().items.filter((x) => x.claim).slice(0, 3).map((x) => `[summary of a real Zhihu post] ${x.claim}`)].join(" | "), history: this.run.history.map((h) => this.f(h.label)).join(" > ") }, 20000);
          this.ask.msgs.push({ text: d.answer, ai: true });
        } catch (e) { this.ask.msgs.push({ text: this.t("ask_none") }); }
        this.ask.busy = false; return;
      }
      this.ask.msgs.push({ text: this.localAnswer(n === undefined ? 9 : n) });
    },

    // ---------- your own question (AI) ----------
    customInds() {
      return [["progress", "rise"], ["money", "coin"], ["readiness", "check"], ["wellbeing", "heart"], ["options", "door"]].map(([id, icon]) => ({ id, icon, label: this.t("ind_" + id), hint: "", start: 50 }));
    },
    putCase(cid, fn) { const cur = this.store.custom[cid]; if (!cur) return; fn(cur); this.store.custom = Object.assign({}, this.store.custom, { [cid]: Object.assign({}, cur) }); this.save(); },
    /** Write (once) the moment with this id. Ids grow with the choices: A1, A1.c2, A1.c2.c1 ... so every branch keeps its own story. */
    genMoment(cid, eid) {
      const key = cid + "|" + eid; const k0 = this.caseById(cid);
      if (!k0 || k0.events[eid]) return Promise.resolve();
      if (this.pend[key]) return this.pend[key];
      const parts = eid.split("."); const P = parts[0].replace(/\d+$/, ""); const n = parts.length;
      const path = k0.paths.find((x) => x.id === P); if (!path) return Promise.reject(new Error("path"));
      const story = [];
      for (let i = 1; i < n; i++) {
        const anc = k0.events[parts.slice(0, i).join(".")]; if (!anc) continue;
        const ch = anc.choices.find((c) => c.id === parts[i]);
        story.push(`${anc.title}: ${anc.narrative} -> chose "${ch ? ch.label : "?"}" (${ch ? ch.tradeoff : ""})`);
      }
      const last = n >= 4;
      const job = async () => {
        let d = null;
        for (let tries = 0; tries < 2 && !d; tries++) {
          try { d = await aiCall("moment", { lang: k0.lang || this.lang, n, question: k0.question, title: path.title, summary: path.summary, story: story.join(" | "), notes: this.srcNotes(this.caseById(cid) || k0) }, 40000); } catch (e) { if (tries) throw e; }
          if (d && (!Array.isArray(d.choices) || d.choices.length < 2)) d = null;
        }
        const ids = this.customInds().map((x) => x.id);
        const choices = d.choices.slice(0, 4).map((c, j) => {
          const dd = {}; for (const [kk, v] of Object.entries(c.d || {})) if (ids.includes(kk)) dd[kk] = Math.max(-10, Math.min(10, Math.round(Number(v) || 0)));
          return { id: "c" + (j + 1), label: String(c.label || "").slice(0, 70), tradeoff: String(c.tradeoff || "").slice(0, 130) || "…", deltas: dd, next: last ? "@end" : eid + ".c" + (j + 1) };
        }).filter((c) => c.label);
        const ev = { id: eid, chapter: String(d.chapter || "").slice(0, 30), title: String(d.title || "").slice(0, 60), narrative: String(d.text || "").slice(0, 420), prompt: String(d.prompt || "").slice(0, 90), anim: [ART.NAMES.includes(d.anim) ? d.anim : "crossroads", {}], choices, why: { text: "", evidence: [] }, tags: [] };
        const mid = last ? (d.endings || []).find((x) => x.kind === "mid" && x.title) : null;
        const ends = last ? (d.endings || []).filter((x) => x.kind !== "mid" && ids.includes(x.ind)).slice(0, 2).map((x) => ({ id: eid + "_" + (x.kind === "high" ? "h" : "l"), title: String(x.title || "").slice(0, 70), summary: String(x.summary || "").slice(0, 240), uncertain: [], if: x.kind === "high" ? { path: P, visited: eid, min: { [x.ind]: 55 } } : { path: P, visited: eid, max: { [x.ind]: 45 } }, anim: [x.kind === "high" ? "celebrate" : "storm", {}] })) : [];
        if (mid) ends.push({ id: eid + "_m", title: String(mid.title).slice(0, 70), summary: String(mid.summary || "").slice(0, 240), uncertain: [], if: { path: P, visited: eid }, anim: ["crossroads", {}] });
        this.putCase(cid, (cur) => { cur.events = Object.assign({}, cur.events, { [eid]: ev }); if (ends.length) cur.endings = [...ends, ...cur.endings]; });
      };
      const pr = job().finally(() => { delete this.pend[key]; });
      this.pend[key] = pr; return pr;
    },
    async buildOwn() {
      const q = this.own.q.trim(); if (q.length < 8 || this.own.busy) return;
      this.own = { q, busy: true, step: 1, err: "", caseId: null, stop: null };
      const L = this.lang; const id = "u" + Date.now().toString(36);
      const k = {
        id, custom: true, lang: L, title: q.slice(0, 90), question: q, category: this.t("own_h"), minutes: 4, blurb: q, profile: [], indicators: this.customInds(), stress: [], queries: [],
        anim: ["crossroads", {}], paths: [], events: {}, evidence: [], streaming: true,
        endings: [{ id: "mixed", title: this.t("mixed_t"), summary: this.t("mixed_s"), uncertain: [], anim: ["crossroads", { time: "night" }] }],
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
          this.putCase(id, (cur) => { cur.paths = [...cur.paths, { id: P, title: String(o.title || "").slice(0, 60), summary: String(o.summary || "").slice(0, 150), best: [o.best].filter(Boolean), costs: [o.cost].filter(Boolean), assumptions: [o.assume].filter(Boolean), start_event: P + "1", anim: [ART.NAMES.includes(o.anim) ? o.anim : "crossroads", {}], start: {} }]; });
          this.genMoment(id, P + "1").catch(() => {});
          this.own.step = 3;
          if (!went) { went = true; this.go("#/roads/" + id); }
        }
      };
      try {
        const r = await fetch(`${AI_URL}/roads?${REGION}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: L, question: q }) });
        if (r.status === 429) limited = true;
        if (!r.ok || !r.body) throw new Error("http " + r.status);
        const rd = r.body.getReader(); const dec = new TextDecoder();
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
    // ---------- compare ----------
    cmpRuns() { return this.cmpPick.map((id) => this.store.runs[id]).filter(Boolean); },
    toggleCmp(id) { const i = this.cmpPick.indexOf(id); if (i >= 0) this.cmpPick.splice(i, 1); else if (this.cmpPick.length < 3) this.cmpPick.push(id); },
    endTitle(r) { const k = this.caseById(r.caseId); const e = r.endingId && k.endings.find((x) => x.id === r.endingId); return e ? e.title : this.t("in_progress"); },
    split(runs) {
      if (runs.length < 2) return null; const [a, b] = runs;
      if (a.pathId !== b.pathId) return { at: this.t("roads_h"), a: this.pathOf(a).title, b: this.pathOf(b).title };
      for (let i = 0; i < Math.min(a.history.length, b.history.length); i++) if (a.history[i].choiceId !== b.history[i].choiceId) return { at: this.eventTitle(a, a.history[i].eventId), a: this.f(a.history[i].label), b: this.f(b.history[i].label) };
      return null;
    },

    // ---------- plan ----------
    planRun() { const rs = this.runsOf(this.route.id).filter((r) => r.history.length); return rs.filter((r) => r.status === "ended").pop() || rs.pop() || null; },
    quests() {
      const L = this.lang, id = this.route.id;
      const T = {
        career: { en: ["Write the three facts you most need about the role (terms, timeline, support) and ask for each in writing.", "Talk to two people who made a similar move; ask what surprised them about cost and language.", "Set a dated checkpoint: what evidence would make you commit, and what would make you stop?"], zh: ["写下你最需要确认的三件事（条款、时间线、支持），并要求书面回复。", "找两位做过类似选择的人聊聊，问他们在成本和语言上最意外的是什么。", "设一个有日期的检查点：什么证据会让你投入，什么会让你停下？"], vi: ["Viết ra ba điều bạn cần biết nhất về vị trí (điều khoản, thời gian, hỗ trợ) và yêu cầu trả lời bằng văn bản.", "Trò chuyện với hai người từng chuyển đi tương tự, hỏi điều gì làm họ bất ngờ về chi phí và ngôn ngữ.", "Đặt một mốc có ngày: bằng chứng nào khiến bạn cam kết, bằng chứng nào khiến bạn dừng?"] },
        startup: { en: ["Book five customer conversations; ask what they did the last time they had this problem.", "Run the smallest paid test you can: a pre-order, a pilot, or a manual version.", "Write the number that would make you stop, the number that would make you go full time, and a date to look."], zh: ["约五次客户访谈，问他们上一次遇到这个问题时做了什么。", "做最小的付费测试：预订、试点，或人工版本。", "写下让你停下的数字、让你全职投入的数字，以及查看的日期。"], vi: ["Hẹn năm cuộc trò chuyện với khách hàng, hỏi họ đã làm gì lần gần nhất gặp vấn đề này.", "Chạy thử nghiệm trả phí nhỏ nhất: đặt trước, thí điểm hoặc bản thủ công.", "Viết con số khiến bạn dừng, con số khiến bạn làm toàn thời gian, và ngày xem lại."] },
        masters: { en: ["Email two alumni; ask where graduates actually end up and what the total cost was.", "Build a one-page budget with your own numbers and a plan B for funding.", "Compare two programmes on the same five criteria; write what would change your mind."], zh: ["给两位校友发邮件，问毕业生实际去向和总花费。", "用自己的数字做一页预算，并准备资金的备选方案。", "用同样的五项标准比较两个项目，写下什么会让你改变主意。"], vi: ["Gửi email cho hai cựu sinh viên, hỏi họ thực tế đi đâu sau khi tốt nghiệp và tổng chi phí.", "Lập ngân sách một trang bằng số của bạn và phương án B cho tài chính.", "So sánh hai chương trình theo cùng năm tiêu chí, viết ra điều gì sẽ làm bạn đổi ý."] },
        any: { en: ["Write down the one fact that would change your mind, and find someone who knows it.", "Try a small, reversible version of one road for a few weeks.", "Pick a date to decide, and what you will look at on that day."], zh: ["写下一件会改变你想法的事实，并找到了解它的人。", "用几周时间，试一个小规模、可撤回的版本。", "定一个做决定的日期，以及那天要看的依据。"], vi: ["Viết ra một sự thật có thể làm bạn đổi ý, và tìm người biết về nó.", "Thử một phiên bản nhỏ, có thể quay lại, của một con đường trong vài tuần.", "Chọn ngày quyết định, và những gì bạn sẽ xem vào ngày đó."] },
      };
      const k = this.kase, run = k.custom && this.planRun();
      if (run) {
        const road = this.pathOf(run) || {};
        const mine = [["q_check", (road.assumptions || [])[0]], ["q_try", road.title], ["q_cost", (road.costs || [])[0]]];
        return mine.map(([key, a], i) => ({ id: i, when: [this.t("d7"), this.t("d30"), this.t("d90")][i], text: a ? this.t(key, { a }) : (T.any[L] || T.any.en)[i] }));
      }
      const set = T[id] || T.any; return (set[L] || set.en).map((text, i) => ({ id: i, when: [this.t("d7"), this.t("d30"), this.t("d90")][i], text }));
    },
    questDone(i) { return !!((this.store.quests || {})[this.route.id] || {})[i]; },
    toggleQuest(i) { this.store.quests = this.store.quests || {}; const q = this.store.quests[this.route.id] = this.store.quests[this.route.id] || {}; q[i] = !q[i]; this.store.quests = Object.assign({}, this.store.quests); this.save(); },
    checks(run) { const k = this.caseById(run.caseId); const ids = new Set(); for (const h of run.history) for (const id of ((k.events[h.eventId] || {}).why || {}).evidence || []) ids.add(id); return [...ids].map((id) => k.evidence.find((e) => e.id === id)).filter(Boolean).slice(0, 5); },
    planText() {
      const r = this.planRun(); const k = this.kase; if (!r) return "";
      const L = ["WHAT IF? · " + this.f(k.title), "", this.pathOf(r).title + (this.endTitle(r) ? " → " + this.endTitle(r) : "")];
      for (const h of r.history) L.push("- " + this.eventTitle(r, h.eventId) + ": " + this.f(h.label));
      L.push("", this.t("plan_h")); for (const q of this.quests()) L.push(`[ ] ${q.when}: ${q.text}`);
      const c = this.checks(r); if (c.length) { L.push("", this.t("check_h")); for (const x of c) L.push("- " + x.claim); }
      L.push("", this.t("plan_disclaimer")); return L.join("\n");
    },
    async copyPlan() { try { await navigator.clipboard.writeText(this.planText()); this.copied = true; setTimeout(() => (this.copied = false), 1600); } catch (e) { window.prompt("", this.planText()); } },
  };
}
window.app = app;
