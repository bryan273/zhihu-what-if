/* WHAT IF? v7 Application Shell (Alpine.js + Hash Routes + Full-Screen Three.js 3D World).
 * Engine: static/engine.js (seeded probabilistic v2). 3D World: static/world3d.js (Three.js + SVG fallback).
 * AI: whatif-ai Edge Function (deep intake, multi-keyword Zhihu, 6-turn pushback, personalized conclusion). */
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

let _worldHero = null;
let _worldPlay = null;

function app() {
  return {
    lang: "en", cases: {}, catalog: [], cat: "all", ready: false, loadErr: false, route: { name: "home", id: null, run: null }, menu: false,
    catMenu: false, searchQ: "", myTab: "all",
    store: { profiles: {}, runs: {}, custom: {}, lang: null, quests: {}, savedIds: [] },
    ai: { ok: false, zhihu: false, checked: false, v7: false }, srcs: {}, hots: {}, zd: { key: "", state: "idle", text: "" },
    setup: { step: 0, draft: {} }, stress: false, starting: null, roadErr: null, pend: {},
    beat: null, waitNext: false, hoverChoice: null, more: false, expPost: {},
    concluding: false, has3d: false, walking: false,
    ask: { open: false, msgs: [], q: "", busy: false },
    own: { q: "", lang: "en", busy: false, step: 0, err: "", caseId: null, stop: null },
    prog: { kind: "", pct: 0, idx: 0, label: "", steps: [], _tm: null },
    adm: { loading: false, err: "", days: 30, cur: "USD", q: "", data: null, openCid: "", tab: "cases", token: "", email: "", pass: "", authed: false, loginErr: "", loginBusy: false },
    auth: { open: false, mode: "login", username: "", password: "", busy: false, err: "", user: null, token: "", syncing: false, syncedAt: "", _tm: null },
    share: { open: false, mode: "result", dataUrl: "", text: "", copied: false, opts: null, caseId: "" },
    pubList: [], zhFilter: "all", showOrigZh: {},
    cmpPick: [], copied: false,

    async init() {
      this.has3d = !!(window.WhatIfWorld3D && window.WhatIfWorld3D.available());
      this.load();
      this.loadAuthSession();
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
      this.loadPublic();
      if (this.auth.token) this.syncFromCloud();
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
      if (this.auth && this.auth.token) this.scheduleCloudSave();
    },
    recover() {
      const all = Object.assign({}, this.store.custom);
      for (const [id, k] of Object.entries(all)) {
        if (!k.streaming) continue;
        if (k.paths.length || (k.profile && k.profile.length)) k.streaming = false;
        else delete all[id];
      }
      this.store.custom = all; this.save();
    },
    async loadCases() {
      this.ready = false; this.loadErr = false;
      try {
        const out = {}; const v = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
        const catR = await fetch(`static/data/${this.lang}/catalog.json${v}`);
        if (catR.ok) this.catalog = await catR.json();
        await Promise.all(CASE_IDS.map(async (id) => {
          let r = await fetch(`static/data/${this.lang}/${id}.json${v}`);
          if (!r.ok && this.lang !== "en") r = await fetch(`static/data/en/${id}.json${v}`);
          if (!r.ok) throw new Error(id);
          out[id] = await r.json();
        }));
        this.cases = out; this.ready = true;
      } catch (e) { this.loadErr = true; }
    },
    async ensureCase(id) {
      if (!id || this.caseById(id)) return true;
      const v = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
      try {
        let r = await fetch(`static/data/${this.lang}/${id}.json${v}`);
        if (!r.ok && this.lang !== "en") r = await fetch(`static/data/en/${id}.json${v}`);
        if (!r.ok) return false;
        const data = await r.json();
        this.cases = Object.assign({}, this.cases, { [id]: data });
        return true;
      } catch (e) { return false; }
    },
    filteredCatalog() {
      if (!this.catalog.length) return CASE_IDS.map((id) => this.cases[id]).filter(Boolean);
      return this.cat === "all" ? this.catalog : this.catalog.filter((x) => x.cat === this.cat);
    },
    catList() {
      return ["career_power", "love_relationships", "marriage_family", "money_survival", "ethics_dilemmas", "identity_life", "unexpected_situations"];
    },
    catItems(slug) { return this.catalog.filter((x) => x.cat === slug); },
    catCount(slug) { return this.catItems(slug).length; },
    catalogItem(id) { return this.catalog.find((x) => x.id === id) || null; },
    featuredItems() {
      const f = this.catalog.filter((x) => x.featured);
      const extra = this.catalog.find((x) => x.id === "aging_parents" && !x.featured);
      return extra ? [...f, extra] : f;
    },
    popularItems() {
      const featIds = new Set(this.featuredItems().map((x) => x.id));
      return this.catalog.filter((x) => x.popular && !featIds.has(x.id));
    },
    recentItems() {
      const exclude = new Set([
        ...this.featuredItems().map((x) => x.id),
        ...this.popularItems().slice(0, 4).map((x) => x.id),
      ]);
      const rec = this.catalog.filter((x) => x.recent && !exclude.has(x.id));
      if (rec.length >= 6) return rec;
      const filler = this.catalog.filter((x) => !exclude.has(x.id) && !rec.some((r) => r.id === x.id));
      return [...rec, ...filler].slice(0, 6);
    },
    displayTitle(k) {
      if (!k) return "";
      const item = this.catalogItem(k.id);
      return (item && item.title) || this.f(k.title, k.id);
    },
    searchResults() {
      const q = (this.searchQ || "").trim().toLowerCase();
      if (!q) return this.catalog;
      return this.catalog.filter((x) => `${x.title} ${x.blurb} ${x.category} ${x.cat}`.toLowerCase().includes(q));
    },
    activeRuns() { return this.allRuns().filter((r) => r.status === "active"); },
    doneRuns() { return this.allRuns().filter((r) => r.status === "ended"); },
    activeRunFor(cid) { return this.activeRuns().find((r) => r.caseId === cid) || null; },
    isSaved(cid) { return Array.isArray(this.store.savedIds) && this.store.savedIds.includes(cid); },
    toggleSave(cid) {
      if (!cid) return;
      const list = Array.isArray(this.store.savedIds) ? this.store.savedIds.slice() : [];
      const i = list.indexOf(cid);
      if (i >= 0) list.splice(i, 1); else list.unshift(cid);
      this.store.savedIds = list;
      this.save();
    },
    savedCatalogItems() {
      const ids = Array.isArray(this.store.savedIds) ? this.store.savedIds : [];
      return ids.map((id) => this.catalogItem(id) || this.caseById(id)).filter(Boolean);
    },
    myCount() { return this.activeRuns().length + this.savedCatalogItems().length + this.customCases().length + this.doneRuns().length; },
    scrollToHow() {
      const el = document.getElementById("how-it-works");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    },
    heroVisual() { return ART && ART.heroVisual ? ART.heroVisual() : this.heroViz(); },
    stepVisual(n) { return ART && ART.stepVisual ? ART.stepVisual(n) : ""; },
    async health() {
      try {
        const r = await fetch(AI_URL + "/health?" + REGION, { cache: "no-store" });
        const j = await r.json();
        this.ai = { ok: !!j.llm, zhihu: !!j.zhihu, checked: true, v7: Number(j.v || 0) >= 7 };
      } catch (e) {
        this.ai = { ok: false, zhihu: false, checked: true, v7: false };
      }
      this.zhihuFor(this.route.name);
    },

    // ---------- 3D World Lifecycle ----------
    dispose3d() {
      if (_worldHero) { _worldHero.dispose(); _worldHero = null; }
      if (_worldPlay) { _worldPlay.dispose(); _worldPlay = null; }
    },
    mount3dFor(name) {
      this.dispose3d();
      if (!this.has3d || !window.WhatIfWorld3D) return;
      this.$nextTick(() => {
        setTimeout(() => {
          if (this.route.name !== name) return;
          if (name === "home") {
            const el = document.getElementById("hero3d");
            if (el) _worldHero = window.WhatIfWorld3D.mountHero(el);
          } else if (name === "play" && this.hasRun) {
            const el = document.getElementById("play3d");
            if (el) {
              const ev = this.ev(), path = this.pathOf(this.run);
              const zone = (ev && ev.zone) || (path && path.zone) || "home_desk";
              const action = (ev && ev.action) || "look_horizon";
              const mood = (ev && ev.mood) || (path && path.mood) || "day";
              const actor = (ev && ev.actorMode) || (path && path.actorMode) || (this.kase.duo ? "duo_close" : "solo");
              const prop = (ev && ev.prop) || (path && path.prop) || "none";
              _worldPlay = window.WhatIfWorld3D.mountPlay(el, zone, action, mood, actor, prop);
            }
          }
        }, 40);
      });
    },
    heroLook(idx) { if (_worldHero) _worldHero.lookAtPath(idx); },
    onHoverChoice(c, idx) {
      this.hoverChoice = c;
      if (!_worldPlay) return;
      if (!c) { _worldPlay.preview("", 1); return; }
      const ds = Object.values(c.deltas || {}).filter(Boolean);
      const pos = ds.filter((v) => v > 0).length, neg = ds.filter((v) => v < 0).length;
      const react = pos && !neg ? "up" : neg && !pos ? "down" : ds.length ? "mix" : "";
      _worldPlay.preview(react, idx);
    },

    // ---------- Routing ----------
    async parse() {
      const parts = (location.hash || "#/").replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
      const name = parts[0] || "home";
      const id = parts[1] || null;
      if (name === "public" && id) {
        const ok = await this.openPublicCase(id);
        if (ok) { this.go("#/roads/" + id); return; }
      }
      if (id && !this.caseById(id) && ["scenario", "setup", "voices", "roads", "play", "compare"].includes(name)) {
        await this.ensureCase(id);
      }
      this.route = { name, id, run: parts[2] || null };
      this.menu = false; this.catMenu = false; this.ask.open = false; this.beat = null; this.waitNext = false;
      this.hoverChoice = null; this.more = false; this.expPost = {};
      if (name === "setup" && this.hasCase) this.startSetup();
      if (name === "own" && !this.own.q.trim() && !this.own.busy) this.own.lang = this.lang;
      if (name === "admin") this.loadAdmin();
      this.zhihuFor(name);
      if (name === "compare" && this.hasCase) {
        this.cmpPick = this.runsOf(this.route.id).filter((r) => r.history.length).slice(-3).map((r) => r.id);
      }
      if (name === "play" && this.hasRun) {
        this.ask.msgs = [];
        if (this.run.status === "ended" && this.kase.custom && !this.run.conclusion) this.loadConclusion();
      }
      this.mount3dFor(name);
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
    customCases() {
      return Object.values(this.store.custom || {}).filter((k) => k && k.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
    delCustom(id) {
      delete this.store.custom[id];
      for (const [rid, r] of Object.entries(this.store.runs)) if (r.caseId === id) delete this.store.runs[rid];
      this.store.custom = Object.assign({}, this.store.custom);
      this.save();
    },

    // ---------- Scenes & Visualizations ----------
    heroViz() { return VIZ ? VIZ.heroCanvas() : ""; },
    trajectorySvg() { return VIZ && this.hasRun ? VIZ.trajectoryMap(this.kase, this.run, this.runsOf(this.kase.id)) : ""; },
    cmpSpark(indId) {
      if (!VIZ) return "";
      const rs = this.cmpRuns();
      const colors = ["#2563EB", "#10B981", "#D97706"];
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
      const opts = Object.assign({}, spec[1] || {}, extra || {});
      if (which === "cover" || which === "path") {
        const catSlug = k.cat || (this.catalogItem(k.id) || {}).cat;
        if (catSlug) opts.cat = catSlug;
      }
      return ART.scene(spec[0], null, opts, "");
    },
    stage() {
      const k = this.kase, r = this.run;
      const extra = {};
      if (this.beat && this.beat.outcomeBand) extra.react = this.beat.outcomeBand;
      else if (this.hoverChoice) {
        const ds = Object.values(this.hoverChoice.deltas || {}).filter(Boolean);
        const pos = ds.filter((v) => v > 0).length, neg = ds.filter((v) => v < 0).length;
        extra.react = pos && !neg ? "up" : neg && !pos ? "down" : ds.length ? "mix" : "";
      }
      if (r.status === "active") return this.sceneFor(k, "event", r.eventId, extra);
      if (!r.endingId) return this.sceneFor(k, "cover", null, extra);
      return this.sceneFor(k, "ending", r.endingId, extra);
    },
    hoverPreview(indId) {
      if (this.beat || !this.hoverChoice || this.run.status !== "active") return 0;
      return Number((this.hoverChoice.deltas || {})[indId] || 0);
    },
    shortNarrative(text) {
      if (!text) return "";
      const s = String(text).trim();
      const parts = s.match(/[^.!?。！？]+[.!?。！？]+/g);
      if (parts && parts.length > 2) return parts.slice(0, 2).join(" ").trim();
      if (parts && parts.length === 2 && s.length > 180) return parts[0].trim();
      if (s.length > 180) return s.slice(0, 178).trim() + "...";
      return s;
    },
    hasLongNarrative(text) {
      if (!text) return false;
      return this.shortNarrative(text).length + 12 < String(text).trim().length;
    },
    icon(ind, size) { const kind = ART.kindOf(ind); return `<span class="si" style="color:${ART.COLOR[kind] || "#2563EB"}">${ART.icon(kind, size)}</span>`; },
    choiceThumb(c, idx) { return ART && ART.choiceThumb ? ART.choiceThumb(c, idx, this.choices()) : ""; },
    wiIcon() { return ART.wiIcon(); },

    // ---------- v10 Animated AI Progress Bar Controller ----------
    startProg(kind, label, steps) {
      if (this.prog._tm) clearInterval(this.prog._tm);
      this.prog = { kind, pct: 8, idx: 0, label: label || "", steps: steps || [], _tm: null };
      this.prog._tm = setInterval(() => {
        if (this.prog.kind !== kind) return;
        const rem = 93 - this.prog.pct;
        const inc = Math.max(0.8, rem * 0.085);
        this.prog.pct = Math.min(93, Math.round((this.prog.pct + inc) * 10) / 10);
        if (this.prog.steps.length) {
          this.prog.idx = Math.min(this.prog.steps.length - 1, Math.floor((this.prog.pct / 95) * this.prog.steps.length));
        }
      }, 220);
    },
    stopProg(kind) {
      if (kind && this.prog.kind !== kind) return;
      if (this.prog._tm) clearInterval(this.prog._tm);
      this.prog = { kind: "", pct: 0, idx: 0, label: "", steps: [], _tm: null };
    },
    clampOwnQ() {
      if (this.own.q && this.own.q.length > 2000) this.own.q = this.own.q.slice(0, 2000);
    },
    stakesText(k) {
      const sp = k && k.stakesProfile;
      if (!sp) return "";
      return [
        sp.underlyingIntention && `Intention: ${sp.underlyingIntention}`,
        sp.coreTradeoff && `Core trade-off: ${sp.coreTradeoff}`,
        sp.desiredGain && `Wants to gain: ${sp.desiredGain}`,
        (sp.wantsToProtect || []).length && `Protects: ${sp.wantsToProtect.join(", ")}`,
        (sp.standsToLose || []).length && `Could lose: ${sp.standsToLose.join(", ")}`,
        (sp.vulnerabilities || []).length && `Vulnerabilities: ${sp.vulnerabilities.join(", ")}`,
      ].filter(Boolean).join(" | ").slice(0, 1400);
    },

    // ---------- v11 Admin Login, Telemetry & Users Console (#/admin) ----------
    async adminLoginSubmit() {
      this.adm.loginBusy = true; this.adm.loginErr = "";
      try {
        const r = await fetch(`${AI_URL}/admin/login?${REGION}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: this.adm.email, password: this.adm.pass }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok || !j.token) throw new Error(j.error || "Invalid admin credentials");
        this.adm.token = j.token; this.adm.authed = true; this.adm.pass = "";
        try { localStorage.setItem("wi_adm_tok", j.token); } catch (e) { /* blocked */ }
        await this.loadAdmin();
      } catch (e) { this.adm.loginErr = String(e.message || e); }
      this.adm.loginBusy = false;
    },
    adminLogout() {
      this.adm.token = ""; this.adm.authed = false; this.adm.data = null;
      try { localStorage.removeItem("wi_adm_tok"); } catch (e) { /* blocked */ }
    },
    async loadAdmin() {
      if (!this.adm.token) {
        try { this.adm.token = localStorage.getItem("wi_adm_tok") || ""; } catch (e) { /* blocked */ }
      }
      if (!this.adm.token) { this.adm.authed = false; this.adm.loading = false; return; }
      this.adm.loading = true; this.adm.err = "";
      try {
        const r = await fetch(`${AI_URL}/admin?days=${this.adm.days}&${REGION}`, {
          cache: "no-store", headers: { "x-whatif-admin": this.adm.token },
        });
        const j = await r.json().catch(() => ({}));
        if (r.status === 401) { this.adminLogout(); this.adm.loading = false; return; }
        if (!r.ok || !j.ok) throw new Error(j.error || "http " + r.status);
        this.adm.authed = true;
        this.adm.data = j;
      } catch (e) { this.adm.err = String(e.message || e); }
      this.adm.loading = false;
    },
    fmtMoney(usd) {
      const n = Number(usd || 0);
      const fx = (this.adm.data && this.adm.data.fx) || { USD: 1, CNY: 7.25, IDR: 16500, VND: 25800 };
      const c = this.adm.cur || "USD";
      const v = n * (fx[c] || 1);
      if (c === "IDR") return "Rp " + Math.round(v).toLocaleString("en-US");
      if (c === "VND") return Math.round(v).toLocaleString("en-US") + " ₫";
      if (c === "CNY") return "¥" + (v < 0.1 ? v.toFixed(4) : v.toFixed(2));
      return "$" + (v < 0.01 ? v.toFixed(5) : v.toFixed(4));
    },
    filteredAdminCases() {
      const list = (this.adm.data && this.adm.data.cases) || [];
      const q = (this.adm.q || "").trim().toLowerCase();
      if (!q) return list;
      return list.filter((c) => JSON.stringify([c.cid, c.visitor, c.lang, c.question, c.reframedTitle]).toLowerCase().includes(q));
    },

    // ---------- v11 Simple Account Auth & Cloud Sync (No Verification Needed) ----------
    loadAuthSession() {
      try {
        const tok = localStorage.getItem("wi_user_tok") || "";
        const usr = JSON.parse(localStorage.getItem("wi_user_obj") || "null");
        if (tok && usr && usr.username) { this.auth.token = tok; this.auth.user = usr; }
      } catch (e) { /* blocked */ }
    },
    async submitAuth() {
      this.auth.busy = true; this.auth.err = "";
      const ep = this.auth.mode === "register" ? "auth/register" : "auth/login";
      try {
        const r = await fetch(`${AI_URL}/${ep}?${REGION}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: this.auth.username, password: this.auth.password }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok || !j.token) throw new Error(j.error || "Authentication failed");
        this.auth.token = j.token; this.auth.user = j.user; this.auth.password = ""; this.auth.open = false;
        try { localStorage.setItem("wi_user_tok", j.token); localStorage.setItem("wi_user_obj", JSON.stringify(j.user)); } catch (e) { /* blocked */ }
        await this.syncFromCloud();
        await this.syncToCloud();
      } catch (e) { this.auth.err = String(e.message || e); }
      this.auth.busy = false;
    },
    logout() {
      this.auth.token = ""; this.auth.user = null; this.auth.syncedAt = "";
      try { localStorage.removeItem("wi_user_tok"); localStorage.removeItem("wi_user_obj"); } catch (e) { /* blocked */ }
    },
    scheduleCloudSave() {
      if (this.auth._tm) clearTimeout(this.auth._tm);
      this.auth._tm = setTimeout(() => this.syncToCloud(), 1400);
    },
    async syncFromCloud() {
      if (!this.auth.token) return;
      this.auth.syncing = true;
      try {
        const r = await fetch(`${AI_URL}/sync/load?${REGION}`, { headers: { "x-whatif-token": this.auth.token }, cache: "no-store" });
        const j = await r.json().catch(() => ({}));
        if (r.status === 401) { this.logout(); return; }
        if (j.ok && j.state) {
          this.store.custom = Object.assign({}, j.state.custom || {}, this.store.custom || {});
          this.store.runs = Object.assign({}, j.state.runs || {}, this.store.runs || {});
          try { localStorage.setItem(STORE, JSON.stringify(this.store)); } catch (e) { /* blocked */ }
          this.auth.syncedAt = j.savedAt || new Date().toISOString();
        }
      } catch (e) { /* offline */ }
      this.auth.syncing = false;
    },
    async syncToCloud() {
      if (!this.auth.token) return;
      this.auth.syncing = true;
      try {
        const r = await fetch(`${AI_URL}/sync/save?${REGION}`, {
          method: "POST", headers: { "Content-Type": "application/json", "x-whatif-token": this.auth.token },
          body: JSON.stringify({ custom: this.store.custom || {}, runs: this.store.runs || {} }),
        });
        const j = await r.json().catch(() => ({}));
        if (j.ok) this.auth.syncedAt = j.savedAt || new Date().toISOString();
      } catch (e) { /* offline */ }
      this.auth.syncing = false;
    },

    // ---------- v11 Private-by-Default & Opt-in Public Community ----------
    async loadPublic() {
      try {
        const r = await fetch(`${AI_URL}/public/list?${REGION}`, { cache: "no-store" });
        const j = await r.json().catch(() => ({}));
        if (j.ok && Array.isArray(j.items)) this.pubList = j.items;
      } catch (e) { /* offline */ }
    },
    async openPublicCase(id) {
      if (this.caseById(id)) return true;
      try {
        const r = await fetch(`${AI_URL}/public/get?id=${encodeURIComponent(id)}&${REGION}`, { cache: "no-store" });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok || !j.kase) return false;
        this.cases = Object.assign({}, this.cases, { [id]: j.kase });
        return true;
      } catch (e) { return false; }
    },
    async togglePublic(cid) {
      const k = this.caseById(cid);
      if (!k || !k.custom) return;
      const nextVis = k.visibility === "public" ? "private" : "public";
      try {
        const headers = { "Content-Type": "application/json" };
        if (this.auth.token) headers["x-whatif-token"] = this.auth.token;
        const r = await fetch(`${AI_URL}/public/publish?${REGION}`, {
          method: "POST", headers,
          body: JSON.stringify({ cid, visibility: nextVis, author: (this.auth.user && this.auth.user.display) || "Community", kase: k }),
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          this.putCase(cid, (cur) => { cur.visibility = nextVis; });
          this.loadPublic();
          if (this.share.open && this.share.caseId === cid) this.refreshShare();
        }
      } catch (e) { /* ignore */ }
    },
    filteredSources() {
      const items = this.src().items || [];
      if (!this.zhFilter || this.zhFilter === "all") return items;
      return items.filter((x) => (x.type || "experience") === this.zhFilter);
    },

    // ---------- v11 Watermarked Share Card PNG & Direct Share to Zhihu ----------
    openShare(kOverride) {
      const k = kOverride || this.kase;
      const r = this.hasRun && this.run.caseId === k.id ? this.run : null;
      const end = r && r.status === "ended" ? this.ending() : null;
      const road = r ? this.pathOf(r) : null;
      const shareUrl = (k.custom && k.visibility === "public")
        ? `https://getunfoldia.com/whatif/#/public/${k.id}`
        : (k.custom ? "https://getunfoldia.com/whatif/" : `https://getunfoldia.com/whatif/#/scenario/${k.id}`);
      const metrics = (k.indicators || []).slice(0, 5).map((ind) => ({
        id: ind.id, label: ind.label || ind.id, value: r ? (r.vars[ind.id] ?? 50) : (ind.start ?? 50),
      }));
      this.share.caseId = k.id;
      this.share.mode = end ? "result" : "ask";
      this.share.copied = false;
      this.share.opts = {
        lang: k.custom ? k.lang : this.lang,
        caseTitle: k.title,
        question: k.question || k.title,
        roadTitle: road ? road.title : "",
        badge: end ? (end.classification || "SIMULATION OUTCOME") : "WHAT IF? DILEMMA",
        endTitle: end ? end.title : k.title,
        headline: end ? (end.headline || end.title) : k.title,
        insight: end ? (end.deeperInsight || end.summary || "") : (k.blurb || k.question || ""),
        gained: end ? (end.gained || []) : [],
        sacrificed: end ? (end.sacrificed || []) : [],
        metrics,
        shareUrl,
      };
      this.share.open = true;
      this.refreshShare();
    },
    refreshShare() {
      if (!this.share.opts || !window.WhatIfShare) return;
      const k = this.caseById(this.share.caseId);
      if (k && k.custom) {
        this.share.opts.shareUrl = k.visibility === "public"
          ? `https://getunfoldia.com/whatif/#/public/${k.id}`
          : "https://getunfoldia.com/whatif/";
      }
      const { dataUrl } = window.WhatIfShare.renderCard(this.share.opts);
      this.share.dataUrl = dataUrl;
      this.share.text = window.WhatIfShare.buildZhihuPost(this.share.opts, this.share.mode);
    },
    downloadSharePng() {
      if (!this.share.opts || !window.WhatIfShare) return;
      window.WhatIfShare.downloadPng(this.share.opts, `whatif-${this.share.caseId || "card"}.png`);
    },
    async copySharePng() {
      if (!this.share.opts || !window.WhatIfShare) return;
      const ok = await window.WhatIfShare.copyPng(this.share.opts);
      this.share.copied = ok;
      if (!ok) this.downloadSharePng();
    },
    async copyAndOpenZhihu() {
      try { await navigator.clipboard.writeText(this.share.text || ""); } catch (e) { /* fallback */ }
      this.share.copied = true;
      const target = this.share.mode === "ask" ? "https://www.zhihu.com/question/ask" : "https://www.zhihu.com/write";
      window.open(target, "_blank", "noopener,noreferrer");
    },

    // ---------- Setup (Snappy 1-Question-Per-Screen) ----------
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
      else this.go(this.kase.custom ? "#/own" : "#/scenario/" + this.kase.id);
    },
    toggleMulti(f, v) {
      const a = Array.isArray(this.setup.draft[f.id]) ? this.setup.draft[f.id] : (this.setup.draft[f.id] = []);
      const i = a.indexOf(v);
      if (i >= 0) a.splice(i, 1);
      else if (!f.max || a.length < f.max) a.push(v);
    },
    countries() { return COUNTRIES[this.lang] || COUNTRIES.en; },
    finishSetup() {
      const k = this.kase;
      this.store.profiles[k.id] = JSON.parse(JSON.stringify(this.setup.draft));
      this.save();
      if (k.custom && !k.paths.length && !k.streaming) this.streamCustomRoads(k.id);
      this.go("#/voices/" + k.id);
    },
    async beginCase(id) {
      await this.ensureCase(id);
      const k = this.caseById(id); if (!k) return;
      if (k.custom && k.paths && k.paths.length) this.go("#/roads/" + id);
      else if (k.profile && k.profile.length) this.go("#/setup/" + id);
      else this.go("#/voices/" + id);
    },

    // ---------- Zhihu APIs + Action-Relevant Matching ----------
    voiceTypeColor(t) { return { opportunity: "#2563EB", challenge: "#D97706", risk: "#EF4444", contradiction: "#6366F1", experience: "#10B981", open_question: "#64748B" }[t] || "#64748B"; },
    zhihuFor(name) {
      if (!this.ai.zhihu) return;
      if (name === "home" || name === "explore") this.loadHot();
      if (["scenario", "setup", "voices", "roads", "play"].includes(name) && this.hasCase) this.loadSources(this.route.id);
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
        const d = await zhCall("sources", { cid: k.id, lang: k.custom ? k.lang : this.lang, question: k.question || k.title, queries: k.custom ? [] : (k.queries || []).slice(0, 6) });
        const items = (d.items || []).filter((x) => /^https:\/\//.test(x.url)).slice(0, 15);
        this.putSrc(key, { state: items.length ? "ok" : "empty", items, at: d.at });
        if (k.custom && items.length) this.putCase(cid, (c) => { c.zh = { items, at: d.at }; });
      } catch (e) { this.putSrc(key, { state: e.limit ? "limit" : "err", items: [] }); }
    },
    srcNotes(k) {
      const s = k.custom && k.zh ? k.zh.items : (this.srcs[this.srcKey(k.id)] || {}).items || [];
      return (s.length ? s : this.cardPosts(k)).filter((x) => x.claim).slice(0, 5).map((x) => x.claim).join(" | ").slice(0, 900);
    },
    cardPosts(k) {
      return (k.evidence || []).filter((e) => e.source_url).map((e) => ({
        id: e.id, url: e.source_url, title: e.source_title, claim: e.claim,
        detail: e.detail || e.claim, author: e.author_name, tags: e.tags || [],
      }));
    },
    showAngles() { return !this.kase.custom || ["off", "empty", "err", "limit"].includes(this.src().state); },
    /** Rank & return 2-3 genuinely relevant Zhihu posts for the current event + chosen action (never modulo!) */
    relevantPosts(ev, choice) {
      const live = (this.src().items || []).filter((x) => x.claim);
      const cards = this.cardPosts(this.kase);
      const pool = [];
      const seen = new Set();
      for (const x of [...live, ...cards]) {
        const u = x.url || x.id;
        if (!u || seen.has(u)) continue;
        seen.add(u); pool.push(x);
      }
      if (!pool.length) return [];
      const evIds = new Set(((ev && ev.why && ev.why.evidence) || []));
      const kwSet = new Set([
        ...((choice && choice.zhTags) || []),
        ...((ev && ev.tags) || []),
        ...String((choice && choice.label) || "").toLowerCase().split(/\W+/),
        ...String((ev && ev.title) || "").toLowerCase().split(/\W+/),
      ].filter((w) => w && w.length >= 3));

      const scored = pool.map((p, idx) => {
        let score = 0;
        if (p.id && evIds.has(p.id)) score += 10;
        const pTags = (p.tags || []).map((t) => String(t).toLowerCase());
        const blob = (p.claim + " " + (p.detail || "") + " " + (p.title || "")).toLowerCase();
        for (const kw of kwSet) {
          if (pTags.includes(kw)) score += 5;
          else if (blob.includes(kw)) score += 2;
        }
        return { p, score, idx };
      }).sort((a, b) => b.score - a.score || a.idx - b.idx);
      return scored.slice(0, 3).map((x) => x.p);
    },
    togglePost(key) { this.expPost = Object.assign({}, this.expPost, { [key]: !this.expPost[key] }); },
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
        this.startProg("start", this.t("prog_start_h"), [this.t("prog_intake_1"), this.t("prog_start_h"), this.t("prog_intake_4")]);
        try { await this.genMoment(k.id, p.start_event); } catch (e) { /* retry */ }
        this.stopProg("start");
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
    prefetchCustom() { /* Smart Beat-Time Prefetch: only generate chosen branch on choose() to save ~58% tokens */ },
    async choose(cid) {
      if (this.beat || this.waitNext) return;
      const k = this.kase, run = this.run, ev = this.ev(); if (!ev) return;
      const c = this.choices().find((x) => x.id === cid); if (!c) return;
      this.hoverChoice = null; this.more = false; this.expPost = {};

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

      // Move 3D Protagonist (+ Companion in Duo mode) & spawn story prop!
      const nextEv = !defer && this.run.eventId ? k.events[this.run.eventId] : null;
      const targetZone = c.zone || (nextEv && nextEv.zone) || (ev && ev.zone) || "transit_bridge";
      const targetAct = c.action || (nextEv && nextEv.action) || "look_horizon";
      const targetMood = c.mood || (nextEv && nextEv.mood) || "day";
      const targetActor = c.actorMode || (nextEv && nextEv.actorMode) || (ev && ev.actorMode) || (k.duo ? "duo_close" : "solo");
      const targetProp = c.prop || (nextEv && nextEv.prop) || (ev && ev.prop) || "none";
      if (_worldPlay) {
        _worldPlay.walkTo(targetZone, targetAct, targetMood, targetActor, targetProp);
        _worldPlay.preview((h && h.outcomeBand) || c.band || "moderate", 1);
        this.walking = true;
        setTimeout(() => { this.walking = false; }, 650);
      }

      const why = ((ev.why || {}).text || "");
      this.beat = {
        cid: defer ? cid : null,
        wait: false,
        label: this.f(c.label),
        tradeoff: this.f(c.tradeoff),
        outcomeTitle: (h && h.outcomeTitle) || c.outcomeTitle || null,
        outcomeText: (h && h.outcomeText) || c.outcomeText || "",
        outcomeBand: (h && h.outcomeBand) || c.band || "moderate",
        snapshot: h ? h.probabilitySnapshot : null,
        zhPosts: this.relevantPosts(ev, c),
        deltas,
        wi: "",
        wiAi: false,
        wiBusy: this.ai.ok && k.custom && !c.outcomeText,
        fallback: why,
      };
      if (this.beat.wiBusy) {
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
          this.startProg("moment", this.t("prog_next_h"), []);
          try { await this.genMoment(k.id, c.next); } catch (e) { /* handled */ }
          this.stopProg("moment");
          b.wait = false;
          if (!this.caseById(k.id).events[c.next]) { b.failed = true; return; }
        }
        if (this.beat !== b) return;
        const next = E.choose(this.caseById(k.id), this.run, b.cid);
        this.store.runs[next.id] = next; this.save();
      }
      this.beat = null;
      this.hoverChoice = null; this.more = false;
      if (this.run.status === "ended") {
        if (_worldPlay) _worldPlay.walkTo("horizon_overlook", "look_horizon", "dawn");
        if (this.kase.custom && this.ai.v7 && !this.run.conclusion) this.loadConclusion();
      } else {
        this.prefetchCustom();
      }
    },
    atMilestone() {
      return this.run.status === "active" && (this.run.history.length === 4 || this.run.history.length === 7);
    },
    finishNow() {
      if (!this.hasRun) return;
      const b = this.beat;
      let curRun = this.run;
      if (b && b.cid) {
        curRun = E.choose(this.caseById(this.kase.id), curRun, b.cid);
      }
      const ended = E.finishAtMilestone(this.kase, curRun);
      this.store.runs = Object.assign({}, this.store.runs, { [ended.id]: ended }); this.save();
      this.beat = null; this.hoverChoice = null; this.more = false; this.walking = false;
      if (_worldPlay) _worldPlay.walkTo("horizon_overlook", "look_horizon", "dawn", this.kase.duo ? "duo_close" : "solo", "compass");
      if (this.kase.custom && this.ai.v7 && !ended.conclusion) this.loadConclusion();
    },
    async loadConclusion() {
      if (this.concluding || !this.hasRun || !this.ai.ok) return;
      const k = this.kase, r = this.run;
      this.concluding = true;
      this.startProg("conclude", this.t("prog_end_h"), [this.t("fc_gained"), this.t("fc_sacrificed"), this.t("fc_insight")]);
      try {
        const meters = (k.indicators || []).map((i) => `${i.label}: ${r.vars[i.id]}`).join(", ");
        const hist = (r.history || []).map((h) => `${this.eventTitle(r, h.eventId)}: ${this.f(h.label)} -> ${h.outcomeTitle || ""}`).join(" | ");
        const d = await aiCall("conclude", {
          cid: k.id,
          lang: k.lang || this.lang,
          question: k.question || k.title,
          stakes: this.stakesText(k),
          road: (this.pathOf(r) || {}).title || r.pathId,
          profile: this.profileText(k),
          meters,
          history: hist,
          notes: this.srcNotes(k),
        }, 45000);
        if (this.store.runs[r.id]) {
          this.store.runs[r.id].conclusion = d;
          this.save();
        }
      } catch (e) { /* fallback to built-in ending */ }
      this.stopProg("conclude");
      this.concluding = false;
    },
    activeConclusion() {
      if (this.run.conclusion) return this.run.conclusion;
      const e = this.ending();
      return (e && e.conclusion) || null;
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
      return out.join("; ").slice(0, 420);
    },
    journey() {
      const r = this.run; if (!this.hasRun) return [];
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
    resetAll() { if (!confirm(this.t("reset_q"))) return; this.store = { profiles: {}, runs: {}, custom: {}, lang: this.lang, quests: {}, savedIds: [] }; this.save(); this.go("#/"); },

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
            notes: [...this.notes(ev).map((x) => `${x.source_url ? "[summary of a real Zhihu post] " : ""}${x.claim} (${x.limitations || ""})`), ...this.src().items.filter((x) => x.claim).slice(0, 4).map((x) => `[summary of a real Zhihu post] ${x.claim}`)].join(" | "),
            history: this.run.history.map((h) => this.f(h.label)).join(" > "),
          }, 20000);
          this.ask.msgs.push({ text: d.answer, ai: true });
        } catch (e) { this.ask.msgs.push({ text: this.t("ask_none") }); }
        this.ask.busy = false; return;
      }
      this.ask.msgs.push({ text: this.localAnswer(n === undefined ? 9 : n) });
    },

    // ---------- Custom Scenario (Deep Intake + 6 Turns + Single-Language Lock) ----------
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
        story.push(`${anc.title}: ${anc.narrative} -> chose "${ch ? ch.label : "?"}" (${ch && ch.outcomeTitle ? ch.outcomeTitle : (ch ? ch.tradeoff : "")})`);
      }
      const last = n >= (this.ai.v7 ? 7 : 4);
      const L = k0.lang || "en";
      const inds = k0.indicators && k0.indicators.length ? k0.indicators : this.customInds(L);
      const indDesc = inds.map((x) => `${x.id} (${x.label})`).join(", ");
      const job = async () => {
        let d = null;
        for (let tries = 0; tries < 2 && !d; tries++) {
          try {
            d = await aiCall("moment", {
              cid, lang: L, n, question: k0.question, title: path.title, summary: path.summary,
              stakes: this.stakesText(k0), indicators: indDesc, profile: this.profileText(k0),
              story: story.join(" | "), notes: this.srcNotes(this.caseById(cid) || k0),
            }, 45000);
          } catch (e) { if (tries) throw e; }
          if (d && (!Array.isArray(d.choices) || d.choices.length < 2)) d = null;
        }
        const ids = inds.map((x) => x.id);
        const choices = d.choices.slice(0, 3).map((c, j) => {
          const dd = {}; for (const [kk, v] of Object.entries(c.d || {})) if (ids.includes(kk)) dd[kk] = Math.max(-12, Math.min(12, Math.round(Number(v) || 0)));
          const nextId = last ? "@end" : eid + ".c" + (j + 1);
          const rawOuts = Array.isArray(c.outcomes) && c.outcomes.length >= 2 ? c.outcomes.slice(0, 2) : null;
          const outcomes = rawOuts ? rawOuts.map((o, oi) => {
            const od = {}; for (const [kk, v] of Object.entries(o.d || o.deltas || {})) if (ids.includes(kk)) od[kk] = Math.max(-12, Math.min(12, Math.round(Number(v) || 0)));
            const mods = Array.isArray(o.modifiers) ? o.modifiers.filter((m) => m && m.if && typeof m.add === "number") : [];
            return {
              id: "o" + (j + 1) + "_" + (oi + 1),
              title: String(o.title || "").slice(0, 90),
              text: String(o.text || "").slice(0, 340),
              baseWeight: oi === 0 ? 60 : 40,
              band: ["high", "moderate", "low"].includes(o.band) ? o.band : (oi === 0 ? "high" : "moderate"),
              deltas: od,
              modifiers: mods,
              next: (o.resolvedEarly && n >= 3) ? "@end" : nextId,
            };
          }) : null;
          return {
            id: "c" + (j + 1),
            label: String(c.label || "").slice(0, 90),
            tradeoff: String(c.tradeoff || "").slice(0, 150) || "...",
            deltas: dd,
            zone: c.zone || d.zone || "transit_bridge",
            action: c.action || d.action || "look_horizon",
            mood: c.mood || d.mood || "day",
            actorMode: c.actorMode || d.actorMode || "solo",
            prop: c.prop || d.prop || "none",
            artEnv: c.artEnv || "",
            artObj: c.artObj || "",
            outcomeTitle: String((outcomes && outcomes[0].title) || c.outcomeTitle || "").slice(0, 90),
            outcomeText: String((outcomes && outcomes[0].text) || c.outcomeText || "").slice(0, 340),
            band: ["high", "moderate", "low"].includes(c.band) ? c.band : ((outcomes && outcomes[0].band) || "moderate"),
            outcomes: outcomes || undefined,
            zhTags: Array.isArray(c.zhTags) ? c.zhTags.slice(0, 4) : [],
            next: nextId,
          };
        }).filter((c) => c.label);
        const ev = {
          id: eid, chapter: String(d.chapter || "").slice(0, 30), title: String(d.title || "").slice(0, 70),
          narrative: String(d.text || "").slice(0, 480), prompt: String(d.prompt || "").slice(0, 100),
          zone: d.zone || "transit_bridge", action: d.action || "look_horizon", mood: d.mood || "day",
          actorMode: d.actorMode || "solo", prop: d.prop || "none",
          anim: ["viaduct", { time: d.mood || "day" }], choices, why: { text: "", evidence: [] }, tags: [],
        };
        const mid = last ? (d.endings || []).find((x) => x.kind === "mid" && x.title) : null;
        const ends = last ? (d.endings || []).filter((x) => x.kind !== "mid" && ids.includes(x.ind)).slice(0, 2).map((x) => ({ id: eid + "_" + (x.kind === "high" ? "h" : "l"), title: String(x.title || "").slice(0, 70), summary: String(x.summary || "").slice(0, 240), uncertain: [], if: x.kind === "high" ? { path: P, visited: eid, min: { [x.ind]: 55 } } : { path: P, visited: eid, max: { [x.ind]: 45 } }, anim: ["horizon", { time: "dawn" }] })) : [];
        if (mid) ends.push({ id: eid + "_m", title: String(mid.title).slice(0, 70), summary: String(mid.summary || "").slice(0, 240), uncertain: [], if: { path: P, visited: eid }, anim: ["viaduct", {}] });
        this.putCase(cid, (cur) => { cur.events = Object.assign({}, cur.events, { [eid]: ev }); if (ends.length) cur.endings = [...ends, ...cur.endings]; });
      };
      const pr = job().finally(() => { delete this.pend[key]; });
      this.pend[key] = pr; return pr;
    },
    async streamCustomRoads(id) {
      const k0 = this.caseById(id); if (!k0) return;
      const L = k0.lang || "en";
      this.putCase(id, (cur) => { cur.streaming = true; });
      this.startProg("roads", this.t("prog_roads_h"), [this.t("gen_2"), "1 / 3", "2 / 3", "3 / 3"]);
      const ROAD_FALLBACKS = [
        ["boardroom", "day", "offer_letter"],
        ["cafe", "dawn", "shield_boundary"],
        ["horizon", "dusk", "compass_node"],
      ];
      const usedObjs = new Set();
      let buf = "", n = 0, stop = null;
      const take = (line) => {
        let o; try { o = JSON.parse(line.trim().replace(/^```(json)?|```$/g, "")); } catch (e) { return; }
        if (o.t === "stop" && !n) stop = { reason: ["crisis", "harm", "medical", "unclear"].includes(o.reason) ? o.reason : "unclear", try: String(o.try || "").slice(0, 120) };
        if (stop) return;
        if (o.t === "meta") this.putCase(id, (cur) => { cur.title = String(o.title || cur.title).slice(0, 100); cur.category = String(o.category || cur.category).slice(0, 24); });
        if (o.t === "road" && n < 3) {
          const idx = n;
          const P = "ABC"[n++];
          const fb = ROAD_FALLBACKS[idx];
          const env = o.artEnv || fb[0];
          let obj = o.artObj && !usedObjs.has(o.artObj) ? o.artObj : fb[2];
          if (usedObjs.has(obj)) obj = ["term_sheet", "runway_ledger", "secret_chat", "handshake_split"].find((x) => !usedObjs.has(x)) || fb[2];
          usedObjs.add(obj);
          this.putCase(id, (cur) => {
            cur.paths = [...cur.paths, {
              id: P, title: String(o.title || "").slice(0, 75), summary: String(o.summary || "").slice(0, 200),
              best: [o.best].filter(Boolean), costs: [o.cost].filter(Boolean), assumptions: [o.assume].filter(Boolean),
              prologue: String(o.prologue || "").slice(0, 400),
              zone: o.zone || "transit_bridge", mood: o.mood || fb[1],
              actorMode: o.actorMode || "solo", prop: o.prop || "none",
              start_event: P + "1", anim: [env, { time: o.mood || fb[1], obj }], start: {},
            }];
          });
        }
      };
      try {
        const r = await fetch(`${AI_URL}/roads?${REGION}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cid: id, lang: L, question: k0.question, stakes: this.stakesText(k0), profile: this.profileText(k0), notes: this.srcNotes(k0) }),
        });
        if (!r.ok || !r.body) throw new Error("http " + r.status);
        const rd = r.body.getReader(), dec = new TextDecoder();
        for (;;) {
          const { value, done } = await rd.read(); if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n"); buf = lines.pop(); lines.forEach(take);
        }
        if (buf.trim()) take(buf);
      } catch (e) { /* handled */ }
      this.stopProg("roads");
      this.putCase(id, (cur) => { cur.streaming = false; });
      return { n, stop };
    },
    async buildOwn() {
      const q = this.own.q.trim().slice(0, 2000); if (q.length < 6 || this.own.busy) return;
      const L = this.own.lang || this.lang;
      const dict = window.WI4[L] || window.WI4.en;
      this.own = { q, lang: L, busy: true, step: 1, err: "", caseId: null, stop: null };
      this.startProg("intake", this.t("prog_intake_4"), [this.t("prog_intake_1"), this.t("prog_intake_2"), this.t("prog_intake_3"), this.t("prog_intake_4")]);
      const id = "u" + Date.now().toString(36);
      const k = {
        id, custom: true, lang: L, createdAt: Date.now(), title: q.slice(0, 90), question: q,
        category: dict.own_h, minutes: 6, blurb: q, profile: [], indicators: this.customInds(L),
        pros: [], cons: [], contextNote: "", stakesProfile: null, stress: [], queries: [],
        anim: ["viaduct", {}], paths: [], events: {}, evidence: [], streaming: false,
        endings: [{ id: "mixed", title: dict.mixed_t, summary: dict.mixed_s, uncertain: [], anim: ["horizon", { time: "dawn" }] }],
      };
      this.store.custom = Object.assign({}, this.store.custom, { [id]: k }); this.save(); this.own.caseId = id;

      // Kick off multi-keyword Zhihu search & voices in parallel
      this.loadSources(id);
      aiCall("voices", { cid: id, lang: L, question: q }, 45000).then((v) => this.putCase(id, (cur) => {
        cur.evidence = (v.voices || []).slice(0, 6).map((x, i) => ({
          id: "v" + i, provenance: "ai_generated",
          insight_type: ["opportunity", "challenge", "risk", "contradiction", "experience", "open_question"].includes(x.type) ? x.type : "experience",
          claim: String(x.claim || "").slice(0, 180), detail: String(x.detail || x.claim || "").slice(0, 420),
          context: String(x.context || "").slice(0, 100), limitations: String(x.limit || "").slice(0, 140),
          tags: Array.isArray(x.tags) ? x.tags : [], confidence_label: "hypothesis",
        }));
      })).catch(() => {});

      if (this.ai.v7) {
      try {
        const intake = await aiCall("intake", { cid: id, lang: L, question: q }, 45000);
        if (intake && intake.stop) {
          delete this.store.custom[id]; this.save();
          this.stopProg("intake");
          this.own.busy = false;
          this.own.stop = { reason: ["crisis", "harm", "medical", "unclear"].includes(intake.stop.reason) ? intake.stop.reason : "unclear", try: String(intake.stop.try || "").slice(0, 120) };
          if (this.own.stop.reason === "crisis") this.own.q = "";
          return;
        }
        if (intake && Array.isArray(intake.profile) && intake.profile.length) {
          const inds = Array.isArray(intake.indicators) && intake.indicators.length >= 4
            ? intake.indicators.slice(0, 5).map((x) => ({ id: String(x.id || "m" + Math.random()).replace(/[^a-z0-9_]/gi, "_").slice(0, 20), label: String(x.label || "").slice(0, 28), icon: x.icon || "rise", hint: String(x.hint || ""), start: 50 }))
            : this.customInds(L);
          const prof = intake.profile.slice(0, 4).map((f, i) => ({
            id: String(f.id || "q" + i).replace(/[^a-z0-9_]/gi, "_"),
            label: String(f.label || ""), why: String(f.why || ""),
            type: "select",
            options: Array.isArray(f.options) ? f.options.slice(0, 4).map((o, j) => Array.isArray(o) ? [String(o[0] || "o" + j), String(o[1] || o[0] || "")] : ["o" + j, String(o)]) : [],
            default: f.default || (Array.isArray(f.options) && f.options[0] ? f.options[0][0] : "o0"),
          })).filter((f) => f.label && f.options.length >= 2);

          this.putCase(id, (cur) => {
            cur.title = String(intake.reframedTitle || q).slice(0, 100);
            cur.category = String(intake.category || cur.category).slice(0, 24);
            cur.contextNote = String(intake.contextNote || "").slice(0, 260);
            cur.stakesProfile = intake.stakesProfile || null;
            cur.pros = Array.isArray(intake.pros) ? intake.pros.slice(0, 2) : [];
            cur.cons = Array.isArray(intake.cons) ? intake.cons.slice(0, 2) : [];
            cur.indicators = inds;
            cur.profile = prof;
          });
          this.stopProg("intake");
          this.own.busy = false;
          this.go("#/setup/" + id);
          return;
        }
      } catch (e) { /* fallback directly to roads below */ }
      }

      // Fallback if /intake unavailable: stream roads directly
      const res = await this.streamCustomRoads(id);
      this.stopProg("intake");
      this.own.busy = false;
      if (res && res.stop) { delete this.store.custom[id]; this.own.stop = res.stop; if (res.stop.reason === "crisis") this.own.q = ""; this.save(); return; }
      if (!res || res.n === 0) { delete this.store.custom[id]; this.save(); this.own.err = this.t("gen_err"); return; }
      this.go("#/voices/" + id);
    },

    // ---------- Compare ----------
    cmpRuns() { return this.cmpPick.map((id) => this.store.runs[id]).filter(Boolean); },
    toggleCmp(id) { const i = this.cmpPick.indexOf(id); if (i >= 0) this.cmpPick.splice(i, 1); else if (this.cmpPick.length < 3) this.cmpPick.push(id); },
    endTitle(r) {
      if (r.conclusion && r.conclusion.title) return r.conclusion.title;
      const k = this.caseById(r.caseId);
      const e = r.endingId && k && k.endings.find((x) => x.id === r.endingId);
      return e ? e.title : this.t("in_progress");
    },
    split(runs) {
      if (runs.length < 2) return null; const [a, b] = runs;
      if (a.pathId !== b.pathId) return { at: this.t("roads_h"), a: this.pathOf(a).title, b: this.pathOf(b).title };
      for (let i = 0; i < Math.min(a.history.length, b.history.length); i++) {
        if (a.history[i].choiceId !== b.history[i].choiceId) return { at: this.eventTitle(a, a.history[i].eventId), a: this.f(a.history[i].label), b: this.f(b.history[i].label) };
        if (a.history[i].outcomeId !== b.history[i].outcomeId) return { at: this.eventTitle(a, a.history[i].eventId), a: this.f(a.history[i].outcomeTitle || a.history[i].label), b: this.f(b.history[i].outcomeTitle || b.history[i].label) };
      }
      return null;
    },
  };
}
window.app = app;
