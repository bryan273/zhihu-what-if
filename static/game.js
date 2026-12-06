/* WHAT IF? v7 Application Shell (Alpine.js + Hash Routes + Full-Screen Three.js 3D World).
 * Engine: static/engine.js (seeded probabilistic v2). 3D World: static/world3d.js (Three.js + SVG fallback).
 * AI: whatif-ai Edge Function (deep intake, multi-keyword Zhihu, 6-turn pushback, personalized conclusion). */
const CASE_IDS = ["career", "startup", "masters"];
const STORE = "wi5";
const _qApi = (() => {
  try {
    const u = new URLSearchParams(location.search).get("api") || "";
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/whatif-ai)?\/?$/.test(u) ? u.replace(/\/$/, "") : "";
  } catch (e) { return ""; }
})();
const AI_URL = (_qApi || (window.WHATIF_AI && window.WHATIF_AI !== "none" ? window.WHATIF_AI : "") || "https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/whatif-ai").replace(/\/$/, "");
const REGION = "forceFunctionRegion=ap-southeast-1";
const OAUTH_REGION = "forceFunctionRegion=ap-northeast-1";
const E = window.WhatIfEngine, ART = window.WhatIfArt, VIZ = window.WhatIfViz, STORY = window.WI_STORY || {};
const NULL_CASE = { id: "", title: "", question: "", blurb: "", category: "", minutes: 0, profile: [], indicators: [], paths: [], events: {}, endings: [], evidence: [], queries: [], stress: [] };
const NULL_RUN = { id: "", caseId: "", pathId: "", mode: "standard", seed: 0, worldSeed: 0, worldContext: null, statusMap: {}, profile: {}, stress: false, status: "none", vars: {}, startVars: {}, flags: [], history: [], branch: null, endingId: null, eventId: null, createdAt: 0, updatedAt: 0 };
const SUPPORTED_LANGS = ["en", "zh", "vi", "id", "ja", "ko", "es", "fr", "de"];
const DATA_LANGS = ["en", "zh", "vi"];
function normalizeLang(raw) {
  const s = String(raw || "").trim().toLowerCase().replace(/_/g, "-");
  if (!s) return "";
  const base = s.split("-")[0];
  if (base === "in") return "id";
  return SUPPORTED_LANGS.includes(base) ? base : "";
}
function queryLangParam() {
  try {
    const q = new URLSearchParams(location.search || "").get("lang");
    const nq = normalizeLang(q);
    if (nq) return nq;
    const h = String(location.hash || "");
    const qi = h.indexOf("?");
    if (qi >= 0) {
      const hq = new URLSearchParams(h.slice(qi + 1)).get("lang");
      const nhq = normalizeLang(hq);
      if (nhq) return nhq;
    }
  } catch (e) { /* ignore */ }
  return "";
}
const COUNTRIES = {
  en: ["China", "Indonesia", "Vietnam", "Singapore", "Malaysia", "Japan", "Germany", "Australia", "Canada", "UK"],
  zh: ["中国", "印度尼西亚", "越南", "新加坡", "马来西亚", "日本", "德国", "澳大利亚", "加拿大", "英国"],
  vi: ["Trung Quốc", "Indonesia", "Việt Nam", "Singapore", "Malaysia", "Nhật Bản", "Đức", "Úc", "Canada", "Anh"],
  id: ["Tiongkok", "Indonesia", "Vietnam", "Singapura", "Malaysia", "Jepang", "Jerman", "Australia", "Kanada", "Inggris"],
  ja: ["中国", "インドネシア", "ベトナム", "シンガポール", "マレーシア", "日本", "ドイツ", "オーストラリア", "カナダ", "イギリス"],
  ko: ["중국", "인도네시아", "베트남", "싱가포르", "말레이시아", "일본", "독일", "호주", "캐나다", "영국"],
  es: ["China", "Indonesia", "Vietnam", "Singapur", "Malasia", "Japón", "Alemania", "Australia", "Canadá", "Reino Unido"],
  fr: ["Chine", "Indonésie", "Vietnam", "Singapour", "Malaisie", "Japon", "Allemagne", "Australie", "Canada", "Royaume-Uni"],
  de: ["China", "Indonesien", "Vietnam", "Singapur", "Malaysia", "Japan", "Deutschland", "Australien", "Kanada", "Vereinigtes Königreich"],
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
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), timeout || 65000);
  try {
    const r = await fetch(`${AI_URL}/${kind}?${REGION}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.data) throw new Error(j.error || "http " + r.status);
    return j.data;
  } finally { clearTimeout(t); }
}

let _worldHero = null;
let _worldPlay = null;
const HOT_TTL_MS = 10 * 60 * 1000;
const _hotInFlight = {};
const _mergedCaseCache = new Map();

function app() {
  return {
    lang: "en", cases: {}, catalog: [], cat: "all", ready: false, loadErr: false, route: { name: "home", id: null, run: null }, menu: false,
    catMenu: false, searchQ: "", myTab: "all",
    store: { profiles: {}, baseProfile: null, runs: {}, custom: {}, customPaths: {}, contributions: [], lang: null, quests: {}, savedIds: [] },
    ai: { ok: false, zhihu: false, checked: false, v7: false }, srcs: {}, hots: {}, zd: { key: "", state: "idle", text: "" },
    setup: { step: 0, draft: {}, editingBlock: "", mobileProfileOpen: false }, dossierMoreOpen: false, profileClearedToast: false, stress: false, starting: null, roadErr: null, pend: {},
    beat: null, breather: null, waitNext: false, hoverChoice: null, more: false, expPost: {},
    timelineOpen: false, cardDrawer: "",
    concluding: false, receiptReveal: false, has3d: false, walking: false,
    ask: { open: false, msgs: [], q: "", busy: false },
    causal: { open: false, showCf: true, previewPathId: "A", tab: "map" },
    evidenceDrawer: { open: false, levelFilter: "all" },
    provFilter: "all",
    mcsOpen: true,
    own: { q: "", lang: "en", busy: false, step: 0, err: "", caseId: null, stop: null, nonNegotiables: [] },
    prog: { kind: "", stageNum: 1, pct: 0, idx: 0, label: "", steps: [], elapsed: "0.0s", _startedAt: 0, _tm: null },
    adm: { loading: false, err: "", days: 30, cur: "USD", q: "", data: null, openCid: "", tab: "cases", token: "", email: "", pass: "", authed: false, loginErr: "", loginBusy: false },
    auth: { open: false, mode: "login", username: "", password: "", busy: false, err: "", user: null, token: "", syncing: false, syncedAt: "", _tm: null },
    zhAuth: { signedIn: false, isAdmin: false, oauthUnavailable: false, guestBypass: false, oauthFailed: false, busy: false, exchanging: false, syncing: false, sessionToken: "", expiresAt: 0, profile: null, signals: null, topicDraft: "", notice: "", err: "" },
    zhGate: { open: false, mode: "" },
    _pendingResume: null,
    share: { open: false, mode: "result", dataUrl: "", text: "", copied: false, opts: null, caseId: "" },
    pubList: [], zhFilter: "all", showOrigZh: {},
    cmpPick: [], copied: false,
    cpRev: 0,
    customPath: { open: false, origin: "road", stage: "compose", input: "", followUpQuestion: "", followUpAnswer: "", busy: false, err: "", suggestedPivot: "", eligibility: null, generated: null },
    contrib: { runId: "", step: "rating", realityMatch: "", hasPersonalExperience: "", perspectiveType: "personal_experience", consentScope: "anonymous_review", expanded: false, diffTags: [], diffNote: "", actual: "", followUpAnswer: "", needsFollowUp: false, includeTags: [], includeNote: "", optionalContext: { timePeriod: "", financialRange: "", roleIndustry: "", responsibilities: "" }, attributionMode: "anonymous", pseudonym: "", visibilityIntent: "submit_for_review", busy: false, err: "", result: null },
    scenarioUpdates: {},

    async init() {
      this.has3d = !!(window.WhatIfWorld3D && window.WhatIfWorld3D.available());
      this.load();
      this.loadAuthSession();
      this.loadZhihuOAuthSession();
      const qLang = queryLangParam();
      const storedLang = normalizeLang(this.store.lang);
      const navLang = normalizeLang(navigator.language || "en");
      this.lang = qLang || storedLang || navLang || "en";
      if (qLang && qLang !== storedLang) { this.store.lang = qLang; this.save(); }
      this.own.lang = this.lang;
      document.documentElement.lang = this.lang === "zh" ? "zh-CN" : this.lang;
      if (typeof window.addEventListener === "function") {
        window.addEventListener("hashchange", () => this.parse());
        window.addEventListener("keydown", (e) => this.key(e));
      }
      this.recover();
      await this.handleZhihuOAuthCallback();
      await this.loadCases();
      await this.parse();
      await this.health();
      await this.resumePendingOwnAction();
      this.loadPublic();
      if (this.auth.token) this.syncFromCloud();
    },
    t(k, v) {
      let s = (window.WI4[this.lang] && window.WI4[this.lang][k]) ?? window.WI4.en[k] ?? k;
      if (v) for (const x in v) s = s.replace("{" + x + "}", v[x]);
      return s;
    },
    langBadge(l) {
      return { en: "EN", zh: "中文", vi: "VI", id: "ID", ja: "日本語", ko: "한국어", es: "ES", fr: "FR", de: "DE" }[normalizeLang(l) || l] || "EN";
    },
    setLang(l) {
      const next = normalizeLang(l) || "en";
      this.lang = next; this.store.lang = next; this.save();
      if (!this.own.busy && !this.own.q.trim()) this.own.lang = next;
      document.documentElement.lang = next === "zh" ? "zh-CN" : next;
      this.loadCases().then(() => this.parse());
    },
    load() {
      try {
        const s = JSON.parse(localStorage.getItem(STORE) || "null");
        if (s && s.runs) {
          this.store = Object.assign(this.store, s);
          if (!this.store.customPaths || typeof this.store.customPaths !== "object") this.store.customPaths = {};
          if (!Array.isArray(this.store.contributions)) this.store.contributions = [];
        }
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
        const dataLang = DATA_LANGS.includes(this.lang) ? this.lang : "en";
        let catR = await fetch(`static/data/${dataLang}/catalog.json${v}`);
        if (!catR.ok && dataLang !== "en") catR = await fetch(`static/data/en/catalog.json${v}`);
        if (catR.ok) {
          const rawCat = await catR.json();
          this.catalog = Array.isArray(rawCat) ? rawCat.map((item) => {
            if (!item || !item.cat) return item;
            const localizedCat = this.t("cat_" + item.cat);
            return (localizedCat && localizedCat !== "cat_" + item.cat) ? Object.assign({}, item, { category: localizedCat }) : item;
          }) : [];
        }
        await Promise.all(CASE_IDS.map(async (id) => {
          let r = await fetch(`static/data/${dataLang}/${id}.json${v}`);
          if (!r.ok && dataLang !== "en") r = await fetch(`static/data/en/${id}.json${v}`);
          if (!r.ok) throw new Error(id);
          out[id] = await r.json();
        }));
        this.cases = out; this.ready = true;
      } catch (e) { this.loadErr = true; }
    },
    async ensureCase(id) {
      if (!id || this.caseById(id)) return true;
      const v = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
      const dataLang = DATA_LANGS.includes(this.lang) ? this.lang : "en";
      try {
        let r = await fetch(`static/data/${dataLang}/${id}.json${v}`);
        if (!r.ok && dataLang !== "en") r = await fetch(`static/data/en/${id}.json${v}`);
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
      return this.catalog.filter((x) => x.featured);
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
      return (item && item.title) || this.f(k.title || k.question || "", k.id) || "";
    },
    displaySummary(k) {
      if (!k) return "";
      const item = this.catalogItem(k.id);
      return (item && item.blurb) || this.f(k.blurb || k.summary || k.question || "", k.id) || "";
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
    myCount() { return this.activeRuns().length + this.savedCatalogItems().length + this.customCases().length + this.customPathList().length + this.myContributions().length + this.doneRuns().length; },
    scrollToHow() {
      const el = document.getElementById("how-it-works");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    },
    heroVisual() { return ART && ART.heroVisual ? ART.heroVisual() : this.heroViz(); },
    stepVisual(n) { return ART && ART.stepVisual ? ART.stepVisual(n) : ""; },
    beatVisual(n) { return ART && ART.beatVisual ? ART.beatVisual(n) : ""; },
    async health() {
      try {
        const r = await fetch(AI_URL + "/health?" + REGION, { cache: "no-store" });
        const j = await r.json();
        this.ai = { ok: !!j.llm, zhihu: !!j.zhihu, checked: true, v7: Number(j.v || 0) >= 7 };
        if (j && j.zhihu_oauth === false) this.zhAuth.oauthUnavailable = true;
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
    calcTension(run) {
      if (!run) return 0;
      let t = run.stress ? 0.35 : 0;
      const vals = Object.values(run.vars || {});
      const lowCount = vals.filter((v) => Number(v) < 35).length;
      t += lowCount * 0.14;
      const last = (run.history || [])[run.history.length - 1];
      if (last && last.shock) t += 0.25;
      return Math.max(0, Math.min(1, t));
    },
    castMembers() {
      if (!this.hasRun || !window.WhatIfCharRegistry) return null;
      const L = this.kase.custom ? this.kase.lang : this.lang;
      const rawCast = this.run.cast || window.WhatIfCharRegistry.castForScenario(this.kase, this.run, L);
      const cast = window.WhatIfCharRegistry.localizeCast ? window.WhatIfCharRegistry.localizeCast(rawCast, this.kase, L) : rawCast;
      const ev = this.ev(), path = this.pathOf(this.run);
      const rawActor = (ev && ev.actorMode) || (path && path.actorMode);
      const normActor = window.WhatIfWorld3D && window.WhatIfWorld3D.resolveActorMode
        ? window.WhatIfWorld3D.resolveActorMode(rawActor, this.kase, ev)
        : (this.kase.duo ? "duo_close" : "solo");
      return {
        protagonist: cast.protagonist,
        companion: cast.companion,
        showCompanion: normActor.startsWith("duo") || !!this.kase.duo,
      };
    },
    castPortraitHtml(spec, size) {
      return ART && ART.charPortrait && spec ? ART.charPortrait(spec, { size: size || 40 }) : "";
    },
    mechanicLabels(ev) {
      if (!ev) return [];
      const list = [];
      const mechs = Array.isArray(ev.mechanic) ? ev.mechanic : (ev.mechanic ? [ev.mechanic] : []);
      for (const m of mechs) {
        const key = "mech_" + String(m).trim().toLowerCase();
        const txt = this.t(key);
        if (txt && txt !== key) list.push({ kind: "mech", text: txt });
      }
      if (ev.deadline) list.push({ kind: "deadline", text: this.t("deadline_lbl") + ": " + this.f(ev.deadline) });
      return list;
    },
    mount3dFor(name) {
      this.dispose3d();
      if (!this.has3d || !window.WhatIfWorld3D) return;
      const tryMount = () => {
        if (this.route.name !== name) return;
        if (name === "home") {
          const el = document.getElementById("hero3d");
          if (el) _worldHero = window.WhatIfWorld3D.mountHero(el, { onContextLost: () => { this.has3d = false; } });
        } else if (name === "play" && this.hasRun) {
          const el = document.getElementById("play3d");
          if (el) {
            const L = this.kase.custom ? this.kase.lang : this.lang;
            if (!this.run.cast && window.WhatIfCharRegistry) {
              this.run.cast = window.WhatIfCharRegistry.castForScenario(this.kase, this.run, L);
              this.save();
            }
            const ev = this.ev(), path = this.pathOf(this.run);
            const raw = {
              zone: (ev && ev.zone) || (path && path.zone) || "home_desk",
              action: (ev && ev.action) || "look_horizon",
              mood: (ev && ev.mood) || (path && path.mood) || "day",
              actorMode: (ev && ev.actorMode) || (path && path.actorMode) || (this.kase.duo ? "duo_close" : "solo"),
              prop: (ev && ev.prop) || (path && path.prop) || "none",
            };
            const norm = window.WhatIfWorld3D.normalizeSceneSpec
              ? window.WhatIfWorld3D.normalizeSceneSpec(raw, this.kase, ev)
              : raw;
            _worldPlay = window.WhatIfWorld3D.mountPlay(
              el, norm.zone, norm.action, norm.mood, norm.actorMode, norm.prop,
              {
                kase: this.kase,
                ev,
                run: this.run,
                turnIndex: (this.run.history || []).length,
                hasPerspective: Boolean(ev && this.turnPerspective(ev)),
                cast: window.WhatIfCharRegistry && window.WhatIfCharRegistry.localizeCast
                  ? window.WhatIfCharRegistry.localizeCast(this.run.cast, this.kase, L)
                  : this.run.cast,
                tension: this.calcTension(this.run),
                onContextLost: () => { this.has3d = false; },
              }
            );
          }
        }
      };
      this.$nextTick(() => {
        tryMount();
        if (name === "play" && !_worldPlay) setTimeout(tryMount, 16);
        if (name === "home" && !_worldHero) setTimeout(tryMount, 16);
      });
    },
    heroLook(idx) { if (_worldHero) _worldHero.lookAtPath(idx); },
    onHoverChoice(c, idx) {
      this.hoverChoice = c;
      if (!_worldPlay) return;
      if (!c) { _worldPlay.preview("", 1, { choice: null }); return; }
      const ds = Object.values(c.deltas || {}).filter(Boolean);
      const pos = ds.filter((v) => v > 0).length, neg = ds.filter((v) => v < 0).length;
      const react = pos && !neg ? "up" : neg && !pos ? "down" : ds.length ? "mix" : "moderate";
      _worldPlay.preview(react, idx, { choice: c, idx });
    },

    // ---------- Routing ----------
    async parse(hashOverride) {
      const rawHash = typeof hashOverride === "string" ? hashOverride : (location.hash || "#/");
      const parts = rawHash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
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
      this.menu = false; this.catMenu = false; this.ask.open = false; this.causal.open = false; this.evidenceDrawer.open = false;
      this.provFilter = "all"; this.beat = null; this.breather = null; this.profileClearedToast = false; this.waitNext = false;
      this.hoverChoice = null; this.more = false; this.expPost = {}; this.receiptReveal = false;
      this.timelineOpen = false; this.cardDrawer = "";
      if (!this.customPath?.busy) {
        this.customPath = Object.assign({}, this.customPath, { open: false, stage: "compose", err: "", suggestedPivot: "", busy: false, generated: null });
      }
      if (name === "scenario" && this.hasCase) this.loadPublicUpdates(this.route.id);
      if ((name === "scenario" || name === "roads") && this.hasCase) {
        this.causal.previewPathId = (this.kase.paths && this.kase.paths[0] && this.kase.paths[0].id) || "A";
      }
      if (name === "setup" && this.hasCase) this.startSetup();
      if (name === "own" && !this.own.q.trim() && !this.own.busy) this.own.lang = this.lang;
      if (name === "admin") this.loadAdmin();
      this.zhihuFor(name);
      if (name === "compare" && this.hasCase) {
        this.cmpPick = this.runsOf(this.route.id).filter((r) => r.history.length).slice(-3).map((r) => r.id);
      }
      if (name === "play" && this.hasRun) {
        if (E.ensureMemoryState) E.ensureMemoryState(this.kase, this.run);
        this.ask.msgs = [];
        this.syncContribForRun(this.run.id);
        this.resetPlayCardScroll();
        if (this.run.status === "ended") {
          this.triggerReceiptReveal();
          if (this.kase.custom && !this.run.conclusion) this.loadConclusion();
        }
      }
      this.mount3dFor(name);
      if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
      this.$nextTick && this.$nextTick(() => { const m = document.getElementById("main"); if (m) m.focus({ preventScroll: true }); });
    },
    go(p) { location.hash = p; },
    caseById(id) {
      if (!id) return null;
      const base = this.cases[id] || (this.store.custom || {})[id] || null;
      if (!base) return null;
      const cps = this.customPathsFor(id);
      if (!cps.length) return base;
      const evCount = base.events ? Object.keys(base.events).length : 0;
      const pathCount = base.paths ? base.paths.length : 0;
      const key = `${id}|${this.cpRev}|${base.lang || ""}|${pathCount}|${evCount}`;
      if (_mergedCaseCache.has(key)) return _mergedCaseCache.get(key);
      const mergedEvents = Object.assign({}, base.events || {});
      for (const cp of cps) {
        if (cp.events && typeof cp.events === "object") Object.assign(mergedEvents, cp.events);
      }
      const cpEndings = cps.flatMap((cp) => Array.isArray(cp.endings) ? cp.endings : []);
      const merged = Object.assign({}, base, {
        paths: [...(base.paths || []), ...cps.map((cp) => cp.pathObj).filter(Boolean)],
        events: mergedEvents,
        endings: [...cpEndings, ...(base.endings || [])],
      });
      if (_mergedCaseCache.size > 40) _mergedCaseCache.clear();
      _mergedCaseCache.set(key, merged);
      return merged;
    },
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
      if (this.store.customPaths && typeof this.store.customPaths === "object") {
        const nextCp = Object.assign({}, this.store.customPaths);
        for (const [cpId, cp] of Object.entries(nextCp)) {
          if (cp && cp.caseId === id) delete nextCp[cpId];
        }
        this.store.customPaths = nextCp;
      }
      this.cpRev++;
      this.store.custom = Object.assign({}, this.store.custom);
      this.save();
    },

    // ---------- Scenes & Visualizations ----------
    heroViz() { return VIZ ? VIZ.heroCanvas() : ""; },
    trajectorySvg() { return VIZ && this.hasRun ? VIZ.trajectoryMap(this.kase, this.run, this.runsOf(this.kase.id)) : ""; },
    cmpSpark(indId) {
      if (!VIZ) return "";
      const rs = this.cmpRuns();
      const colors = ["#1F6AD6", "#5E8C76", "#B9863A"];
      return VIZ.sparkline(rs.map((r) => E.series(this.kase, r)[indId] || []), colors);
    },
    prof(cid) { return this.store.profiles[cid] || {}; },
    f(s, cid) {
      if (!s) return "";
      const p = this.prof(cid || this.route.id);
      const L = this.caseById(cid || this.route.id)?.lang || this.lang;
      const blank = {
        en: ["your home country", "the destination country"],
        zh: ["本国", "目的国"],
        vi: ["quê nhà", "nước đến"],
        id: ["negara asal Anda", "negara tujuan"],
        ja: ["母国", "渡航先の国"],
        ko: ["모국", "목적지 국가"],
        es: ["tu país de origen", "el país de destino"],
        fr: ["votre pays d'origine", "le pays de destination"],
        de: ["dein Heimatland", "das Zielland"],
      }[L] || ["your home country", "the destination country"];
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
    icon(ind, size) { const kind = ART.kindOf(ind); return `<span class="si" style="color:${ART.COLOR[kind] || "#1F6AD6"}">${ART.icon(kind, size)}</span>`; },
    statColor(ind, idx) {
      const kind = ART && ART.kindOf ? ART.kindOf(ind) : "rise";
      const map = {
        coin: "#D9A24F",
        clock: "#2878E8",
        check: "#5E8C76",
        target: "#5E8C76",
        book: "#818CF8",
        door: "#A58BBE",
        users: "#7BA9BD",
        heart: "#FB7185",
        star: "#FBBF24",
        rise: "#6C91E8",
      };
      const palette = ["#D9A24F", "#2878E8", "#5E8C76", "#818CF8", "#7BA9BD", "#FB7185"];
      const inds = (this.kase && this.kase.indicators) || [];
      const used = new Set();
      for (let i = 0; i < inds.length; i++) {
        const cur = inds[i];
        const k = ART && ART.kindOf ? ART.kindOf(cur) : "rise";
        let c = map[k] || palette[i % palette.length];
        if (used.has(c)) c = palette.find((p) => !used.has(p)) || palette[i % palette.length];
        used.add(c);
        if (cur === ind || i === idx) return c;
      }
      return map[kind] || palette[(idx || 0) % palette.length];
    },
    choiceThumb(c, idx) { return ART && ART.choiceThumb ? ART.choiceThumb(c, idx, this.choices()) : ""; },
    wiIcon() { return ART.wiIcon(); },

    // ---------- v15 4-Stage Animated AI Progress Bar Controller ----------
    _ensureProgClock(kind, stageNum) {
      const ceilings = { 1: 26, 2: 56, 3: 84, 4: 98 };
      if (!this.prog._startedAt) this.prog._startedAt = Date.now();
      this.prog.elapsed = ((Date.now() - this.prog._startedAt) / 1000).toFixed(1) + "s";
      if (this.prog._tm && typeof clearInterval === "function") {
        clearInterval(this.prog._tm);
        this.prog._tm = null;
      }
      if (typeof setInterval === "function") {
        this.prog._tm = setInterval(() => {
          if (kind && this.prog.kind !== kind) return;
          const st = Math.max(1, Math.min(4, Number(this.prog.stageNum) || stageNum || 1));
          const ceil = ceilings[st] || 98;
          this.prog.elapsed = ((Date.now() - (this.prog._startedAt || Date.now())) / 1000).toFixed(1) + "s";
          if (this.prog.pct < ceil) {
            const rem = ceil - this.prog.pct;
            const inc = Math.max(0.2, rem * 0.06);
            this.prog.pct = Math.min(ceil, Math.round((this.prog.pct + inc) * 10) / 10);
          }
        }, 100);
      }
    },
    setProgStage(stage, pct, label) {
      const stageNum = Math.max(1, Math.min(4, Number(stage) || 1));
      const steps = [this.t("prog_s1"), this.t("prog_s2"), this.t("prog_s3"), this.t("prog_s4")];
      const kind = this.prog.kind || (this.route && this.route.name === "own" ? "intake" : (this.route && this.route.name === "roads" ? "roads" : "moment"));
      const startedAt = this.prog._startedAt || Date.now();
      const nextPct = Math.max(0, Math.min(100, Number(pct) || 0));
      const nextLabel = label || steps[stageNum - 1] || this.prog.label || "";
      this.prog = {
        kind,
        stageNum,
        pct: nextPct,
        idx: stageNum - 1,
        label: nextLabel,
        steps,
        elapsed: ((Date.now() - startedAt) / 1000).toFixed(1) + "s",
        _startedAt: startedAt,
        _tm: this.prog._tm || null,
      };
      this._ensureProgClock(kind, stageNum);
    },
    startProg(kind, label, steps, stageNum, pct) {
      if (this.prog._tm && typeof clearInterval === "function") clearInterval(this.prog._tm);
      const st = Math.max(1, Math.min(4, Number(stageNum) || 1));
      const defaultSteps = [this.t("prog_s1"), this.t("prog_s2"), this.t("prog_s3"), this.t("prog_s4")];
      const usedSteps = (Array.isArray(steps) && steps.length === 4) ? steps : defaultSteps;
      const startedAt = Date.now();
      this.prog = {
        kind,
        stageNum: st,
        pct: pct !== undefined ? pct : ({ 1: 6, 2: 28, 3: 58, 4: 86 }[st] || 6),
        idx: st - 1,
        label: label || usedSteps[st - 1] || "",
        steps: usedSteps,
        elapsed: "0.0s",
        _startedAt: startedAt,
        _tm: null,
      };
      this._ensureProgClock(kind, st);
    },
    stopProg(kind) {
      if (kind && this.prog.kind !== kind) return;
      if (this.prog._tm && typeof clearInterval === "function") clearInterval(this.prog._tm);
      this.prog = { kind: "", stageNum: 1, pct: 0, idx: 0, label: "", steps: [], elapsed: "0.0s", _startedAt: 0, _tm: null };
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
        try { sessionStorage.setItem("wi_adm_tok", j.token); } catch (e) { /* blocked */ }
        await this.loadAdmin();
      } catch (e) { this.adm.loginErr = String(e.message || e); }
      this.adm.loginBusy = false;
    },
    adminLogout() {
      this.adm.token = ""; this.adm.authed = false; this.adm.data = null;
      try { localStorage.removeItem("wi_adm_tok"); } catch (e) { /* blocked */ }
      try { sessionStorage.removeItem("wi_adm_tok"); } catch (e) { /* blocked */ }
    },
    async loadAdmin() {
      if (!this.adm.token) {
        try { this.adm.token = localStorage.getItem("wi_adm_tok") || sessionStorage.getItem("wi_adm_tok") || ""; } catch (e) { /* blocked */ }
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
    zhihuRedirectUri() {
      try {
        const org = String(location.origin || "");
        if (/getunfoldia\.com$/i.test(location.hostname || "")) return "https://getunfoldia.com/whatif/";
        if (/^https?:\/\//i.test(org)) return org + (location.pathname || "/");
      } catch (e) { /* sandbox */ }
      return "https://getunfoldia.com/whatif/";
    },
    zhihuDisplayName() {
      const p = this.zhAuth && this.zhAuth.profile;
      return (p && (p.name || p.uid)) ? String(p.name || p.uid) : this.t("zh_oauth_user_fallback");
    },
    loadZhihuOAuthSession() {
      try {
        if (sessionStorage.getItem("wi_zh_guest") === "1") this.zhAuth.guestBypass = true;
      } catch (e) { /* storage blocked */ }
      try {
        const raw = sessionStorage.getItem("wi_zh_oauth") || localStorage.getItem("wi_zh_oauth") || "";
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.sessionToken) return;
        if (parsed.expiresAt && Number(parsed.expiresAt) < Date.now()) {
          this.signOutZhihu();
          return;
        }
        this.zhAuth.signedIn = true;
        this.zhAuth.guestBypass = false;
        this.zhAuth.oauthFailed = false;
        this.zhAuth.sessionToken = String(parsed.sessionToken);
        this.zhAuth.expiresAt = Number(parsed.expiresAt) || 0;
        this.zhAuth.profile = parsed.profile || {};
        this.zhAuth.signals = parsed.signals || null;
        this.zhAuth.isAdmin = Boolean(parsed.isAdmin);
        if (!this.adm.token) {
          this.adm.token = String(parsed.adminToken || localStorage.getItem("wi_adm_tok") || sessionStorage.getItem("wi_adm_tok") || "");
        }
      } catch (e) { /* storage blocked */ }
    },
    persistZhihuOAuthSession() {
      const payload = JSON.stringify({
        sessionToken: this.zhAuth.sessionToken,
        expiresAt: this.zhAuth.expiresAt,
        profile: this.zhAuth.profile || {},
        signals: this.zhAuth.signals || null,
        isAdmin: Boolean(this.zhAuth.isAdmin),
        adminToken: this.adm.token || "",
      });
      try { sessionStorage.setItem("wi_zh_oauth", payload); } catch (e) { /* blocked */ }
      try { localStorage.setItem("wi_zh_oauth", payload); } catch (e) { /* blocked */ }
    },
    signOutZhihu() {
      const wasZhAdmin = Boolean(this.zhAuth.isAdmin);
      this.zhAuth.signedIn = false;
      this.zhAuth.guestBypass = false;
      this.zhAuth.oauthFailed = false;
      this.zhAuth.busy = false;
      this.zhAuth.exchanging = false;
      this.zhAuth.syncing = false;
      this.zhAuth.sessionToken = "";
      this.zhAuth.expiresAt = 0;
      this.zhAuth.profile = null;
      this.zhAuth.signals = null;
      this.zhAuth.isAdmin = false;
      this.zhAuth.notice = "";
      this.zhAuth.err = "";
      if (wasZhAdmin) this.adminLogout();
      try {
        sessionStorage.removeItem("wi_zh_oauth");
        sessionStorage.removeItem("wi_zh_oauth_pending");
        sessionStorage.removeItem("wi_zh_guest");
      } catch (e) { /* blocked */ }
      try { localStorage.removeItem("wi_zh_oauth"); } catch (e) { /* blocked */ }
    },
    isZhihuGateBypassed() {
      try {
        const host = String(location.hostname || "").toLowerCase();
        if (host === "127.0.0.1" || host === "localhost") return true;
      } catch (e) { /* sandbox */ }
      if (this.zhAuth && (this.zhAuth.signedIn === true || this.zhAuth.oauthUnavailable === true || this.zhAuth.guestBypass === true)) return true;
      if (this.auth && Boolean(this.auth.token)) return true;
      return false;
    },
    async continueAsGuestFromZhGate(keepErr) {
      this.zhAuth.guestBypass = true;
      if (!keepErr) this.zhAuth.err = "";
      try { sessionStorage.setItem("wi_zh_guest", "1"); } catch (e) { /* blocked */ }
      const mode = (this.zhGate && this.zhGate.mode) || "";
      this.zhGate = { open: false, mode: "" };
      if (mode === "own" && this.own && this.own.q.trim().length >= 6) {
        await this.buildOwn();
        return;
      }
      if (mode === "custom_path" && this.customPath && this.customPath.input.trim().length >= 4) {
        await this.submitCustomPath(false);
        return;
      }
      await this.resumePendingOwnAction(true);
    },
    savePendingOwnAction(payload) {
      try {
        sessionStorage.setItem("wi_pending_own_q", JSON.stringify(Object.assign({ ts: Date.now() }, payload)));
      } catch (e) { /* blocked */ }
    },
    async resumePendingOwnAction(forceGuest) {
      let pending = this._pendingResume || null;
      this._pendingResume = null;
      if (!pending) {
        try {
          const raw = sessionStorage.getItem("wi_pending_own_q") || "";
          if (raw) pending = JSON.parse(raw);
        } catch (e) { pending = null; }
      }
      if (!pending) return;
      if (pending.ts && Date.now() - Number(pending.ts) > 30 * 60 * 1000) {
        try { sessionStorage.removeItem("wi_pending_own_q"); } catch (e) { /* blocked */ }
        return;
      }
      const canAutoRun = Boolean(
        this.zhAuth.signedIn ||
        forceGuest ||
        this.zhAuth.oauthUnavailable ||
        (this.zhAuth.oauthFailed && this.isZhihuGateBypassed())
      );
      const shouldRestore = Boolean(canAutoRun || this.zhAuth.oauthFailed);
      if (!shouldRestore) return;
      try { sessionStorage.removeItem("wi_pending_own_q"); } catch (e) { /* blocked */ }
      this.zhGate = { open: false, mode: "" };
      if (pending.mode === "own" && pending.question) {
        this.own.q = String(pending.question).slice(0, 2000);
        if (pending.lang) this.own.lang = pending.lang;
        if (Array.isArray(pending.nonNegotiables)) this.own.nonNegotiables = pending.nonNegotiables.slice();
        if (this.route.name !== "own") {
          if (window.history && typeof window.history.replaceState === "function") {
            try { window.history.replaceState(null, "", (location.pathname || "/") + (location.search || "") + "#/own"); } catch (e) { this.go("#/own"); }
          } else {
            this.go("#/own");
          }
          await this.parse("#/own");
        }
        if (canAutoRun) {
          await this.buildOwn();
        } else {
          this.zhGate = { open: true, mode: "own" };
        }
      } else if (pending.mode === "custom_path" && pending.caseId && pending.customText) {
        await this.ensureCase(pending.caseId);
        const targetHash = (pending.origin === "decision" && pending.runId)
          ? `#/play/${pending.caseId}/${pending.runId}`
          : `#/roads/${pending.caseId}`;
        if (this.route.id !== pending.caseId || (pending.origin === "decision" && pending.runId && this.route.run !== pending.runId)) {
          if (window.history && typeof window.history.replaceState === "function") {
            try { window.history.replaceState(null, "", (location.pathname || "/") + (location.search || "") + targetHash); } catch (e) { this.go(targetHash); }
          } else {
            this.go(targetHash);
          }
          await this.parse(targetHash);
        }
        this.customPath = Object.assign({}, this.customPath, {
          open: true,
          origin: pending.origin === "decision" ? "decision" : "road",
          stage: "compose",
          input: String(pending.customText).slice(0, 400),
          followUpAnswer: String(pending.followUpAnswer || "").slice(0, 260),
        });
        if (canAutoRun) {
          await this.submitCustomPath(Boolean(pending.allowAssumptions));
        } else {
          this.zhGate = { open: true, mode: "custom_path" };
        }
      }
    },
    async startZhihuOAuth() {
      if (this.zhAuth.busy) return;
      this.zhAuth.busy = true;
      this.zhAuth.exchanging = false;
      this.zhAuth.err = "";
      this.zhAuth.notice = "";
      const redirectUri = this.zhihuRedirectUri();
      try {
        try {
          sessionStorage.setItem("wi_zh_oauth_pending", JSON.stringify({
            hash: location.hash || "#/",
            redirectUri,
            at: Date.now(),
          }));
        } catch (e) { /* blocked */ }
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 8000);
        let r = null;
        try {
          r = await fetch(`${AI_URL}/oauth/start?redirect_uri=${encodeURIComponent(redirectUri)}&${OAUTH_REGION}`, { signal: ctrl.signal, cache: "no-store" });
        } finally { clearTimeout(tm); }
        const j = r ? await r.json().catch(() => ({})) : {};
        if (r && r.ok && j && j.ok && j.authorize_url) {
          try {
            sessionStorage.setItem("wi_zh_oauth_pending", JSON.stringify({
              hash: location.hash || "#/",
              redirectUri: j.redirect_uri || redirectUri,
              state: j.state || "",
              at: Date.now(),
            }));
          } catch (e) { /* blocked */ }
          window.location.assign(j.authorize_url);
          return;
        }
        if ((r && r.status === 503) || (j && j.error === "ZHIHU_OAUTH_NOT_CONFIGURED")) {
          this.zhAuth.oauthUnavailable = true;
          this.zhAuth.notice = this.t("zh_oauth_offline_hint");
          this.zhAuth.busy = false;
          if (this.zhGate && this.zhGate.open) await this.continueAsGuestFromZhGate(true);
          return;
        }
        this.zhAuth.oauthFailed = true;
        this.zhAuth.guestBypass = true;
        try { sessionStorage.setItem("wi_zh_guest", "1"); } catch (e) { /* blocked */ }
        this.zhAuth.err = this.t("zh_oauth_fallback_guest_err");
      } catch (e) {
        this.zhAuth.oauthFailed = true;
        this.zhAuth.guestBypass = true;
        try { sessionStorage.setItem("wi_zh_guest", "1"); } catch (e2) { /* blocked */ }
        this.zhAuth.err = this.t("zh_oauth_fallback_guest_err");
      }
      this.zhAuth.busy = false;
      if (this.zhGate && this.zhGate.open) await this.continueAsGuestFromZhGate(true);
    },
    async handleZhihuOAuthCallback() {
      let params = null;
      try { params = new URLSearchParams(location.search || ""); } catch (e) { return; }
      const code = String(params.get("authorization_code") || params.get("code") || "").trim();
      const state = String(params.get("state") || "").trim();
      const hasOAuthErr = params.has("error") || params.has("error_description");
      if (!code && !hasOAuthErr) return;

      let pending = null;
      try {
        pending = JSON.parse(sessionStorage.getItem("wi_zh_oauth_pending") || "null");
        sessionStorage.removeItem("wi_zh_oauth_pending");
      } catch (e) { pending = null; }

      const cleanCallbackUrl = () => {
        try {
          ["code", "authorization_code", "state", "error", "error_description"].forEach((k) => params.delete(k));
          const qs = params.toString();
          const curHash = String(location.hash || "");
          const targetHash = (curHash && curHash !== "#" && curHash !== "#/") ? curHash : ((pending && pending.hash) || curHash || "#/");
          if (window.history && typeof window.history.replaceState === "function") {
            window.history.replaceState(null, "", (location.pathname || "/") + (qs ? "?" + qs : "") + targetHash);
          }
        } catch (e) { /* non-fatal */ }
      };

      if (!code) {
        cleanCallbackUrl();
        this.zhAuth.oauthFailed = true;
        this.zhAuth.err = this.t("zh_oauth_denied_err");
        return;
      }
      this.zhAuth.busy = true;
      this.zhAuth.exchanging = true;
      this.zhAuth.err = "";
      this.zhAuth.notice = "";
      this.zhAuth.oauthFailed = false;
      try {
        const redirectUri = (pending && pending.redirectUri) || this.zhihuRedirectUri();
        const tryExchange = async (reg, timeoutMs) => {
          const ctrl = new AbortController();
          const tm = setTimeout(() => ctrl.abort(), timeoutMs);
          let r = null;
          try {
            r = await fetch(`${AI_URL}/oauth/exchange?${reg}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code, authorization_code: code, state, redirect_uri: redirectUri }),
              signal: ctrl.signal,
            });
          } finally { clearTimeout(tm); }
          const j = r ? await r.json().catch(() => ({})) : {};
          return { r, j };
        };

        let ex = null;
        try {
          ex = await tryExchange(OAUTH_REGION, 9000);
        } catch (e) {
          ex = null;
        }
        if (!ex || !ex.r || (ex.r.status === 502 && ex.j && Number(ex.j.upstream_status) === 0)) {
          try {
            ex = await tryExchange("forceFunctionRegion=us-west-1", 8000);
          } catch (e) {
            if (!ex) ex = null;
          }
        }
        const r = ex ? ex.r : null;
        const j = ex ? (ex.j || {}) : {};

        if (r && r.ok && j && j.ok && j.oauth_token_session) {
          const ttlSec = Math.max(60, Number(j.expires_in) || 7200);
          this.zhAuth.signedIn = true;
          this.zhAuth.guestBypass = false;
          this.zhAuth.oauthFailed = false;
          this.zhAuth.err = "";
          this.zhAuth.notice = "";
          this.zhAuth.sessionToken = String(j.oauth_token_session);
          this.zhAuth.expiresAt = Date.now() + ttlSec * 1000;
          this.zhAuth.profile = j.profile || {};
          this.zhAuth.isAdmin = Boolean(j.is_admin && j.admin_token);
          if (this.zhAuth.isAdmin) {
            this.adm.token = String(j.admin_token);
            try { localStorage.setItem("wi_adm_tok", this.adm.token); } catch (e) { /* blocked */ }
            try { sessionStorage.setItem("wi_adm_tok", this.adm.token); } catch (e) { /* blocked */ }
          }
          try { sessionStorage.removeItem("wi_zh_guest"); } catch (e) { /* blocked */ }
          this.persistZhihuOAuthSession();
          try {
            const rawPend = sessionStorage.getItem("wi_pending_own_q") || "";
            if (rawPend) this._pendingResume = JSON.parse(rawPend);
          } catch (e) { /* blocked */ }
        } else if ((r && r.status === 503) || (j && j.error === "ZHIHU_OAUTH_NOT_CONFIGURED")) {
          this.zhAuth.oauthUnavailable = true;
          this.zhAuth.notice = this.t("zh_oauth_offline_hint");
        } else {
          this.zhAuth.oauthFailed = true;
          if (!r || r.status >= 500) {
            this.zhAuth.guestBypass = true;
            try { sessionStorage.setItem("wi_zh_guest", "1"); } catch (e) { /* blocked */ }
            this.zhAuth.err = this.t("zh_oauth_fallback_guest_err");
          } else {
            this.zhAuth.err = this.t("zh_oauth_exchange_err");
          }
        }
      } catch (e) {
        this.zhAuth.oauthFailed = true;
        this.zhAuth.guestBypass = true;
        try { sessionStorage.setItem("wi_zh_guest", "1"); } catch (e2) { /* blocked */ }
        this.zhAuth.err = this.t("zh_oauth_fallback_guest_err");
      } finally {
        cleanCallbackUrl();
        this.zhAuth.exchanging = false;
        this.zhAuth.busy = false;
      }
    },
    applyZhihuTopicsToDraft(topics) {
      if (!this.setup || !this.setup.draft) return;
      const cur = Array.isArray(this.setup.draft.zhihuTopics) ? this.setup.draft.zhihuTopics.slice() : [];
      for (const raw of topics || []) {
        const clean = String(raw || "").replace(/\u2014/g, "-").trim().slice(0, 64);
        if (clean && !cur.includes(clean) && cur.length < 8) cur.push(clean);
      }
      this.setup.draft.zhihuTopics = cur;
      this.store.baseProfile = Object.assign({}, this.store.baseProfile || {}, { zhihuTopics: cur.slice() });
      if (this.kase && this.kase.id) {
        this.store.profiles[this.kase.id] = Object.assign({}, this.store.profiles[this.kase.id] || {}, { zhihuTopics: cur.slice() });
      }
      this.save();
    },
    addZhihuTopic() {
      const val = String(this.zhAuth.topicDraft || "").replace(/\u2014/g, "-").trim().slice(0, 64);
      if (!val) return;
      this.applyZhihuTopicsToDraft([val]);
      this.zhAuth.topicDraft = "";
    },
    removeZhihuTopic(idx) {
      if (!this.setup?.draft || !Array.isArray(this.setup.draft.zhihuTopics)) return;
      this.setup.draft.zhihuTopics.splice(idx, 1);
      const cur = this.setup.draft.zhihuTopics.slice();
      this.store.baseProfile = Object.assign({}, this.store.baseProfile || {}, { zhihuTopics: cur });
      if (this.kase && this.kase.id && this.store.profiles[this.kase.id]) {
        this.store.profiles[this.kase.id].zhihuTopics = cur;
      }
      this.save();
    },
    clearZhihuTopics() {
      if (this.setup?.draft) this.setup.draft.zhihuTopics = [];
      this.store.baseProfile = Object.assign({}, this.store.baseProfile || {}, { zhihuTopics: [] });
      if (this.kase && this.kase.id && this.store.profiles[this.kase.id]) {
        this.store.profiles[this.kase.id].zhihuTopics = [];
      }
      this.zhAuth.notice = "";
      this.save();
    },
    fallbackScenarioTopics() {
      const k = this.kase;
      const out = [];
      for (const q of (k && k.queries) || []) {
        const s = String(q || "").trim().slice(0, 48);
        if (s && !out.includes(s) && out.length < 4) out.push(s);
      }
      if (!out.length && k && k.category) out.push(String(k.category));
      return out;
    },
    async syncZhihuInterests() {
      if (this.zhAuth.syncing) return;
      if (!this.zhAuth.signedIn || !this.zhAuth.sessionToken) {
        await this.startZhihuOAuth();
        return;
      }
      this.zhAuth.syncing = true;
      this.zhAuth.err = "";
      this.zhAuth.notice = "";
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 14000);
        let r = null;
        try {
          r = await fetch(`${AI_URL}/oauth/user-signals?${OAUTH_REGION}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ oauth_token_session: this.zhAuth.sessionToken }),
            signal: ctrl.signal,
          });
        } finally { clearTimeout(tm); }
        const j = r ? await r.json().catch(() => ({})) : {};
        if (r && r.status === 401) {
          this.signOutZhihu();
          this.zhAuth.err = this.t("zh_oauth_exchange_err");
          this.zhAuth.syncing = false;
          return;
        }
        if (r && r.ok && j && j.ok && j.summary) {
          this.zhAuth.signals = j;
          this.persistZhihuOAuthSession();
          const topics = Array.isArray(j.summary.topics) ? j.summary.topics : [];
          if (topics.length) {
            this.applyZhihuTopicsToDraft(topics);
            this.zhAuth.notice = this.t("zh_sync_done", { n: topics.length, m: j.summary.availableCount ?? 0 });
          } else {
            this.zhAuth.notice = this.t("zh_sync_empty_ok");
          }
          this.zhAuth.syncing = false;
          return;
        }
        const fb = this.fallbackScenarioTopics();
        this.applyZhihuTopicsToDraft(fb);
        this.zhAuth.notice = this.t("zh_sync_offline");
      } catch (e) {
        const fb = this.fallbackScenarioTopics();
        this.applyZhihuTopicsToDraft(fb);
        this.zhAuth.notice = this.t("zh_sync_offline");
      }
      this.zhAuth.syncing = false;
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
          if (j.state.customPaths && typeof j.state.customPaths === "object") {
            this.store.customPaths = Object.assign({}, j.state.customPaths, this.store.customPaths || {});
            this.cpRev++;
          }
          if (Array.isArray(j.state.contributions)) {
            const seenCt = new Set((this.store.contributions || []).map((x) => x.id));
            const mergedCt = [...(this.store.contributions || [])];
            for (const item of j.state.contributions) if (item && item.id && !seenCt.has(item.id)) mergedCt.push(item);
            this.store.contributions = mergedCt;
          }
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
          body: JSON.stringify({
            custom: this.store.custom || {},
            runs: this.store.runs || {},
            customPaths: this.store.customPaths || {},
            contributions: this.store.contributions || [],
          }),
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
      let items = this.src().items || [];
      if (this.zhFilter && this.zhFilter !== "all") {
        items = items.filter((x) => (x.type || "experience") === this.zhFilter);
      }
      if (this.provFilter && this.provFilter !== "all") {
        const want = Number(this.provFilter);
        items = items.filter((x) => this.provenanceLevelOf(x) === want);
      }
      return items;
    },
    filteredEvidence(kOverride) {
      const k = kOverride || this.kase;
      const list = (k && k.evidence) || [];
      if (!this.provFilter || this.provFilter === "all") return list;
      const want = Number(this.provFilter);
      return list.filter((e) => this.provenanceLevelOf(e) === want);
    },

    // ---------- Slice 3: 4-Level Provenance, Multi-Case Synthesis, Causal Map & Insights ----------
    provenanceLevelOf(item) {
      if (E && typeof E.classifyProvenance === "function") return E.classifyProvenance(item);
      if (!item || typeof item !== "object") return 3;
      const explicit = Number(item.provenanceLevel);
      if ([1, 2, 3, 4].includes(explicit)) return explicit;
      const prov = String(item.provenance || "").toLowerCase();
      const url = String(item.url || item.source_url || "");
      if ((prov === "zhihu_official_api" || prov === "curated_zhihu" || !prov) && /zhihu\.com/i.test(url)) return 1;
      if (prov === "external" || prov === "supported_inference") return 2;
      if (prov === "ai_generated" || prov === "hypothesis") return 3;
      if (prov === "simulated" || prov === "gameplay") return 4;
      return url && /^https:\/\//.test(url) ? 1 : 3;
    },
    drawerL3Items() {
      const out = [];
      const seen = new Set();
      const push = (text, sub) => {
        const clean = this.cleanInsightText(text);
        if (!clean) return;
        const key = clean.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ text: clean, sub: this.cleanInsightText(sub || "") });
      };
      const mcs = this.buildMultiCaseSynthesis();
      for (const mi of ((mcs && mcs.missingInformation) || []).slice(0, 3)) push(mi.text, mi.sub);
      if (this.hasRun) {
        const curEv = this.ev();
        if (curEv && curEv.why && curEv.why.text) push(this.f(curEv.why.text), this.f(curEv.title || ""));
        const ml = this.memoryLedgerView();
        for (const bs of ((ml && ml.blindSpots) || []).slice(-3)) push(bs.text || bs, "");
      }
      if (!out.length && this.kase && Array.isArray(this.kase.paths)) {
        for (const p of this.kase.paths.slice(0, 2)) {
          if (p.assumptions && p.assumptions[0]) push(p.assumptions[0], p.title || "");
        }
      }
      return out.slice(0, 5);
    },
    drawerL4Items() {
      const out = [];
      if (this.hasRun) {
        const curEv = this.ev();
        if (curEv && curEv.title) {
          out.push(this.cleanInsightText(this.f(curEv.title) + (curEv.prompt ? ": " + this.f(curEv.prompt) : "")));
        }
        for (const h of (this.run.history || []).slice(-5)) {
          out.push(this.cleanInsightText(this.f(h.label) + (h.outcomeTitle ? " -> " + h.outcomeTitle : "")));
        }
      } else if (this.kase && Array.isArray(this.kase.paths)) {
        for (const p of this.kase.paths.slice(0, 3)) {
          out.push(this.cleanInsightText((p.title || p.id) + (p.summary ? ": " + p.summary : "")));
        }
      }
      return out.filter(Boolean).slice(0, 5);
    },
    provenanceLabel(lvl) {
      const n = [1, 2, 3, 4].includes(Number(lvl)) ? Number(lvl) : 3;
      return `${this.t("prov_l" + n + "_code")} · ${this.t("prov_l" + n + "_lbl")}`;
    },
    provenanceShort(lvl) {
      const n = [1, 2, 3, 4].includes(Number(lvl)) ? Number(lvl) : 3;
      return this.t("prov_l" + n + "_code");
    },
    buildMultiCaseSynthesis(kOverride) {
      const k = kOverride || this.kase;
      if (!k) return null;
      const srcData = this.src();
      const rawMcs = k.multiCaseSynthesis || (srcData && srcData.multiCaseSynthesis) || null;
      const toCards = (arr, kind) => (Array.isArray(arr) ? arr : []).slice(0, 4).map((x) => {
        if (typeof x === "string") return { text: x, sub: "", level: kind === "miss" ? 3 : 2 };
        if (!x || typeof x !== "object") return null;
        if (kind === "common") return { text: x.pattern || x.claim || "", sub: x.evidenceCount ? `${x.evidenceCount} cases` : "", level: Number(x.provenanceLevel) || 2 };
        if (kind === "diff") return { text: x.divergence || "", sub: x.factor || "", level: Number(x.provenanceLevel) || 2 };
        if (kind === "turn") return { text: x.event || "", sub: x.warningSign || "", level: Number(x.provenanceLevel) || 2 };
        if (kind === "unexp") return { text: x.consequence || "", sub: x.whyOverlooked || "", level: Number(x.provenanceLevel) || 2 };
        if (kind === "comp") return { text: x.tension || "", sub: [x.viewA, x.viewB].filter(Boolean).join(" vs "), level: Number(x.provenanceLevel) || 2 };
        if (kind === "miss") return { text: x.gap || "", sub: Array.isArray(x.plausibleExplanations) ? x.plausibleExplanations.join(" / ") : "", level: Number(x.provenanceLevel) || 3 };
        return null;
      }).filter((x) => x && x.text);

      if (rawMcs && typeof rawMcs === "object") {
        const out = {
          commonPatterns: toCards(rawMcs.commonPatterns, "common"),
          differingCircumstances: toCards(rawMcs.differingCircumstances, "diff"),
          turningPoints: toCards(rawMcs.turningPoints, "turn"),
          unexpectedConsequences: toCards(rawMcs.unexpectedConsequences, "unexp"),
          competingInterpretations: toCards(rawMcs.competingInterpretations, "comp"),
          missingInformation: toCards(rawMcs.missingInformation, "miss"),
          casesCompared: Array.isArray(rawMcs.casesCompared) ? rawMcs.casesCompared : [],
        };
        if (out.commonPatterns.length || out.differingCircumstances.length || out.turningPoints.length) return out;
      }

      // Deterministic fallback synthesis across Zhihu items + built-in evidence + paths
      const zhItems = (srcData && srcData.items) || [];
      const evCards = (k.evidence || []).slice();
      const pool = [...zhItems.map((x) => ({
        type: x.type || "experience",
        claim: x.claim || x.title_local || "",
        context: x.context || "",
        limit: x.limit || "",
        level: this.provenanceLevelOf(x),
      })), ...evCards.map((e) => ({
        type: e.insight_type || "experience",
        claim: e.claim || "",
        context: e.context || "",
        limit: e.limitations || "",
        level: this.provenanceLevelOf(e),
      }))].filter((x) => x.claim);

      const opp = pool.filter((x) => x.type === "opportunity" || x.type === "experience");
      const risks = pool.filter((x) => x.type === "risk" || x.type === "challenge" || x.type === "contradiction");

      const normClaimKey = (txt) => String(txt || "").toLowerCase().replace(/\s+/g, " ").trim();
      const seenClaims = new Set();
      const commonPatterns = [];
      for (const x of [...opp, ...pool]) {
        if (commonPatterns.length >= 3) break;
        const key = normClaimKey(x.claim);
        if (!key || seenClaims.has(key)) continue;
        seenClaims.add(key);
        commonPatterns.push({ text: x.claim, sub: x.context || "", level: 2 });
      }
      const differingCircumstances = [];
      if (opp[0] && risks[0]) {
        differingCircumstances.push({ text: [opp[0].context, risks[0].context].filter(Boolean).join(" vs ") || opp[0].claim, sub: (k.profile && k.profile[0] && k.profile[0].label) || "", level: 2 });
      }
      for (const p of (k.paths || []).slice(0, 2)) {
        if (differingCircumstances.length < 3 && p.summary) {
          differingCircumstances.push({ text: p.summary, sub: p.title, level: 2 });
        }
      }
      const turningPoints = [];
      for (const p of (k.paths || []).slice(0, 3)) {
        if (p.assumptions && p.assumptions[0]) turningPoints.push({ text: p.assumptions[0], sub: p.title, level: 2 });
      }
      for (const st of (k.stress || []).slice(0, 1)) {
        const stEv = k.events && k.events[st.event];
        if (stEv && stEv.title) turningPoints.push({ text: stEv.title, sub: stEv.chapter || "", level: 3 });
      }
      const unexpectedConsequences = [];
      for (const x of risks) {
        if (unexpectedConsequences.length >= 2) break;
        const key = normClaimKey(x.claim);
        if (!key || seenClaims.has(key)) continue;
        seenClaims.add(key);
        unexpectedConsequences.push({ text: x.claim, sub: x.limit || "", level: 2 });
      }
      if (unexpectedConsequences.length < 2) {
        for (const p of (k.paths || [])) {
          if (unexpectedConsequences.length >= 2) break;
          const cost = p.costs && p.costs[0];
          const key = normClaimKey(cost);
          if (cost && !seenClaims.has(key)) {
            seenClaims.add(key);
            unexpectedConsequences.push({ text: cost, sub: p.title || "", level: 3 });
          }
        }
      }
      if (!unexpectedConsequences.length && k.endings && k.endings[0] && k.endings[0].conclusion && k.endings[0].conclusion.sacrificed && k.endings[0].conclusion.sacrificed.hidden) {
        const hiddenTxt = k.endings[0].conclusion.sacrificed.hidden;
        if (!seenClaims.has(normClaimKey(hiddenTxt))) {
          seenClaims.add(normClaimKey(hiddenTxt));
          unexpectedConsequences.push({ text: hiddenTxt, sub: k.endings[0].title || "", level: 3 });
        }
      }
      const competingInterpretations = (opp[0] && risks[0]) ? [{
        text: `${opp[0].claim} vs ${risks[0].claim}`,
        sub: [opp[0].context, risks[0].context].filter(Boolean).join(" / "),
        level: 2,
      }] : [];
      const missingInformation = pool.filter((x) => x.limit).slice(0, 3).map((x) => ({ text: x.limit, sub: x.context || "", level: 3 }));
      if (!missingInformation.length && k.stakesProfile && Array.isArray(k.stakesProfile.unknowns)) {
        for (const u of k.stakesProfile.unknowns.slice(0, 2)) missingInformation.push({ text: u, sub: "", level: 3 });
      }

      return {
        commonPatterns,
        differingCircumstances,
        turningPoints: turningPoints.slice(0, 3),
        unexpectedConsequences,
        competingInterpretations,
        missingInformation,
        casesCompared: [],
      };
    },
    openCausalDrawer() {
      this.causal.open = true;
      this.causal.tab = "map";
    },
    openCausalPreview(pid) {
      if (pid) this.causal.previewPathId = pid;
      this.causal.open = true;
      this.causal.tab = "map";
    },
    openEvidenceDrawer() {
      this.evidenceDrawer.open = true;
    },
    causalMapHtml(kOverride, rOverride, optsOverride) {
      if (!VIZ || typeof VIZ.causalMap !== "function") return "";
      const k = kOverride || this.kase;
      const r = rOverride !== undefined ? rOverride : (this.hasRun ? this.run : null);
      const L = (k && k.custom ? k.lang : this.lang) || "en";
      return VIZ.causalMap(k, r, Object.assign({
        lang: L,
        showCounterfactuals: this.causal.showCf,
        previewPathId: this.causal.previewPathId,
        t: (key, vars) => this.t(key, vars),
      }, optsOverride || {}));
    },
    onCausalMapClick(e) {
      if (!e || !e.target || typeof e.target.closest !== "function") return;
      const tog = e.target.closest("[data-cf-toggle]");
      if (tog) {
        this.causal.showCf = !this.causal.showCf;
        return;
      }
      const br = e.target.closest("[data-branch-step]");
      if (br) {
        const step = Number(br.getAttribute("data-branch-step"));
        if (!Number.isNaN(step) && this.hasRun) {
          this.causal.open = false;
          this.rewind(step);
        }
      }
    },
    memoryLedgerView() {
      if (!this.hasRun || !E || typeof E.summarizeMemoryForAI !== "function") return null;
      const ms = E.ensureMemoryState ? E.ensureMemoryState(this.kase, this.run) : this.run.memoryState;
      const sum = E.summarizeMemoryForAI(this.kase, this.run);
      return {
        remainingBuffer: sum ? sum.remainingBuffer : "",
        commitments: (ms && ms.commitments) || [],
        revealedFacts: (ms && ms.revealedFacts) || [],
        characterStances: Object.values((ms && ms.characterStances) || {}),
        blindSpots: (ms && ms.blindSpots) || [],
        turningPoints: (ms && ms.turningPoints) || [],
      };
    },
    cleanInsightText(txt) {
      return String(txt || "")
        .replace(/\s*\u2014\s*/g, ", ")
        .replace(/\s*\u2013\s*/g, " - ")
        .replace(/\b([a-z]+_[a-z0-9_]+)\b/g, (m) => m.replace(/_/g, " "))
        .replace(/\s+/g, " ")
        .trim();
    },
    turnPerspective(evOverride) {
      const ev = evOverride || this.ev();
      if (!ev) return null;
      if (ev.characterPerspective && ev.characterPerspective.speaker && (ev.characterPerspective.quote || ev.characterPerspective.stance)) {
        return ev.characterPerspective;
      }
      if (!this.hasRun) return null;
      const cast = this.castMembers();
      const path = this.pathOf(this.run);
      const speakerObj = (cast && cast.showCompanion && cast.companion)
        ? cast.companion
        : ((cast && cast.protagonist) || (this.kase.characters && (this.kase.characters.companion || this.kase.characters.protagonist)) || { name: (path && path.title) || this.f(this.kase.title) || "Counterparty", role: "" });
      if (!speakerObj || !speakerObj.name) return null;

      const hist = this.run.history || [];
      const stepIdx = hist.length;
      const lastH = hist.length ? hist[hist.length - 1] : null;
      const evKeys = Object.keys(this.kase.events || {});
      const evIdx = Math.max(0, evKeys.indexOf(ev.id || ""));
      const linkedEv = (((ev.why || {}).evidence) || []).map((id) => (this.kase.evidence || []).find((e) => e.id === id)).filter(Boolean);
      const allEv = Array.isArray(this.kase.evidence) ? this.kase.evidence : [];
      const evPool = [...linkedEv, ...allEv.filter((x) => !linkedEv.some((r) => r.id === x.id))];
      const choices = Array.isArray(ev.choices) ? ev.choices : [];
      const pathBest = (path && Array.isArray(path.best)) ? path.best : [];
      const pathAssump = (path && Array.isArray(path.assumptions)) ? path.assumptions : [];

      const priorWhySet = new Set(hist.map((h) => {
        const pev = this.kase.events && this.kase.events[h.eventId];
        const pt = pev && pev.why && pev.why.text ? this.cleanInsightText(this.shortNarrative(this.f(pev.why.text))) : "";
        return pt.toLowerCase();
      }).filter(Boolean));
      const usedFacts = new Set(((this.run.memoryState && this.run.memoryState.revealedFacts) || []).map((f) => this.cleanInsightText(f && f.text).toLowerCase()).filter(Boolean));

      const candidates = [];
      if (ev.why && ev.why.text) {
        const w = this.cleanInsightText(this.shortNarrative(this.f(ev.why.text)));
        if (w) candidates.push(w);
      }
      if (choices.length) {
        const cPick = choices[stepIdx % choices.length] || choices[0];
        const t0 = cPick && cPick.tradeoff ? this.cleanInsightText(this.shortNarrative(this.f(cPick.tradeoff))) : "";
        if (t0) candidates.push(t0);
        for (const ch of choices) {
          const ct = ch && ch.tradeoff ? this.cleanInsightText(this.shortNarrative(this.f(ch.tradeoff))) : "";
          if (ct && !candidates.includes(ct)) candidates.push(ct);
        }
      }
      for (let i = 0; i < evPool.length; i++) {
        const ec = evPool[(stepIdx + evIdx + i) % evPool.length];
        const cl = ec && ec.claim ? this.cleanInsightText(this.shortNarrative(this.f(ec.claim))) : "";
        if (cl && !candidates.includes(cl)) candidates.push(cl);
      }
      for (let i = 0; i < pathAssump.length; i++) {
        const pa = this.cleanInsightText(this.shortNarrative(this.f(pathAssump[(stepIdx + evIdx + i) % pathAssump.length])));
        if (pa && !candidates.includes(pa)) candidates.push(pa);
      }
      for (let i = 0; i < pathBest.length; i++) {
        const pb = this.cleanInsightText(this.shortNarrative(this.f(pathBest[(stepIdx + evIdx + i) % pathBest.length])));
        if (pb && !candidates.includes(pb)) candidates.push(pb);
      }

      const quote = candidates.find((q) => !priorWhySet.has(q.toLowerCase()) && !usedFacts.has(q.toLowerCase())) || candidates[0] || "";
      if (!quote) return null;

      const incRaw = (pathBest[stepIdx % Math.max(1, pathBest.length)]) || (this.kase.indicators && this.kase.indicators[0] && this.kase.indicators[0].label) || "";
      const incentive = this.cleanInsightText(this.shortNarrative(this.f(incRaw))).slice(0, 90);
      const ms = this.run.memoryState || {};
      const priorCommit = (ms.commitments && ms.commitments.length) ? ms.commitments[ms.commitments.length - 1].label : "";
      const reactionToPrior = lastH ? this.cleanInsightText(this.shortNarrative(this.f(lastH.outcomeTitle || lastH.label || priorCommit))) : "";

      return {
        speaker: this.cleanInsightText(speakerObj.name),
        role: this.cleanInsightText(speakerObj.role || ""),
        incentive,
        stance: quote,
        quote,
        remembersPrior: !!lastH,
        reactionToPrior,
      };
    },
    turnBlindSpot(evOverride) {
      const ev = evOverride || this.ev();
      if (!ev) return null;
      if (ev.blindSpotRevealed && (ev.blindSpotRevealed.insight || ev.blindSpotRevealed.title)) {
        return ev.blindSpotRevealed;
      }
      if (!this.hasRun) return null;
      const seen = new Set(((this.run.memoryState && this.run.memoryState.blindSpots) || []).map((b) => this.cleanInsightText(b && (b.text || b.insight || b.title)).toLowerCase()).filter(Boolean));
      const perspNow = this.turnPerspective(ev);
      const perspQuote = perspNow ? this.cleanInsightText(perspNow.quote || perspNow.stance).toLowerCase() : "";

      const hist = this.run.history || [];
      const stepIdx = hist.length;
      const evKeys = Object.keys(this.kase.events || {});
      const evIdx = Math.max(0, evKeys.indexOf(ev.id || ""));
      const path = this.pathOf(this.run);
      const linkedEv = (((ev.why || {}).evidence) || []).map((id) => (this.kase.evidence || []).find((e) => e.id === id)).filter(Boolean);
      const allEv = Array.isArray(this.kase.evidence) ? this.kase.evidence : [];
      const evPool = [...linkedEv, ...allEv.filter((x) => !linkedEv.some((r) => r.id === x.id))];
      const choices = Array.isArray(ev.choices) ? ev.choices : [];
      const pathAssump = (path && Array.isArray(path.assumptions)) ? path.assumptions : [];
      const pathCosts = (path && Array.isArray(path.costs)) ? path.costs : [];

      const candidates = [];
      const addCand = (title, rawInsight, level) => {
        const insight = this.cleanInsightText(this.shortNarrative(this.f(rawInsight)));
        if (!insight) return;
        const low = insight.toLowerCase();
        if (seen.has(low) || (perspQuote && low === perspQuote)) return;
        if (candidates.some((c) => c.insight.toLowerCase() === low)) return;
        const cleanTitle = this.cleanInsightText(this.f(title)) || (ev.title ? this.cleanInsightText(this.f(ev.title)) : this.t("bs_kicker"));
        candidates.push({ title: cleanTitle, insight, provenanceLevel: level || 2 });
      };

      if (hist.length >= 1 && this.kase.stakesProfile && this.kase.stakesProfile.overlooked) {
        addCand(ev.title, this.kase.stakesProfile.overlooked, 2);
      }
      if (ev.stress && ev.why && ev.why.text) {
        addCand(ev.title, ev.why.text, 2);
      }

      const uniqueEvLim = new Set(evPool.map((e) => this.cleanInsightText(e.limitations || e.claim).toLowerCase()).filter(Boolean)).size;
      const pushEvidenceCands = () => {
        if (!evPool.length) return;
        const offset = (stepIdx + evIdx) % evPool.length;
        for (let i = 0; i < evPool.length; i++) {
          const ec = evPool[(offset + i) % evPool.length];
          if (ec && (ec.limitations || ec.claim)) {
            addCand(ec.context || ev.title, ec.limitations || ec.claim, this.provenanceLevelOf(ec) === 1 ? 2 : 3);
          }
        }
      };
      const pushPathCands = () => {
        const pathItems = [
          ...pathAssump.map((txt) => ({ title: (path && path.title) || ev.title, txt, lvl: 2 })),
          ...pathCosts.map((txt) => ({ title: ev.title, txt, lvl: 3 })),
        ];
        if (pathItems.length) {
          const pOffset = (stepIdx + evIdx) % pathItems.length;
          for (let i = 0; i < pathItems.length; i++) {
            const it = pathItems[(pOffset + i) % pathItems.length];
            addCand(it.title, it.txt, it.lvl);
          }
        }
      };

      if (uniqueEvLim <= 1 && evIdx > 0) {
        pushPathCands();
        pushEvidenceCands();
      } else {
        pushEvidenceCands();
        pushPathCands();
      }
      if (choices.length > 1) {
        const altCh = choices[(stepIdx + evIdx + 1) % choices.length] || choices[choices.length - 1];
        if (altCh && altCh.tradeoff) addCand(altCh.label || ev.title, altCh.tradeoff, 3);
      }
      for (const ch of choices) {
        if (ch && ch.tradeoff) addCand(ch.label || ev.title, ch.tradeoff, 3);
      }

      return candidates.length ? candidates[0] : null;
    },
    compareTurningSummary() {
      const rs = this.cmpRuns();
      return rs.map((r) => {
        const ms = (E && E.ensureMemoryState) ? E.ensureMemoryState(this.caseById(r.caseId) || this.kase, r) : r.memoryState;
        const tps = (ms && ms.turningPoints) || [];
        return {
          runId: r.id,
          roadTitle: (this.pathOf(r) && this.pathOf(r).title) || r.pathId,
          turningPoints: tps.slice(0, 2),
          conflictsCount: (r.nonNegotiableConflicts || []).length,
        };
      });
    },
    endingCausalSummary() {
      if (!this.hasRun || !VIZ || typeof VIZ.buildCausalModel !== "function") return null;
      const m = VIZ.buildCausalModel(this.kase, this.run, { lang: this.kase.custom ? this.kase.lang : this.lang });
      return {
        ic: m.initialConditions[0] || null,
        tp: m.turningPoints[0] || null,
        cf: m.counterfactuals[0] || null,
        decisionsCount: m.decisions.length,
        externalCount: m.intermediateEvents.filter((x) => x.kind === "external").length,
      };
    },
    endingProvenanceSummary() {
      const conc = this.activeConclusion();
      if (conc && conc.provenanceSummary) return conc.provenanceSummary;
      const l1 = (this.src().items || []).length || ((this.kase.evidence || []).filter((e) => this.provenanceLevelOf(e) === 1).length);
      const l2 = (this.kase.evidence || []).filter((e) => this.provenanceLevelOf(e) === 2).length || 1;
      const l3 = (this.kase.evidence || []).filter((e) => this.provenanceLevelOf(e) === 3).length || 1;
      const l4 = (this.run && this.run.history ? this.run.history.length : 0) || 1;
      return { l1Count: l1, l2Count: l2, l3Count: l3, l4Count: l4, note: "" };
    },

    // ---------- v11 Watermarked Share Card PNG & Direct Share to Zhihu ----------
    openShare(kOverride) {
      const k = kOverride || this.kase;
      const r = this.hasRun && this.run.caseId === k.id ? this.run : null;
      const endMeta = r && r.status === "ended" ? this.ending() : null;
      const conc = r && r.status === "ended" ? this.activeConclusion() : null;
      const receipt = r && r.status === "ended" ? this.activePriceReceipt() : null;
      const road = r ? this.pathOf(r) : null;
      const L = k.custom ? k.lang : this.lang;
      const shareUrl = (k.custom && k.visibility === "public")
        ? `https://getunfoldia.com/whatif/#/public/${k.id}`
        : (k.custom ? "https://getunfoldia.com/whatif/" : `https://getunfoldia.com/whatif/#/scenario/${k.id}`);
      const metrics = (k.indicators || []).slice(0, 5).map((ind) => ({
        id: ind.id, label: ind.label || ind.id, value: r ? (r.vars[ind.id] ?? 50) : (ind.start ?? 50),
      }));
      this.share.caseId = k.id;
      this.share.mode = (endMeta || conc || receipt) ? "result" : "ask";
      this.share.copied = false;
      this.share.opts = {
        lang: L,
        slogan: this.t("share_card_slogan"),
        caseTitle: k.title,
        question: k.question || k.title,
        roadTitle: road ? road.title : "",
        badge: (conc && conc.classification) || (endMeta && endMeta.classification) || ((endMeta || conc) ? "THE PRICE OF CHOICE" : "WHAT IF DILEMMA"),
        endTitle: (conc && conc.title) || (endMeta && endMeta.title) || k.title,
        headline: (conc && (conc.headline || conc.title)) || (receipt && receipt.headline) || (endMeta && endMeta.title) || k.title,
        insight: (conc && (conc.deeperInsight || conc.whatHappened)) || (endMeta && endMeta.summary) || k.blurb || k.question || "",
        gained: receipt ? receipt.gain.map((x) => x.label) : ((conc && conc.gained) || []),
        sacrificed: receipt ? receipt.pay.map((x) => ({ label: x.label, est: x.estimate })) : ((conc && conc.sacrificed) || []),
        priceReceipt: receipt,
        unexpectedPrice: receipt && receipt.unexpectedPrice ? receipt.unexpectedPrice.description : "",
        remainsSummary: receipt && receipt.remains && receipt.remains[0]
          ? ((receipt.remains[0].id === "rm_buf" && receipt.remains[0].detail)
            ? receipt.remains[0].detail
            : (receipt.remains[0].label || receipt.remains[0].detail || ""))
          : "",
        labels: {
          slogan: this.t("share_card_slogan"),
          path: this.t("share_card_path"),
          gain: this.t("share_card_gain"),
          pay: this.t("share_card_pay"),
          unexp: this.t("share_card_unexp"),
          remains: this.t("share_card_remains"),
          snap: this.t("share_card_snap"),
          cta: this.t("share_card_cta"),
          powered: this.t("share_card_powered"),
        },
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
      this.share.text = this.cleanInsightText(window.WhatIfShare.buildZhihuPost(this.share.opts, this.share.mode));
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

    // ---------- Slice 2 Setup: 4-Pillar Adaptive Personalization & Editable Decision Profile ----------
    emptyDraft(saved, k) {
      const base = this.store.baseProfile || {};
      const sv = saved || {};
      const d = {
        have: {
          runwayBand: sv.have?.runwayBand ?? base.have?.runwayBand ?? "",
          runwayMonthsExact: sv.have?.runwayMonthsExact || "",
          networkStrength: sv.have?.networkStrength ?? base.have?.networkStrength ?? "",
          obligations: Array.isArray(sv.have?.obligations) ? sv.have.obligations.slice() : (Array.isArray(base.have?.obligations) ? base.have.obligations.slice() : []),
          relationshipBoundaries: Array.isArray(sv.have?.relationshipBoundaries) ? sv.have.relationshipBoundaries.slice() : (Array.isArray(base.have?.relationshipBoundaries) ? base.have.relationshipBoundaries.slice() : []),
        },
        protect: {
          stakes: Array.isArray(sv.protect?.stakes) ? sv.protect.stakes.slice() : (Array.isArray(base.protect?.stakes) ? base.protect.stakes.slice() : []),
          dependentsLoad: sv.protect?.dependentsLoad || "",
          nonNegotiables: Array.isArray(sv.protect?.nonNegotiables)
            ? sv.protect.nonNegotiables.slice()
            : (Array.isArray(base.protect?.nonNegotiables) ? base.protect.nonNegotiables.slice() : ((k.custom && Array.isArray(this.own.nonNegotiables)) ? this.own.nonNegotiables.slice() : [])),
        },
        trade: {
          acceptableSacrifices: Array.isArray(sv.trade?.acceptableSacrifices) ? sv.trade.acceptableSacrifices.slice() : [],
          lossBoundary: sv.trade?.lossBoundary || "",
          riskTolerance: sv.trade?.riskTolerance || "",
          acceptablePayCut: sv.trade?.acceptablePayCut || "",
        },
        gain: {
          desiredOutcome: sv.gain?.desiredOutcome || "",
          horizon: sv.gain?.horizon || "",
          regretAvoidance: sv.gain?.regretAvoidance || "",
          successDefinition: sv.gain?.successDefinition || "",
        },
        profileNotes: {
          position: sv.profileNotes?.position || "",
          matters: sv.profileNotes?.matters || "",
          trade: sv.profileNotes?.trade || "",
          refuse: sv.profileNotes?.refuse || "",
        },
        zhihuTopics: Array.isArray(sv.zhihuTopics)
          ? sv.zhihuTopics.slice()
          : (Array.isArray(base.zhihuTopics) ? base.zhihuTopics.slice() : []),
        _meta: { skipped: false, updatedAt: Date.now() },
      };
      for (const f of k.profile || []) {
        d[f.id] = sv[f.id] !== undefined ? (Array.isArray(sv[f.id]) ? sv[f.id].slice() : sv[f.id]) : (Array.isArray(f.default) ? f.default.slice() : (f.default || ""));
        for (const fu of f.followUps || []) {
          d[fu.id] = sv[fu.id] !== undefined ? sv[fu.id] : "";
        }
      }
      this.syncCanonicalFromLegacy(d, k);
      return d;
    },
    isRunwayField(f) {
      if (!f) return false;
      const id = String(f.id || "");
      if (id === "funding") return false;
      if (["savings", "runway_months", "savings_buffer", "savings_band", "current_buffer", "financial_buffer", "runway_band"].includes(id)) return true;
      return /runway|savings|buffer|cushion|cover\s+(?:\w+\s+)*expenses|months\s+of\s+(?:living|expenses)|资金|存款|储蓄|缓冲|生活开销|生活费|个月.*开支|dự trữ|tiết kiệm|trang trải.*chi phí/i.test(id + " " + String(f.label || ""));
    },
    mapRunwayOption(fl, v) {
      if (!v) return "";
      if (v === "prefer_not") return "prefer_not";
      if (/^(low|short|thin|small|under_3|less_than_3|lt_?3|lt1|1_3)$/i.test(v)) return "short";
      if (/^(medium|moderate|mid|3_to_6|3_to_8|3_6|3_9|6_12)$/i.test(v)) return "medium";
      if (/^(high|long|deep|thick|large|over_6|over_8|more_than_6|9_plus|12_plus)$/i.test(v)) return "long";
      const opts = Array.isArray(fl?.options) ? fl.options : [];
      const idx = opts.findIndex((o) => o && o[0] === v);
      if (idx >= 0) {
        const lbl = String(opts[idx][1] || "");
        if (/under|less|<|short|thin|small|不到|以内|偏紧|dưới|ít/i.test(lbl)) return "short";
        if (/over|more|\+|long|deep|thick|以上|充裕|trên|nhiều/i.test(lbl)) return "long";
        if (opts.length >= 3) {
          if (idx === 0) return "short";
          if (idx === opts.length - 1) return "long";
          return "medium";
        }
      }
      return "";
    },
    syncCanonicalFromLegacy(d, k) {
      if (!d || !d.have) return;
      const rw = d.runway_months || d.savings || d.savings_buffer || d.current_buffer || d.financial_buffer || d.savings_band || d.runway_band;
      if (rw) {
        const mapped = this.mapRunwayOption(null, rw);
        if (mapped) d.have.runwayBand = mapped;
      }
      if (!d.have.runwayBand && k && Array.isArray(k.profile)) {
        const rwField = k.profile.find((fl) => this.isRunwayField(fl));
        if (rwField && d[rwField.id]) {
          const mapped = this.mapRunwayOption(rwField, d[rwField.id]);
          if (mapped) d.have.runwayBand = mapped;
        }
      }
      if (Array.isArray(d.constraints)) {
        if (d.constraints.includes("dependents") && !d.have.obligations.includes("dependents")) d.have.obligations.push("dependents");
        if (d.constraints.includes("debt") && !d.have.obligations.includes("debt")) d.have.obligations.push("debt");
      }
      const rk = d.risk || d.risk_tolerance;
      if (rk === "low" || rk === "unacceptable") d.trade.riskTolerance = "low";
      else if (rk === "medium" || rk === "tolerable") d.trade.riskTolerance = "medium";
      else if (rk === "high" || rk === "acceptable") d.trade.riskTolerance = "high";
    },
    startSetup() {
      const k = this.kase;
      const saved = this.store.profiles[k.id];
      this.setup = { step: 0, draft: this.emptyDraft(saved, k), editingBlock: "", mobileProfileOpen: false };
    },
    setupFields() { return this.kase.profile || []; },
    curField() { return this.setupFields()[this.setup.step] || null; },
    fieldPillar(fl) {
      if (!fl) return "have";
      if (["have", "protect", "trade", "gain"].includes(fl.pillar)) return fl.pillar;
      const id = String(fl.id || "");
      if (/runway|savings|funding|stage|cofounder|language|home|dest|income|debt|support|equity|buffer|client|house/i.test(id)) return "have";
      if (/protect|stance|condition|partner|family|constraint|disclosure|dependents/i.test(id)) return "protect";
      if (/risk|floor|trade|pace|tolerance/i.test(id)) return "trade";
      if (/goal|anchor|target|priority|identity|gain|outcome/i.test(id)) return "gain";
      return "have";
    },
    pillarFields(pillar) {
      return this.setupFields().filter((fl) => this.fieldPillar(fl) === pillar);
    },
    setupConfigFor(k) {
      const cat = String((k && (k.cat || k.category)) || "").toLowerCase();
      const id = String((k && k.id) || "").toLowerCase();
      const relIdMatch = /^(ex_return|inlaw_boundary|love_money|aging_parents|ldr_move|childfree_kids)$/.test(id);
      const relCatMatch = /love|marriage|relationship|family|dating|breakup|divorce|partner|tình cảm|tình yêu|chia tay|gia đình|hôn nhân|người yêu|mối quan hệ|恋爱|情感|感情|婚姻|家庭|亲密|分手|复合|前任/i.test(cat);
      const nonRelOnly = /startup|career|study|masters|创业|职场|留学|考研|khởi nghiệp|sự nghiệp|du học/i.test(cat + " " + id);
      const isRel = relIdMatch || (relCatMatch && !nonRelOnly);
      const fields = (k && k.profile) || [];
      const ids = new Set(fields.map((f) => f.id));
      const hasRunwayQ = fields.some((f) => this.isRunwayField(f));
      return {
        showRunway: !isRel && !k.custom && !hasRunwayQ,
        showNetwork: !isRel && !ids.has("cofounder") && !ids.has("leverage"),
        showObligations: !isRel && !ids.has("constraints") && !ids.has("boundary"),
        showRelationshipBoundaries: isRel && !ids.has("boundary"),
        showRisk: !ids.has("risk") && !ids.has("risk_tolerance"),
        isRelationship: isRel,
      };
    },
    adaptiveFollowups() {
      const d = this.setup.draft;
      if (!d || !d.have) return [];
      const out = [];
      if (d.have.runwayBand === "short" || d.savings === "low" || d.runway_months === "short") {
        out.push({
          key: "runwayMonthsExact", pillar: "have", group: "have",
          label: this.t("fu_runway_q"),
          options: [["lt1", this.t("fu_m_lt1")], ["1_3", this.t("fu_m_1_3")], ["3_6", this.t("fu_m_3_6")], ["prefer_not", this.t("prefer_not")]],
        });
      }
      if ((d.have.obligations || []).includes("dependents") || (d.protect.stakes || []).includes("family_duty") || (d.constraints || []).includes("dependents")) {
        out.push({
          key: "dependentsLoad", pillar: "protect", group: "protect",
          label: this.t("fu_dep_q"),
          options: [["primary", this.t("fu_dep_primary")], ["shared", this.t("fu_dep_shared")], ["flexible", this.t("fu_dep_flex")], ["prefer_not", this.t("prefer_not")]],
        });
      }
      if ((d.protect.stakes || []).includes("personal_freedom") || d.gain.desiredOutcome === "autonomy") {
        out.push({
          key: "acceptablePayCut", pillar: "trade", group: "trade",
          label: this.t("fu_paycut_q"),
          options: [["0_10", this.t("fu_pc_10")], ["10_25", this.t("fu_pc_25")], ["25_plus", this.t("fu_pc_25p")], ["prefer_not", this.t("prefer_not")]],
        });
      }
      return out;
    },
    fieldFollowups(fl) {
      const d = this.setup.draft;
      if (!fl || !Array.isArray(fl.followUps) || !d) return [];
      return fl.followUps.filter((fu) => fu && (!fu.whenOption || d[fl.id] === fu.whenOption));
    },
    setOpt(fl, v) {
      this.setup.draft[fl.id] = v;
      if (this.isRunwayField(fl)) {
        const mapped = this.mapRunwayOption(fl, v);
        if (mapped) this.setup.draft.have.runwayBand = mapped;
      }
      if (fl.id === "risk" || fl.id === "risk_tolerance") {
        this.setup.draft.trade.riskTolerance = (v === "low" || v === "unacceptable") ? "low" : (v === "high" || v === "acceptable") ? "high" : (v === "prefer_not" ? "prefer_not" : "medium");
      }
    },
    setPillarOpt(group, key, val) {
      if (!this.setup.draft[group]) return;
      this.setup.draft[group][key] = this.setup.draft[group][key] === val ? "" : val;
    },
    togglePillarMulti(group, key, val, maxN) {
      const g = this.setup.draft[group];
      if (!g) return;
      const a = Array.isArray(g[key]) ? g[key] : (g[key] = []);
      const i = a.indexOf(val);
      if (i >= 0) a.splice(i, 1);
      else if (!maxN || a.length < maxN) a.push(val);
    },
    rankBadge(list, val) {
      const i = Array.isArray(list) ? list.indexOf(val) : -1;
      return i >= 0 ? (i + 1) : 0;
    },
    toggleMulti(f, v) {
      const a = Array.isArray(this.setup.draft[f.id]) ? this.setup.draft[f.id] : (this.setup.draft[f.id] = []);
      const i = a.indexOf(v);
      if (i >= 0) a.splice(i, 1);
      else if (!f.max || a.length < f.max) a.push(v);
      if (f.id === "constraints") {
        const obs = this.setup.draft.have.obligations;
        for (const key of ["dependents", "debt"]) {
          if (a.includes(key) && !obs.includes(key)) obs.push(key);
        }
      }
    },
    nnLabel(id) {
      const m = {
        family_time: this.t("nn_family_time"),
        health_sleep: this.t("nn_health_sleep"),
        integrity_ethics: this.t("nn_integrity_ethics"),
        financial_floor: this.t("nn_financial_floor"),
        autonomy: this.t("nn_autonomy"),
        relationship_trust: this.t("nn_relationship_trust"),
      };
      return m[id] || id;
    },
    optLabel(key, map) { return map[key] || key; },
    decisionProfileView(draftOverride, kOverride) {
      const d = draftOverride || this.setup.draft;
      const k = kOverride || this.kase;
      if (!d || !d.have) return { position: [], matters: [], trade: [], refuse: [] };
      const rwMap = { short: this.t("runway_short"), medium: this.t("runway_med"), long: this.t("runway_long") };
      const rwxMap = { lt1: this.t("fu_m_lt1"), "1_3": this.t("fu_m_1_3"), "3_6": this.t("fu_m_3_6"), "6_12": this.t("fu_m_6_12"), "12_plus": this.t("fu_m_12p") };
      const netMap = { strong: this.t("net_strong"), moderate: this.t("net_mod"), limited: this.t("net_thin") };
      const oblMap = { dependents: this.t("obl_dependents"), debt: this.t("obl_debt"), caregiving: this.t("obl_caregiving"), contract_lock: this.t("obl_contract") };
      const relBoundMap = { partner: this.t("rel_bound_partner"), family: this.t("rel_bound_family"), living: this.t("rel_bound_living"), time: this.t("rel_bound_time") };
      const depMap = { primary: this.t("fu_dep_primary"), shared: this.t("fu_dep_shared"), flexible: this.t("fu_dep_flex") };
      const stMap = { financial_security: this.t("prot_fin"), family_duty: this.t("prot_fam"), key_relationships: this.t("prot_rel"), health_peace: this.t("prot_health"), career_stability: this.t("prot_career"), reputation: this.t("prot_rep"), personal_freedom: this.t("prot_free") };
      const trMap = { money: this.t("tr_money"), time: this.t("tr_time"), comfort: this.t("tr_comfort"), career_security: this.t("tr_career_sec"), short_term_upside: this.t("tr_short_up"), social_ease: this.t("tr_social") };
      const bdMap = { minimal: this.t("tr_bound_min"), moderate: this.t("tr_bound_mod"), major: this.t("tr_bound_maj") };
      const rkMap = { low: this.t("tr_risk_low"), medium: this.t("tr_risk_med"), high: this.t("tr_risk_high") };
      const pcMap = { "0_10": this.t("fu_pc_10"), "10_25": this.t("fu_pc_25"), "25_plus": this.t("fu_pc_25p") };
      const gnMap = { growth: this.t("gn_growth"), stability: this.t("gn_stability"), autonomy: this.t("gn_autonomy"), repair: this.t("gn_repair"), breakthrough: this.t("gn_breakthrough") };
      const hrMap = { immediate: this.t("gn_hor_imm"), long_term: this.t("gn_hor_long"), balanced: this.t("gn_hor_bal") };
      const rgMap = { not_trying: this.t("gn_reg_try"), losing_loved_ones: this.t("gn_reg_love"), burning_bridge: this.t("gn_reg_bridge"), going_broke: this.t("gn_reg_broke") };

      const pushUniq = (arrOut, val) => {
        const s = String(val || "").trim();
        if (!s || s === "prefer_not") return;
        const low = s.toLowerCase();
        if (!arrOut.some((x) => String(x).trim().toLowerCase() === low)) arrOut.push(s);
      };
      const dp = k && k.decisionProfileDraft;

      const pos = [];
      if (d.have.runwayBand && d.have.runwayBand !== "prefer_not") pushUniq(pos, rwMap[d.have.runwayBand] || d.have.runwayBand);
      if (d.have.runwayMonthsExact && d.have.runwayMonthsExact !== "prefer_not") pushUniq(pos, rwxMap[d.have.runwayMonthsExact] || d.have.runwayMonthsExact);
      if (d.have.networkStrength && d.have.networkStrength !== "prefer_not") pushUniq(pos, netMap[d.have.networkStrength] || d.have.networkStrength);
      for (const o of d.have.obligations || []) if (o !== "prefer_not") pushUniq(pos, oblMap[o] || o);
      for (const rb of d.have.relationshipBoundaries || []) if (rb !== "prefer_not") pushUniq(pos, relBoundMap[rb] || rb);
      if (d.protect?.dependentsLoad && d.protect.dependentsLoad !== "prefer_not") pushUniq(pos, depMap[d.protect.dependentsLoad] || d.protect.dependentsLoad);
      for (const fl of (k && k.profile) || []) {
        if (this.fieldPillar(fl) !== "have" || this.isRunwayField(fl)) continue;
        const v = d[fl.id];
        if (!v || v === "prefer_not" || (Array.isArray(v) && !v.length)) continue;
        const lab = (x) => ((fl.options || []).find((o) => o[0] === x) || [x, x])[1];
        pushUniq(pos, Array.isArray(v) ? v.map(lab).join(", ") : (fl.options ? lab(v) : v));
      }
      if (d.profileNotes?.position) pushUniq(pos, d.profileNotes.position);
      if (!pos.length && Array.isArray(dp?.currentPosition)) dp.currentPosition.forEach((x) => pushUniq(pos, x));

      const mat = [];
      if (d.gain?.desiredOutcome && d.gain.desiredOutcome !== "prefer_not") pushUniq(mat, gnMap[d.gain.desiredOutcome] || d.gain.desiredOutcome);
      if (d.gain?.horizon && d.gain.horizon !== "prefer_not") pushUniq(mat, hrMap[d.gain.horizon] || d.gain.horizon);
      if (d.gain?.regretAvoidance && d.gain.regretAvoidance !== "prefer_not") pushUniq(mat, rgMap[d.gain.regretAvoidance] || d.gain.regretAvoidance);
      if (d.gain?.successDefinition) pushUniq(mat, d.gain.successDefinition);
      for (const s of d.protect?.stakes || []) if (s !== "prefer_not") pushUniq(mat, stMap[s] || s);
      for (const fl of (k && k.profile) || []) {
        const pil = this.fieldPillar(fl);
        if ((pil !== "protect" && pil !== "gain") || fl.id === "constraints") continue;
        const v = d[fl.id];
        if (!v || v === "prefer_not" || (Array.isArray(v) && !v.length)) continue;
        const lab = (x) => ((fl.options || []).find((o) => o[0] === x) || [x, x])[1];
        pushUniq(mat, Array.isArray(v) ? v.map(lab).join(", ") : (fl.options ? lab(v) : v));
      }
      if (d.profileNotes?.matters) pushUniq(mat, d.profileNotes.matters);
      for (const zt of d.zhihuTopics || []) pushUniq(mat, zt);
      if (!mat.length && Array.isArray(dp?.matters)) dp.matters.forEach((x) => pushUniq(mat, x));

      const trd = [];
      (d.trade?.acceptableSacrifices || []).forEach((s, idx) => {
        if (s !== "prefer_not") pushUniq(trd, `#${idx + 1} ${trMap[s] || s}`);
      });
      if (d.trade?.lossBoundary && d.trade.lossBoundary !== "prefer_not") pushUniq(trd, bdMap[d.trade.lossBoundary] || d.trade.lossBoundary);
      if (d.trade?.riskTolerance && d.trade.riskTolerance !== "prefer_not") pushUniq(trd, `${this.t("tr_risk_lbl")}: ${rkMap[d.trade.riskTolerance] || d.trade.riskTolerance}`);
      if (d.trade?.acceptablePayCut && d.trade.acceptablePayCut !== "prefer_not") pushUniq(trd, pcMap[d.trade.acceptablePayCut] || d.trade.acceptablePayCut);
      for (const fl of (k && k.profile) || []) {
        if (this.fieldPillar(fl) !== "trade" || ["risk", "risk_tolerance"].includes(fl.id)) continue;
        const v = d[fl.id];
        if (!v || v === "prefer_not" || (Array.isArray(v) && !v.length)) continue;
        const lab = (x) => ((fl.options || []).find((o) => o[0] === x) || [x, x])[1];
        pushUniq(trd, Array.isArray(v) ? v.map(lab).join(", ") : (fl.options ? lab(v) : v));
      }
      if (d.profileNotes?.trade) pushUniq(trd, d.profileNotes.trade);
      if (!trd.length && Array.isArray(dp?.willingToTrade)) dp.willingToTrade.forEach((x) => pushUniq(trd, x));

      const ref = [];
      for (const nn of d.protect?.nonNegotiables || []) if (nn !== "prefer_not") pushUniq(ref, this.nnLabel(nn));
      if (d.profileNotes?.refuse) pushUniq(ref, d.profileNotes.refuse);
      if (!ref.length && Array.isArray(dp?.nonNegotiables)) dp.nonNegotiables.forEach((x) => pushUniq(ref, x));

      return { position: pos, matters: mat, trade: trd, refuse: ref };
    },
    countries() { return COUNTRIES[this.lang] || COUNTRIES.en; },
    hasSavedProfile(cid) {
      const id = cid || (this.kase && this.kase.id);
      if (!id) return false;
      const p = (this.store.profiles || {})[id];
      return Boolean((p && Object.keys(p).length > 0) || this.store.baseProfile);
    },
    isProfileSkipped(cid) {
      const id = cid || (this.kase && this.kase.id);
      if (!id) return false;
      const p = (this.store.profiles || {})[id];
      if (!p || !Object.keys(p).length) return true;
      if (p._meta && p._meta.skipped) return true;
      return E && E.hasMeaningfulProfile ? !E.hasMeaningfulProfile(p) : false;
    },
    clearProfile(cid) {
      const id = cid || (this.kase && this.kase.id);
      if (id && this.store.profiles) {
        const nextProfiles = Object.assign({}, this.store.profiles);
        delete nextProfiles[id];
        this.store.profiles = nextProfiles;
      }
      this.store.baseProfile = null;
      this.save();
      if (this.route.name === "setup" && this.hasCase) {
        const blank = {
          have: { runwayBand: "", runwayMonthsExact: "", networkStrength: "", obligations: [], relationshipBoundaries: [] },
          protect: { stakes: [], dependentsLoad: "", nonNegotiables: [] },
          trade: { acceptableSacrifices: [], lossBoundary: "", riskTolerance: "", acceptablePayCut: "" },
          gain: { desiredOutcome: "", horizon: "", regretAvoidance: "", successDefinition: "" },
          profileNotes: { position: "", matters: "", trade: "", refuse: "" },
          zhihuTopics: [],
          _meta: { skipped: false, updatedAt: Date.now() },
        };
        for (const f of this.kase.profile || []) {
          blank[f.id] = Array.isArray(f.default) ? [] : "";
          for (const fu of f.followUps || []) blank[fu.id] = "";
        }
        this.setup.draft = blank;
        this.setup.editingBlock = "";
      }
      this.profileClearedToast = true;
    },
    skipSetup() {
      const k = this.kase;
      this.store.profiles[k.id] = {
        _meta: { skipped: true, illustrativeDefaults: true, updatedAt: Date.now() },
      };
      this.save();
      if (k.custom && !k.paths.length && !k.streaming) this.streamCustomRoads(k.id);
      this.go((k.custom ? "#/voices/" : "#/roads/") + k.id);
    },
    finishSetup() {
      const k = this.kase;
      this.syncCanonicalFromLegacy(this.setup.draft);
      if (this.setup.draft._meta) {
        this.setup.draft._meta.skipped = false;
        this.setup.draft._meta.updatedAt = Date.now();
      }
      const snap = JSON.parse(JSON.stringify(this.setup.draft));
      this.store.profiles[k.id] = snap;
      this.store.baseProfile = {
        have: { runwayBand: snap.have?.runwayBand || "", networkStrength: snap.have?.networkStrength || "", obligations: (snap.have?.obligations || []).slice(), relationshipBoundaries: (snap.have?.relationshipBoundaries || []).slice() },
        protect: { stakes: (snap.protect?.stakes || []).slice(), nonNegotiables: (snap.protect?.nonNegotiables || []).slice() },
        zhihuTopics: (snap.zhihuTopics || []).slice(),
      };
      this.save();
      if (k.custom && !k.paths.length && !k.streaming) this.streamCustomRoads(k.id);
      this.go((k.custom ? "#/voices/" : "#/roads/") + k.id);
    },
    setupNext() { this.finishSetup(); },
    setupBack() { this.go(this.kase.custom ? "#/own" : "#/scenario/" + this.kase.id); },
    async beginCase(id) {
      await this.ensureCase(id);
      const k = this.caseById(id); if (!k) return;
      if (k.custom && k.paths && k.paths.length) this.go("#/roads/" + id);
      else this.go("#/setup/" + id);
    },

    // ---------- Zhihu APIs + Action-Relevant Matching ----------
    voiceTypeColor(t) { return { opportunity: "#3F7D58", challenge: "#B9863A", risk: "#D0634B", contradiction: "#8E5670", experience: "#4F6A60", open_question: "#6B6E7E" }[t] || "#6B6E7E"; },
    zhihuFor(name) {
      if (!this.ai.zhihu) return;
      if (name === "explore") this.loadHot();
      if (["scenario", "setup", "voices", "roads", "play"].includes(name) && this.hasCase) this.loadSources(this.route.id);
    },
    srcKey(cid) {
      const k = this.caseById(cid);
      return cid + "|" + (k && k.custom ? k.lang : this.lang);
    },
    src() {
      const k = this.kase;
      if (k.custom && k.zh) return { state: "ok", items: k.zh.items, multiCaseSynthesis: k.multiCaseSynthesis || k.zh.multiCaseSynthesis || null, at: k.zh.at };
      return this.srcs[this.srcKey(k.id)] || { state: this.ai.checked && !this.ai.zhihu ? "off" : "loading", items: [], multiCaseSynthesis: null };
    },
    putSrc(key, v) { this.srcs = Object.assign({}, this.srcs, { [key]: v }); },
    async loadSources(cid, retry) {
      const k = this.caseById(cid); if (!k || !this.ai.zhihu || (k.custom && k.zh)) return;
      const key = this.srcKey(cid), cur = this.srcs[key];
      if (cur && (cur.state === "loading" || cur.state === "ok" || !retry)) return;
      this.putSrc(key, { state: "loading", items: [], multiCaseSynthesis: null });
      if (this.prog.kind === "intake") this.setProgStage(2, 38, this.t("prog_s2"));
      try {
        const d = await zhCall("sources", { cid: k.id, lang: k.custom ? k.lang : this.lang, question: k.question || k.title, queries: k.custom ? [] : (k.queries || []).slice(0, 6) });
        const items = (d.items || []).filter((x) => /^https:\/\//.test(x.url)).slice(0, 15).map((x) => ({ ...x, provenanceLevel: Number(x.provenanceLevel) || 1 }));
        const mcs = d.multiCaseSynthesis || null;
        this.putSrc(key, { state: items.length ? "ok" : "empty", items, multiCaseSynthesis: mcs, at: d.at });
        if (k.custom && (items.length || mcs)) {
          this.putCase(cid, (c) => {
            if (items.length) c.zh = { items, multiCaseSynthesis: mcs, at: d.at };
            if (mcs) c.multiCaseSynthesis = mcs;
          });
        }
        if (this.prog.kind === "intake") this.setProgStage(2, 56, this.t("prog_s2"));
      } catch (e) { this.putSrc(key, { state: e.limit ? "limit" : "err", items: [], multiCaseSynthesis: null }); }
    },
    srcRefs(k) {
      const s = k && k.custom && k.zh ? k.zh.items : (this.srcs[this.srcKey(k.id)] || {}).items || [];
      const cards = this.cardPosts(k);
      return [...(s || []), ...cards].filter((x) => x.url && /^https:\/\//.test(x.url)).slice(0, 8).map((x) => ({
        title: x.title_local || x.title || x.claim || "",
        url: x.url,
        author: x.author || null,
        claim: x.claim || "",
      }));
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
      const L = this.lang || "en";
      const cur = this.hots[L];
      if (cur && ((cur.items && cur.items.length) || cur.loading || (cur.errAt && Date.now() - cur.errAt < 60000))) return;
      try {
        const raw = sessionStorage.getItem("wi_hot_" + L);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached && Array.isArray(cached.items) && cached.items.length && Date.now() - Number(cached.at || 0) < HOT_TTL_MS) {
            this.hots = Object.assign({}, this.hots, { [L]: { items: cached.items } });
            return;
          }
        }
      } catch (e) { /* storage blocked */ }
      if (_hotInFlight[L]) return _hotInFlight[L];
      this.hots = Object.assign({}, this.hots, { [L]: { items: [], loading: true } });
      const job = (async () => {
        try {
          const d = await zhCall("hot?lang=" + encodeURIComponent(L));
          const items = (d.items || []).filter((x) => /^https:\/\//.test(x.url));
          this.hots = Object.assign({}, this.hots, { [L]: { items } });
          if (items.length) {
            try { sessionStorage.setItem("wi_hot_" + L, JSON.stringify({ at: Date.now(), items })); } catch (e) { /* storage full/blocked */ }
          }
        } catch (e) {
          this.hots = Object.assign({}, this.hots, { [L]: { items: [], errAt: Date.now(), limit: !!e.limit } });
        } finally {
          delete _hotInFlight[L];
        }
      })();
      _hotInFlight[L] = job;
      return job;
    },
    hotItems() { return (this.hots[this.lang] || {}).items || []; },
    pickHot(h) { this.own = { q: h.ask, lang: this.lang, busy: false, step: 0, err: "", caseId: null, stop: null, nonNegotiables: [] }; this.go("#/own"); },
    toggleOwnNn(id) {
      const a = Array.isArray(this.own.nonNegotiables) ? this.own.nonNegotiables : (this.own.nonNegotiables = []);
      const i = a.indexOf(id);
      if (i >= 0) a.splice(i, 1); else a.push(id);
    },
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
        this.startProg("start", this.t("prog_start_h"), null, 4, 86);
        try { await this.genMoment(k.id, p.start_event); this.setProgStage(4, 100, this.t("prog_s4")); } catch (e) { /* retry */ }
        this.stopProg("start");
        this.starting = null; k = this.caseById(k.id);
        if (!k.events[p.start_event]) { this.roadErr = pid; return; }
      }
      const mode = this.stress ? "stress_test" : "standard";
      this.receiptReveal = false;
      const run = E.startRun(k, pid, this.prof(k.id), { mode, stress: this.stress });
      run.scenarioVersion = k.version || "v1.0";
      if (window.WhatIfCharRegistry) run.cast = window.WhatIfCharRegistry.castForScenario(k, null, k.custom ? k.lang : this.lang);
      this.store.runs[run.id] = run; this.save();
      this.go(`#/play/${k.id}/${run.id}`);
    },
    ev() { return this.hasRun && this.run.status === "active" ? E.currentEvent(this.kase, this.run) : null; },
    choices() { return this.ev() ? E.visibleChoices(this.kase, this.run) : []; },
    choiceRows() { return this.ev() && E.choiceAvailability ? E.choiceAvailability(this.kase, this.run) : this.choices().map((c) => ({ choice: c, available: true, unlockedByProfile: !!c.if, lockReason: null })); },
    availableChoiceRows() { return this.choiceRows().filter((x) => x.available); },
    lockedChoiceRows() { return this.choiceRows().filter((x) => !x.available); },
    formatChoiceRequires(req) {
      const raw = String(req || "").trim();
      if (!raw) return "";
      return raw.replace(/\b([a-z]+_[a-z0-9_]+)\b/g, (m) => m.replace(/_/g, " "));
    },
    choiceNnWarns(c) {
      const ids = E.precheckChoiceConflict ? E.precheckChoiceConflict(this.kase, this.run, c) : [];
      const labels = ids.map((id) => this.nnLabel(id));
      if (c && c.testsBoundary) {
        const mapped = E.mapBoundaryToNnIds ? E.mapBoundaryToNnIds(c.testsBoundary, this.run?.profile?.protect?.nonNegotiables) : [];
        const boundaryLabels = mapped.length ? mapped.map((id) => this.nnLabel(id)) : [this.formatChoiceRequires(c.testsBoundary)];
        for (const bl of boundaryLabels) {
          if (bl && !labels.includes(bl)) labels.push(bl);
        }
      }
      return labels;
    },
    formatLockReason(reason) {
      if (!reason) return this.t("locked_choice_lbl");
      if (typeof reason === "string") return reason;
      if (reason.code === "need_runway_no_dep") return this.t("lock_need_runway_no_dep");
      if (reason.code === "need_low_obligations") return this.t("lock_need_low_obligations");
      if (reason.code === "need_runway") return this.t("lock_need_runway");
      if (reason.code === "need_network") return this.t("lock_need_network");
      if (reason.code === "need_min") return this.t("lock_need_min", { ind: reason.indLabel || reason.indId || "", v: reason.minVal || 50 });
      return this.t("lock_need_condition");
    },
    turnPacing(evOverride) {
      const ev = evOverride || this.ev();
      if (!ev || !this.hasRun || !E || typeof E.classifyTurnPacing !== "function") return null;
      const L = this.kase.custom ? this.kase.lang : this.lang;
      return E.classifyTurnPacing(this.kase, this.run, ev, L);
    },
    formatScaleNote(adj) {
      if (!adj) return "";
      const keyMap = {
        tight_runway_hit: "scale_tight_runway",
        strong_runway_cushion: "scale_strong_runway",
        dependents_strain: "scale_dependents",
        low_risk_sensitivity: "scale_risk_low",
        non_negotiable_tension: "scale_nn_tension",
      };
      const k = keyMap[adj.reasonCode];
      if (!k) return "";
      return this.t(k, { a: this.sign(adj.base), b: this.sign(adj.adjusted) });
    },
    activeProfileView(cid) {
      const k = cid ? this.caseById(cid) : this.kase;
      const p = this.prof(k.id);
      if (!p || !Object.keys(p).length) return null;
      const norm = E.normalizeProfile ? E.normalizeProfile(p, k) : p;
      const v = this.decisionProfileView(norm, k);
      if (!v.position.length && !v.matters.length && !v.trade.length && !v.refuse.length) return null;
      return v;
    },
    roadFitNote(p) {
      if (!p) return null;
      if (p.boundaryNote) {
        const bn = String(p.boundaryNote).trim();
        const lead = bn.split(/[;。\.\n；]+/)[0] || bn;
        const alignRe = /^\s*(?:aligns?|supports?|protects?|preserv(?:e|es|ing)|honors?|holds?|符合|支持|保护|守住|phù hợp|bảo vệ|giữ)|\b(aligns?|supports?|protects?|preserv(?:e|es|ing)|honors?)\b|符合|支持|保护|守住|phù hợp|bảo vệ/i;
        const pressureRe = /\b(pressur(?:e|es|ing)|threat(?:en|ens|ening)?|strains?|violat(?:e|es|ing)|conflicts?|compromis(?:e|es|ing)|erod(?:e|es|ing)|sacrific(?:e|es|ing))\b|触动|冲突|压力|牺牲|动摇|威胁|损害|đè nặng|xung đột|hy sinh|đe dọa/i;
        const isAlign = alignRe.test(lead) && !pressureRe.test(lead);
        return { kind: isAlign ? "align" : "tension", text: bn };
      }
      if (p.fitSummary) return { kind: "align", text: p.fitSummary };
      const k = this.kase;
      const prof = E.normalizeProfile ? E.normalizeProfile(this.prof(k.id), k) : this.prof(k.id);
      const nns = (prof && prof.protect && prof.protect.nonNegotiables) || [];
      if (!nns.length) return null;
      const costBlob = [...(p.costs || [])].join(" ").toLowerCase();
      const kw = {
        financial_floor: /cash|runway|savings|debt|bankrupt|broke|cost|funding|资金|储蓄|破产|tiền|tiết kiệm|nợ/,
        family_time: /family|marriage|wife|parent|home|divorce|care|家庭|婚姻|父母|家人|gia đình|hôn nhân|cha mẹ/,
        relationship_trust: /marriage|partner|relationship|trust|secret|hide|婚姻|伴侣|关系|信任|秘密|hôn nhân|bạn đời|niềm tin/,
        integrity_ethics: /secret|leak|audit|ethics|governance|trust|scandal|合规|审计|信任|丑闻|秘密|đạo đức|niềm tin|bí mật/,
        health_sleep: /sleep|burnout|stress|health|exhaust|熬夜|健康|消耗|sức khỏe|kiệt sức/,
        autonomy: /control|title|board|contract|leave|lose|控制权|董事会|合同|quyền kiểm soát|hợp đồng/,
      };
      for (const nn of nns) {
        if (kw[nn] && kw[nn].test(costBlob)) {
          return { kind: "tension", text: this.t("road_fit_tension", { nn: this.nnLabel(nn) }) };
        }
      }
      return { kind: "align", text: this.t("road_fit_align") };
    },
    prefetchCustom() { /* Smart Beat-Time Prefetch: only generate chosen branch on choose() to save ~58% tokens */ },
    async choose(cid) {
      if (this.beat || this.waitNext) return;
      const k = this.kase, run = this.run, ev = this.ev(); if (!ev) return;
      const c = this.choices().find((x) => x.id === cid); if (!c) return;
      this.hoverChoice = null; this.more = false; this.expPost = {}; this.cardDrawer = ""; this.timelineOpen = false;

      const curK = this.caseById(k.id);
      const defer = k.custom && c.next !== "@end";
      const postRun = E.choose(curK, run, cid);
      const h = postRun.history[postRun.history.length - 1];
      const deltas = Object.entries(h.deltas).filter(([, v]) => v).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([id, v]) => ({ ind: k.indicators.find((i) => i.id === id), v })).filter((x) => x.ind);

      const why = ((ev.why || {}).text || "");
      const scaleNotes = (h && Array.isArray(h.profileAdjustments) ? h.profileAdjustments.map((a) => this.formatScaleNote(a)).filter(Boolean) : []);
      if (c.severityNote && !scaleNotes.includes(c.severityNote)) scaleNotes.push(c.severityNote);
      const nnConflicts = (h && Array.isArray(h.nonNegotiableConflicts) ? h.nonNegotiableConflicts.slice() : []);
      if (c.testsBoundary && !nnConflicts.length) {
        const mapped = E.mapBoundaryToNnIds ? E.mapBoundaryToNnIds(c.testsBoundary, run?.profile?.protect?.nonNegotiables) : [];
        const firstId = mapped[0] || c.testsBoundary;
        nnConflicts.push({
          nnId: firstId,
          label: mapped[0] ? this.nnLabel(mapped[0]) : this.formatChoiceRequires(c.testsBoundary),
          note: (ev.nonNegotiableConflict && ev.nonNegotiableConflict.triggered && ev.nonNegotiableConflict.dilemmaNote) || "",
          severity: "strained",
        });
      }
      const beatBlindSpot = (ev && ev.blindSpotRevealed) || this.turnBlindSpot(ev);
      const beatPerspective = (ev && ev.characterPerspective) || null;
      const beatObj = {
        cid: defer ? cid : null,
        evRef: ev,
        postRun: defer ? postRun : null,
        wait: false,
        label: this.f(c.label),
        tradeoff: this.f(c.tradeoff),
        outcomeTitle: (h && h.outcomeTitle) || c.outcomeTitle || null,
        outcomeText: (h && h.outcomeText) || c.outcomeText || "",
        outcomeBand: (h && h.outcomeBand) || c.band || "moderate",
        delayedNotes: (h && Array.isArray(h.triggeredDelayed)) ? h.triggeredDelayed : [],
        scaleNotes,
        nnConflicts,
        blindSpotRevealed: beatBlindSpot,
        characterPerspective: beatPerspective,
        snapshot: h ? h.probabilitySnapshot : null,
        zhPosts: this.relevantPosts(ev, c),
        deltas,
        wi: "",
        wiAi: false,
        wiBusy: this.ai.ok && k.custom && !c.outcomeText,
        fallback: why,
      };
      if (E.updateMemoryFromAI) {
        E.updateMemoryFromAI(curK, postRun, ev, beatObj);
      }
      if (defer) {
        this.genMoment(k.id, c.next, postRun).catch(() => {});
      } else {
        this.store.runs[postRun.id] = postRun; this.save();
      }

      // Move 3D Protagonist (+ Companion in Duo mode) & spawn story prop!
      const nextEv = postRun.eventId && k.events[postRun.eventId] ? k.events[postRun.eventId] : null;
      const rawScene = {
        zone: c.zone || (nextEv && nextEv.zone) || (ev && ev.zone) || "transit_bridge",
        action: c.action || (nextEv && nextEv.action) || "look_horizon",
        mood: c.mood || (nextEv && nextEv.mood) || "day",
        actorMode: c.actorMode || (nextEv && nextEv.actorMode) || (ev && ev.actorMode) || (k.duo ? "duo_close" : "solo"),
        prop: c.prop || (nextEv && nextEv.prop) || (ev && ev.prop) || "none",
      };
      const norm = (window.WhatIfWorld3D && window.WhatIfWorld3D.normalizeSceneSpec)
        ? window.WhatIfWorld3D.normalizeSceneSpec(rawScene, k, nextEv || ev)
        : rawScene;
      if (_worldPlay) {
        const choiceRows = this.availableChoiceRows ? this.availableChoiceRows() : [];
        const choiceIdx = choiceRows.findIndex((r) => r && r.choice && r.choice.id === cid);
        _worldPlay.setTension && _worldPlay.setTension(this.calcTension(postRun));
        _worldPlay.walkTo(norm.zone, norm.action, norm.mood, norm.actorMode, norm.prop, {
          choiceIdx: choiceIdx >= 0 ? choiceIdx : 1,
          choice: c,
          band: (h && h.outcomeBand) || c.band || "moderate",
          nnConflict: nnConflicts.length > 0,
          hasSpeaker: Boolean(beatPerspective || this.turnPerspective(nextEv || ev)),
          atMilestone: postRun.history.length === 4 || postRun.history.length === 7,
          turnIndex: postRun.history.length,
        });
        this.walking = true;
        setTimeout(() => { this.walking = false; }, 720);
      }

      this.beat = beatObj;
      this.resetPlayCardScroll();
      if (this.beat.wiBusy) {
        const myBeat = this.beat;
        const memSum = E.summarizeMemoryForAI ? E.summarizeMemoryForAI(curK, postRun) : null;
        aiCall("react", { lang: k.lang || this.lang, case: k.title, event: this.f(ev.title), text: this.f(ev.narrative), choice: this.f(c.label), tradeoff: this.f(c.tradeoff), effects: deltas.map((d) => `${d.ind.label} ${d.v > 0 ? "+" : ""}${d.v}`).join(", "), profile: this.profileText(k), decisionProfile: this.structuredProfile(k), memoryState: memSum }, 15000)
          .then((d) => { if (this.beat === myBeat) { myBeat.wi = String(d.text || "").slice(0, 300); myBeat.wiAi = !!myBeat.wi; myBeat.wiBusy = false; } })
          .catch(() => { if (this.beat === myBeat) myBeat.wiBusy = false; });
      }
    },
    continueBreather() {
      this.breather = null;
      this.resetPlayCardScroll();
      const curEv = this.ev(), path = this.pathOf(this.run);
      if (_worldPlay && curEv && _worldPlay.syncTurn) {
        const rawTurn = {
          zone: curEv.zone || (path && path.zone) || "transit_bridge",
          action: curEv.action || "look_horizon",
          mood: curEv.mood || (path && path.mood) || "day",
          actorMode: curEv.actorMode || (path && path.actorMode) || (this.kase.duo ? "duo_close" : "solo"),
          prop: curEv.prop || (path && path.prop) || "none",
        };
        const normTurn = window.WhatIfWorld3D && window.WhatIfWorld3D.normalizeSceneSpec
          ? window.WhatIfWorld3D.normalizeSceneSpec(rawTurn, this.kase, curEv)
          : rawTurn;
        _worldPlay.syncTurn(normTurn, {
          turnIndex: (this.run.history || []).length,
          chapterChanged: false,
          hasSpeaker: Boolean(this.turnPerspective(curEv)),
          atMilestone: this.atMilestone(),
        });
      }
    },
    async nextMoment() {
      if (this.breather && !this.beat) {
        this.continueBreather();
        return;
      }
      const b = this.beat; if (!b || b.wait) return;
      if (b.cid) {
        const k = this.kase, c = this.choices().find((x) => x.id === b.cid);
        if (c && !this.caseById(k.id).events[c.next]) {
          b.wait = true; b.failed = false;
          this.startProg("moment", this.t("prog_next_h"), null, 4, 86);
          try { await this.genMoment(k.id, c.next, b.postRun); this.setProgStage(4, 100, this.t("prog_s4")); } catch (e) { /* handled */ }
          this.stopProg("moment");
          b.wait = false;
          if (!this.caseById(k.id).events[c.next]) { b.failed = true; return; }
        }
        if (this.beat !== b) return;
        const curK = this.caseById(k.id);
        const next = E.choose(curK, this.run, b.cid);
        const nextEvObj = next.eventId && curK && curK.events ? curK.events[next.eventId] : null;
        if (E.updateMemoryFromAI) {
          E.updateMemoryFromAI(curK, next, b.evRef || nextEvObj, b);
        }
        this.store.runs[next.id] = next; this.save();
      }
      this.beat = null;
      this.hoverChoice = null; this.more = false; this.cardDrawer = ""; this.timelineOpen = false;
      this.resetPlayCardScroll();
      if (this.run.status === "ended") {
        this.breather = null;
        this.triggerReceiptReveal();
        if (_worldPlay) _worldPlay.walkTo("horizon_overlook", "look_horizon", "dawn", this.kase.duo ? "duo_close" : "solo", "compass", { isEnding: true, band: "high" });
        if (this.kase.custom && this.ai.v7 && !this.run.conclusion) this.loadConclusion();
      } else {
        const curEv = this.ev(), path = this.pathOf(this.run);
        const L = this.kase.custom ? this.kase.lang : this.lang;
        if (curEv && E.shouldInsertBreather && E.shouldInsertBreather(this.kase, this.run, curEv)) {
          this.breather = E.buildJourneyBreather(this.kase, this.run, curEv, {
            lang: L,
            sceneCaption: curEv.scene && curEv.scene.caption ? this.f(curEv.scene.caption) : "",
            perspective: this.turnPerspective(curEv),
            blindSpot: this.turnBlindSpot(curEv),
          });
        } else {
          this.breather = null;
        }
        if (_worldPlay && curEv && _worldPlay.syncTurn) {
          const prevEv = b && b.evRef;
          const chapterChanged = Boolean(this.breather || (prevEv && curEv && (prevEv.chapter_id || prevEv.chapter) !== (curEv.chapter_id || curEv.chapter)));
          const rawTurn = {
            zone: curEv.zone || (path && path.zone) || "transit_bridge",
            action: curEv.action || "look_horizon",
            mood: curEv.mood || (path && path.mood) || "day",
            actorMode: curEv.actorMode || (path && path.actorMode) || (this.kase.duo ? "duo_close" : "solo"),
            prop: curEv.prop || (path && path.prop) || "none",
          };
          const normTurn = window.WhatIfWorld3D && window.WhatIfWorld3D.normalizeSceneSpec
            ? window.WhatIfWorld3D.normalizeSceneSpec(rawTurn, this.kase, curEv)
            : rawTurn;
          _worldPlay.syncTurn(normTurn, {
            turnIndex: (this.run.history || []).length,
            chapterChanged,
            hasSpeaker: Boolean(this.turnPerspective(curEv)),
            atMilestone: this.atMilestone(),
          });
        }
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
      this.beat = null; this.breather = null; this.hoverChoice = null; this.more = false; this.walking = false; this.cardDrawer = ""; this.timelineOpen = false;
      this.resetPlayCardScroll();
      this.triggerReceiptReveal();
      if (_worldPlay) _worldPlay.walkTo("horizon_overlook", "look_horizon", "dawn", this.kase.duo ? "duo_close" : "solo", "compass", { isEnding: true, band: "high" });
      if (this.kase.custom && this.ai.v7 && !ended.conclusion) this.loadConclusion();
    },
    async loadConclusion() {
      if (this.concluding || !this.hasRun || !this.ai.ok) return;
      const k = this.kase, r = this.run;
      this.concluding = true;
      this.startProg("conclude", this.t("prog_end_h"), null, 4, 86);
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
          decisionProfile: this.structuredProfile(k),
          nonNegotiables: (this.prof(k.id)?.protect?.nonNegotiables || []).map((id) => this.nnLabel(id)),
          conflictsFaced: (r.nonNegotiableConflicts || []).map((x) => `${this.nnLabel(x.nnId)} (${x.severity})`),
          blindSpots: ((r.memoryState && r.memoryState.blindSpots) || []).map((b) => b.text || b),
          alternativeRoads: (k.paths || []).map((p) => ({ id: p.id, title: p.title, summary: p.summary })),
          meters,
          history: hist,
          notes: this.srcNotes(k),
          memoryState: E.summarizeMemoryForAI ? E.summarizeMemoryForAI(k, r) : null,
          causalMap: k.causalMap || null,
          sources: this.srcRefs(k),
        }, 65000);
        if (this.store.runs[r.id]) {
          this.store.runs[r.id].conclusion = d;
          this.save();
          this.triggerReceiptReveal();
        }
        this.setProgStage(4, 100, this.t("prog_s4"));
      } catch (e) { /* fallback to built-in ending */ }
      this.stopProg("conclude");
      this.concluding = false;
    },
    activeConclusion() {
      if (this.run.conclusion) return this.run.conclusion;
      const e = this.ending();
      return (e && e.conclusion) || null;
    },
    triggerReceiptReveal() {
      this.receiptReveal = false;
      if (this.$nextTick) this.$nextTick(() => { this.receiptReveal = true; });
      else this.receiptReveal = true;
    },
    activePriceReceipt() {
      if (!this.hasRun || this.run.status !== "ended" || !E || typeof E.buildPriceReceipt !== "function") return null;
      const L = this.kase.custom ? this.kase.lang : this.lang;
      const conc = this.activeConclusion();
      const raw = E.buildPriceReceipt(this.kase, this.run, { lang: L, conclusion: conc });
      if (!raw) return null;
      const clean = (x) => this.cleanInsightText(x);
      return {
        version: 1,
        questionHeader: clean(raw.questionHeader || this.t("rc_question")),
        billTagline: clean(raw.billTagline || this.t("rc_bill_hook")),
        headline: clean(raw.headline),
        pathTitle: clean(raw.pathTitle),
        classification: raw.classification || "mixed",
        gain: (raw.gain || []).map((g) => ({
          id: g.id,
          label: clean(g.label),
          explanation: clean(g.explanation),
          magnitude: clean(g.magnitude),
          estimateTag: clean(g.estimateTag || this.t("rc_est_badge")),
          provenanceLevel: g.provenanceLevel || 4,
        })),
        pay: (raw.pay || []).map((p) => ({
          id: p.id,
          category: p.category || "opportunity",
          label: clean(p.label),
          explanation: clean(p.explanation),
          estimate: clean(p.estimate),
          estimateTag: clean(p.estimateTag || this.t("rc_est_badge")),
          severity: p.severity || "moderate",
          severityLabel: this.t("rc_sev_" + (p.severity || "moderate")),
          horizon: p.horizon || "immediate",
          horizonLabel: this.t("rc_hor_" + (p.horizon || "immediate")),
          provenanceLevel: p.provenanceLevel || 4,
        })),
        risksOccurred: (raw.risksOccurred || []).map((rk) => ({
          id: rk.id,
          label: clean(rk.label),
          detail: clean(rk.detail),
          control: rk.control || "influenceable",
          controlLabel: this.t("rc_ctl_" + (rk.control || "influenceable")),
          estimateTag: clean(rk.estimateTag || ""),
          provenanceLevel: rk.provenanceLevel || 4,
        })),
        risksRemaining: (raw.risksRemaining || []).map((rk) => ({
          id: rk.id,
          label: clean(rk.label),
          detail: clean(rk.detail),
          control: rk.control || "external",
          controlLabel: this.t("rc_ctl_" + (rk.control || "external")),
          estimateTag: clean(rk.estimateTag || ""),
          provenanceLevel: rk.provenanceLevel || 3,
        })),
        remains: (raw.remains || []).map((rm) => ({
          id: rm.id,
          kind: rm.kind || "options",
          label: clean(rm.label),
          detail: clean(rm.detail),
          reversible: rm.reversible !== false,
          provenanceLevel: rm.provenanceLevel || 4,
        })),
        unexpectedPrice: raw.unexpectedPrice ? {
          title: clean(raw.unexpectedPrice.title),
          description: clean(raw.unexpectedPrice.description),
          tiedToNonNegotiable: !!raw.unexpectedPrice.tiedToNonNegotiable,
          nonNegotiableLabel: clean(raw.unexpectedPrice.nonNegotiableLabel || ""),
          severity: raw.unexpectedPrice.severity || "insight",
          estimateTag: clean(raw.unexpectedPrice.estimateTag || this.t("rc_est_badge")),
          provenanceLevel: raw.unexpectedPrice.provenanceLevel || 4,
        } : null,
        totalSummary: clean(raw.totalSummary),
        estimateDisclaimer: clean(raw.estimateDisclaimer || this.t("rc_est_note")),
        summaryStats: raw.summaryStats || { stepsTaken: 0, gainsCount: 0, costsCount: 0, conflictsCount: 0, shocksCount: 0, reversible: true },
      };
    },
    /* v14 presentation-only: concise top-level Decision Receipt ledger lines derived from activePriceReceipt(). */
    receiptHighlights() {
      const rc = this.activePriceReceipt();
      if (!rc) return [];
      const pick = (arr, n) => (arr || []).map((x) => x && x.label).filter(Boolean).slice(0, n).join(" · ");
      const path = this.hasRun ? this.pathOf(this.run) : null;
      const forgoneItems = (rc.pay || []).filter((p) => p.category === "opportunity");
      let forgone = pick(forgoneItems, 1);
      if (!forgone && this.kase && Array.isArray(this.kase.paths) && path) {
        forgone = this.kase.paths.filter((p) => p.id !== path.id).map((p) => p.title).filter(Boolean).slice(0, 2).join(" · ");
      }
      const paidItems = (rc.pay || []).filter((p) => p.category !== "opportunity");
      const paidShown = (paidItems.length ? paidItems : (rc.pay || [])).slice(0, 2);
      const longItems = (rc.pay || []).filter((p) => p.horizon === "long_term" && !forgoneItems.includes(p) && !paidShown.includes(p));
      const anyLongItem = (rc.pay || []).find((p) => p.horizon === "long_term");
      const conc = this.activeConclusion();
      const longFallback = pick(longItems, 1)
        || (conc && conc.sacrificed && conc.sacrificed.longTerm ? this.cleanInsightText(conc.sacrificed.longTerm) : "")
        || (anyLongItem && anyLongItem.label ? anyLongItem.label : "")
        || (rc.unexpectedPrice && rc.unexpectedPrice.description ? rc.unexpectedPrice.description : "")
        || (rc.unexpectedPrice && rc.unexpectedPrice.title ? rc.unexpectedPrice.title : "");
      const risks = (rc.risksOccurred || []).concat(rc.risksRemaining || []);
      const rows = [
        { key: "path", label: this.t("rc_hl_path"), value: rc.pathTitle || (path && path.title) || "", tone: "cobalt" },
        { key: "gain", label: this.t("rc_hl_gain"), value: pick(rc.gain, 2), tone: "gain", sign: "+", count: (rc.gain || []).length },
        { key: "pay", label: this.t("rc_hl_pay"), value: pick(paidItems.length ? paidItems : rc.pay, 2), tone: "loss", sign: "-", count: (rc.pay || []).length },
        { key: "risk", label: this.t("rc_hl_risk"), value: pick(risks, 1), tone: "persimmon", count: risks.length },
        { key: "forgone", label: this.t("rc_hl_forgone"), value: forgone, tone: "mauve" },
        { key: "remains", label: this.t("rc_hl_remains"), value: pick(rc.remains, 2), tone: "sage", count: (rc.remains || []).length },
        { key: "long", label: this.t("rc_hl_long"), value: longFallback, tone: "after" },
      ];
      return rows.filter((r) => r.value);
    },
    /* v14 presentation-only: dossier readiness (informational, never blocks entry). */
    dossierReadiness() {
      const d = this.setup && this.setup.draft;
      if (!d || !d.have) return 0;
      const filled = (v) => Array.isArray(v) ? v.length > 0 : !!(v && String(v).trim());
      const checks = [];
      for (const fl of this.pillarFields("have")) checks.push(filled(d[fl.id]));
      checks.push(filled(d.have.runwayBand) || filled(d.have.obligations));
      checks.push(filled(d.protect && d.protect.nonNegotiables));
      checks.push(filled(d.gain && d.gain.desiredOutcome));
      checks.push(filled(d.trade && d.trade.acceptableSacrifices));
      checks.push(filled(d.protect && d.protect.stakes));
      if (!checks.length) return 0;
      return Math.round((checks.filter(Boolean).length / checks.length) * 100);
    },
    replay(mode) {
      if (!this.hasRun) return;
      this.receiptReveal = false;
      const r = E.replayRun(this.kase, this.run, mode);
      if (this.run.cast) r.cast = this.run.cast;
      else if (window.WhatIfCharRegistry) r.cast = window.WhatIfCharRegistry.castForScenario(this.kase, null, this.kase.custom ? this.kase.lang : this.lang);
      this.store.runs[r.id] = r; this.save();
      this.go(`#/play/${this.kase.id}/${r.id}`);
    },
    key(e) {
      if (this.route.name !== "play" || this.ask.open || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
      if ((this.beat || this.breather) && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.nextMoment(); return; }
      const i = "1234".indexOf(e.key);
      const cs = this.choices();
      if (!this.beat && !this.breather && i >= 0 && cs[i]) { e.preventDefault(); this.choose(cs[i].id); }
    },
    structuredProfile(k) {
      const p = this.prof(k.id);
      const norm = E.normalizeProfile ? E.normalizeProfile(p, k) : p;
      const v = this.decisionProfileView(norm, k);
      return {
        currentPosition: v.position,
        matters: v.matters,
        willingToTrade: v.trade,
        nonNegotiables: v.refuse,
        riskTolerance: norm?.trade?.riskTolerance || "",
        dependents: norm?.protect?.dependentsLoad || ((norm?.have?.obligations || []).includes("dependents") ? "dependents" : ""),
      };
    },
    profileText(k) {
      const p = this.prof(k.id), out = [];
      for (const f of k.profile || []) {
        const v = p[f.id]; if (v === undefined || v === "" || v === "prefer_not" || (Array.isArray(v) && !v.length)) continue;
        const lab = (x) => ((f.options || []).find((o) => o[0] === x) || [x, x])[1];
        out.push(`${f.label}: ${Array.isArray(v) ? v.map(lab).join(", ") : f.options ? lab(v) : v}`);
      }
      const sp = this.structuredProfile(k);
      if (sp.currentPosition.length) out.push(`Position: ${sp.currentPosition.join(", ")}`);
      if (sp.matters.length) out.push(`Matters: ${sp.matters.join(", ")}`);
      if (sp.willingToTrade.length) out.push(`Willing to trade: ${sp.willingToTrade.join(", ")}`);
      if (sp.nonNegotiables.length) out.push(`Refuses to sacrifice: ${sp.nonNegotiables.join(", ")}`);
      return out.join("; ").slice(0, 1100);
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
    timelineView() {
      const allRaw = this.journey();
      const real = allRaw.filter((n) => n.state !== "future").map((n, idx) => Object.assign({}, n, { stepNum: idx + 1 }));
      const inline = real.length <= 3 ? real : [real[0], real[1], real[real.length - 1]];
      const hiddenCount = Math.max(0, real.length - inline.length);
      const showMore = hiddenCount > 0 || (this.hasRun && this.run.status === "active");
      return { inline, all: real, hiddenCount, showMore };
    },
    hasCardContext() {
      const ev = this.ev();
      if (!ev) return false;
      const p = this.pathOf(this.run);
      const hasPrologue = this.run.history.length === 0 && p && p.prologue;
      const hasProf = this.run.history.length === 0 && !!this.activeProfileView();
      const hasMech = this.mechanicLabels(ev).length > 0;
      const hasCast = !!this.castMembers();
      const hasPersp = !!this.turnPerspective(ev);
      return !!(hasPrologue || hasProf || hasMech || hasCast || hasPersp);
    },
    toggleCardDrawer(kind) {
      this.cardDrawer = this.cardDrawer === kind ? "" : kind;
    },
    resetPlayCardScroll() {
      if (this.$nextTick) {
        this.$nextTick(() => {
          const ov = document.querySelector(".play3d-overlay");
          if (ov) ov.scrollTop = 0;
        });
      }
    },
    eventTitle(run, eid, vid) {
      const k = this.caseById(run.caseId); const ev = k && k.events[eid]; if (!ev) return eid;
      const v = vid && (ev.variants || []).find((x) => x.id === vid);
      return this.f(v && v.title ? v.title : ev.title, run.caseId);
    },
    rewind(i) {
      if (i < 0 || i >= this.run.history.length || !confirm(this.t("rewind_q"))) return;
      const b = E.replayRun(this.kase, this.run, "branch_here", { atIndex: i });
      if (this.run.cast) b.cast = this.run.cast;
      this.store.runs[b.id] = b; this.save();
      this.go(`#/play/${this.kase.id}/${b.id}`);
    },
    ending() { return this.run.endingId ? this.kase.endings.find((e) => e.id === this.run.endingId) : null; },
    drivers() { return this.hasRun ? E.drivers(this.kase, this.run, 3) : []; },
    chapter() { const ev = this.ev(); return ev ? this.f(ev.chapter) : this.t("ending"); },
    chapterPill() {
      if (!this.hasRun || this.run.status !== "active") return "";
      const ev = this.ev();
      const ch = ev ? this.f(ev.chapter) : "";
      const lbls = new Set(this.journey().map((n) => n.title).filter(Boolean));
      const stepLbl = this.t("turn_badge", { n: (this.run.history || []).length + 1 });
      if (!ch || lbls.has(ch)) return stepLbl;
      return ch;
    },
    bar(v) { return Math.max(2, Math.min(100, v)) + "%"; },
    sign(n) { return (n > 0 ? "+" : "") + n; },
    pathOf(run) { const k = this.caseById(run.caseId); return k ? k.paths.find((p) => p.id === run.pathId) : null; },
    delRun(id) { delete this.store.runs[id]; this.save(); },
    resetAll() { if (!confirm(this.t("reset_q"))) return; this.store = { profiles: {}, baseProfile: null, runs: {}, custom: {}, customPaths: {}, contributions: [], lang: this.lang, quests: {}, savedIds: [] }; this.cpRev++; this.save(); this.go("#/"); },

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
            decisionProfile: this.structuredProfile(this.kase),
            memoryState: E.summarizeMemoryForAI ? E.summarizeMemoryForAI(this.kase, this.run) : null,
            sources: this.srcRefs(this.kase),
          }, 30000);
          this.ask.msgs.push({ text: d.answer, ai: true, provenanceLevel: d.provenanceLevel || 3, citedSources: Array.isArray(d.citedSources) ? d.citedSources : [] });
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
    genMoment(cid, eid, runOverride) {
      const key = cid + "|" + eid; const k0 = this.caseById(cid);
      if (!k0 || k0.events[eid]) return Promise.resolve();
      if (this.pend[key]) return this.pend[key];
      const parts = eid.split("."), P = parts[0].replace(/\d+$/, ""), n = parts.length;
      const path = k0.paths.find((x) => x.id === P); if (!path) return Promise.reject(new Error("path"));
      const story = [];
      const priorTitles = [];
      const priorChoices = [];
      for (let i = 1; i < n; i++) {
        const anc = k0.events[parts.slice(0, i).join(".")]; if (!anc) continue;
        const ch = anc.choices.find((c) => c.id === parts[i]);
        if (anc.title) priorTitles.push(anc.title);
        if (ch && ch.label) priorChoices.push(ch.label);
        story.push(`${anc.title}: ${anc.narrative} -> chose "${ch ? ch.label : "?"}" (${ch && ch.outcomeTitle ? ch.outcomeTitle : (ch ? ch.tradeoff : "")})`);
      }
      const last = n >= (this.ai.v7 ? 7 : 4);
      const L = k0.lang || "en";
      const inds = k0.indicators && k0.indicators.length ? k0.indicators : this.customInds(L);
      const indDesc = inds.map((x) => `${x.id} (${x.label})`).join(", ");
      const job = async () => {
        let d = null;
        const curCase = this.caseById(cid) || k0;
        const activeRun = runOverride || (this.hasRun ? this.run : null);
        const memSum = (activeRun && E.summarizeMemoryForAI) ? E.summarizeMemoryForAI(curCase, activeRun) : null;
        for (let tries = 0; tries < 2 && !d; tries++) {
          try {
            d = await aiCall("moment", {
              cid, lang: L, n, question: k0.question, title: path.title, summary: path.summary,
              stakes: this.stakesText(k0), indicators: indDesc, profile: this.profileText(k0),
              decisionProfile: this.structuredProfile(k0),
              nonNegotiables: (this.prof(cid)?.protect?.nonNegotiables || []).map((id) => this.nnLabel(id)),
              meters: activeRun ? activeRun.vars : null,
              conflictsFaced: activeRun ? (activeRun.nonNegotiableConflicts || []).map((x) => this.nnLabel(x.nnId)) : [],
              story: story.join(" | "), notes: this.srcNotes(curCase),
              memoryState: memSum,
              causalMap: curCase.causalMap || null,
              priorTitles,
              priorChoices,
              sources: this.srcRefs(curCase),
            }, 65000);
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
              provenanceLevel: Number(o.provenanceLevel) || 4,
              causalMechanism: String(o.causalMechanism || "").slice(0, 140),
              deltas: od,
              modifiers: mods,
              next: (o.resolvedEarly && n >= 3) ? "@end" : nextId,
            };
          }) : null;
          const testsBoundary = String(c.testsBoundary || "").slice(0, 80);
          const threatens = Array.isArray(c.threatens) ? c.threatens.slice() : [];
          if (testsBoundary && E.mapBoundaryToNnIds) {
            for (const nnId of E.mapBoundaryToNnIds(testsBoundary, this.prof(cid)?.protect?.nonNegotiables)) {
              if (!threatens.includes(nnId)) threatens.push(nnId);
            }
          }
          return {
            id: "c" + (j + 1),
            label: String(c.label || "").slice(0, 90),
            tradeoff: String(c.tradeoff || "").slice(0, 150) || "...",
            requires: String(c.requires || "").slice(0, 80),
            testsBoundary,
            threatens,
            severityNote: String(c.severityNote || "").slice(0, 110),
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
          provenanceLevel: Number(d.provenanceLevel) || 4,
          causalNode: d.causalNode || null,
          counterfactuals: Array.isArray(d.counterfactuals) ? d.counterfactuals : [],
          blindSpotRevealed: d.blindSpotRevealed || null,
          characterPerspective: d.characterPerspective || null,
          memoryDelta: d.memoryDelta || null,
          memoryState: d.memoryState || null,
          zone: d.zone || "transit_bridge", action: d.action || "look_horizon", mood: d.mood || "day",
          actorMode: d.actorMode || "solo", prop: d.prop || "none",
          nonNegotiableConflict: d.nonNegotiableConflict || null,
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
      if (this.prog.kind === "intake") this.setProgStage(3, 58, this.t("prog_s3"));
      else this.startProg("roads", this.t("prog_s3"), null, 3, 58);
      const ROAD_FALLBACKS = [
        ["boardroom", "day", "offer_letter"],
        ["cafe", "dawn", "shield_boundary"],
        ["horizon", "dusk", "compass_node"],
      ];
      const usedObjs = new Set();
      let buf = "", n = 0, stop = null;
      const take = (line) => {
        const cleaned = String(line || "").trim().replace(/^```(?:json|ndjson)?\s*/i, "").replace(/\s*```$/i, "").trim();
        if (!cleaned || cleaned === "```") return;
        let o; try { o = JSON.parse(cleaned); } catch (e) { return; }
        if (o.t === "stop" && !n) stop = { reason: ["crisis", "harm", "medical", "unclear"].includes(o.reason) ? o.reason : "unclear", try: String(o.try || "").slice(0, 120) };
        if (stop) return;
        if (o.t === "meta") {
          this.putCase(id, (cur) => { cur.title = String(o.title || cur.title).slice(0, 100); cur.category = String(o.category || cur.category).slice(0, 24); });
          this.setProgStage(3, 62, this.t("prog_s3"));
        }
        if (o.t === "model") {
          this.putCase(id, (cur) => {
            if (o.causalMap && Array.isArray(o.causalMap.nodes)) cur.causalMap = o.causalMap;
            if (Array.isArray(o.counterfactuals) && o.counterfactuals.length) cur.counterfactuals = o.counterfactuals;
            if (o.multiCaseSynthesis && !cur.multiCaseSynthesis) cur.multiCaseSynthesis = o.multiCaseSynthesis;
          });
          this.setProgStage(3, 85, this.t("prog_s3"));
        }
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
              fitSummary: String(o.fitSummary || "").slice(0, 130),
              boundaryNote: String(o.boundaryNote || "").slice(0, 130),
              causalAnchor: o.causalAnchor || null,
              provenanceLevel: Number(o.provenanceLevel) || 4,
              zone: o.zone || "transit_bridge", mood: o.mood || fb[1],
              actorMode: o.actorMode || "solo", prop: o.prop || "none",
              start_event: P + "1", anim: [env, { time: o.mood || fb[1], obj }], start: {},
            }];
          });
          this.setProgStage(3, Math.min(84, 58 + n * 8), this.t("prog_s3"));
        }
      };
      try {
        const curCase = this.caseById(id) || k0;
        const r = await fetch(`${AI_URL}/roads?${REGION}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cid: id, lang: L, question: k0.question, stakes: this.stakesText(k0),
            profile: this.profileText(k0), decisionProfile: this.structuredProfile(k0),
            nonNegotiables: (this.prof(id)?.protect?.nonNegotiables || []).map((x) => this.nnLabel(x)),
            notes: this.srcNotes(curCase),
            multiCaseSynthesis: curCase.multiCaseSynthesis || (this.srcs[this.srcKey(id)] || {}).multiCaseSynthesis || null,
            sources: this.srcRefs(curCase),
          }),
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
      if (this.prog.kind === "roads") this.stopProg("roads");
      this.putCase(id, (cur) => { cur.streaming = false; });
      return { n, stop };
    },
    async buildOwn() {
      const q = this.own.q.trim().slice(0, 2000); if (q.length < 6 || this.own.busy) return;
      if (!this.isZhihuGateBypassed()) {
        this.savePendingOwnAction({
          question: q,
          category: (this.own && this.own.category) || "custom",
          mode: "own",
          lang: this.own.lang || this.lang,
          nonNegotiables: Array.isArray(this.own.nonNegotiables) ? this.own.nonNegotiables.slice() : [],
        });
        this.zhGate = { open: true, mode: "own" };
        return;
      }
      this.zhGate = { open: false, mode: "" };
      const L = this.own.lang || this.lang;
      const dict = window.WI4[L] || window.WI4.en;
      const preNn = Array.isArray(this.own.nonNegotiables) ? this.own.nonNegotiables.slice() : [];
      this.own = { q, lang: L, busy: true, step: 1, err: "", caseId: null, stop: null, nonNegotiables: preNn };
      this.startProg("intake", this.t("prog_s1"), null, 1, 6);
      const id = "u" + Date.now().toString(36);
      const k = {
        id, custom: true, lang: L, createdAt: Date.now(), title: q.slice(0, 90), question: q,
        category: dict.own_h, minutes: 6, blurb: q, profile: [], indicators: this.customInds(L),
        pros: [], cons: [], contextNote: "", stakesProfile: null, adaptivePillars: null, decisionProfileDraft: null, hiddenTensions: [], coreTradeoffMatrix: [], stress: [], queries: [],
        anim: ["viaduct", {}], paths: [], events: {}, evidence: [], streaming: false,
        endings: [{ id: "mixed", title: dict.mixed_t, summary: dict.mixed_s, uncertain: [], anim: ["horizon", { time: "dawn" }] }],
      };
      this.store.custom = Object.assign({}, this.store.custom, { [id]: k }); this.save(); this.own.caseId = id;

      // Kick off multi-keyword Zhihu search & voices in parallel
      const srcPromise = this.loadSources(id);
      aiCall("voices", { cid: id, lang: L, question: q }, 45000).then((v) => this.putCase(id, (cur) => {
        cur.evidence = (v.voices || []).slice(0, 6).map((x, i) => ({
          id: "v" + i, provenance: "ai_generated", provenanceLevel: Number(x.provenanceLevel) || 3,
          insight_type: ["opportunity", "challenge", "risk", "contradiction", "experience", "open_question"].includes(x.type) ? x.type : "experience",
          claim: String(x.claim || "").slice(0, 180), detail: String(x.detail || x.claim || "").slice(0, 420),
          context: String(x.context || "").slice(0, 100), limitations: String(x.limit || "").slice(0, 140),
          tags: Array.isArray(x.tags) ? x.tags : [], confidence_label: "hypothesis",
        }));
      })).catch(() => {});

      if (this.ai.v7) {
      try {
        const intake = await aiCall("intake", { cid: id, lang: L, question: q, nonNegotiables: preNn.map((x) => this.nnLabel(x)) }, 65000);
        if (intake && intake.stop) {
          delete this.store.custom[id]; this.save();
          this.stopProg("intake");
          this.own.busy = false;
          this.own.stop = { reason: ["crisis", "harm", "medical", "unclear"].includes(intake.stop.reason) ? intake.stop.reason : "unclear", try: String(intake.stop.try || "").slice(0, 120) };
          if (this.own.stop.reason === "crisis") this.own.q = "";
          return;
        }
        if (intake) {
          this.setProgStage(1, 28, this.t("prog_s1"));
          const inds = Array.isArray(intake.indicators) && intake.indicators.length >= 4
            ? intake.indicators.slice(0, 5).map((x) => ({ id: String(x.id || "m" + Math.random()).replace(/[^a-z0-9_]/gi, "_").slice(0, 20), label: String(x.label || "").slice(0, 28), icon: x.icon || "rise", hint: String(x.hint || ""), start: 50 }))
            : this.customInds(L);
          const prof = Array.isArray(intake.profile) ? intake.profile.slice(0, 4).map((f, i) => ({
            id: String(f.id || "q" + i).replace(/[^a-z0-9_]/gi, "_"),
            pillar: ["have", "protect", "trade", "gain"].includes(f.pillar) ? f.pillar : undefined,
            label: String(f.label || ""), why: String(f.why || ""),
            type: f.type === "multi" ? "multi" : "select",
            allowPreferNotToSay: f.allowPreferNotToSay !== false,
            preferNotToSayLabel: f.preferNotToSayLabel || "",
            options: Array.isArray(f.options) ? f.options.slice(0, 4).map((o, j) => Array.isArray(o) ? [String(o[0] || "o" + j), String(o[1] || o[0] || "")] : ["o" + j, String(o)]) : [],
            default: f.type === "multi" ? [] : (f.default || (Array.isArray(f.options) && f.options[0] ? f.options[0][0] : "o0")),
            followUps: Array.isArray(f.followUps) ? f.followUps.slice(0, 2) : [],
          })).filter((f) => f.label && f.options.length >= 2) : [];

          this.putCase(id, (cur) => {
            cur.title = String(intake.reframedTitle || q).slice(0, 100);
            cur.category = String(intake.category || cur.category).slice(0, 24);
            cur.contextNote = String(intake.contextNote || "").slice(0, 260);
            cur.stakesProfile = intake.stakesProfile || null;
            cur.adaptivePillars = intake.adaptivePillars || null;
            cur.decisionProfileDraft = intake.decisionProfileDraft || null;
            cur.hiddenTensions = Array.isArray(intake.hiddenTensions) ? intake.hiddenTensions.slice(0, 5) : [];
            cur.coreTradeoffMatrix = Array.isArray(intake.coreTradeoffMatrix) ? intake.coreTradeoffMatrix.slice(0, 4) : [];
            cur.pros = Array.isArray(intake.pros) ? intake.pros.slice(0, 2) : [];
            cur.cons = Array.isArray(intake.cons) ? intake.cons.slice(0, 2) : [];
            cur.indicators = inds;
            cur.profile = prof;
          });
          if (prof.length) {
            this.stopProg("intake");
            this.own.busy = false;
            this.go("#/setup/" + id);
            return;
          }
        }
      } catch (e) { /* fallback directly to roads below */ }
      }

      // If /intake unavailable or returned empty profile: wait briefly for sources then stream roads
      if (this.ai.zhihu) {
        this.setProgStage(2, 42, this.t("prog_s2"));
        await Promise.race([srcPromise, new Promise((r) => setTimeout(r, 4000))]);
      }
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
    pathComparisonRows() {
      if (!this.hasCase || !E || typeof E.buildPathComparison !== "function") {
        return { allPaths: [], comparisonNote: this.t("cmp_no_best_note") };
      }
      const L = this.kase.custom ? this.kase.lang : this.lang;
      const res = E.buildPathComparison(this.kase, this.runsOf(this.kase.id), {
        lang: L,
        profile: this.prof(this.kase.id),
      });
      const clean = (x) => this.cleanInsightText(x);
      return {
        comparisonNote: clean(res.comparisonNote || this.t("cmp_no_best_note")),
        allPaths: (res.allPaths || []).map((row) => ({
          pathId: row.pathId,
          pathTitle: clean(row.pathTitle),
          summary: clean(row.summary),
          offers: (row.offers || []).map(clean),
          costs: (row.costs || []).map(clean),
          resourcesUsed: (row.resourcesUsed || []).map((ru) => ({
            id: ru.id,
            label: clean(ru.label),
            delta: ru.delta,
          })),
          priorityAlignment: {
            aligned: (row.priorityAlignment && row.priorityAlignment.aligned || []).map(clean),
            conflicts: (row.priorityAlignment && row.priorityAlignment.conflicts || []).map(clean),
            note: clean((row.priorityAlignment && row.priorityAlignment.note) || ""),
          },
          risksRemaining: (row.risksRemaining || []).map(clean),
          receiptHighlights: row.receiptHighlights ? {
            chosenPath: clean(row.receiptHighlights.chosenPath),
            gained: (row.receiptHighlights.gained || []).map(clean).filter(Boolean),
            paid: (row.receiptHighlights.paid || []).map(clean).filter(Boolean),
            risksAccepted: (row.receiptHighlights.risksAccepted || []).map(clean).filter(Boolean),
            forgone: (row.receiptHighlights.forgone || []).map(clean).filter(Boolean),
            remains: (row.receiptHighlights.remains || []).map(clean).filter(Boolean),
            longTerm: clean(row.receiptHighlights.longTerm || ""),
          } : null,
          epistemicLevel: row.epistemicLevel || (row.isCustomPath ? 4 : 3),
          playedRun: row.playedRun ? {
            runId: row.playedRun.runId,
            status: row.playedRun.status,
            endTitle: clean(row.playedRun.endTitle),
            stepsCount: row.playedRun.stepsCount,
            conflictsCount: row.playedRun.conflictsCount,
            unexpectedPrice: clean(row.playedRun.unexpectedPrice),
          } : null,
          isAlternativePreview: !!row.isAlternativePreview,
          isCustomPath: !!row.isCustomPath,
          customPathMeta: row.customPathMeta || null,
        })),
      };
    },
    pathBalanceSvg(row) {
      if (!VIZ || typeof VIZ.pathBalanceBar !== "function" || !row) return "";
      const L = this.kase.custom ? this.kase.lang : this.lang;
      return VIZ.pathBalanceBar(
        (row.offers || []).length,
        (row.costs || []).length,
        (row.priorityAlignment && row.priorityAlignment.conflicts || []).length,
        { lang: L }
      );
    },
    launchPathFromCompare(pathId) {
      if (!this.hasCase || !pathId) return;
      this.startRoad(pathId);
    },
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

    // ---------- Slice 5: In-Game Player-Created Custom Paths ----------
    customPathsFor(cid) {
      if (!cid) return [];
      return Object.values(this.store.customPaths || {})
        .filter((cp) => cp && cp.caseId === cid && cp.pathObj)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
    customPathList() {
      return Object.values(this.store.customPaths || {})
        .filter((cp) => cp && cp.id && cp.pathObj)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },
    openCustomPath(origin) {
      this.customPath = {
        open: true,
        origin: origin === "decision" ? "decision" : "road",
        stage: "compose",
        input: "",
        followUpQuestion: "",
        followUpAnswer: "",
        busy: false,
        err: "",
        suggestedPivot: "",
        eligibility: null,
        generated: null,
      };
      this.$nextTick && this.$nextTick(() => {
        const el = document.getElementById("cp-input");
        if (el) el.focus();
      });
    },
    closeCustomPath() {
      this.customPath = Object.assign({}, this.customPath, { open: false, busy: false, err: "" });
    },
    applyCustomPivot() {
      if (!this.customPath.suggestedPivot) return;
      this.customPath.input = this.customPath.suggestedPivot;
      this.customPath.stage = "compose";
      this.customPath.err = "";
      this.customPath.suggestedPivot = "";
    },
    normalizeBackendCustomPath(d, kase, cpId, pathId, proposal, clarAns, origin, runOrNull) {
      const evArr = Array.isArray(d.events) ? d.events : Object.values(d.events || {});
      const eventsMap = {};
      for (const ev of evArr) {
        if (ev && ev.id) eventsMap[ev.id] = ev;
      }
      const roadRaw = d.road || {};
      const finalPathId = roadRaw.id || pathId;
      const cleanProp = this.cleanInsightText(proposal);
      const pathObj = Object.assign({}, roadRaw, {
        id: finalPathId,
        title: this.cleanInsightText(roadRaw.title || cleanProp.slice(0, 48)),
        summary: this.cleanInsightText(roadRaw.summary || d.adjustedProposal || cleanProp),
        best: Array.isArray(roadRaw.best) ? roadRaw.best.map((x) => this.cleanInsightText(x)).filter(Boolean) : [cleanProp],
        costs: Array.isArray(roadRaw.costs) ? roadRaw.costs.map((x) => this.cleanInsightText(x)).filter(Boolean) : [],
        assumptions: Array.isArray(roadRaw.assumptions) ? roadRaw.assumptions.map((x) => this.cleanInsightText(x)).filter(Boolean) : [],
        prologue: this.cleanInsightText(roadRaw.prologue || ""),
        fitSummary: this.cleanInsightText(roadRaw.fitSummary || ""),
        boundaryNote: this.cleanInsightText(roadRaw.boundaryNote || ""),
        isCustomPath: true,
        customPathId: cpId,
        customPathMeta: { proposal: cleanProp, status: d.eligibilityStatus || "constrained", createdAt: Date.now() },
        start_event: roadRaw.start_event || (evArr[0] && evArr[0].id) || (finalPathId + ".1"),
        anim: Array.isArray(roadRaw.anim) ? roadRaw.anim : ["viaduct", { time: "dusk", obj: "compass_node" }],
        start: roadRaw.start || {},
      });
      const endings = Array.isArray(d.endings) && d.endings.length ? d.endings : [
        {
          id: finalPathId + "_end_fb",
          title: this.cleanInsightText((d.endingSeed && d.endingSeed.title) || pathObj.title),
          summary: this.cleanInsightText((d.endingSeed && d.endingSeed.headline) || pathObj.summary),
          if: { path: finalPathId },
          anim: ["horizon", { time: "dawn" }],
          conclusion: {
            title: this.cleanInsightText((d.endingSeed && d.endingSeed.title) || pathObj.title),
            classification: "mixed",
            headline: this.cleanInsightText((d.endingSeed && d.endingSeed.headline) || pathObj.summary),
            whatHappened: pathObj.summary,
            gained: [{ item: pathObj.best[0] || pathObj.title, whyItMatters: pathObj.summary }],
            sacrificed: { immediate: pathObj.costs[0] || "", longTerm: (d.constraintNotes || [])[0] || "", hidden: (d.endingSeed && d.endingSeed.unexpectedPriceHint) || "" },
            uncertain: [{ question: pathObj.assumptions[0] || "", control: "external" }],
            deeperInsight: (d.endingSeed && d.endingSeed.unexpectedPriceHint) || pathObj.summary,
            reflectionQuestion: this.t("rc_question"),
          },
        },
      ];
      return {
        id: cpId,
        caseId: kase.id,
        caseTitle: this.displayTitle(kase),
        lang: kase.custom ? kase.lang : this.lang,
        originType: origin,
        parentRunId: runOrNull ? runOrNull.id : null,
        atStep: runOrNull ? (runOrNull.history || []).length : 0,
        sourceEventId: runOrNull ? runOrNull.eventId : null,
        proposal: cleanProp,
        clarificationAnswer: this.cleanInsightText(clarAns || ""),
        eligibility: {
          status: d.eligibilityStatus === "feasible" ? "eligible" : "conditional",
          warnings: Array.isArray(d.constraintNotes) ? d.constraintNotes.map((x) => this.cleanInsightText(x)).filter(Boolean) : [],
          assumptions: pathObj.assumptions || [],
          boundaryTensions: [],
        },
        transitionBanner: this.cleanInsightText(d.transitionBanner || this.t("cp_emerges")),
        pathObj,
        events: eventsMap,
        endings,
        startEventId: pathObj.start_event,
        actionLabel: pathObj.title,
        transitionTitle: this.cleanInsightText(d.transitionBanner || this.t("cp_emerges")),
        transitionText: pathObj.summary,
        initialDeltas: {},
        visibility: "private",
        reviewStatus: "private",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    },
    async submitCustomPath(allowAssumptions) {
      if (!this.hasCase || this.customPath.busy) return;
      const k = this.kase;
      const L = k.custom ? k.lang : this.lang;
      const origin = this.customPath.origin === "decision" ? "decision" : "road";
      const runOrNull = origin === "decision" && this.hasRun ? this.run : null;
      const proposal = String(this.customPath.input || "").trim();
      const clarAns = String(this.customPath.followUpAnswer || "").trim();

      const localEval = E.evaluateCustomPathInput(k, runOrNull, this.prof(k.id), proposal, {
        lang: L,
        clarificationAnswer: clarAns,
        allowAssumptions: !!allowAssumptions,
      });

      if (localEval.status === "blocked" || localEval.status === "unrealistic") {
        this.customPath.stage = localEval.status;
        this.customPath.err = localEval.message || this.t("cp_guard_title");
        this.customPath.suggestedPivot = localEval.suggestedPivot || "";
        return;
      }
      if (localEval.status === "clarify") {
        this.customPath.stage = "clarify";
        this.customPath.followUpQuestion = localEval.followUpQuestion || "";
        this.customPath.eligibility = localEval;
        return;
      }

      if (!this.isZhihuGateBypassed()) {
        this.savePendingOwnAction({
          question: k.question || k.title,
          category: k.cat || k.category || "",
          mode: "custom_path",
          caseId: k.id,
          runId: runOrNull ? runOrNull.id : "",
          customText: proposal,
          origin,
          followUpAnswer: clarAns,
          allowAssumptions: !!allowAssumptions,
        });
        this.zhGate = { open: true, mode: "custom_path" };
        return;
      }
      this.zhGate = { open: false, mode: "" };
      this.customPath.busy = true;
      this.customPath.err = "";
      this.customPath.stage = "transition";
      this.startProg("custom_path", this.t("prog_cp_h"), null, 4, 86);

      const cpNum = this.customPathsFor(k.id).length + 1;
      const pathId = "CP" + cpNum;
      const cpId = "cp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      let cpRecord = null;

      if (this.ai.ok) {
        try {
          const indDesc = (k.indicators || []).map((x) => `${x.id} (${x.label})`).join(", ");
          const d = await aiCall("custom_path", {
            cid: k.id,
            lang: L,
            mode: origin === "decision" ? "moment" : "road",
            origin,
            customRoadId: pathId,
            question: k.question || k.title,
            title: k.title,
            road: runOrNull ? ((this.pathOf(runOrNull) || {}).title || runOrNull.pathId) : "",
            eventId: runOrNull ? runOrNull.eventId : "",
            stepIndex: runOrNull ? (runOrNull.history || []).length : 0,
            history: runOrNull ? (runOrNull.history || []).map((h) => `${h.eventId}: ${h.label}`).join(" | ") : "",
            meters: runOrNull ? runOrNull.vars : null,
            indicators: indDesc,
            decisionProfile: this.structuredProfile(k),
            nonNegotiables: (this.prof(k.id)?.protect?.nonNegotiables || []).map((x) => this.nnLabel(x)),
            memoryState: runOrNull && E.summarizeMemoryForAI ? E.summarizeMemoryForAI(k, runOrNull) : null,
            userIdea: proposal,
            proposal,
            clarificationAnswer: clarAns,
            allowAssumptions: !!allowAssumptions,
            notes: this.srcNotes(k),
            sources: this.srcRefs(k),
          }, 75000);

          if (d && (d.stop || d.rejected)) {
            this.stopProg("custom_path");
            this.customPath.busy = false;
            this.customPath.stage = "blocked";
            this.customPath.err = (d.stop && d.stop.try) ? d.stop.try : this.t("stop_harm_p");
            return;
          }
          if (d && d.status === "unrealistic") {
            this.stopProg("custom_path");
            this.customPath.busy = false;
            this.customPath.stage = "unrealistic";
            this.customPath.err = d.message || this.t("cp_guard_title");
            this.customPath.suggestedPivot = d.suggestedPivot || "";
            return;
          }
          if (d && d.status === "clarify") {
            this.stopProg("custom_path");
            this.customPath.busy = false;
            this.customPath.stage = "clarify";
            this.customPath.followUpQuestion = d.followUpQuestion || "";
            this.customPath.eligibility = { status: "conditional", warnings: d.constraintNotes || [], assumptions: [], boundaryTensions: [] };
            return;
          }
          if (d && d.road && (Array.isArray(d.events) ? d.events.length : Object.keys(d.events || {}).length)) {
            cpRecord = this.normalizeBackendCustomPath(d, k, cpId, pathId, proposal, clarAns, origin, runOrNull);
          }
        } catch (e) { /* fall back to deterministic local branch builder */ }
      }

      if (!cpRecord) {
        const localBranch = E.buildLocalCustomPathBranch(k, runOrNull, this.prof(k.id), proposal, {
          lang: L,
          cpId,
          pathId,
          eligibility: localEval,
          clarificationAnswer: clarAns,
        });
        cpRecord = {
          id: cpId,
          caseId: k.id,
          caseTitle: this.displayTitle(k),
          lang: L,
          originType: origin,
          parentRunId: runOrNull ? runOrNull.id : null,
          atStep: runOrNull ? (runOrNull.history || []).length : 0,
          sourceEventId: runOrNull ? runOrNull.eventId : null,
          proposal: localEval.cleanProposal,
          clarificationAnswer: clarAns,
          eligibility: localBranch.eligibility,
          transitionBanner: localBranch.transitionBanner,
          pathObj: localBranch.pathObj,
          events: localBranch.events,
          endings: localBranch.endings,
          startEventId: localBranch.startEventId,
          actionLabel: localBranch.actionLabel,
          transitionTitle: localBranch.transitionTitle,
          transitionText: localBranch.transitionText,
          initialDeltas: localBranch.initialDeltas,
          visibility: "private",
          reviewStatus: "private",
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
      }

      this.store.customPaths = Object.assign({}, this.store.customPaths || {}, { [cpId]: cpRecord });
      this.cpRev++;
      this.save();
      this.setProgStage(4, 100, this.t("prog_s4"));
      this.stopProg("custom_path");
      this.customPath.busy = false;
      this.customPath.eligibility = cpRecord.eligibility;
      this.customPath.generated = cpRecord;
    },
    launchGeneratedCustomPath() {
      const cp = this.customPath.generated;
      if (!cp || !this.hasCase) return;
      const origin = this.customPath.origin;
      this.customPath.open = false;
      if (origin === "decision" && this.hasRun) {
        const curK = this.caseById(this.kase.id);
        const forked = E.forkCustomBranch(curK, this.run, cp);
        if (this.run.cast) forked.cast = this.run.cast;
        this.store.runs = Object.assign({}, this.store.runs, { [forked.id]: forked });
        this.save();
        if (_worldPlay) {
          _worldPlay.walkTo(cp.pathObj.zone || "transit_bridge", "look_horizon", cp.pathObj.mood || "dusk", cp.pathObj.actorMode || "duo_tension", cp.pathObj.prop || "compass");
        }
        this.go(`#/play/${curK.id}/${forked.id}`);
      } else {
        this.startRoad(cp.pathObj.id);
      }
    },
    deleteCustomPath(cpId) {
      if (!cpId || !this.store.customPaths) return;
      const copy = Object.assign({}, this.store.customPaths);
      delete copy[cpId];
      this.store.customPaths = copy;
      this.cpRev++;
      this.save();
    },
    async submitCustomPathForReview(cpId) {
      const cp = (this.store.customPaths || {})[cpId];
      if (!cp) return;
      cp.visibility = "submitted";
      cp.reviewStatus = "pending_review";
      cp.updatedAt = Date.now();
      this.store.customPaths = Object.assign({}, this.store.customPaths, { [cpId]: Object.assign({}, cp) });
      this.save();
      if (this.ai.ok) {
        try {
          await fetch(`${AI_URL}/custom_path/submit?${REGION}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              scenarioId: cp.caseId,
              scenarioTitle: cp.caseTitle,
              lang: cp.lang,
              title: cp.pathObj && cp.pathObj.title,
              proposal: cp.proposal,
            }),
          });
        } catch (e) { /* queued locally */ }
      }
    },

    // ---------- Slice 5: Post-Scenario Experience Contribution Loop ----------
    myContributions() {
      return Array.isArray(this.store.contributions) ? this.store.contributions : [];
    },
    syncContribForRun(runId) {
      if (!runId) return;
      const existing = this.myContributions().find((c) => c && c.runId === runId);
      if (existing) {
        this.contrib = {
          runId,
          step: "submitted",
          realityMatch: existing.realityMatch || "partial",
          hasPersonalExperience: existing.hasPersonalExperience || "",
          perspectiveType: existing.perspectiveType || "personal_experience",
          consentScope: existing.consentScope || "anonymous_review",
          expanded: true,
          diffTags: existing.whatWasDifferent || [],
          diffNote: existing.whatWasDifferentNote || "",
          actual: existing.whatActuallyHappened || "",
          followUpAnswer: existing.followUpAnswer || "",
          needsFollowUp: false,
          includeTags: existing.whatShouldInclude || [],
          includeNote: existing.whatShouldIncludeNote || "",
          optionalContext: existing.optionalContext || { timePeriod: "", financialRange: "", roleIndustry: "", responsibilities: "" },
          attributionMode: (existing.attribution && existing.attribution.mode) || "anonymous",
          pseudonym: (existing.attribution && existing.attribution.displayName) || "",
          visibilityIntent: existing.consentScope === "private_device" ? "private_only" : "submit_for_review",
          busy: false,
          err: "",
          result: existing,
        };
      } else if (this.contrib.runId !== runId) {
        this.contrib = {
          runId,
          step: "rating",
          realityMatch: "",
          hasPersonalExperience: "",
          perspectiveType: "personal_experience",
          consentScope: "anonymous_review",
          expanded: false,
          diffTags: [],
          diffNote: "",
          actual: "",
          followUpAnswer: "",
          needsFollowUp: false,
          includeTags: [],
          includeNote: "",
          optionalContext: { timePeriod: "", financialRange: "", roleIndustry: "", responsibilities: "" },
          attributionMode: "anonymous",
          pseudonym: "",
          visibilityIntent: "submit_for_review",
          busy: false,
          err: "",
          result: null,
        };
      }
    },
    setContribPerspective(persp) {
      this.contrib.perspectiveType = persp;
      this.contrib.hasPersonalExperience = persp === "personal_experience" ? "yes" : (persp === "observed_other" ? "related" : "unsure");
    },
    setConsentScope(scope) {
      this.contrib.consentScope = scope;
      if (scope === "private_device") {
        this.contrib.visibilityIntent = "private_only";
        this.contrib.attributionMode = "anonymous";
      } else if (scope === "attributed_review") {
        this.contrib.visibilityIntent = "submit_for_review";
        this.contrib.attributionMode = this.auth.user ? "account" : "pseudonym";
      } else {
        this.contrib.visibilityIntent = "submit_for_review";
        this.contrib.attributionMode = "anonymous";
      }
    },
    startContribution(realityMatch) {
      const expMap = {
        accurate: "yes",
        partial: "yes",
        different: "yes",
        domain_knowledge: "related",
        unsure: "unsure",
      };
      const perspMap = {
        accurate: "personal_experience",
        partial: "personal_experience",
        different: "personal_experience",
        domain_knowledge: "observed_other",
        unsure: "general_opinion",
      };
      this.contrib.runId = this.hasRun ? this.run.id : "";
      this.contrib.realityMatch = realityMatch;
      this.contrib.hasPersonalExperience = expMap[realityMatch] || "unsure";
      this.contrib.perspectiveType = perspMap[realityMatch] || "personal_experience";
      if (!this.contrib.consentScope) this.contrib.consentScope = "anonymous_review";
      if (realityMatch === "partial" || realityMatch === "different" || realityMatch === "domain_knowledge") {
        this.contrib.step = "form";
        this.contrib.expanded = true;
      } else {
        this.contrib.step = "thanks";
        this.contrib.expanded = false;
      }
    },
    toggleContribTag(listKey, tag) {
      const arr = Array.isArray(this.contrib[listKey]) ? this.contrib[listKey].slice() : [];
      const idx = arr.indexOf(tag);
      if (idx >= 0) arr.splice(idx, 1); else arr.push(tag);
      this.contrib[listKey] = arr;
    },
    dismissContribution() {
      this.contrib.step = "dismissed";
    },
    normalizeBackendAnalysis(d, fallbackAnalysis) {
      const a10 = d && d.analysis10Steps;
      if (!a10 || typeof a10 !== "object") return fallbackAnalysis;
      const cleanStep = (v) => this.cleanInsightText(v).replace(/^(?:\d+\.\s*)+/, "");
      const steps10 = [
        cleanStep((a10.step1_domainContext && a10.step1_domainContext.approxContextSummary) || fallbackAnalysis.steps10[0]),
        cleanStep(((a10.step2_decisionsAndTurningPoints && a10.step2_decisionsAndTurningPoints.decisionsIdentified) || []).join("; ") || fallbackAnalysis.steps10[1]),
        cleanStep(((a10.step3_consequencesAndCosts && a10.step3_consequencesAndCosts.overlookedCosts) || []).join("; ") || fallbackAnalysis.steps10[2]),
        cleanStep(((a10.step5_alignmentVsConflict && a10.step5_alignmentVsConflict.supportsAssumptions) || []).join("; ") || fallbackAnalysis.steps10[3]),
        cleanStep(((a10.step5_alignmentVsConflict && a10.step5_alignmentVsConflict.contradictsAssumptions) || []).join("; ") || fallbackAnalysis.steps10[4]),
        cleanStep(((a10.step6_novelInsightsBlindSpots && a10.step6_novelInsightsBlindSpots.missingDecisionPoints) || []).join("; ") || fallbackAnalysis.steps10[5]),
        cleanStep(((a10.step6_novelInsightsBlindSpots && a10.step6_novelInsightsBlindSpots.newPathwayIdeas) || []).join("; ") || fallbackAnalysis.steps10[6]),
        cleanStep((a10.step7_epistemicProvenance && a10.step7_epistemicProvenance.crossCheckNote) || fallbackAnalysis.steps10[7]),
        cleanStep((a10.step8_moderationAndSafety && a10.step8_moderationAndSafety.reviewNotes) || fallbackAnalysis.steps10[8]),
        cleanStep((a10.step10_enrichmentProposal && a10.step10_enrichmentProposal.summary) || fallbackAnalysis.steps10[9]),
      ];
      return {
        summary: this.cleanInsightText((d.personalLibraryItem && d.personalLibraryItem.summary) || fallbackAnalysis.summary),
        relatedDecision: this.cleanInsightText((a10.step1_domainContext && a10.step1_domainContext.playedPath) || fallbackAnalysis.relatedDecision),
        extractedEvents: (a10.step2_decisionsAndTurningPoints && a10.step2_decisionsAndTurningPoints.turningPoints) || fallbackAnalysis.extractedEvents,
        supportsAssumptions: (a10.step5_alignmentVsConflict && a10.step5_alignmentVsConflict.supportsAssumptions) || fallbackAnalysis.supportsAssumptions,
        contradictsAssumptions: (a10.step5_alignmentVsConflict && a10.step5_alignmentVsConflict.contradictsAssumptions) || fallbackAnalysis.contradictsAssumptions,
        missingDecisions: (a10.step6_novelInsightsBlindSpots && a10.step6_novelInsightsBlindSpots.missingDecisionPoints) || fallbackAnalysis.missingDecisions,
        suggestedBranches: (a10.step6_novelInsightsBlindSpots && a10.step6_novelInsightsBlindSpots.newPathwayIdeas) || fallbackAnalysis.suggestedBranches,
        crossCaseComparison: this.cleanInsightText((a10.step7_epistemicProvenance && a10.step7_epistemicProvenance.credibilityCaveat) || fallbackAnalysis.crossCaseComparison),
        clarityUsefulness: (a10.step8_moderationAndSafety && a10.step8_moderationAndSafety.coherence) || fallbackAnalysis.clarityUsefulness,
        recommendedAction: (a10.step10_enrichmentProposal && a10.step10_enrichmentProposal.action) || fallbackAnalysis.recommendedAction,
        epistemicType: (a10.step1_domainContext && a10.step1_domainContext.experienceType) || fallbackAnalysis.epistemicType,
        qualityFlags: Array.isArray(d.moderationFlags) ? d.moderationFlags : fallbackAnalysis.qualityFlags,
        steps10,
        moderationStatus: d.moderationStatus || "pending_review",
        sharedCatalogEligible: false,
        autoPublished: false,
      };
    },
    async submitContribution() {
      if (!this.hasCase || this.contrib.busy) return;
      const k = this.kase, r = this.hasRun ? this.run : null;
      const L = k.custom ? k.lang : this.lang;
      const actualCombined = [this.contrib.actual, this.contrib.followUpAnswer].map((x) => String(x || "").trim()).filter(Boolean).join(" ");
      if (!actualCombined && !(this.contrib.diffTags || []).length && !(this.contrib.includeTags || []).length) {
        this.contrib.err = this.t("contrib_actual_ph");
        return;
      }
      if (actualCombined.length > 0 && actualCombined.length < 25 && !this.contrib.needsFollowUp && !this.contrib.followUpAnswer) {
        this.contrib.needsFollowUp = true;
      }
      this.contrib.busy = true;
      this.contrib.err = "";

      const consentScope = this.contrib.consentScope || "anonymous_review";
      const payload = {
        caseId: k.id,
        caseTitle: this.displayTitle(k),
        scenarioVersion: (r && r.scenarioVersion) || k.version || "v1.0",
        runId: r ? r.id : "",
        pathId: r ? r.pathId : "",
        pathTitle: r && this.pathOf(r) ? this.pathOf(r).title : "",
        lang: L,
        realityMatch: this.contrib.realityMatch || "partial",
        hasPersonalExperience: this.contrib.hasPersonalExperience || "yes",
        perspectiveType: this.contrib.perspectiveType || "personal_experience",
        consentScope,
        visibilityIntent: consentScope === "private_device" ? "private_only" : (this.contrib.visibilityIntent || "submit_for_review"),
        whatWasDifferent: (this.contrib.diffTags || []).slice(),
        whatWasDifferentNote: String(this.contrib.diffNote || "").trim(),
        whatActuallyHappened: actualCombined,
        whatShouldInclude: (this.contrib.includeTags || []).slice(),
        whatShouldIncludeNote: String(this.contrib.includeNote || "").trim(),
        optionalContext: Object.assign({}, this.contrib.optionalContext || {}),
        followUpAnswer: String(this.contrib.followUpAnswer || "").trim(),
      };

      const localAnalysis = E.analyzeContributionLocal(k, r, payload, L);
      let finalAnalysis = localAnalysis;
      let contributionId = "ct_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      let modStatus = localAnalysis.moderationStatus || (consentScope === "private_device" ? "private" : "pending_review");
      let rejectedByServer = false;

      if (this.ai.ok && consentScope !== "private_device") {
        try {
          const feltMap = { accurate: "yes", partial: "partial", different: "no", domain_knowledge: "knowledge_only", unsure: "unsure" };
          const d = await aiCall("contribute", {
            cid: k.id,
            scenarioId: k.id,
            scenarioTitle: payload.caseTitle,
            scenarioVersion: payload.scenarioVersion,
            playedPath: payload.pathTitle,
            lang: L,
            decisionProfile: this.structuredProfile(k),
            feltReal: feltMap[payload.realityMatch] || "partial",
            hasPersonalExperience: payload.hasPersonalExperience,
            experienceType: localAnalysis.epistemicType,
            whatWasDifferent: payload.whatWasDifferent,
            whatWasDifferentNote: payload.whatWasDifferentNote,
            storyText: payload.whatActuallyHappened,
            nuanceText: [payload.whatShouldInclude.join(", "), payload.whatShouldIncludeNote].filter(Boolean).join("; "),
            approxContext: payload.optionalContext,
            attributionPreference: this.contrib.attributionMode === "account" ? "attributed" : this.contrib.attributionMode,
            pseudonym: this.contrib.pseudonym,
            consentToAnalyze: true,
            visibilityIntent: this.contrib.visibilityIntent || "submit_for_review",
          }, 45000);
          if (d) {
            if (d.contributionId) contributionId = d.contributionId;
            modStatus = d.moderationStatus || modStatus;
            if (d.accepted === false || modStatus === "rejected") rejectedByServer = true;
            finalAnalysis = this.normalizeBackendAnalysis(d, localAnalysis);
          }
        } catch (e) { /* local analysis fallback */ }
      }

      this.contrib.busy = false;
      if (rejectedByServer || modStatus === "rejected") {
        this.contrib.err = this.t("contrib_status_rejected");
        return;
      }

      const attrMode = consentScope === "private_device"
        ? "private"
        : (this.contrib.attributionMode === "pseudonym"
          ? "pseudonym"
          : (this.contrib.attributionMode === "account" && this.auth.user ? "account" : "anonymous"));
      const attrName = attrMode === "private"
        ? this.t("contrib_consent_priv")
        : attrMode === "pseudonym"
        ? (String(this.contrib.pseudonym || "").trim() || this.t("contrib_attr_pseudo"))
        : attrMode === "account" && this.auth.user
        ? this.auth.user.display
        : this.t("contrib_attr_anon");

      const record = {
        id: contributionId,
        caseId: payload.caseId,
        caseTitle: payload.caseTitle,
        scenarioVersion: payload.scenarioVersion,
        runId: payload.runId,
        pathId: payload.pathId,
        pathTitle: payload.pathTitle,
        lang: L,
        realityMatch: payload.realityMatch,
        hasPersonalExperience: payload.hasPersonalExperience,
        perspectiveType: payload.perspectiveType,
        consentScope,
        whatWasDifferent: payload.whatWasDifferent,
        whatWasDifferentNote: payload.whatWasDifferentNote,
        whatActuallyHappened: payload.whatActuallyHappened,
        whatShouldInclude: payload.whatShouldInclude,
        whatShouldIncludeNote: payload.whatShouldIncludeNote,
        optionalContext: payload.optionalContext,
        followUpAnswer: payload.followUpAnswer,
        attribution: { mode: attrMode, displayName: attrName },
        consentGiven: consentScope !== "private_device",
        provenanceLevel: 4,
        isVerifiedL1: false,
        analysis: finalAnalysis,
        moderationStatus: modStatus,
        sharedCatalogEligible: false,
        autoPublished: false,
        createdAt: Date.now(),
      };

      this.store.contributions = [record, ...(this.store.contributions || []).filter((x) => x && x.id !== record.id)];
      this.save();
      this.contrib.result = record;
      this.contrib.step = "submitted";
    },
    async deleteContribution(ctId) {
      if (!ctId) return;
      const target = this.myContributions().find((x) => x && x.id === ctId);
      this.store.contributions = this.myContributions().filter((x) => x && x.id !== ctId);
      if (this.contrib.result && this.contrib.result.id === ctId) {
        this.contrib.result = null;
        this.contrib.step = "rating";
      }
      this.save();
      if (this.ai.ok) {
        try {
          await fetch(`${AI_URL}/contribute/delete?${REGION}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contributionId: ctId, scenarioId: (target && target.caseId) || "" }),
          });
        } catch (e) { /* best effort */ }
      }
    },
    contribStatusLabel(status) {
      if (status === "approved") return this.t("contrib_status_approved");
      if (status === "needs_revision") return this.t("contrib_status_revision");
      if (status === "flagged") return this.t("contrib_status_flagged");
      if (status === "rejected") return this.t("contrib_status_rejected");
      if (status === "personal_only" || status === "private") return this.t("contrib_status_private");
      return this.t("contrib_status_pending");
    },
    contribEpistemicLabel(ep) {
      const map = {
        first_person: "contrib_ep_first_person",
        second_hand: "contrib_ep_second_hand",
        professional_opinion: "contrib_ep_opinion",
        general_suggestion: "contrib_ep_suggestion",
        hypothetical: "contrib_ep_hypothetical",
      };
      return this.t(map[ep] || "contrib_ep_suggestion");
    },
    async loadPublicUpdates(cid) {
      if (!cid || !this.ai.ok) return;
      try {
        const r = await fetch(`${AI_URL}/public/updates?cid=${encodeURIComponent(cid)}&${REGION}`, { cache: "no-store" });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          this.scenarioUpdates = Object.assign({}, this.scenarioUpdates, { [cid]: j });
        }
      } catch (e) { /* offline */ }
    },
    async moderateSubmission(contributionId, scenarioId, action) {
      if (!this.adm.token || !contributionId) return;
      try {
        const r = await fetch(`${AI_URL}/admin/moderate?${REGION}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-whatif-admin": this.adm.token },
          body: JSON.stringify({ contributionId, scenarioId, action }),
        });
        if (r.ok) await this.loadAdmin();
      } catch (e) { /* ignore */ }
    },
  };
}
window.app = app;
