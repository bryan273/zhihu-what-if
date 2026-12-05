/* WHAT IF? v13 - 3D Narrative Game World, Character Diversity & Continuity System, and 18 Scenario Stages
 * Zero em dashes. Pure Three.js procedural anatomy + SwiftShader-safe caching & culling. */
(function () {
  "use strict";

  // ==================== 1. CHARACTER DIVERSITY & CONTINUITY REGISTRY ====================
  const SILHOUETTES = ["tall_lean", "broad_exec", "compact_energetic", "relaxed_soft", "athletic"];
  const AGE_GROUPS = ["young_adult", "mid_career", "senior_exec", "elder"];
  const FACE_SHAPES = ["oval", "angular", "round", "square"];
  const SKIN_TONES = ["#F7DFCE", "#ECC7AA", "#DFB38D", "#C8936C", "#A6734E", "#855638", "#633D26"];
  const HAIR_STYLES = [
    "cropped_side", "executive_sweep", "bob_cut", "long_waves",
    "high_bun", "messy_tech", "ponytail", "receding_silver",
  ];
  const HAIR_COLORS = ["#18181B", "#27272A", "#451A03", "#713F12", "#3F2A22", "#52525B", "#CBD5E1"];
  const OUTFIT_STYLES = [
    "tailored_blazer", "hoodie_layers", "trench_coat", "cardigan_knit",
    "apron_craft", "turtleneck_minimal", "lab_coat", "button_down",
  ];
  const OUTFIT_PALETTES = [
    { primary: 0x312E81, secondary: 0x6366F1, accent: 0xFF6B5B }, // Deep Indigo + Coral
    { primary: 0x1E3A8A, secondary: 0x38BDF8, accent: 0xF59E0B }, // Cobalt + Electric Sky
    { primary: 0x581C87, secondary: 0xA855F7, accent: 0xFDE047 }, // Vivid Violet
    { primary: 0x881337, secondary: 0xFB7185, accent: 0xFDE68A }, // Burgundy Rose
    { primary: 0x065F46, secondary: 0x34D399, accent: 0xFBBF24 }, // Emerald
    { primary: 0x1E293B, secondary: 0x64748B, accent: 0x38BDF8 }, // Charcoal Slate
    { primary: 0x7C2D12, secondary: 0xFB923C, accent: 0xFEF3C7 }, // Terracotta Ochre
    { primary: 0x115E59, secondary: 0x2DD4BF, accent: 0xFF6B5B }, // Deep Teal
  ];
  const ACCESSORIES = [
    "glasses_round", "glasses_rect", "briefcase", "lanyard_badge",
    "watch_gold", "headset", "scarf_knit", "satchel", "folder_folio",
  ];
  const PERSONALITIES = [
    "confident", "reserved", "ambitious", "anxious", "authoritative",
    "friendly", "mysterious", "exhausted", "defensive", "expressive",
  ];
  const FRAMINGS = [
    "closeup_tense", "two_shot_wide", "over_shoulder", "low_angle_power", "high_angle_pressure",
  ];

  const HISTORY_KEY = "wi_char_history";
  const sessionLock = Object.create(null);

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    const str = String(s || "");
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function loadCharHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(raw) ? raw.slice(-12) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCharHistory(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify((list || []).slice(-12)));
    } catch (e) { /* private mode */ }
  }

  function recordCastHistory(caseId, cast) {
    if (!caseId || !cast || !cast.protagonist) return;
    const list = loadCharHistory().filter((x) => x && x.caseId !== caseId);
    const p = cast.protagonist;
    const c = cast.companion || {};
    list.push({
      caseId,
      outfit: p.outfit.style,
      hair: p.hair.style,
      silhouette: p.silhouette,
      primaryColor: p.outfit.primary,
      personality: p.personality,
      accessory: (p.accessories || [])[0] || "",
      compOutfit: c.outfit ? c.outfit.style : "",
      compHair: c.hair ? c.hair.style : "",
      compSilhouette: c.silhouette || "",
      compPrimaryColor: c.outfit ? c.outfit.primary : 0,
    });
    saveCharHistory(list);
  }

  function pickNonRepeating(seedInt, opts) {
    opts = opts || {};
    const history = loadCharHistory();
    const recent = history.slice(-5);
    const outPool = opts.outfits || OUTFIT_STYLES;
    const hairPool = opts.hairs || HAIR_STYLES;
    const silPool = opts.silhouettes || SILHOUETTES;
    const palPool = opts.palettes || OUTFIT_PALETTES;
    const persPool = opts.personalities || PERSONALITIES;
    const excl = opts.exclude || {};

    let best = null;
    let bestScore = -1e9;
    for (let attempt = 0; attempt < 24; attempt++) {
      const h = hashStr(`${seedInt}|${attempt}`);
      const outfit = outPool[h % outPool.length];
      const hair = hairPool[(h >>> 4) % hairPool.length];
      const silhouette = silPool[(h >>> 8) % silPool.length];
      const pal = palPool[(h >>> 12) % palPool.length];
      const personality = persPool[(h >>> 16) % persPool.length];
      let penalty = 0;
      if (excl.outfit && excl.outfit === outfit) penalty += 140;
      if (excl.hair && excl.hair === hair) penalty += 90;
      if (excl.silhouette && excl.silhouette === silhouette) penalty += 70;
      if (excl.primaryColor && excl.primaryColor === pal.primary) penalty += 80;
      recent.forEach((rec, idx) => {
        const recWeight = (idx + 1) * 2;
        if (rec.outfit === outfit && rec.hair === hair) penalty += 100 * recWeight;
        if (rec.compOutfit === outfit && rec.compHair === hair) penalty += 95 * recWeight;
        if (rec.outfit === outfit && rec.primaryColor === pal.primary && rec.silhouette === silhouette) penalty += 90 * recWeight;
        if (rec.outfit === outfit || rec.compOutfit === outfit) penalty += 22 * recWeight;
        if (rec.hair === hair || rec.compHair === hair) penalty += 15 * recWeight;
        if (rec.silhouette === silhouette || rec.compSilhouette === silhouette) penalty += 10 * recWeight;
      });
      const score = -penalty - attempt * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = { outfit, hair, silhouette, pal, personality };
      }
      if (penalty === 0) break;
    }
    return best;
  }

  function normLangCode(lang) {
    const s = String(lang || "").toLowerCase();
    if (s.startsWith("zh")) return "zh";
    if (s.startsWith("vi")) return "vi";
    return "en";
  }

  function makeSpec(partial, lang) {
    const pal = partial.pal || OUTFIT_PALETTES[0];
    const L = normLangCode(lang);
    const names = partial.names || null;
    const resolvedName = (names && (names[L] || names.en)) || partial.name || "Protagonist";
    return {
      id: partial.id || "protagonist",
      name: resolvedName,
      names: names || { en: resolvedName, zh: resolvedName, vi: resolvedName },
      role: partial.role || "professional",
      ageGroup: partial.ageGroup || "mid_career",
      silhouette: partial.silhouette || "tall_lean",
      personality: partial.personality || "confident",
      face: Object.assign({
        shape: "oval",
        skinTone: SKIN_TONES[1],
        brows: "flat",
        mouth: "neutral",
        beard: "none",
      }, partial.face || {}),
      hair: Object.assign({
        style: "cropped_side",
        color: "#18181B",
      }, partial.hair || {}),
      outfit: Object.assign({
        style: "tailored_blazer",
        primary: pal.primary,
        secondary: pal.secondary,
        accent: pal.accent,
      }, partial.outfit || {}),
      accessories: Array.isArray(partial.accessories) ? partial.accessories.slice(0, 3) : [],
      framingBias: partial.framingBias || "two_shot_wide",
    };
  }

  const BUILTIN_CASTS = {
    jaycent_elyssa: {
      protagonist: {
        id: "jaycent_huang", name: "Jaycent", names: { en: "Jaycent", zh: "杰森", vi: "Jaycent" },
        role: "entrepreneur", ageGroup: "senior_exec",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#DFB38D", brows: "furrowed", mouth: "tense_line", beard: "none" },
        hair: { style: "receding_silver", color: "#94A3B8" },
        outfit: { style: "turtleneck_minimal", primary: 0x1E293B, secondary: 0x3B82F6, accent: 0x10B981 },
        accessories: ["glasses_rect", "watch_gold"],
        framingBias: "low_angle_power",
      },
      companion: {
        id: "elyssa_huang", name: "Elyssa", names: { en: "Elyssa", zh: "埃莉萨", vi: "Elyssa" },
        role: "investor", ageGroup: "mid_career",
        silhouette: "tall_lean", personality: "ambitious",
        face: { shape: "angular", skinTone: "#ECC7AA", brows: "arched", mouth: "confident_smile", beard: "none" },
        hair: { style: "bob_cut", color: "#18181B" },
        outfit: { style: "tailored_blazer", primary: 0x881337, secondary: 0xFB7185, accent: 0xFDE68A },
        accessories: ["folder_folio", "watch_gold"],
        framingBias: "closeup_tense",
      },
    },
    sam_board_coup: {
      protagonist: {
        id: "sam_founder", name: "Samual", names: { en: "Samual", zh: "萨缪尔", vi: "Samual" },
        role: "entrepreneur", ageGroup: "mid_career",
        silhouette: "tall_lean", personality: "ambitious",
        face: { shape: "oval", skinTone: "#F7DFCE", brows: "expressive", mouth: "tense_line", beard: "stubble" },
        hair: { style: "messy_tech", color: "#3F2A22" },
        outfit: { style: "hoodie_layers", primary: 0x312E81, secondary: 0x6366F1, accent: 0x38BDF8 },
        accessories: ["lanyard_badge", "satchel"],
        framingBias: "closeup_tense",
      },
      companion: {
        id: "board_chair", name: "Board Chair", names: { en: "Board Chair", zh: "董事会主席", vi: "Chủ tịch HĐQT" },
        role: "regulator", ageGroup: "elder",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#DFB38D", brows: "furrowed", mouth: "neutral", beard: "gray_goatee" },
        hair: { style: "receding_silver", color: "#CBD5E1" },
        outfit: { style: "trench_coat", primary: 0x1E293B, secondary: 0x475569, accent: 0xFF6B5B },
        accessories: ["glasses_round", "briefcase"],
        framingBias: "high_angle_pressure",
      },
    },
    elan_split_bet: {
      protagonist: {
        id: "elan_marsk", name: "Elan", names: { en: "Elan", zh: "埃兰", vi: "Elan" },
        role: "entrepreneur", ageGroup: "mid_career",
        silhouette: "athletic", personality: "exhausted",
        face: { shape: "angular", skinTone: "#F7DFCE", brows: "furrowed", mouth: "tense_line", beard: "stubble" },
        hair: { style: "cropped_side", color: "#27272A" },
        outfit: { style: "turtleneck_minimal", primary: 0x0F172A, secondary: 0x38BDF8, accent: 0xF59E0B },
        accessories: ["watch_gold"],
        framingBias: "over_shoulder",
      },
      companion: {
        id: "dana_cfo", name: "CFO Dana", names: { en: "CFO Dana", zh: "CFO 达娜", vi: "CFO Dana" },
        role: "manager", ageGroup: "mid_career",
        silhouette: "compact_energetic", personality: "anxious",
        face: { shape: "round", skinTone: "#C8936C", brows: "furrowed", mouth: "worried_arc", beard: "none" },
        hair: { style: "high_bun", color: "#18181B" },
        outfit: { style: "button_down", primary: 0x1E3A8A, secondary: 0x93C5FD, accent: 0xFF6B5B },
        accessories: ["glasses_rect", "folder_folio", "lanyard_badge"],
        framingBias: "two_shot_wide",
      },
    },
    aging_parents: {
      protagonist: {
        id: "caregiver", name: "You", names: { en: "You", zh: "你", vi: "Bạn" },
        role: "family", ageGroup: "mid_career",
        silhouette: "relaxed_soft", personality: "anxious",
        face: { shape: "oval", skinTone: "#ECC7AA", brows: "expressive", mouth: "worried_arc", beard: "none" },
        hair: { style: "ponytail", color: "#27272A" },
        outfit: { style: "cardigan_knit", primary: 0x115E59, secondary: 0x2DD4BF, accent: 0xFBBF24 },
        accessories: ["scarf_knit", "satchel"],
        framingBias: "two_shot_wide",
      },
      companion: {
        id: "elder_parent", name: "Parent", names: { en: "Parent", zh: "父母", vi: "Cha mẹ" },
        role: "parent", ageGroup: "elder",
        silhouette: "relaxed_soft", personality: "reserved",
        face: { shape: "round", skinTone: "#DFB38D", brows: "flat", mouth: "neutral", beard: "none" },
        hair: { style: "receding_silver", color: "#CBD5E1" },
        outfit: { style: "cardigan_knit", primary: 0x7C2D12, secondary: 0xFB923C, accent: 0xFEF3C7 },
        accessories: ["glasses_round", "scarf_knit"],
        framingBias: "two_shot_wide",
      },
    },
    brick_cafe: {
      protagonist: {
        id: "cafe_owner", name: "Founder", names: { en: "Founder", zh: "店主", vi: "Chủ quán" },
        role: "freelancer", ageGroup: "young_adult",
        silhouette: "compact_energetic", personality: "friendly",
        face: { shape: "round", skinTone: "#C8936C", brows: "expressive", mouth: "confident_smile", beard: "none" },
        hair: { style: "high_bun", color: "#27272A" },
        outfit: { style: "apron_craft", primary: 0x7C2D12, secondary: 0xF59E0B, accent: 0xECFDF5 },
        accessories: ["watch_gold"],
        framingBias: "two_shot_wide",
      },
      companion: {
        id: "landlord_partner", name: "Partner", names: { en: "Partner", zh: "合伙人", vi: "Đối tác" },
        role: "partner", ageGroup: "mid_career",
        silhouette: "tall_lean", personality: "defensive",
        face: { shape: "angular", skinTone: "#ECC7AA", brows: "furrowed", mouth: "tense_line", beard: "trimmed" },
        hair: { style: "executive_sweep", color: "#451A03" },
        outfit: { style: "button_down", primary: 0x1E293B, secondary: 0x64748B, accent: 0xFF6B5B },
        accessories: ["folder_folio"],
        framingBias: "over_shoulder",
      },
    },
    phd_work: {
      protagonist: {
        id: "researcher", name: "Researcher", names: { en: "Researcher", zh: "研究员", vi: "Nghiên cứu sinh" },
        role: "student", ageGroup: "young_adult",
        silhouette: "tall_lean", personality: "reserved",
        face: { shape: "oval", skinTone: "#DFB38D", brows: "flat", mouth: "neutral", beard: "none" },
        hair: { style: "messy_tech", color: "#18181B" },
        outfit: { style: "lab_coat", primary: 0xE2E8F0, secondary: 0x3B82F6, accent: 0x10B981 },
        accessories: ["glasses_round", "lanyard_badge", "satchel"],
        framingBias: "over_shoulder",
      },
      companion: {
        id: "pi_advisor", name: "Advisor", names: { en: "Advisor", zh: "导师", vi: "Cố vấn" },
        role: "manager", ageGroup: "senior_exec",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#A6734E", brows: "arched", mouth: "neutral", beard: "trimmed" },
        hair: { style: "receding_silver", color: "#94A3B8" },
        outfit: { style: "tailored_blazer", primary: 0x312E81, secondary: 0x6366F1, accent: 0xF59E0B },
        accessories: ["glasses_rect", "folder_folio"],
        framingBias: "high_angle_pressure",
      },
    },
    toxic_boss: {
      protagonist: {
        id: "employee_lead", name: "Lead", names: { en: "Lead", zh: "负责人", vi: "Trưởng nhóm" },
        role: "employee", ageGroup: "mid_career",
        silhouette: "compact_energetic", personality: "defensive",
        face: { shape: "oval", skinTone: "#ECC7AA", brows: "furrowed", mouth: "tense_line", beard: "none" },
        hair: { style: "bob_cut", color: "#3F2A22" },
        outfit: { style: "button_down", primary: 0x1E3A8A, secondary: 0x60A5FA, accent: 0xFBBF24 },
        accessories: ["lanyard_badge", "headset"],
        framingBias: "high_angle_pressure",
      },
      companion: {
        id: "micromanager", name: "Director", names: { en: "Director", zh: "总监", vi: "Giám đốc" },
        role: "manager", ageGroup: "senior_exec",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#F7DFCE", brows: "furrowed", mouth: "tense_line", beard: "trimmed" },
        hair: { style: "executive_sweep", color: "#27272A" },
        outfit: { style: "tailored_blazer", primary: 0x1E293B, secondary: 0x64748B, accent: 0xFF6B5B },
        accessories: ["glasses_rect", "watch_gold"],
        framingBias: "low_angle_power",
      },
    },
  };

  function scenarioTextBlob(kase, ev, choice) {
    return [
      kase && kase.id,
      kase && kase.cat,
      kase && kase.category,
      kase && kase.title,
      kase && kase.blurb,
      kase && kase.question,
      ev && ev.title,
      ev && ev.narrative,
      choice && choice.label,
    ].filter(Boolean).join(" ").toLowerCase();
  }

  function roleFromScenario(kase, ev, choice) {
    const blob = scenarioTextBlob(kase, ev, choice);
    if (/phd|master|degree|exam|major|campus|research|thesis|graduate|论文|读研|考公|考研|留学|学位|导师|nghiên cứu|thạc sĩ|tiến sĩ|du học|đại học/.test(blob)) return "student";
    if (/founder|startup|equity|cofounder|co-founder|vc|bootstrap|venture|创业|合伙人|联合创始人|融资|股权|khởi nghiệp|đồng sáng lập|gọi vốn/.test(blob)) return "entrepreneur";
    if (/parent|father|mother|dad|mom|inlaw|child|marriage|family|elder|care|父母|父亲|母亲|爸爸|妈妈|爸妈|婚姻|家庭|养老|照顾|老家|家人|cha|mẹ|bố|má|gia đình|hôn nhân|chăm sóc/.test(blob)) return "family";
    if (/love|ex_return|ldr|relationship|fiance|fiancée|wedding|girlfriend|boyfriend|wife|husband|恋爱|异地|前任|未婚妻|未婚夫|女友|男友|伴侣|结婚|tình yêu|người yêu|hôn thê|hôn phu|yêu xa/.test(blob)) return "partner";
    if (/algorithm|engineer|developer|software|coding|tech|ai|model|data|算法|工程师|程序员|代码|研发|架构|技术|大模型|人工智能|kỹ sư|thuật toán|lập trình|công nghệ/.test(blob)) return "engineer";
    if (/boss|manager|promotion|offer|career|director|职场|老板|晋升|高管|总监|跳槽|升职|sếp|quản lý|thăng chức|công việc|sự nghiệp/.test(blob)) return "manager";
    if (/cafe|freelance|nomad|studio|coffee|咖啡|自由职业|独立开发|远程|tự do|cà phê/.test(blob)) return "freelancer";
    if (/invest|debt|buy_rent|mortgage|loan|stock|fund|买房|债务|投资|贷款|股票|基金|理财|đầu tư|nợ|mua nhà|vay/.test(blob)) return "investor";
    return "professional";
  }

  function companionRoleAndNames(blob, role1) {
    if (/父亲|爸爸|father|dad|\bcha\b|\bbố\b/.test(blob)) return { role: "parent", age: "elder", names: { en: "Father", zh: "父亲", vi: "Cha" } };
    if (/母亲|妈妈|mother|mom|\bmẹ\b|\bmá\b/.test(blob)) return { role: "parent", age: "elder", names: { en: "Mother", zh: "母亲", vi: "Mẹ" } };
    if (/父母|爸妈|parents|cha mẹ|bố mẹ/.test(blob)) return { role: "parent", age: "elder", names: { en: "Parents", zh: "父母", vi: "Cha mẹ" } };
    if (/未婚妻|fiancée|fiance|hôn thê/.test(blob)) return { role: "partner", age: "young_adult", names: { en: "Fiancée", zh: "未婚妻", vi: "Hôn thê" } };
    if (/未婚夫|hôn phu/.test(blob)) return { role: "partner", age: "young_adult", names: { en: "Fiancé", zh: "未婚夫", vi: "Hôn phu" } };
    if (/妻子|太太|wife|\bvợ\b/.test(blob)) return { role: "partner", age: "mid_career", names: { en: "Spouse", zh: "妻子", vi: "Vợ" } };
    if (/丈夫|老公|husband|chồng/.test(blob)) return { role: "partner", age: "mid_career", names: { en: "Spouse", zh: "丈夫", vi: "Chồng" } };
    if (/伴侣|partner|girlfriend|boyfriend|女友|男友|người yêu|bạn đời/.test(blob)) return { role: "partner", age: "mid_career", names: { en: "Partner", zh: "伴侣", vi: "Bạn đời" } };
    if (/合伙人|联合创始人|cofounder|co-founder|đồng sáng lập/.test(blob)) return { role: "entrepreneur", age: "mid_career", names: { en: "Co-founder", zh: "合伙人", vi: "Đồng sáng lập" } };
    if (/导师|教授|advisor|mentor|professor|giảng viên|cố vấn/.test(blob)) return { role: "manager", age: "senior_exec", names: { en: "Advisor", zh: "导师", vi: "Cố vấn" } };
    if (/投资人|风投|investor|nhà đầu tư/.test(blob)) return { role: "investor", age: "senior_exec", names: { en: "Investor", zh: "投资人", vi: "Nhà đầu tư" } };
    if (/老板|领导|总监|经理|boss|director|manager|sếp|giám đốc/.test(blob)) return { role: "manager", age: "senior_exec", names: { en: "Manager", zh: "上司", vi: "Quản lý" } };
    if (/家人|家庭|family|gia đình/.test(blob)) return { role: "parent", age: "elder", names: { en: "Family", zh: "家人", vi: "Gia đình" } };
    if (role1 === "student") return { role: "manager", age: "senior_exec", names: { en: "Advisor", zh: "导师", vi: "Cố vấn" } };
    if (role1 === "entrepreneur") return { role: "entrepreneur", age: "mid_career", names: { en: "Co-founder", zh: "合伙人", vi: "Đồng sáng lập" } };
    if (role1 === "family") return { role: "parent", age: "elder", names: { en: "Family", zh: "家人", vi: "Gia đình" } };
    if (role1 === "partner") return { role: "partner", age: "mid_career", names: { en: "Partner", zh: "伴侣", vi: "Bạn đời" } };
    if (role1 === "investor") return { role: "investor", age: "senior_exec", names: { en: "Investor", zh: "投资人", vi: "Nhà đầu tư" } };
    if (role1 === "engineer" || role1 === "manager") return { role: "manager", age: "senior_exec", names: { en: "Lead", zh: "主管", vi: "Trưởng nhóm" } };
    return { role: "partner", age: "mid_career", names: { en: "Counterpart", zh: "同行者", vi: "Đối tác" } };
  }

  function outfitPoolForRole(role) {
    if (role === "student") return ["hoodie_layers", "lab_coat", "cardigan_knit", "button_down"];
    if (role === "engineer") return ["hoodie_layers", "turtleneck_minimal", "button_down", "cardigan_knit"];
    if (role === "entrepreneur") return ["turtleneck_minimal", "hoodie_layers", "tailored_blazer", "button_down"];
    if (role === "family" || role === "partner") return ["cardigan_knit", "trench_coat", "button_down", "hoodie_layers"];
    if (role === "freelancer") return ["apron_craft", "hoodie_layers", "cardigan_knit", "trench_coat"];
    if (role === "investor" || role === "manager") return ["tailored_blazer", "trench_coat", "button_down", "turtleneck_minimal"];
    return OUTFIT_STYLES;
  }

  function buildDynamicPair(kase, ev, choice, lang) {
    const blob = scenarioTextBlob(kase, ev, choice);
    const seedKey = `${(kase && kase.id) || "case"}|${(kase && kase.cat) || ""}|${(kase && (kase.title || kase.question)) || ""}`;
    const h1 = hashStr(seedKey + "|p");
    const h2 = hashStr(seedKey + "|c");
    const role1 = roleFromScenario(kase, ev, choice);
    const pick1 = pickNonRepeating(h1, { outfits: outfitPoolForRole(role1) });
    const age1 = role1 === "student" ? "young_adult" : (role1 === "engineer" ? ["young_adult", "mid_career"][h1 % 2] : AGE_GROUPS[h1 % 3]);
    const face1 = {
      shape: FACE_SHAPES[h1 % FACE_SHAPES.length],
      skinTone: SKIN_TONES[(h1 >>> 3) % SKIN_TONES.length],
      brows: ["arched", "flat", "furrowed", "expressive"][(h1 >>> 6) % 4],
      mouth: ["neutral", "confident_smile", "tense_line", "worried_arc"][(h1 >>> 9) % 4],
      beard: (h1 % 5 === 0 && age1 !== "young_adult") ? "trimmed" : (h1 % 7 === 0 ? "stubble" : "none"),
    };
    const acc1 = [ACCESSORIES[h1 % ACCESSORIES.length]];
    if ((h1 >>> 5) % 2 === 0) acc1.push(ACCESSORIES[(h1 + 3) % ACCESSORIES.length]);

    const prot = makeSpec({
      id: `${(kase && kase.id) || "case"}_protagonist`,
      names: { en: "You", zh: "你", vi: "Bạn" },
      role: role1,
      ageGroup: age1,
      silhouette: pick1.silhouette,
      personality: pick1.personality,
      face: face1,
      hair: {
        style: age1 === "elder" ? "receding_silver" : pick1.hair,
        color: age1 === "elder" ? "#CBD5E1" : HAIR_COLORS[(h1 >>> 7) % (HAIR_COLORS.length - 1)],
      },
      outfit: {
        style: pick1.outfit,
        primary: pick1.pal.primary,
        secondary: pick1.pal.secondary,
        accent: pick1.pal.accent,
      },
      accessories: [...new Set(acc1)],
      framingBias: FRAMINGS[h1 % FRAMINGS.length],
    }, lang);

    const compMeta = companionRoleAndNames(blob, role1);
    const pick2 = pickNonRepeating(h2, {
      outfits: outfitPoolForRole(compMeta.role),
      hairs: compMeta.age === "elder" ? ["receding_silver"] : HAIR_STYLES.filter((x) => x !== prot.hair.style),
      silhouettes: SILHOUETTES.filter((x) => x !== prot.silhouette),
      exclude: {
        outfit: prot.outfit.style,
        hair: prot.hair.style,
        silhouette: prot.silhouette,
        primaryColor: prot.outfit.primary,
      },
    });
    const age2 = compMeta.age || AGE_GROUPS[(h2 + 1) % AGE_GROUPS.length];
    const comp = makeSpec({
      id: `${(kase && kase.id) || "case"}_counterparty`,
      names: compMeta.names,
      role: compMeta.role,
      ageGroup: age2,
      silhouette: pick2.silhouette,
      personality: pick2.personality === prot.personality ? PERSONALITIES.filter((x) => x !== prot.personality)[(h2 >>> 11) % (PERSONALITIES.length - 1)] : pick2.personality,
      face: {
        shape: FACE_SHAPES[(h2 + 1) % FACE_SHAPES.length],
        skinTone: SKIN_TONES[(h2 >>> 3) % SKIN_TONES.length],
        brows: ["arched", "flat", "furrowed", "expressive"][(h2 >>> 6) % 4],
        mouth: ["neutral", "confident_smile", "tense_line", "worried_arc"][(h2 >>> 9) % 4],
        beard: age2 === "elder" && compMeta.names.en !== "Mother" ? "gray_goatee" : "none",
      },
      hair: {
        style: age2 === "elder" ? "receding_silver" : pick2.hair,
        color: age2 === "elder" ? "#CBD5E1" : HAIR_COLORS[(h2 >>> 5) % (HAIR_COLORS.length - 1)],
      },
      outfit: {
        style: pick2.outfit,
        primary: pick2.pal.primary,
        secondary: pick2.pal.secondary,
        accent: pick2.pal.accent,
      },
      accessories: [ACCESSORIES[(h2 + 2) % ACCESSORIES.length]],
      framingBias: FRAMINGS[(h2 + 2) % FRAMINGS.length],
    }, lang);
    return { protagonist: prot, companion: comp };
  }

  function localizeCast(cast, kase, lang) {
    if (!cast) return cast;
    const L = normLangCode(lang || (kase && kase.lang));
    const cid = kase && kase.id;
    const bi = cid && BUILTIN_CASTS[cid];
    const locOne = (spec, fallbackSpec) => {
      if (!spec) return spec;
      const names = (fallbackSpec && fallbackSpec.names) || spec.names || null;
      let nextName = (names && (names[L] || names.en)) || spec.name;
      if (!names) {
        if (spec.name === "You") nextName = { en: "You", zh: "你", vi: "Bạn" }[L];
        else if (spec.name === "Counterpart") nextName = companionRoleAndNames(scenarioTextBlob(kase), roleFromScenario(kase)).names[L];
      }
      return Object.assign({}, spec, { name: nextName, names: names || spec.names });
    };
    return {
      protagonist: locOne(cast.protagonist, bi && bi.protagonist),
      companion: locOne(cast.companion, bi && bi.companion),
    };
  }

  function castForScenario(kase, runOrEv, choiceOrLang, maybeLang) {
    let run = null, ev = null, choice = null, lang = "";
    if (typeof choiceOrLang === "string") lang = choiceOrLang;
    else choice = choiceOrLang;
    if (typeof maybeLang === "string") lang = maybeLang;
    if (runOrEv && (runOrEv.caseId !== undefined || runOrEv.history !== undefined || runOrEv.cast !== undefined)) {
      run = runOrEv;
    } else if (runOrEv && runOrEv.narrative !== undefined) {
      ev = runOrEv;
    }
    const htmlLang = typeof document !== "undefined" && document.documentElement ? document.documentElement.lang : "en";
    const L = normLangCode(lang || (kase && kase.lang) || htmlLang);

    if (run && run.cast && run.cast.protagonist && run.cast.companion) {
      const loc = localizeCast(run.cast, kase, L);
      sessionLock[`${run.caseId || (kase && kase.id)}|${L}`] = loc;
      return loc;
    }
    const cid = (kase && kase.id) || (run && run.caseId) || "default";
    const lockKey = `${cid}|${L}`;
    if (sessionLock[lockKey]) return sessionLock[lockKey];

    let cast = null;
    if (kase && kase.characters && kase.characters.protagonist) {
      cast = {
        protagonist: makeSpec(kase.characters.protagonist, L),
        companion: makeSpec(kase.characters.companion || buildDynamicPair(kase, ev, choice, L).companion, L),
      };
    } else if (BUILTIN_CASTS[cid]) {
      cast = {
        protagonist: makeSpec(BUILTIN_CASTS[cid].protagonist, L),
        companion: makeSpec(BUILTIN_CASTS[cid].companion, L),
      };
    } else {
      cast = buildDynamicPair(kase || { id: cid }, ev, choice, L);
    }
    sessionLock[lockKey] = cast;
    recordCastHistory(cid, cast);
    return cast;
  }

  window.WhatIfCharRegistry = {
    SILHOUETTES, AGE_GROUPS, FACE_SHAPES, SKIN_TONES, HAIR_STYLES,
    OUTFIT_STYLES, ACCESSORIES, PERSONALITIES, FRAMINGS,
    sessionLock, castForScenario, localizeCast, recordCastHistory, makeSpec,
  };

  // ==================== 2. 18 CANONICAL 3D SCENARIO STAGES & ALIASES ====================
  const MOOD_PRESETS = {
    dawn:      { top: 0x312E81, mid: 0xF59E0B, bot: 0xFEF3C7, fog: 0xFDE6C9, hemiSky: 0xFFF4E6, hemiGnd: 0x6366F1, sun: 0xF59E0B, sunInt: 1.50, amb: 0.74, sunPos: [18, 16, -24] },
    day:       { top: 0x1E3A8A, mid: 0x60A5FA, bot: 0xEFF6FF, fog: 0xDBEAFE, hemiSky: 0xFFFFFF, hemiGnd: 0x64748B, sun: 0xFFFBEB, sunInt: 1.48, amb: 0.78, sunPos: [16, 26, -18] },
    dusk:      { top: 0x1E1B4B, mid: 0x7C3AED, bot: 0xFF6B5B, fog: 0xDDD6FE, hemiSky: 0xFDE68A, hemiGnd: 0x312E81, sun: 0xFF6B5B, sunInt: 1.42, amb: 0.66, sunPos: [-18, 12, -22] },
    night:     { top: 0x09071A, mid: 0x1E1B4B, bot: 0x312E81, fog: 0x151236, hemiSky: 0x93C5FD, hemiGnd: 0x0D0B21, sun: 0x38BDF8, sunInt: 1.05, amb: 0.56, sunPos: [-14, 18, -20] },
    cinematic: { top: 0x0D0B21, mid: 0x1D1846, bot: 0x3B1F4E, fog: 0x151236, hemiSky: 0xC4B5FD, hemiGnd: 0x0D0B21, sun: 0xFF6B5B, sunInt: 1.38, amb: 0.64, sunPos: [16, 15, 10] },
    storm:     { top: 0x1E1B4B, mid: 0x475569, bot: 0x94A3B8, fog: 0x64748B, hemiSky: 0xE2E8F0, hemiGnd: 0x1E1B4B, sun: 0xCBD5E1, sunInt: 0.96, amb: 0.60, sunPos: [10, 20, -16] },
    overcast:  { top: 0x1E293B, mid: 0x64748B, bot: 0xCBD5E1, fog: 0x94A3B8, hemiSky: 0xE2E8F0, hemiGnd: 0x334155, sun: 0xE2E8F0, sunInt: 1.02, amb: 0.65, sunPos: [12, 22, -16] },
    love:      { top: 0x2E1065, mid: 0xBE185D, bot: 0xFFE4E6, fog: 0xFCE7F3, hemiSky: 0xFFF1F2, hemiGnd: 0x4C1D95, sun: 0xFF6B5B, sunInt: 1.38, amb: 0.72, sunPos: [-12, 14, -18] },
  };

  // 18 unobstructed architectural diorama islands spaced 18u along X, Z in [-1.3, +0.7]
  const ZONE_POS = {
    night_apartment:   [-144, 0.2,  0.5],
    startup_apartment: [-126, 0.3, -0.4],
    home_desk:         [-108, 0.0, -0.5],
    studio:            [ -90, 0.2,  0.4],
    cafe_table:        [ -72, 0.3,  0.7],
    hearth:            [ -54, 0.4, -0.3],
    archive:           [ -36, 0.5,  0.5],
    ledger:            [ -18, 0.5, -0.6],
    transit_bridge:    [   0, 0.6, -1.1],
    harbor:            [  18, 0.7,  0.5],
    office_tower:      [  36, 0.9,  0.4],
    boardroom:         [  54, 1.1, -0.5],
    penthouse:         [  72, 1.3,  0.5],
    senate:            [  90, 1.4, -0.4],
    campus_quad:       [ 108, 1.5, -0.8],
    lab:               [ 126, 1.7,  0.4],
    airport_gate:      [ 144, 1.9,  0.6],
    horizon_overlook:  [ 162, 2.2, -1.2],
  };

  const ZONE_ALIAS = {
    apartment: "night_apartment", home: "night_apartment", homecall: "night_apartment", roommate_solo: "night_apartment",
    search: "studio", night: "studio",
    office: "office_tower", letter: "office_tower", interview: "office_tower",
    team: "boardroom", pitch: "boardroom",
    cafe: "cafe_table", message: "cafe_table",
    family_dining: "hearth",
    campus: "campus_quad", study: "campus_quad", graduation: "campus_quad",
    idea: "lab", launch: "lab", customers: "lab",
    money: "ledger", calendar: "ledger",
    mentor: "archive",
    terminal: "airport_gate", fly: "airport_gate", consulate: "airport_gate", paperwork: "airport_gate",
    viaduct: "transit_bridge", crossroads: "transit_bridge", corridor: "transit_bridge", storm: "transit_bridge", newcity: "transit_bridge",
    horizon: "horizon_overlook", celebrate: "horizon_overlook",
  };

  function resolveZone(rawZone, kase, ev) {
    const tryKey = (v) => {
      if (!v || typeof v !== "string") return "";
      const k = v.trim().toLowerCase();
      if (ZONE_POS[k]) return k;
      if (ZONE_ALIAS[k]) return ZONE_ALIAS[k];
      return "";
    };
    const direct = tryKey(rawZone);
    if (direct) return direct;
    const evAnim = ev && Array.isArray(ev.anim) && tryKey(ev.anim[0]);
    if (evAnim) return evAnim;
    const kAnim = kase && Array.isArray(kase.anim) && tryKey(kase.anim[0]);
    if (kAnim) return kAnim;

    const blob = `${rawZone || ""} ${(ev && ev.narrative) || ""}`.toLowerCase();
    if (/penthouse|skyline|sovereign/.test(blob)) return "penthouse";
    if (/boardroom|conference|board|committee|term sheet/.test(blob)) return "boardroom";
    if (/senate|subpoena|hearing|court|compliance/.test(blob)) return "senate";
    if (/dining|cafe|restaurant|espresso|bistro/.test(blob)) return "cafe_table";
    if (/family|hearth|mother|father|parents|kitchen|dinner/.test(blob)) return "hearth";
    if (/hangar|rocket|factory|server|lab|telemetry/.test(blob)) return "lab";
    if (/airport|flight|terminal|boarding|suitcase|visa/.test(blob)) return "airport_gate";
    if (/campus|university|thesis|graduation|dorm/.test(blob)) return "campus_quad";
    if (/ledger|runway|bank|loan|debt|cash/.test(blob)) return "ledger";
    if (/archive|library|exam|study/.test(blob)) return "archive";
    if (/harbor|pier|ferry|waterfront/.test(blob)) return "harbor";
    if (/startup|improvised|garage|boxes/.test(blob)) return "startup_apartment";
    if (/apartment|bedroom|home/.test(blob)) return "night_apartment";
    if (/office|tower|cubicle|boss/.test(blob)) return "office_tower";
    if (/desk|studio|laptop/.test(blob)) return "home_desk";
    return "transit_bridge";
  }

  function resolveMood(rawMood, kase, ev) {
    const tryMood = (v) => {
      if (!v || typeof v !== "string") return "";
      const k = v.trim().toLowerCase();
      return MOOD_PRESETS[k] ? k : "";
    };
    const m = tryMood(rawMood) || (ev && ev.anim && ev.anim[1] && tryMood(ev.anim[1].time)) || (kase && kase.anim && kase.anim[1] && tryMood(kase.anim[1].time));
    if (m) return m;
    const blob = String(rawMood || "").toLowerCase();
    if (/storm|tense|crisis|electric|urgent|claustrophobic/.test(blob)) return "storm";
    if (/night|midnight|3 a\.m\.|11 p\.m\.|sleepless/.test(blob)) return "night";
    if (/love|intimate|warm|chemistry/.test(blob)) return "love";
    if (/dusk|grieving|hollow|sober/.test(blob)) return "dusk";
    if (/dawn|morning/.test(blob)) return "dawn";
    return "cinematic";
  }

  function resolveActorMode(rawActor, kase, ev) {
    const valid = new Set(["solo", "duo_close", "duo_tension", "duo_split"]);
    if (rawActor && valid.has(rawActor)) return rawActor;
    if (ev && ev.actorMode && valid.has(ev.actorMode)) return ev.actorMode;
    return (kase && kase.duo) ? "duo_close" : "solo";
  }

  function resolveProp(rawProp, kase, ev) {
    const valid = new Set([
      "none", "heart_whole", "heart_cracked", "coin_stack",
      "suitcase", "diploma", "contract", "laptop", "compass",
    ]);
    if (rawProp && valid.has(rawProp)) return rawProp;
    if (ev && ev.prop && valid.has(ev.prop)) return ev.prop;
    if (ev && Array.isArray(ev.props) && ev.props[0] && valid.has(ev.props[0])) return ev.props[0];
    const blob = String(rawProp || "").toLowerCase();
    if (/term sheet|contract|memo|letter|document/.test(blob)) return "contract";
    if (/whiteboard|laptop|monitor|screen/.test(blob)) return "laptop";
    if (/coin|cash|40m|money|ledger/.test(blob)) return "coin_stack";
    if (/suitcase|luggage|flight/.test(blob)) return "suitcase";
    if (/ring|heart|marriage/.test(blob)) return "heart_whole";
    if (/diploma|thesis|degree/.test(blob)) return "diploma";
    return "none";
  }

  function normalizeSceneSpec(raw, kase, ev) {
    raw = raw || {};
    return {
      zone: resolveZone(raw.zone, kase, ev),
      action: raw.action || (ev && ev.action) || "look_horizon",
      mood: resolveMood(raw.mood, kase, ev),
      actorMode: resolveActorMode(raw.actorMode, kase, ev),
      prop: resolveProp(raw.prop, kase, ev),
    };
  }

  // ==================== 3. WEBGL RESOURCE POOL & HELPERS ====================
  function available() {
    if (!window.THREE) return false;
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function createPool() {
    const geos = new Map();
    const mats = new Map();
    const textures = [];
    return {
      geo(key, factory) {
        if (!geos.has(key)) geos.set(key, factory());
        return geos.get(key);
      },
      mat(color, opts) {
        const o = opts || {};
        const key = [
          color, o.roughness ?? 0.56, o.metalness ?? 0.08,
          o.emissive ?? 0, o.emissiveIntensity ?? 0,
          o.transparent ? 1 : 0, o.opacity ?? 1, o.side ?? 0,
        ].join("|");
        if (!mats.has(key)) {
          mats.set(key, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.56, metalness: 0.08 }, o)));
        }
        return mats.get(key);
      },
      trackTex(t) { textures.push(t); return t; },
      dispose() {
        for (const g of geos.values()) g.dispose();
        for (const m of mats.values()) m.dispose();
        for (const t of textures) t.dispose();
        geos.clear(); mats.clear(); textures.length = 0;
      },
    };
  }

  function hexToInt(hex) {
    if (typeof hex === "number") return hex;
    return parseInt(String(hex || "#ECC7AA").replace("#", ""), 16) || 0xECC7AA;
  }

  function createSkyDome(mood, pool) {
    const c = document.createElement("canvas");
    c.width = 16; c.height = 256;
    const ctx = c.getContext("2d");
    const tex = pool.trackTex(new THREE.CanvasTexture(c));
    const paint = (m) => {
      const hex = (n) => "#" + n.toString(16).padStart(6, "0");
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0.0, hex(m.top));
      g.addColorStop(0.52, hex(m.mid));
      g.addColorStop(1.0, hex(m.bot));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 256);
      tex.needsUpdate = true;
    };
    paint(mood);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false });
    const dome = new THREE.Mesh(pool.geo("sky_sphere", () => new THREE.SphereGeometry(125, 20, 14)), mat);
    dome.userData.paint = paint;
    dome.userData.ownMat = mat;
    return dome;
  }

  function createHorizonBackdrop(pool) {
    const g = new THREE.Group();
    const mMat1 = pool.mat(0x475569, { roughness: 0.9, transparent: true, opacity: 0.34 });
    const mMat2 = pool.mat(0x312E81, { roughness: 0.9, transparent: true, opacity: 0.28 });
    const coneGeo = pool.geo("bg_cone", () => new THREE.ConeGeometry(1, 1, 6));
    [
      [-60, -6, -46, 20, 22], [-18, -6, -50, 24, 26], [24, -6, -48, 22, 24],
      [68, -6, -46, 26, 28], [112, -6, -44, 22, 24], [150, -6, -40, 20, 22],
    ].forEach(([x, y, z, r, h], i) => {
      const cone = new THREE.Mesh(coneGeo, i % 2 ? mMat1 : mMat2);
      cone.scale.set(r, h, r);
      cone.position.set(x, y + h * 0.4, z); cone.rotation.y = i * 0.7; g.add(cone);
    });
    const cMat = pool.mat(0xE0E7FF, { roughness: 0.85, transparent: true, opacity: 0.55 });
    const sph = pool.geo("cloud_sph", () => new THREE.SphereGeometry(1.4, 8, 6));
    [[-45, 11, -24], [0, 13, -26], [48, 12, -22], [96, 11, -24], [140, 13, -20]].forEach(([x, y, z]) => {
      const cl = new THREE.Group(); cl.position.set(x, y, z);
      const p1 = new THREE.Mesh(sph, cMat); p1.scale.set(1.9, 0.52, 0.9);
      const p2 = new THREE.Mesh(sph, cMat); p2.position.set(1.4, 0.22, 0.1); p2.scale.set(1.3, 0.46, 0.85);
      cl.add(p1, p2); g.add(cl);
    });
    return g;
  }

  // ==================== 4. PROCEDURAL 3D ANATOMY, FACE, HAIR, OUTFIT & ACCESSORIES ====================
  const SILHOUETTE_PARAMS = {
    tall_lean:         { scaleY: 1.06, shW: 0.25, waist: 0.19, legH: 0.84, torsoH: 0.68 },
    broad_exec:        { scaleY: 1.04, shW: 0.34, waist: 0.25, legH: 0.79, torsoH: 0.70 },
    compact_energetic: { scaleY: 0.94, shW: 0.23, waist: 0.19, legH: 0.74, torsoH: 0.62 },
    relaxed_soft:      { scaleY: 0.98, shW: 0.28, waist: 0.26, legH: 0.76, torsoH: 0.65 },
    athletic:          { scaleY: 1.02, shW: 0.31, waist: 0.20, legH: 0.82, torsoH: 0.68 },
  };

  function createCharacter(specOrBool, pool) {
    const spec = typeof specOrBool === "boolean"
      ? (specOrBool ? BUILTIN_CASTS.jaycent_elyssa.companion : BUILTIN_CASTS.jaycent_elyssa.protagonist)
      : makeSpec(specOrBool || {});

    const p = SILHOUETTE_PARAMS[spec.silhouette] || SILHOUETTE_PARAMS.tall_lean;
    const isElder = spec.ageGroup === "elder";
    const root = new THREE.Group();

    const coatMat = pool.mat(spec.outfit.primary, { roughness: 0.50 });
    const secMat = pool.mat(spec.outfit.secondary, { roughness: 0.45 });
    const accMat = pool.mat(spec.outfit.accent, { roughness: 0.40, emissive: spec.outfit.accent, emissiveIntensity: 0.10 });
    const skinMat = pool.mat(hexToInt(spec.face.skinTone), { roughness: 0.46 });
    const hairColor = isElder ? 0xCBD5E1 : hexToInt(spec.hair.color);
    const hairMat = pool.mat(hairColor, { roughness: 0.65 });
    const pantMat = pool.mat(0x1E293B, { roughness: 0.68 });
    const darkFeatureMat = pool.mat(0x0F172A, { roughness: 0.35 });
    const whiteMat = pool.mat(0xF8FAFC, { roughness: 0.4 });
    const metalMat = pool.mat(0xE2E8F0, { roughness: 0.25, metalness: 0.65 });

    // Legs + Grounded Sculpted Shoes
    const legGeo = pool.geo(`leg_${p.legH}`, () => new THREE.CylinderGeometry(0.098, 0.074, p.legH, 12));
    const shoeToeGeo = pool.geo("shoe_toe", () => new THREE.SphereGeometry(0.068, 10, 8));
    const shoeHeelGeo = pool.geo("shoe_heel", () => new THREE.CylinderGeometry(0.062, 0.068, 0.075, 10));
    const makeLeg = (xPos) => {
      const lg = new THREE.Group();
      lg.position.set(xPos, p.legH, 0);
      const mLeg = new THREE.Mesh(legGeo, pantMat);
      mLeg.position.y = -p.legH * 0.5; mLeg.castShadow = true;
      const heel = new THREE.Mesh(shoeHeelGeo, darkFeatureMat);
      heel.position.set(0, -p.legH + 0.038, -0.01);
      const toe = new THREE.Mesh(shoeToeGeo, darkFeatureMat);
      toe.scale.set(0.95, 0.62, 1.48);
      toe.position.set(0, -p.legH + 0.038, 0.055);
      lg.add(mLeg, heel, toe);
      return lg;
    };
    const legL = makeLeg(-p.waist * 0.62);
    const legR = makeLeg(p.waist * 0.62);
    root.add(legL, legR);

    // Body group
    const body = new THREE.Group();
    body.position.y = p.legH;
    const baseBodyY = p.legH;

    // Pelvis / Hip connector bridging torso & legs seamlessly
    const pelvis = new THREE.Mesh(
      pool.geo(`pelvis_${p.waist}`, () => new THREE.CylinderGeometry(p.waist * 1.08, p.waist * 0.98, 0.14, 14)),
      pantMat
    );
    pelvis.position.y = 0.03;
    pelvis.castShadow = true;
    body.add(pelvis);

    // Torso / Outfit Silhouette + Rounded Shoulder Yoke
    const outfitGroup = new THREE.Group();
    const oStyle = spec.outfit.style;
    const sleeveMat = oStyle === "lab_coat" ? whiteMat : coatMat;
    const yoke = new THREE.Mesh(pool.geo("yoke_sph", () => new THREE.SphereGeometry(1, 14, 10)), sleeveMat);
    yoke.scale.set(p.shW * 1.04, 0.095, 0.19);
    yoke.position.y = p.torsoH * 0.94;
    yoke.castShadow = true;
    outfitGroup.add(yoke);

    if (oStyle === "trench_coat" || oStyle === "lab_coat") {
      const coatMatUsed = oStyle === "lab_coat" ? whiteMat : coatMat;
      const coat = new THREE.Mesh(new THREE.CylinderGeometry(p.shW * 0.96, p.waist * 1.62, p.torsoH + 0.32, 14), coatMatUsed);
      coat.position.y = p.torsoH * 0.5 - 0.04; coat.castShadow = true; outfitGroup.add(coat);
      if (oStyle === "trench_coat") {
        const belt = new THREE.Mesh(new THREE.TorusGeometry(p.waist * 1.15, 0.032, 6, 16), accMat);
        belt.rotation.x = Math.PI / 2; belt.position.y = p.torsoH * 0.42; outfitGroup.add(belt);
      } else {
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.04), secMat);
        pocket.position.set(p.shW * 0.45, p.torsoH * 0.68, p.waist * 0.92); outfitGroup.add(pocket);
      }
    } else if (oStyle === "hoodie_layers") {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(p.shW * 1.02, p.waist * 1.15, p.torsoH, 14), coatMat);
      torso.position.y = p.torsoH * 0.5; torso.castShadow = true; outfitGroup.add(torso);
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.068, 8, 14), secMat);
      hood.rotation.x = Math.PI * 0.42; hood.position.set(0, p.torsoH + 0.01, -0.07); outfitGroup.add(hood);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.05), secMat);
      pocket.position.set(0, p.torsoH * 0.24, p.waist * 1.02); outfitGroup.add(pocket);
    } else if (oStyle === "apron_craft") {
      const shirt = new THREE.Mesh(new THREE.CylinderGeometry(p.shW * 0.96, p.waist * 1.05, p.torsoH, 14), whiteMat);
      shirt.position.y = p.torsoH * 0.5; shirt.castShadow = true; outfitGroup.add(shirt);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(p.waist * 1.65, p.torsoH * 0.92, 0.06), coatMat);
      apron.position.set(0, p.torsoH * 0.36, p.waist * 0.92); outfitGroup.add(apron);
    } else if (oStyle === "turtleneck_minimal") {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(p.shW * 0.97, p.waist * 1.02, p.torsoH, 14), coatMat);
      torso.position.y = p.torsoH * 0.5; torso.castShadow = true; outfitGroup.add(torso);
      const neckCol = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.14, 12), coatMat);
      neckCol.position.y = p.torsoH + 0.06; outfitGroup.add(neckCol);
    } else if (oStyle === "cardigan_knit") {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(p.shW * 0.98, p.waist * 1.20, p.torsoH, 14), coatMat);
      torso.position.y = p.torsoH * 0.5; torso.castShadow = true; outfitGroup.add(torso);
      const innerTee = new THREE.Mesh(new THREE.BoxGeometry(0.16, p.torsoH * 0.85, 0.05), whiteMat);
      innerTee.position.set(0, p.torsoH * 0.52, p.waist * 0.95); outfitGroup.add(innerTee);
    } else {
      // tailored_blazer or button_down
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(p.shW, p.waist * 1.08, p.torsoH, 14), coatMat);
      torso.position.y = p.torsoH * 0.5; torso.castShadow = true; outfitGroup.add(torso);
      const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.14, p.torsoH * 0.52, 0.05), whiteMat);
      shirtV.position.set(0, p.torsoH * 0.72, p.waist * 0.98); outfitGroup.add(shirtV);
      if (oStyle === "tailored_blazer") {
        const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.08, p.torsoH * 0.45, 0.05), secMat);
        lapelL.position.set(-0.08, p.torsoH * 0.74, p.waist * 1.0); lapelL.rotation.z = 0.2;
        const lapelR = lapelL.clone(); lapelR.position.x = 0.08; lapelR.rotation.z = -0.2;
        outfitGroup.add(lapelL, lapelR);
      } else {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, p.torsoH * 0.42, 0.03), accMat);
        tie.position.set(0, p.torsoH * 0.68, p.waist * 1.03); outfitGroup.add(tie);
      }
    }
    body.add(outfitGroup);

    // Connected Neck
    const neck = new THREE.Mesh(pool.geo("neck_cyl", () => new THREE.CylinderGeometry(0.078, 0.098, 0.18, 12)), skinMat);
    neck.position.y = p.torsoH + 0.06;
    body.add(neck);

    // Head + Contoured Face + Smooth Hair + Facial Accessories
    const head = new THREE.Group();
    head.position.y = p.torsoH + 0.265;
    const shapeScale = {
      angular: [0.92, 1.07, 0.96],
      square:  [1.04, 0.98, 0.99],
      round:   [1.05, 0.95, 1.02],
      oval:    [0.95, 1.04, 0.97],
    }[spec.face.shape] || [1, 1, 1];

    const skull = new THREE.Mesh(pool.geo("head_sph", () => new THREE.SphereGeometry(0.195, 18, 14)), skinMat);
    skull.scale.set(shapeScale[0], shapeScale[1], shapeScale[2]);
    skull.castShadow = true;
    head.add(skull);

    // Contoured rounded chin/cheek (no boxy slab!)
    const chin = new THREE.Mesh(pool.geo("chin_sph", () => new THREE.SphereGeometry(0.135, 14, 10)), skinMat);
    chin.position.set(0, -0.072, 0.025);
    chin.scale.set(spec.face.shape === "square" ? 1.04 : 0.88, 0.82, 0.88);
    head.add(chin);

    const nose = new THREE.Mesh(pool.geo("nose_sph", () => new THREE.SphereGeometry(0.022, 8, 6)), skinMat);
    nose.scale.set(0.85, 1.15, 1.1);
    nose.position.set(0, -0.008, 0.19);
    head.add(nose);

    // Eyes
    const eyeGeo = pool.geo("eye_sph", () => new THREE.SphereGeometry(0.024, 8, 8));
    const eyeL = new THREE.Mesh(eyeGeo, darkFeatureMat); eyeL.position.set(-0.068, 0.022, 0.172);
    const eyeR = new THREE.Mesh(eyeGeo, darkFeatureMat); eyeR.position.set(0.068, 0.022, 0.172);
    head.add(eyeL, eyeR);

    // Movable Brows
    const browGeo = pool.geo("brow_cap", () => new THREE.SphereGeometry(0.032, 8, 6));
    const browL = new THREE.Mesh(browGeo, hairMat); browL.scale.set(1.2, 0.32, 0.45); browL.position.set(-0.068, 0.065, 0.178);
    const browR = new THREE.Mesh(browGeo, hairMat); browR.scale.set(1.2, 0.32, 0.45); browR.position.set(0.068, 0.065, 0.178);
    head.add(browL, browR);

    // Mouth
    const mouth = new THREE.Mesh(pool.geo("mouth_sph", () => new THREE.SphereGeometry(0.034, 8, 6)), darkFeatureMat);
    mouth.scale.set(1.1, 0.32, 0.42);
    mouth.position.set(0, -0.065, 0.178);
    head.add(mouth);

    // Beard if set (rounded contour)
    if (spec.face.beard && spec.face.beard !== "none") {
      const beardOp = spec.face.beard === "stubble" ? 0.42 : 0.95;
      const bMat = spec.face.beard === "stubble"
        ? pool.mat(hairColor, { roughness: 0.75, transparent: true, opacity: beardOp })
        : hairMat;
      const beardMesh = new THREE.Mesh(pool.geo("beard_sph", () => new THREE.SphereGeometry(0.14, 12, 10)), bMat);
      beardMesh.scale.set(0.92, spec.face.beard === "gray_goatee" ? 0.65 : 0.48, 0.78);
      beardMesh.position.set(0, -0.095, 0.058);
      head.add(beardMesh);
    }

    // 8 Distinct Contoured Hairstyles (zero boxy slabs!)
    const hairGrp = new THREE.Group();
    const hs = spec.hair.style;
    if (hs === "receding_silver") {
      const sideGeo = pool.geo("hs_rec_s", () => new THREE.SphereGeometry(0.075, 10, 8));
      const sideL = new THREE.Mesh(sideGeo, hairMat); sideL.scale.set(0.45, 0.95, 1.35); sideL.position.set(-0.172, 0.015, -0.025);
      const sideR = sideL.clone(); sideR.position.x = 0.172;
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
      back.position.set(0, 0.02, -0.06); back.rotation.x = -0.68;
      hairGrp.add(sideL, sideR, back);
    } else if (hs === "bob_cut") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.218, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.60), hairMat);
      cap.position.set(0, 0.025, -0.02);
      const lockGeo = pool.geo("hs_bob_l", () => new THREE.SphereGeometry(0.105, 12, 10));
      const lockL = new THREE.Mesh(lockGeo, hairMat); lockL.scale.set(0.55, 1.48, 1.05); lockL.position.set(-0.148, -0.055, -0.02);
      const lockR = lockL.clone(); lockR.position.x = 0.148;
      const back = new THREE.Mesh(pool.geo("hs_bob_b", () => new THREE.SphereGeometry(0.185, 12, 10)), hairMat);
      back.scale.set(1.02, 1.18, 0.72); back.position.set(0, -0.055, -0.095);
      hairGrp.add(cap, lockL, lockR, back);
    } else if (hs === "long_waves") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.218, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      cap.position.set(0, 0.028, -0.02);
      const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.40, 14), hairMat);
      cape.position.set(0, -0.15, -0.09);
      hairGrp.add(cap, cape);
    } else if (hs === "high_bun") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.212, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.02, -0.02);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), hairMat);
      bun.position.set(0, 0.22, -0.06);
      hairGrp.add(cap, bun);
    } else if (hs === "ponytail") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.212, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.02, -0.02);
      const tailH = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 10), hairMat);
      tailH.position.set(0, -0.05, -0.22); tailH.rotation.x = 2.6;
      hairGrp.add(cap, tailH);
    } else if (hs === "messy_tech") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.212, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.025, -0.02); hairGrp.add(cap);
      [[-0.07, 0.19, 0.04], [0.04, 0.21, 0.06], [0.10, 0.17, -0.03], [-0.02, 0.20, -0.07]].forEach(([tx, ty, tz]) => {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), hairMat);
        tuft.position.set(tx, ty, tz); hairGrp.add(tuft);
      });
    } else if (hs === "executive_sweep") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
      cap.position.set(0, 0.035, -0.03); cap.rotation.x = -0.20;
      const crest = new THREE.Mesh(pool.geo("hs_sweep_c", () => new THREE.SphereGeometry(0.135, 12, 10)), hairMat);
      crest.scale.set(1.18, 0.44, 1.08);
      crest.position.set(0.02, 0.165, 0.025); crest.rotation.z = -0.14;
      hairGrp.add(cap, crest);
    } else {
      // cropped_side
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.212, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.position.set(0, 0.022, -0.025); cap.rotation.x = -0.18;
      const part = new THREE.Mesh(pool.geo("hs_crop_p", () => new THREE.SphereGeometry(0.11, 10, 8)), hairMat);
      part.scale.set(1.12, 0.40, 0.95);
      part.position.set(-0.045, 0.165, 0.03);
      hairGrp.add(cap, part);
    }
    head.add(hairGrp);
    body.add(head);

    // Connected Articulated Arms (shoulder socket sphere + upper arm + elbow + forearm + hand)
    const shJointGeo = pool.geo("sh_joint", () => new THREE.SphereGeometry(0.082, 10, 8));
    const uArmGeo = pool.geo(`uarm_${p.torsoH}`, () => new THREE.CylinderGeometry(0.068, 0.056, p.torsoH * 0.48, 10));
    const elJointGeo = pool.geo("el_joint", () => new THREE.SphereGeometry(0.055, 8, 6));
    const fArmGeo = pool.geo(`farm_${p.torsoH}`, () => new THREE.CylinderGeometry(0.054, 0.044, p.torsoH * 0.44, 10));
    const handGeo = pool.geo("hand_sph", () => new THREE.SphereGeometry(0.048, 8, 8));

    const buildArm = (sideSign) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(sideSign * (p.shW * 0.96), p.torsoH * 0.93, 0);
      const shoulderCap = new THREE.Mesh(shJointGeo, sleeveMat);
      shoulderCap.castShadow = true;
      const limb = new THREE.Group();
      limb.rotation.z = sideSign * 0.055; // natural relaxed hang angled gently outward from socket
      const upper = new THREE.Mesh(uArmGeo, sleeveMat);
      upper.position.y = -p.torsoH * 0.24; upper.castShadow = true;
      const elbow = new THREE.Mesh(elJointGeo, sleeveMat);
      elbow.position.y = -p.torsoH * 0.48;
      const lower = new THREE.Mesh(fArmGeo, sleeveMat);
      lower.position.y = -p.torsoH * 0.70; lower.castShadow = true;
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.y = -p.torsoH * 0.93;
      limb.add(upper, elbow, lower, hand);
      armPivot.add(shoulderCap, limb);
      return armPivot;
    };
    const armL = buildArm(-1);
    const armR = buildArm(1);
    body.add(armL, armR);

    // 9 Distinct Accessories
    const accSet = new Set(spec.accessories || []);
    if (accSet.has("glasses_round") || accSet.has("glasses_rect")) {
      const isRound = accSet.has("glasses_round");
      const fGeo = isRound
        ? pool.geo("gl_r", () => new THREE.TorusGeometry(0.042, 0.007, 6, 14))
        : pool.geo("gl_sq_r", () => new THREE.TorusGeometry(0.042, 0.008, 4, 4));
      const gL = new THREE.Mesh(fGeo, isRound ? metalMat : darkFeatureMat);
      if (!isRound) gL.rotation.z = Math.PI / 4;
      gL.position.set(-0.068, 0.022, 0.198);
      const gR = new THREE.Mesh(fGeo, isRound ? metalMat : darkFeatureMat);
      if (!isRound) gR.rotation.z = Math.PI / 4;
      gR.position.set(0.068, 0.022, 0.198);
      const br = new THREE.Mesh(pool.geo("gl_br", () => new THREE.BoxGeometry(0.04, 0.007, 0.008)), metalMat);
      br.position.set(0, 0.024, 0.198);
      head.add(gL, gR, br);
    }
    if (accSet.has("scarf_knit")) {
      const scarf = new THREE.Mesh(pool.geo("scarf_t", () => new THREE.TorusGeometry(0.165, 0.052, 8, 16)), accMat);
      scarf.rotation.x = Math.PI / 2; scarf.position.y = p.torsoH + 0.02; body.add(scarf);
    }
    if (accSet.has("lanyard_badge")) {
      const badge = new THREE.Mesh(pool.geo("lanyard_b", () => new THREE.BoxGeometry(0.10, 0.14, 0.02)), whiteMat);
      badge.position.set(0.05, p.torsoH * 0.56, p.waist * 1.08);
      const strip = new THREE.Mesh(pool.geo("lanyard_s", () => new THREE.BoxGeometry(0.025, 0.22, 0.015)), accMat);
      strip.position.set(0.04, p.torsoH * 0.78, p.waist * 1.04);
      body.add(badge, strip);
    }
    if (accSet.has("briefcase")) {
      const bc = new THREE.Mesh(pool.geo("briefcase", () => new THREE.BoxGeometry(0.09, 0.26, 0.36)), darkFeatureMat);
      bc.position.set(0.06, -p.torsoH * 0.95, 0.04);
      armR.add(bc);
    }
    if (accSet.has("folder_folio")) {
      const fl = new THREE.Mesh(pool.geo("folio", () => new THREE.BoxGeometry(0.045, 0.28, 0.22)), accMat);
      fl.position.set(-0.06, -p.torsoH * 0.56, 0.06);
      armL.add(fl);
    }
    if (accSet.has("satchel")) {
      const bag = new THREE.Mesh(pool.geo("satchel", () => new THREE.BoxGeometry(0.13, 0.23, 0.23)), pool.mat(0x92400E, { roughness: 0.65 }));
      bag.position.set(-(p.waist + 0.07), p.torsoH * 0.12, -0.04);
      body.add(bag);
    }
    if (accSet.has("watch_gold")) {
      const wt = new THREE.Mesh(pool.geo("watch_g", () => new THREE.TorusGeometry(0.055, 0.011, 6, 12)), pool.mat(0xF59E0B, { metalness: 0.6 }));
      wt.rotation.x = Math.PI / 2; wt.position.set(-0.03, -p.torsoH * 0.86, 0);
      armL.add(wt);
    }
    if (accSet.has("headset")) {
      const band = new THREE.Mesh(pool.geo("hs_band", () => new THREE.TorusGeometry(0.21, 0.014, 6, 14, Math.PI)), darkFeatureMat);
      band.position.set(0, 0.035, 0);
      head.add(band);
    }

    // Subtle ground ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: spec.outfit.secondary, transparent: true, opacity: 0.36,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1,
    });
    const ring = new THREE.Mesh(pool.geo("char_ring", () => new THREE.RingGeometry(0.34, 0.46, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.015;

    root.add(ring, body);
    root.scale.setScalar(p.scaleY);
    root.userData = {
      spec, legL, legR, armL, armR, body, head, browL, browR, mouth, ring, ringMat,
      baseBodyY, isElder,
    };
    applyExpression(root, "day", "moderate", false);
    return root;
  }

  function applyExpression(char, mood, outcomeBand, isTension) {
    const u = char && char.userData;
    if (!u || !u.browL) return;
    const pers = (u.spec && u.spec.personality) || "confident";
    const browMode = (isTension || outcomeBand === "low" || mood === "storm" || pers === "anxious" || pers === "defensive")
      ? "furrowed"
      : (outcomeBand === "high" || pers === "confident" || pers === "ambitious")
        ? "arched"
        : (u.spec && u.spec.face && u.spec.face.brows) || "flat";

    if (browMode === "furrowed") {
      u.browL.rotation.z = -0.24; u.browR.rotation.z = 0.24;
      u.browL.position.y = 0.058; u.browR.position.y = 0.058;
    } else if (browMode === "arched") {
      u.browL.rotation.z = 0.14; u.browR.rotation.z = -0.14;
      u.browL.position.y = 0.072; u.browR.position.y = 0.072;
    } else {
      u.browL.rotation.z = 0; u.browR.rotation.z = 0;
      u.browL.position.y = 0.065; u.browR.position.y = 0.065;
    }
  }

  const PERSONALITY_POSE = {
    confident:     { pitch: -0.04, headPitch: -0.06, armIn: -0.06 },
    reserved:      { pitch:  0.02, headPitch:  0.02, armIn:  0.14 },
    ambitious:     { pitch: -0.03, headPitch: -0.05, armIn: -0.04 },
    anxious:       { pitch:  0.08, headPitch:  0.06, armIn:  0.18 },
    authoritative: { pitch: -0.05, headPitch: -0.07, armIn: -0.10 },
    friendly:      { pitch:  0.01, headPitch: -0.02, armIn: -0.05 },
    mysterious:    { pitch:  0.03, headPitch:  0.04, armIn:  0.12 },
    exhausted:     { pitch:  0.13, headPitch:  0.10, armIn:  0.06 },
    defensive:     { pitch:  0.04, headPitch:  0.03, armIn:  0.22 },
    expressive:    { pitch: -0.01, headPitch: -0.03, armIn: -0.08 },
  };

  function animateChar(char, t, walking, action, reduced) {
    const u = char.userData;
    const pers = (u.spec && u.spec.personality) || "confident";
    const pose = PERSONALITY_POSE[pers] || PERSONALITY_POSE.confident;
    const elderOffset = u.isElder ? 0.07 : 0;

    if (reduced) {
      u.legL.rotation.x = 0; u.legR.rotation.x = 0;
      u.body.position.y = u.baseBodyY;
      u.body.rotation.x = pose.pitch + elderOffset;
      u.head.rotation.x = pose.headPitch;
      u.head.rotation.y = 0;
      u.armL.rotation.x = action === "work_laptop" || action === "read_contract" ? -0.7 : 0;
      u.armR.rotation.x = action === "work_laptop" || action === "read_contract" ? -0.7 : 0;
      return;
    }

    if (walking) {
      const w = Math.sin(t * 10.5);
      u.legL.rotation.x = w * 0.62; u.legR.rotation.x = -w * 0.62;
      u.armL.rotation.x = -w * 0.5; u.armR.rotation.x = w * 0.5;
      u.armL.rotation.z = 0; u.armR.rotation.z = 0;
      u.body.position.y = u.baseBodyY + Math.abs(Math.cos(t * 10.5)) * 0.075;
      u.body.rotation.x = 0.10 + elderOffset;
      u.head.rotation.y = 0;
      return;
    }

    const b = Math.sin(t * 2.2);
    u.legL.rotation.x *= 0.84; u.legR.rotation.x *= 0.84;
    u.body.position.y = u.baseBodyY + b * 0.022;
    u.armL.rotation.z += (-pose.armIn - u.armL.rotation.z) * 0.1;
    u.armR.rotation.z += (pose.armIn - u.armR.rotation.z) * 0.1;

    if (action === "work_laptop") {
      u.body.rotation.x += ((0.14 + elderOffset) - u.body.rotation.x) * 0.1;
      u.armL.rotation.x += ((-0.78 + Math.sin(t * 8.0) * 0.08) - u.armL.rotation.x) * 0.16;
      u.armR.rotation.x += ((-0.78 - Math.sin(t * 8.0) * 0.08) - u.armR.rotation.x) * 0.16;
      u.head.rotation.x += (0.18 - u.head.rotation.x) * 0.1;
    } else if (action === "read_contract") {
      u.body.rotation.x += ((0.06 + elderOffset) - u.body.rotation.x) * 0.1;
      u.armL.rotation.x += (-0.68 - u.armL.rotation.x) * 0.12;
      u.armR.rotation.x += (-0.68 - u.armR.rotation.x) * 0.12;
      u.head.rotation.y += (Math.sin(t * 1.4) * 0.14 - u.head.rotation.y) * 0.1;
      u.head.rotation.x += (0.14 - u.head.rotation.x) * 0.1;
    } else if (action === "talk_table") {
      u.body.rotation.x += ((pose.pitch + 0.04 + elderOffset) - u.body.rotation.x) * 0.1;
      u.armR.rotation.x += ((-0.48 + Math.sin(t * 3.4) * 0.22) - u.armR.rotation.x) * 0.14;
      u.armL.rotation.x += ((-0.22 + Math.cos(t * 2.6) * 0.10) - u.armL.rotation.x) * 0.14;
      u.head.rotation.y += (Math.sin(t * 1.6) * 0.12 - u.head.rotation.y) * 0.1;
    } else if (action === "headwind") {
      u.body.rotation.x += ((0.18 + elderOffset) - u.body.rotation.x) * 0.1;
      u.armL.rotation.x += (-0.34 - u.armL.rotation.x) * 0.1;
      u.armR.rotation.x += (-0.22 - u.armR.rotation.x) * 0.1;
      u.head.rotation.x += (0.08 - u.head.rotation.x) * 0.1;
    } else if (action === "wait_luggage") {
      u.body.rotation.x += ((pose.pitch + elderOffset) - u.body.rotation.x) * 0.1;
      u.armR.rotation.x += (-0.18 - u.armR.rotation.x) * 0.1; // resting near suitcase
      u.armL.rotation.x += ((-0.45 + Math.max(0, Math.sin(t * 0.9)) * 0.25) - u.armL.rotation.x) * 0.1; // periodic watch check
      u.head.rotation.y += (Math.sin(t * 0.8) * 0.22 - u.head.rotation.y) * 0.08;
    } else if (action === "look_horizon") {
      u.body.rotation.x += ((pose.pitch + elderOffset) - u.body.rotation.x) * 0.1;
      u.armL.rotation.x += (0.14 - u.armL.rotation.x) * 0.08;
      u.armR.rotation.x += ((pers === "confident" ? -0.42 : 0.14) - u.armR.rotation.x) * 0.08;
      u.head.rotation.y += (Math.sin(t * 0.65) * 0.26 - u.head.rotation.y) * 0.08;
      u.head.rotation.x += (pose.headPitch - u.head.rotation.x) * 0.1;
    } else {
      const fidget = pers === "anxious" ? Math.sin(t * 4.5) * 0.05 : b * 0.06;
      u.armL.rotation.x += (fidget - u.armL.rotation.x) * 0.1;
      u.armR.rotation.x += (-fidget - u.armR.rotation.x) * 0.1;
      u.body.rotation.x += ((pose.pitch + elderOffset) - u.body.rotation.x) * 0.1;
      u.head.rotation.x += (pose.headPitch - u.head.rotation.x) * 0.1;
      u.head.rotation.y += ((pers === "anxious" ? Math.sin(t * 2.1) * 0.18 : 0) - u.head.rotation.y) * 0.08;
    }
  }

  // ==================== 5. STORY PROPS & 18 ARCHITECTURAL 3D STAGES ====================
  function makeHeartHalf(side, mat) {
    const s = new THREE.Shape();
    if (side === "L") {
      s.moveTo(0, -0.45);
      s.bezierCurveTo(-0.55, -0.05, -0.62, 0.45, -0.26, 0.52);
      s.bezierCurveTo(-0.08, 0.55, -0.01, 0.35, 0, 0.24);
      s.lineTo(-0.05, 0.08); s.lineTo(0.04, -0.10); s.lineTo(-0.03, -0.26); s.lineTo(0, -0.45);
    } else {
      s.moveTo(0, -0.45);
      s.lineTo(-0.03, -0.26); s.lineTo(0.04, -0.10); s.lineTo(-0.05, 0.08); s.lineTo(0, 0.24);
      s.bezierCurveTo(0.01, 0.35, 0.08, 0.55, 0.26, 0.52);
      s.bezierCurveTo(0.62, 0.45, 0.55, -0.05, 0, -0.45);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
    geo.translate(0, 0, -0.11);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }

  function createStoryProp(kind, pool) {
    const g = new THREE.Group();
    if (!kind || kind === "none") return g;
    if (kind === "heart_whole" || kind === "heart_cracked") {
      const mat = pool.mat(kind === "heart_whole" ? 0xF43F5E : 0x9F1239, {
        roughness: 0.28, metalness: 0.14,
        emissive: kind === "heart_whole" ? 0xFB7185 : 0xE11D48,
        emissiveIntensity: kind === "heart_whole" ? 0.36 : 0.20,
      });
      const hL = makeHeartHalf("L", mat);
      const hR = makeHeartHalf("R", mat);
      if (kind === "heart_cracked") {
        hL.position.set(-0.22, 0, 0); hL.rotation.z = 0.24;
        hR.position.set(0.22, -0.04, 0); hR.rotation.z = -0.26;
      }
      g.add(hL, hR);
      g.userData = { kind, hL, hR };
    } else if (kind === "coin_stack") {
      const gold = pool.mat(0xF59E0B, { roughness: 0.28, metalness: 0.52, emissive: 0xF59E0B, emissiveIntensity: 0.2 });
      const geo = pool.geo("coin_cyl", () => new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14));
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Mesh(geo, gold);
        c.position.set((i % 2) * 0.12 - 0.06, i * 0.11, 0); g.add(c);
      }
    } else if (kind === "suitcase") {
      const b = new THREE.Mesh(pool.geo("prop_suit", () => new THREE.BoxGeometry(0.68, 0.52, 0.24)), pool.mat(0x3B82F6, { roughness: 0.4 }));
      const h = new THREE.Mesh(pool.geo("prop_suith", () => new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI)), pool.mat(0xF59E0B));
      h.position.y = 0.26; g.add(b, h);
    } else if (kind === "diploma") {
      const scroll = new THREE.Mesh(pool.geo("prop_dip", () => new THREE.CylinderGeometry(0.11, 0.11, 0.75, 12)), pool.mat(0xFEF3C7));
      scroll.rotation.z = Math.PI / 2.4;
      const band = new THREE.Mesh(pool.geo("prop_dipb", () => new THREE.TorusGeometry(0.12, 0.03, 6, 12)), pool.mat(0xE11D48));
      band.rotation.y = Math.PI / 2;
      g.add(scroll, band);
    } else if (kind === "contract") {
      const doc = new THREE.Mesh(pool.geo("prop_doc", () => new THREE.BoxGeometry(0.56, 0.72, 0.05)), pool.mat(0xFFFFFF, { emissive: 0xDBEAFE, emissiveIntensity: 0.2 }));
      const seal = new THREE.Mesh(pool.geo("prop_seal", () => new THREE.CylinderGeometry(0.12, 0.12, 0.07, 12)), pool.mat(0xF59E0B, { emissive: 0xF59E0B, emissiveIntensity: 0.25 }));
      seal.rotation.x = Math.PI / 2; seal.position.set(0.14, -0.2, 0.03);
      g.add(doc, seal);
    } else if (kind === "laptop") {
      const base = new THREE.Mesh(pool.geo("prop_lpb", () => new THREE.BoxGeometry(0.7, 0.05, 0.48)), pool.mat(0x475569));
      const scr = new THREE.Mesh(pool.geo("prop_lps", () => new THREE.BoxGeometry(0.68, 0.44, 0.04)), pool.mat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.35 }));
      scr.position.set(0, 0.22, -0.22); scr.rotation.x = -0.22;
      g.add(base, scr);
    } else if (kind === "compass") {
      const ring = new THREE.Mesh(pool.geo("prop_cmpr", () => new THREE.TorusGeometry(0.38, 0.05, 8, 20)), pool.mat(0xF59E0B, { metalness: 0.45 }));
      const needle = new THREE.Mesh(pool.geo("prop_cmpn", () => new THREE.OctahedronGeometry(0.18, 0)), pool.mat(0x7C3AED, { emissive: 0x7C3AED, emissiveIntensity: 0.35 }));
      needle.scale.set(0.45, 1.5, 0.45);
      g.add(ring, needle);
    }
    return g;
  }

  function buildZone(name, pos, pool) {
    const g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);

    const stoneMat = pool.mat(0xE2E8F0, { roughness: 0.62 });
    const slateMat = pool.mat(0x1E293B, { roughness: 0.55 });
    const plinthMat = pool.mat(0x0F172A, { roughness: 0.72 });
    const wallIndigo = pool.mat(0x262348, { roughness: 0.68 });
    const wallWarm = pool.mat(0x3B2F2F, { roughness: 0.70 });
    const trimMat = pool.mat(0xC4B5FD, { roughness: 0.45 });
    const accentBlue = pool.mat(0x3B82F6, { roughness: 0.35, emissive: 0x3B82F6, emissiveIntensity: 0.22 });
    const accentViolet = pool.mat(0x7C3AED, { roughness: 0.35, emissive: 0x7C3AED, emissiveIntensity: 0.24 });
    const accentGold = pool.mat(0xF59E0B, { roughness: 0.38, emissive: 0xF59E0B, emissiveIntensity: 0.28 });
    const accentCoral = pool.mat(0xFF6B5B, { roughness: 0.38, emissive: 0xFF6B5B, emissiveIntensity: 0.22 });
    const accentGreen = pool.mat(0x10B981, { roughness: 0.50, emissive: 0x10B981, emissiveIntensity: 0.14 });
    const darkMat = pool.mat(0x1E1B4B, { roughness: 0.52 });
    const woodMat = pool.mat(0x78350F, { roughness: 0.68 });
    const warmOakMat = pool.mat(0x92400E, { roughness: 0.65 });
    const steelMat = pool.mat(0x64748B, { roughness: 0.38, metalness: 0.45 });
    const glassMat = pool.mat(0x93C5FD, { roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.42 });
    const winGlowMat = pool.mat(0xFDE68A, { roughness: 0.35, emissive: 0xF59E0B, emissiveIntensity: 0.32 });
    const nightSkyMat = pool.mat(0x1D4ED8, { roughness: 0.4, emissive: 0x3B82F6, emissiveIntensity: 0.28 });
    const whiteMat = pool.mat(0xF8FAFC, { roughness: 0.48 });

    const addFloorSlab = (w, d, mat, trimColorMat) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.26, d), mat);
      slab.position.set(0, -0.13, -0.2);
      slab.receiveShadow = true; slab.castShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.20, d + 0.18), trimColorMat || plinthMat);
      base.position.set(0, -0.36, -0.2);
      g.add(slab, base);
    };

    const addCornerWalls = (w, d, h, wallMat, hasLeftWall) => {
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), wallMat);
      back.position.set(0, h * 0.5, -0.2 - d * 0.5 + 0.09);
      back.receiveShadow = true; back.castShadow = true;
      g.add(back);
      if (hasLeftWall) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, d * 0.72), wallMat);
        side.position.set(-w * 0.5 + 0.09, h * 0.5, -0.2 - d * 0.14);
        side.receiveShadow = true; side.castShadow = true;
        g.add(side);
      }
    };

    const addWindowBay = (x, y, z, w, h, glowMat) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08), steelMat);
      frame.position.set(x, y, z);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.10), glowMat || nightSkyMat);
      pane.position.set(x, y, z + 0.01);
      const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.12), steelMat);
      mullionV.position.set(x, y, z + 0.02);
      const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.12), steelMat);
      mullionH.position.set(x, y, z + 0.02);
      g.add(frame, pane, mullionV, mullionH);
    };

    const addFloorLamp = (x, z, shadeMat) => {
      const base = new THREE.Mesh(pool.geo("fl_base", () => new THREE.CylinderGeometry(0.18, 0.22, 0.06, 12)), darkMat);
      base.position.set(x, 0.03, z);
      const stem = new THREE.Mesh(pool.geo("fl_stem", () => new THREE.CylinderGeometry(0.03, 0.035, 1.85, 8)), steelMat);
      stem.position.set(x, 0.95, z);
      const shade = new THREE.Mesh(pool.geo("fl_shade", () => new THREE.CylinderGeometry(0.16, 0.26, 0.34, 12)), shadeMat || accentGold);
      shade.position.set(x, 1.95, z);
      g.add(base, stem, shade);
    };

    const addPendant = (x, y, z, shadeMat) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 6), steelMat);
      cord.position.set(x, y + 0.35, z);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.24, 14), shadeMat || accentGold);
      shade.position.set(x, y, z);
      g.add(cord, shade);
    };

    const addStreetPost = (x, z, bulbMat) => {
      const pole = new THREE.Mesh(pool.geo("lamp_pole", () => new THREE.CylinderGeometry(0.05, 0.07, 2.35, 8)), steelMat);
      pole.position.set(x, 1.18, z); g.add(pole);
      const cap = new THREE.Mesh(pool.geo("lamp_cap", () => new THREE.CylinderGeometry(0.22, 0.08, 0.12, 8)), darkMat);
      cap.position.set(x, 2.42, z); g.add(cap);
      const bulb = new THREE.Mesh(pool.geo("lamp_bulb", () => new THREE.SphereGeometry(0.14, 8, 8)), bulbMat || accentGold);
      bulb.position.set(x, 2.30, z); g.add(bulb);
    };

    const addTree = (x, z, scale) => {
      const tr = new THREE.Mesh(pool.geo("tree_tr", () => new THREE.CylinderGeometry(0.08, 0.11, 0.55, 6)), woodMat);
      tr.scale.setScalar(scale); tr.position.set(x, 0.27 * scale, z); g.add(tr);
      const top = new THREE.Mesh(pool.geo("tree_top", () => new THREE.DodecahedronGeometry(0.52, 0)), accentGreen);
      top.scale.setScalar(scale); top.position.set(x, 0.95 * scale, z); top.castShadow = true; g.add(top);
    };

    const addChair = (x, z, rotY) => {
      const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rotY || 0;
      const legGeo = pool.geo("chair_leg", () => new THREE.CylinderGeometry(0.025, 0.025, 0.46, 6));
      [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
        const lg = new THREE.Mesh(legGeo, steelMat); lg.position.set(lx, 0.23, lz); c.add(lg);
      });
      const seat = new THREE.Mesh(pool.geo("chair_seat", () => new THREE.BoxGeometry(0.46, 0.07, 0.46)), darkMat);
      seat.position.y = 0.48;
      const back = new THREE.Mesh(pool.geo("chair_back", () => new THREE.BoxGeometry(0.46, 0.52, 0.06)), darkMat);
      back.position.set(0, 0.76, -0.2);
      c.add(seat, back); g.add(c);
    };

    if (name === "night_apartment") {
      addFloorSlab(7.2, 4.8, warmOakMat, plinthMat);
      addCornerWalls(7.2, 4.8, 2.9, wallIndigo, true);
      addWindowBay(-0.5, 1.6, -2.48, 2.1, 1.4, winGlowMat);
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.85), slateMat); sofa.position.set(-1.6, 0.24, -1.7); g.add(sofa);
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 0.52), woodMat); box1.position.set(1.8, 0.26, -1.5);
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.48), warmOakMat); box2.position.set(1.78, 0.72, -1.52);
      g.add(box1, box2);
      addFloorLamp(2.7, -1.8, accentGold);
    } else if (name === "startup_apartment") {
      addFloorSlab(7.6, 5.0, slateMat, plinthMat);
      addCornerWalls(7.6, 5.0, 2.9, pool.mat(0x4C1D24, { roughness: 0.78 }), true);
      addWindowBay(-2.0, 1.65, -2.58, 1.5, 1.3, nightSkyMat);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.10, 1.05), warmOakMat); desk.position.set(0.3, 0.85, -1.75); desk.castShadow = true; g.add(desk);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.9), steelMat); legL.position.set(-0.95, 0.425, -1.75);
      const legR = legL.clone(); legR.position.x = 1.55; g.add(legL, legR);
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.58, 0.06), accentBlue); m1.position.set(-0.25, 1.25, -1.92);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.58, 0.06), accentViolet); m2.position.set(0.85, 1.25, -1.92);
      const wb = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 0.06), whiteMat); wb.position.set(2.15, 1.75, -2.56);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8), accentCoral); mug.position.set(1.4, 0.98, -1.5);
      g.add(m1, m2, wb, mug);
      addFloorLamp(-2.8, -1.9, accentBlue);
    } else if (name === "home_desk") {
      addFloorSlab(7.2, 4.8, warmOakMat, plinthMat);
      addCornerWalls(7.2, 4.8, 2.9, pool.mat(0x2E294E, { roughness: 0.7 }), true);
      addWindowBay(-1.4, 1.65, -2.48, 1.7, 1.35, winGlowMat);
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.03, 2.8), trimMat); rug.position.set(0, 0.015, -0.6); g.add(rug);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.05), woodMat); desk.position.set(-0.2, 0.85, -1.65); desk.castShadow = true; g.add(desk);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.68, 0.06), accentBlue); screen.position.set(-0.25, 1.28, -1.82); screen.rotation.x = -0.14; g.add(screen);
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.3, 0.42), woodMat); shelf.position.set(2.35, 1.15, -2.15); g.add(shelf);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, 0.06), pool.mat(0xFDE68A)); board.position.set(0.95, 1.75, -2.46); g.add(board);
      addFloorLamp(-2.7, -1.9, accentGold);
    } else if (name === "studio") {
      addFloorSlab(7.4, 4.8, slateMat, plinthMat);
      addCornerWalls(7.4, 4.8, 2.9, pool.mat(0x1D1846, { roughness: 0.65 }), false);
      const wb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.25, 0.08), pool.mat(0xFFFFFF, { emissive: 0xE0E7FF, emissiveIntensity: 0.18 })); wb.position.set(0, 1.6, -2.46); g.add(wb);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.10, 0.95), darkMat); desk.position.set(0, 0.82, -1.55); g.add(desk);
      addPendant(-0.8, 2.55, -1.55, accentViolet);
      addPendant(0.8, 2.55, -1.55, accentBlue);
    } else if (name === "cafe_table") {
      addFloorSlab(7.2, 4.8, pool.mat(0x7C2D12, { roughness: 0.65 }), plinthMat);
      addCornerWalls(7.2, 4.8, 2.9, wallWarm, true);
      addWindowBay(-1.5, 1.65, -2.48, 1.8, 1.35, winGlowMat);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.72), woodMat); counter.position.set(1.9, 0.5, -2.05); g.add(counter);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.09, 18), warmOakMat); top.position.set(-0.3, 0.82, -1.45); top.castShadow = true; g.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.22, 0.80, 10), darkMat); leg.position.set(-0.3, 0.40, -1.45); g.add(leg);
      const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 8), whiteMat); cup1.position.set(-0.55, 0.92, -1.4);
      const cup2 = cup1.clone(); cup2.position.x = -0.05; g.add(cup1, cup2);
      addChair(-1.45, -1.45, Math.PI / 2); addChair(0.85, -1.45, -Math.PI / 2);
      addPendant(-0.3, 2.45, -1.45, accentCoral);
      addPendant(1.9, 2.45, -2.0, accentGold);
    } else if (name === "hearth") {
      addFloorSlab(7.6, 5.0, warmOakMat, plinthMat);
      addCornerWalls(7.6, 5.0, 2.9, wallWarm, true);
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 3.0), pool.mat(0xFDE68A, { roughness: 0.88 })); rug.position.set(0, 0.015, -1.0); g.add(rug);
      const table = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.12, 18), woodMat); table.position.set(0, 0.84, -1.55); table.castShadow = true; g.add(table);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 0.82, 10), woodMat); ped.position.set(0, 0.41, -1.55); g.add(ped);
      const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), accentCoral); teapot.position.set(0, 1.02, -1.55); g.add(teapot);
      const frameArt = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.06), accentGold); frameArt.position.set(0, 1.85, -2.56); g.add(frameArt);
      addPendant(0, 2.55, -1.55, accentGold);
      addChair(-1.4, -1.55, Math.PI / 2); addChair(1.4, -1.55, -Math.PI / 2);
    } else if (name === "archive") {
      addFloorSlab(7.6, 5.0, woodMat, plinthMat);
      addCornerWalls(7.6, 5.0, 3.1, wallIndigo, true);
      [-1.9, 0, 1.9].forEach((x) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.7, 0.42), warmOakMat);
        shelf.position.set(x, 1.35, -2.35); shelf.castShadow = true; g.add(shelf);
      });
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.10, 0.90), darkMat); desk.position.set(0, 0.8, -1.25); g.add(desk);
      addFloorLamp(-2.8, -1.8, accentGold); addFloorLamp(2.8, -1.8, accentGold);
    } else if (name === "ledger") {
      addFloorSlab(7.4, 4.8, slateMat, plinthMat);
      addCornerWalls(7.4, 4.8, 3.0, wallIndigo, false);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.75, 0.14), darkMat); screen.position.set(0, 1.55, -2.42); g.add(screen);
      [[-0.95, 0.65, accentGreen], [-0.35, 1.05, accentGreen], [0.25, 0.55, accentCoral], [0.85, 1.15, accentBlue]].forEach(([x, h, mat]) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, 0.18), mat);
        bar.position.set(x, 1.0 + h * 0.5, -2.32); g.add(bar);
      });
      const credenza = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 0.72), darkMat); credenza.position.set(0, 0.36, -1.85); g.add(credenza);
      addFloorLamp(-2.9, -1.8, accentGold);
    } else if (name === "transit_bridge") {
      addFloorSlab(9.2, 4.4, pool.mat(0x334155, { roughness: 0.75 }), plinthMat);
      const lane = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.02, 0.14), accentGold); lane.position.set(0, 0.015, -0.2); g.add(lane);
      const railBack = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.10, 0.10), steelMat); railBack.position.set(0, 0.95, -2.1); g.add(railBack);
      for (const x of [-2.8, 2.8]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.8, 0.34), accentBlue); pylon.position.set(x, 1.9, -2.0); pylon.castShadow = true; g.add(pylon);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 10), accentGold); cap.position.set(x, 3.88, -2.0); g.add(cap);
        for (const cx of [-1.2, 1.2]) {
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.1, 6), steelMat);
          cable.position.set(x + cx * 0.5, 2.0, -2.0);
          cable.rotation.z = cx > 0 ? 0.38 : -0.38;
          g.add(cable);
        }
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.24, 0.34), accentBlue); beam.position.set(0, 3.45, -2.0); beam.castShadow = true; g.add(beam);
      addStreetPost(-3.8, -1.9, accentGold); addStreetPost(3.8, -1.9, accentGold);
    } else if (name === "harbor") {
      const water = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.10, 10.5), pool.mat(0x1E3A8A, { roughness: 0.25, metalness: 0.35, transparent: true, opacity: 0.78 }));
      water.position.set(0, -0.45, -0.4); g.add(water);
      addFloorSlab(7.8, 4.8, warmOakMat, woodMat);
      [-2.8, -1.0, 1.0, 2.8].forEach((x) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.55, 10), woodMat);
        pil.position.set(x, 0.65, -2.15); pil.castShadow = true; g.add(pil);
      });
      const rope = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.07, 0.07), accentGold); rope.position.set(0, 1.15, -2.15); g.add(rope);
      addStreetPost(3.1, -1.9, accentGold);
    } else if (name === "office_tower") {
      addFloorSlab(8.0, 5.2, slateMat, plinthMat);
      // Corner glass curtain-wall + mullions (interior executive floor; skyline outside window)
      const backFrame = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.2, 0.12), glassMat); backFrame.position.set(0, 1.6, -2.6); g.add(backFrame);
      [-3.8, -1.9, 0, 1.9, 3.8].forEach((mx) => {
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 0.18), steelMat); mul.position.set(mx, 1.6, -2.6); g.add(mul);
      });
      const header = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.22, 0.22), darkMat); header.position.set(0, 3.2, -2.6); g.add(header);
      // Distant towers outside curtain wall
      [[-2.2, 2.8, darkMat], [0.2, 3.8, accentBlue], [2.4, 3.1, darkMat]].forEach(([x, h, mat]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 0.9), mat); b.position.set(x, h * 0.5 - 0.3, -3.7); g.add(b);
      });
      const execDesk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.1), warmOakMat); execDesk.position.set(0, 0.84, -1.55); execDesk.castShadow = true; g.add(execDesk);
      const deskBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 0.78), darkMat); deskBase.position.set(0, 0.39, -1.55); g.add(deskBase);
      addPendant(0, 2.75, -1.55, accentBlue);
    } else if (name === "boardroom") {
      addFloorSlab(8.2, 5.2, slateMat, plinthMat);
      addCornerWalls(8.2, 5.2, 3.1, wallIndigo, true);
      const table = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.45), warmOakMat); table.position.set(0, 0.84, -1.45); table.castShadow = true; g.add(table);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.84, 0.9), darkMat); legL.position.set(-1.2, 0.42, -1.45);
      const legR = legL.clone(); legR.position.x = 1.2; g.add(legL, legR);
      const kpi = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.4, 0.08), accentViolet); kpi.position.set(0, 1.95, -2.58); g.add(kpi);
      addChair(-2.1, -1.45, Math.PI / 2); addChair(2.1, -1.45, -Math.PI / 2);
      addPendant(-0.9, 2.65, -1.45, whiteMat); addPendant(0.9, 2.65, -1.45, whiteMat);
    } else if (name === "penthouse") {
      addFloorSlab(8.2, 5.2, pool.mat(0x1E1B4B, { roughness: 0.42 }), plinthMat);
      const glassWall = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.2, 0.10), glassMat); glassWall.position.set(0, 1.6, -2.55); g.add(glassWall);
      [-3.8, -1.3, 1.3, 3.8].forEach((mx) => {
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, 0.16), accentGold); mul.position.set(mx, 1.6, -2.55); g.add(mul);
      });
      [[-2.2, 2.5], [-0.9, 3.4], [1.1, 2.9], [2.3, 2.3]].forEach(([x, h]) => {
        const tw = new THREE.Mesh(new THREE.BoxGeometry(0.6, h, 0.6), darkMat); tw.position.set(x, h * 0.5 - 0.2, -3.5); g.add(tw);
      });
      const lTable = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.09, 18), glassMat); lTable.position.set(0, 0.68, -1.45); g.add(lTable);
      addFloorLamp(-2.8, -1.8, accentCoral); addFloorLamp(2.8, -1.8, accentViolet);
    } else if (name === "senate") {
      addFloorSlab(8.4, 5.4, stoneMat, plinthMat);
      addCornerWalls(8.4, 5.4, 3.2, darkMat, false);
      const dais = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 1.5), woodMat); dais.position.set(0, 0.22, -1.85); g.add(dais);
      for (const x of [-2.2, -0.75, 0.75, 2.2]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.7, 12), stoneMat); col.position.set(x, 1.55, -2.45); col.castShadow = true; g.add(col);
      }
      const ped = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 0.5), accentCoral); ped.position.set(0, 3.05, -2.45); g.add(ped);
    } else if (name === "campus_quad") {
      addFloorSlab(8.0, 5.2, stoneMat, plinthMat);
      const lawnL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 4.4), accentGreen); lawnL.position.set(-2.9, 0.025, -0.2);
      const lawnR = lawnL.clone(); lawnR.position.x = 2.9; g.add(lawnL, lawnR);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), stoneMat);
      dome.position.set(0, 1.95, -2.1); dome.castShadow = true; g.add(dome);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), accentGold); finial.position.set(0, 3.35, -2.1); g.add(finial);
      for (const x of [-1.35, 0, 1.35]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.95, 10), trimMat); col.position.set(x, 0.98, -1.85); col.castShadow = true; g.add(col);
      }
      addTree(2.8, -1.1, 1.0); addTree(-2.8, -1.2, 0.92);
    } else if (name === "lab") {
      addFloorSlab(7.8, 5.0, whiteMat, plinthMat);
      addCornerWalls(7.8, 5.0, 3.0, slateMat, true);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.02, 0.14), accentBlue); strip.position.set(0, 0.015, -0.3); g.add(strip);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.35, 0.68), darkMat); rack.position.set(-1.8, 1.18, -2.0); rack.castShadow = true; g.add(rack);
      [0.6, 1.1, 1.6, 2.0].forEach((y, i) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.72), i % 2 ? accentGreen : accentBlue);
        led.position.set(-1.8, y, -2.0); g.add(led);
      });
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.95), trimMat); bench.position.set(1.0, 0.84, -1.75); g.add(bench);
      const tele = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 0.08), accentViolet); tele.position.set(1.0, 1.65, -2.45); g.add(tele);
      addPendant(1.0, 2.65, -1.75, accentBlue);
    } else if (name === "airport_gate") {
      addFloorSlab(8.2, 5.2, stoneMat, plinthMat);
      const glassWall = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.1, 0.10), glassMat); glassWall.position.set(0, 1.55, -2.55); g.add(glassWall);
      [-3.5, -1.2, 1.2, 3.5].forEach((mx) => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.1, 0.18), steelMat); rib.position.set(mx, 1.55, -2.55); g.add(rib);
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.25, 0.18), darkMat); board.position.set(0, 2.05, -2.1); board.castShadow = true; g.add(board);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.24, 0.20), accentGold); strip.position.set(0, 2.30, -2.08); g.add(strip);
      const strip2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.20), accentBlue); strip2.position.set(-0.35, 1.85, -2.08); g.add(strip2);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.82, 0.34), accentBlue); bag.position.set(1.8, 0.41, -0.8); bag.castShadow = true; g.add(bag);
    } else {
      // horizon_overlook (stepped observation terrace)
      addFloorSlab(8.0, 5.2, stoneMat, plinthMat);
      const step = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 2.2), trimMat); step.position.set(0, 0.09, -1.65); step.receiveShadow = true; g.add(step);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.08, 0.08), steelMat); rail.position.set(0, 0.95, -2.6); g.add(rail);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 10, 28), accentGold); ring.position.set(0, 1.95, -1.9); g.add(ring);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), accentViolet); crystal.position.set(0, 1.95, -1.9); crystal.castShadow = true; g.add(crystal);
      g.userData.crystal = crystal;
      addTree(-3.1, -1.2, 0.88); addTree(3.1, -1.2, 0.88);
    }
    return g;
  }

  function buildBridge(a, b, pool) {
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const dist = va.distanceTo(vb);
    const len = Math.max(0.8, dist - 8.6);
    const grp = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.14, len),
      pool.mat(0x1E293B, { roughness: 0.55, emissive: 0x3B82F6, emissiveIntensity: 0.14 })
    );
    deck.receiveShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.04, Math.max(0.4, len - 0.3)),
      pool.mat(0x7C3AED, { emissive: 0x7C3AED, emissiveIntensity: 0.35 })
    );
    stripe.position.y = 0.08;
    grp.add(deck, stripe);
    grp.position.copy(va).add(vb).multiplyScalar(0.5);
    grp.position.y -= 0.24;
    grp.lookAt(vb.x, grp.position.y, vb.z);
    return grp;
  }

  function createParticles(count, spread, color) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = Math.random() * 10 + 0.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: color || 0xC4B5FD, size: 0.15, transparent: true, opacity: 0.55 });
    return new THREE.Points(geo, mat);
  }

  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse((ch) => {
      if (ch.userData && ch.userData.ownMat) ch.userData.ownMat.dispose();
    });
  }

  // ==================== 6. HERO LOBBY & PLAY STAGE ====================
  function mountHero(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    const pool = createPool();
    const reduced = prefersReducedMotion();
    const scene = new THREE.Scene();
    const m = MOOD_PRESETS.cinematic;
    scene.background = new THREE.Color(m.fog);
    scene.fog = new THREE.FogExp2(m.fog, 0.016);

    const w = el.clientWidth || 1200, h = el.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
    camera.position.set(0.6, 5.8, 13.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor(m.fog, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const onContextLost = (e) => {
      e.preventDefault();
      if (typeof opts.onContextLost === "function") opts.onContextLost();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const dome = createSkyDome(m, pool);
    const backdrop = createHorizonBackdrop(pool);
    const hemi = new THREE.HemisphereLight(m.hemiSky, m.hemiGnd, 0.90);
    const sun = new THREE.DirectionalLight(m.sun, 1.45);
    sun.position.set(16, 20, 14); sun.castShadow = true; sun.shadow.mapSize.set(512, 512);
    scene.add(dome, backdrop, hemi, sun);

    const center = buildZone("horizon_overlook", [3.6, 0, 0], pool);
    const islA = buildZone("airport_gate", [-2.2, 0.7, -8.5], pool);
    const islB = buildZone("cafe_table", [5.4, 1.1, -9.4], pool);
    const islC = buildZone("boardroom", [12.0, 0.6, -5.8], pool);
    scene.add(center, islA, islB, islC);
    scene.add(buildBridge([3.6, 0, 0], [-2.2, 0.7, -8.5], pool));
    scene.add(buildBridge([3.6, 0, 0], [5.4, 1.1, -9.4], pool));
    scene.add(buildBridge([3.6, 0, 0], [12.0, 0.6, -5.8], pool));

    const protagonist = createCharacter(BUILTIN_CASTS.jaycent_elyssa.protagonist, pool);
    protagonist.position.set(3.6, 0, 0.8); protagonist.rotation.y = Math.PI;
    scene.add(protagonist);
    const pts = createParticles(70, 28, 0xC4B5FD);
    scene.add(pts);

    let mx = 0, my = 0, targetYaw = Math.PI, raf = 0, disposed = false;
    const onMove = (e) => { mx = (e.clientX / window.innerWidth - 0.5) * 2; my = (e.clientY / window.innerHeight - 0.5) * 2; };
    const onResize = () => {
      if (disposed || !el) return;
      const nw = el.clientWidth || 1200, nh = el.clientHeight || 480;
      camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      animateChar(protagonist, t, false, "look_horizon", reduced);
      if (center.userData.crystal && !reduced) center.userData.crystal.rotation.y = t * 0.8;
      protagonist.rotation.y += (targetYaw - protagonist.rotation.y) * 0.08;
      if (!reduced) pts.rotation.y = t * 0.03;
      const cx = -0.8 + mx * 1.4 + (reduced ? 0 : Math.sin(t * 0.25) * 0.35);
      const cy = 5.8 - my * 0.6;
      camera.position.x += (cx - camera.position.x) * 0.05;
      camera.position.y += (cy - camera.position.y) * 0.05;
      camera.lookAt(1.2, 1.0, -3.8);
      renderer.render(scene, camera);
    };
    tick();

    return {
      lookAtPath(idx) {
        const yaws = [Math.PI + 0.55, Math.PI, Math.PI - 0.65];
        targetYaw = yaws[idx % 3] !== undefined ? yaws[idx % 3] : Math.PI;
      },
      dispose() {
        disposed = true; cancelAnimationFrame(raf);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("resize", onResize);
        renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
        disposeObject(dome);
        pts.geometry.dispose(); pts.material.dispose();
        pool.dispose();
        renderer.dispose();
      },
    };
  }

  function mountPlay(el, initialZone, initialAction, initialMood, initialActor, initialProp, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    const pool = createPool();
    const reduced = prefersReducedMotion();
    const scene = new THREE.Scene();

    const z0 = resolveZone(initialZone, opts.kase, opts.ev);
    const m0Name = resolveMood(initialMood, opts.kase, opts.ev);
    const m0 = MOOD_PRESETS[m0Name] || MOOD_PRESETS.cinematic;
    scene.background = new THREE.Color(m0.fog);
    scene.fog = new THREE.FogExp2(m0.fog, 0.015);

    const w = el.clientWidth || window.innerWidth || 1280, h = el.clientHeight || Math.max(480, (window.innerHeight || 720) - 56);
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 200);
    let viewW = w;
    const applyCameraFraming = (nw, nh) => {
      viewW = nw;
      camera.aspect = nw / nh;
      if (nw >= 1024) {
        // Reserve space for the right floating glass card (~400-460px + 16px margin)
        // so the 3D protagonist, platform, and landmark stay centered in the left open area.
        const cardW = Math.min(460, Math.max(400, Math.round(nw * 0.345)));
        const cardReserve = cardW + 16;
        camera.setViewOffset(nw, nh, Math.round(cardReserve * 0.5), -Math.round(nh * 0.02), nw, nh);
      } else {
        // Mobile/tablet bottom dock leaves top ~38% open: shift 3D stage upward so character stays visible
        camera.setViewOffset(nw, nh, 0, Math.round(nh * 0.16), nw, nh);
      }
      camera.updateProjectionMatrix();
    };
    applyCameraFraming(w, h);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor(m0.fog, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const onContextLost = (e) => {
      e.preventDefault();
      if (typeof opts.onContextLost === "function") opts.onContextLost();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const dome = createSkyDome(m0, pool);
    const backdrop = createHorizonBackdrop(pool);
    const hemi = new THREE.HemisphereLight(m0.hemiSky, m0.hemiGnd, m0.amb);
    const sun = new THREE.DirectionalLight(m0.sun, m0.sunInt);
    sun.position.set(m0.sunPos[0], m0.sunPos[1], m0.sunPos[2]);
    sun.castShadow = true; sun.shadow.mapSize.set(512, 512);
    const rim = new THREE.PointLight(0x7C3AED, 0.9, 24);
    scene.add(dome, backdrop, hemi, sun, rim);

    const zoneNames = Object.keys(ZONE_POS);
    const zoneObjs = {};
    for (const zName of zoneNames) {
      zoneObjs[zName] = buildZone(zName, ZONE_POS[zName], pool);
      scene.add(zoneObjs[zName]);
    }
    const bridges = [];
    for (let i = 0; i < zoneNames.length - 1; i++) {
      const br = buildBridge(ZONE_POS[zoneNames[i]], ZONE_POS[zoneNames[i + 1]], pool);
      bridges.push(br);
      scene.add(br);
    }

    const cast = opts.cast || castForScenario(opts.kase, opts.run);
    const protagonist = createCharacter(cast.protagonist, pool);
    const companion = createCharacter(cast.companion, pool);
    const startP = ZONE_POS[z0] || ZONE_POS.home_desk;
    protagonist.position.set(startP[0], startP[1], startP[2] + 0.65);
    companion.position.set(startP[0] + 1.15, startP[1], startP[2] + 0.65);
    companion.visible = false;
    scene.add(protagonist, companion);

    let propGroup = new THREE.Group();
    scene.add(propGroup);

    const pts = createParticles(70, 48, 0xC4B5FD);
    scene.add(pts);

    let curAction = initialAction || "look_horizon";
    let curActor = resolveActorMode(initialActor, opts.kase, opts.ev);
    let curMood = m0Name;
    let curTension = Number(opts.tension || 0);
    let targetPos = new THREE.Vector3(startP[0], startP[1], startP[2] + 0.65);
    let compTargetPos = new THREE.Vector3(startP[0] + 1.1, startP[1], startP[2] + 0.65);
    let targetMood = m0;
    let rimTargetColor = new THREE.Color(0x7C3AED);
    let hoverBiasX = 0;
    let raf = 0, disposed = false;

    const applyActorAndProp = (zonePos, actorMode, propKind) => {
      curActor = resolveActorMode(actorMode, opts.kase, opts.ev);
      const isDuo = curActor.startsWith("duo");
      companion.visible = isDuo;
      if (curActor === "duo_close") {
        targetPos.set(zonePos[0] - 0.58, zonePos[1], zonePos[2] + 0.65);
        compTargetPos.set(zonePos[0] + 0.58, zonePos[1], zonePos[2] + 0.65);
      } else if (curActor === "duo_tension") {
        targetPos.set(zonePos[0] - 1.18, zonePos[1], zonePos[2] + 0.65);
        compTargetPos.set(zonePos[0] + 1.18, zonePos[1], zonePos[2] + 0.65);
      } else if (curActor === "duo_split") {
        targetPos.set(zonePos[0] - 2.1, zonePos[1], zonePos[2] + 0.55);
        compTargetPos.set(zonePos[0] + 2.1, zonePos[1], zonePos[2] + 0.55);
      } else {
        targetPos.set(zonePos[0], zonePos[1], zonePos[2] + 0.65);
      }
      if (isDuo && companion.position.distanceTo(compTargetPos) > 14) {
        companion.position.copy(compTargetPos);
      }
      scene.remove(propGroup);
      const effRaw = resolveProp(propKind, opts.kase, opts.ev);
      const effectiveProp = effRaw && effRaw !== "none" ? effRaw : (curActor === "duo_close" ? "heart_whole" : curActor === "duo_split" ? "heart_cracked" : "none");
      propGroup = createStoryProp(effectiveProp, pool);
      propGroup.position.set(zonePos[0], zonePos[1] + 2.48, zonePos[2] + 0.85);
      scene.add(propGroup);
    };

    const snapToCurrentStage = (t) => {
      const midX = companion.visible ? (protagonist.position.x + companion.position.x) * 0.5 : protagonist.position.x;
      for (const zName of zoneNames) {
        zoneObjs[zName].visible = Math.abs(zoneObjs[zName].position.x - midX) < 40;
      }
      for (const br of bridges) {
        br.visible = Math.abs(br.position.x - midX) < 40;
      }
      rim.position.set(midX, protagonist.position.y + 2.5, protagonist.position.z + 1.6);
      dome.position.set(midX, protagonist.position.y, protagonist.position.z);
      pts.position.set(midX, 0, protagonist.position.z);

      const framing = cast.protagonist.framingBias || "two_shot_wide";
      const deskZoom = viewW >= 1024 ? 1.8 : 0;
      const baseZ = (curActor === "duo_close" ? 7.5 : curActor === "duo_tension" ? 9.5 : curActor === "duo_split" ? 11.0 : 8.8) + deskZoom;
      const biasZ = framing === "closeup_tense" ? -0.9 : framing === "two_shot_wide" ? 0.6 : 0;
      const biasY = framing === "low_angle_power" ? -0.4 : framing === "high_angle_pressure" ? 0.65 : 0;
      const biasX = framing === "over_shoulder" ? 0.9 : 0;

      camera.position.set(
        midX + 1.2 + biasX + hoverBiasX * 1.1,
        protagonist.position.y + 3.45 + biasY,
        protagonist.position.z + baseZ + biasZ - curTension * 0.6
      );
      camera.lookAt(midX, protagonist.position.y + 0.35, protagonist.position.z - 0.5);
      animateChar(protagonist, t || 0, false, curAction, reduced);
      if (companion.visible) animateChar(companion, (t || 0) + 0.5, false, curActor === "duo_close" ? "talk_table" : "headwind", reduced);
      renderer.render(scene, camera);
    };

    applyActorAndProp(startP, initialActor, initialProp);
    protagonist.position.copy(targetPos);
    protagonist.rotation.y = curActor === "duo_close" ? 0.85 : curActor === "duo_split" ? -1.4 : 0;
    if (companion.visible) {
      companion.position.copy(compTargetPos);
      companion.rotation.y = curActor === "duo_close" ? -0.85 : curActor === "duo_split" ? 1.4 : -0.45;
    }
    snapToCurrentStage(0);

    const onResize = () => {
      if (disposed || !el) return;
      const nw = el.clientWidth || 1280, nh = el.clientHeight || 720;
      if (nw < 10 || nh < 10) return;
      applyCameraFraming(nw, nh);
      renderer.setSize(nw, nh);
      renderer.render(scene, camera);
    };
    window.addEventListener("resize", onResize);
    let ro = null;
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(onResize);
      ro.observe(el);
    }

    const clock = new THREE.Clock();
    const tmpFog = new THREE.Color();
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      // Move protagonist
      const diff = new THREE.Vector3().subVectors(targetPos, protagonist.position);
      const dist = diff.length();
      const walking = !reduced && dist > 0.10;
      if (dist > 0.10) {
        if (reduced) {
          protagonist.position.copy(targetPos);
        } else {
          const speed = Math.min(dist, Math.max(6.0, dist * 1.8) * dt);
          diff.normalize(); protagonist.position.addScaledVector(diff, speed);
          const yaw = Math.atan2(diff.x, diff.z);
          protagonist.rotation.y += (yaw - protagonist.rotation.y) * 0.16;
        }
      } else {
        const idleYaw = curActor === "duo_close" ? 0.85 : curActor === "duo_split" ? -1.4 : hoverBiasX * 0.45;
        protagonist.rotation.y += (idleYaw - protagonist.rotation.y) * 0.1;
      }
      animateChar(protagonist, t, walking, curAction, reduced);

      // Move companion
      if (companion.visible) {
        const cdiff = new THREE.Vector3().subVectors(compTargetPos, companion.position);
        const cdist = cdiff.length();
        const cwalk = !reduced && cdist > 0.10;
        if (cdist > 0.10) {
          if (reduced) {
            companion.position.copy(compTargetPos);
          } else {
            const cspeed = Math.min(cdist, Math.max(5.5, cdist * 1.7) * dt);
            cdiff.normalize(); companion.position.addScaledVector(cdiff, cspeed);
            const cyaw = Math.atan2(cdiff.x, cdiff.z);
            companion.rotation.y += (cyaw - companion.rotation.y) * 0.16;
          }
        } else {
          const cIdle = curActor === "duo_close" ? -0.85 : curActor === "duo_split" ? 1.4 : -0.45;
          companion.rotation.y += (cIdle - companion.rotation.y) * 0.1;
        }
        animateChar(companion, t + 0.5, cwalk, curActor === "duo_close" ? "talk_table" : "headwind", reduced);
      }

      // Floating story prop
      if (propGroup.children.length) {
        propGroup.position.y = targetPos.y + 2.48 + (reduced ? 0 : Math.sin(t * 2.5) * 0.09);
        if (propGroup.userData.kind === "heart_whole") {
          const sc = reduced ? 1 : (1 + Math.sin(t * 3.8) * 0.08);
          propGroup.scale.set(sc, sc, sc);
          if (!reduced) propGroup.rotation.y = Math.sin(t * 1.1) * 0.25;
        } else if (propGroup.userData.kind === "heart_cracked") {
          const gap = 0.24 + (reduced ? 0 : Math.sin(t * 2.2) * 0.05);
          propGroup.userData.hL.position.x = -gap;
          propGroup.userData.hR.position.x = gap;
          if (!reduced) propGroup.rotation.y = Math.sin(t * 0.9) * 0.18;
        } else if (!reduced) {
          propGroup.rotation.y = t * 0.85;
        }
      }

      if (zoneObjs.horizon_overlook && zoneObjs.horizon_overlook.userData.crystal && !reduced) {
        zoneObjs.horizon_overlook.userData.crystal.rotation.y = t * 0.9;
      }

      const midX = companion.visible ? (protagonist.position.x + companion.position.x) * 0.5 : protagonist.position.x;

      // SwiftShader performance: cull distant diorama stages (> 40u away)
      for (const zName of zoneNames) {
        const zg = zoneObjs[zName];
        zg.visible = Math.abs(zg.position.x - midX) < 40;
      }
      for (const br of bridges) {
        br.visible = Math.abs(br.position.x - midX) < 40;
      }

      tmpFog.setHex(targetMood.fog);
      scene.fog.color.lerp(tmpFog, 0.05);
      if (scene.background && scene.background.lerp) scene.background.lerp(tmpFog, 0.05);
      scene.fog.density = 0.014 + curTension * 0.007;
      rim.color.lerp(rimTargetColor, 0.09);
      rim.position.set(midX, protagonist.position.y + 2.5, protagonist.position.z + 1.6);
      dome.position.set(midX, protagonist.position.y, protagonist.position.z);
      pts.position.set(midX, 0, protagonist.position.z);
      if (!reduced) pts.rotation.y = t * 0.025;

      // Viewport-safe framing: desktop centers 3D stage in open left area; mobile keeps characters above bottom dock
      const framing = cast.protagonist.framingBias || "two_shot_wide";
      const deskZoom = viewW >= 1024 ? 1.8 : 0;
      const baseZ = (curActor === "duo_close" ? 7.5 : curActor === "duo_tension" ? 9.5 : curActor === "duo_split" ? 11.0 : 8.8) + deskZoom;
      const biasZ = framing === "closeup_tense" ? -0.9 : framing === "two_shot_wide" ? 0.6 : 0;
      const biasY = framing === "low_angle_power" ? -0.4 : framing === "high_angle_pressure" ? 0.65 : 0;
      const biasX = framing === "over_shoulder" ? 0.9 : 0;

      const camGoal = new THREE.Vector3(
        midX + 1.2 + biasX + hoverBiasX * 1.1 + (reduced ? 0 : Math.sin(t * 0.28) * 0.28),
        protagonist.position.y + 3.45 + biasY,
        protagonist.position.z + baseZ + biasZ - curTension * 0.6
      );
      camera.position.lerp(camGoal, reduced ? 0.2 : 0.075);
      camera.lookAt(midX, protagonist.position.y + 0.35, protagonist.position.z - 0.5);
      renderer.render(scene, camera);
    };
    tick();

    const walkToFn = (zone, action, mood, actorMode, propKind) => {
      const z = resolveZone(zone, opts.kase, opts.ev);
      const p = ZONE_POS[z] || ZONE_POS.transit_bridge;
      curAction = action || "look_horizon";
      curMood = resolveMood(mood, opts.kase, opts.ev);
      applyActorAndProp(p, actorMode, propKind);
      if (MOOD_PRESETS[curMood]) {
        targetMood = MOOD_PRESETS[curMood];
        dome.userData.paint(targetMood);
        if (scene.background) scene.background.setHex(targetMood.fog);
      }
      if (protagonist.position.distanceTo(targetPos) > 10) {
        protagonist.position.set(targetPos.x - 1.1, targetPos.y, targetPos.z);
        if (companion.visible) companion.position.copy(compTargetPos);
        snapToCurrentStage(clock.getElapsedTime());
      }
      applyExpression(protagonist, curMood, "moderate", curTension > 0.45);
      applyExpression(companion, curMood, "moderate", curTension > 0.45);
    };

    return {
      walkTo: walkToFn,
      setZone: walkToFn,
      setTension(t01) {
        curTension = Math.max(0, Math.min(1, Number(t01 || 0)));
        if (curTension > 0.5) rimTargetColor.setHex(0xFF6B5B);
        applyExpression(protagonist, curMood, curTension > 0.5 ? "low" : "moderate", curTension > 0.45);
        applyExpression(companion, curMood, curTension > 0.5 ? "low" : "moderate", curTension > 0.45);
      },
      preview(react, idx) {
        hoverBiasX = idx === 0 ? -1 : idx === 2 ? 1 : 0;
        if (react === "up" || react === "high") rimTargetColor.setHex(0x10B981);
        else if (react === "down" || react === "low") rimTargetColor.setHex(0xFF6B5B);
        else if (react === "mix" || react === "moderate") rimTargetColor.setHex(0xF59E0B);
        else rimTargetColor.setHex(0x7C3AED);
        applyExpression(protagonist, curMood, react, curTension > 0.45);
      },
      dispose() {
        disposed = true; cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        if (ro) ro.disconnect();
        renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
        disposeObject(dome);
        pts.geometry.dispose(); pts.material.dispose();
        pool.dispose();
        renderer.dispose();
      },
    };
  }

  window.WhatIfWorld3D = {
    available,
    mountHero,
    mountPlay,
    ZONES: Object.keys(ZONE_POS),
    ALL_ZONES: Object.keys(ZONE_POS),
    resolveZone,
    resolveMood,
    resolveActorMode,
    resolveProp,
    normalizeSceneSpec,
  };
})();
