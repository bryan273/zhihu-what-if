/* WHAT IF v15 - Sunroom + Multicolor Ombre 3D Diorama Worlds, Articulated Stylized Cast,
 * Real Multi-Waypoint Movement + Interaction Gestures, and 5-Shot Cinematic Camera Rig.
 * Zero em dashes. Pure Three.js procedural anatomy + SwiftShader-safe pooling & culling. */
(function () {
  "use strict";

  // ==================== 1. SUNROOM + MULTICOLOR OMBRE PALETTE & CAST REGISTRY ====================
  const PAL = {
    zhihuBlue:   0x1772F6,
    cobalt:      0x2878E8,
    ombreIndigo: 0x7C83D8,
    ombrePeach:  0xE8C69B,
    ombreApricot:0xE8A78F,
    persimmon:   0xE98770,
    roseMauve:   0xD9A6B8,
    softOchre:   0xD9B96F,
    sageMist:    0xA6B8B0,
    sunroom:     0xF3E9DC,
    warmLinen:   0xFAF7F1,
    afterglow:   0xE9DDE4,
    inkPlum:     0x231E29,
    cloudIvory:  0xFAF7F1,
    horizon:     0x7BA9BD,
    afterHrs:    0x5B5EA6,
    lilacMist:   0xA58BC4,
    warmAmber:   0xE8B28B,
    sunGold:     0xE9D4A5,
  };

  const SILHOUETTES = ["tall_lean", "broad_exec", "compact_energetic", "relaxed_soft", "athletic"];
  const AGE_GROUPS = ["young_adult", "mid_career", "senior_exec", "elder"];
  const FACE_SHAPES = ["oval", "angular", "round", "square"];
  const SKIN_TONES = ["#F7DFCE", "#ECC7AA", "#DFB38D", "#C8936C", "#A6734E", "#855638", "#633D26"];
  const HAIR_STYLES = [
    "cropped_side", "executive_sweep", "bob_cut", "long_waves",
    "high_bun", "messy_tech", "ponytail", "receding_silver",
  ];
  const HAIR_COLORS = ["#231F20", "#342824", "#52301C", "#784421", "#3D2B24", "#57534E", "#D6CFC7"];
  const OUTFIT_STYLES = [
    "tailored_blazer", "hoodie_layers", "trench_coat", "cardigan_knit",
    "apron_craft", "turtleneck_minimal", "lab_coat", "button_down",
  ];

  // Zero purple capsules: 10 curated Sunroom After Hours editorial wardrobes
  const OUTFIT_PALETTES = [
    { primary: 0x2878E8, secondary: 0xF8F4EE, accent: 0xE98770, pants: 0x303342, shoes: 0x4A3525 }, // Cobalt + Cloud Ivory + Persimmon
    { primary: 0xC89B6E, secondary: 0xF8F4EE, accent: 0x2878E8, pants: 0x3E4352, shoes: 0x5C3D2E }, // Warm Camel + Ivory + Cobalt
    { primary: 0xD9745B, secondary: 0xF3E9DC, accent: 0x303342, pants: 0x3A3F4E, shoes: 0x2F323D }, // Persimmon Terracotta + Sunroom
    { primary: 0x628578, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0x364240, shoes: 0x523A28 }, // Sage Olive + Ivory + Ochre
    { primary: 0xBA778E, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0x303342, shoes: 0x462E35 }, // Rose Mauve + Ivory + Ochre
    { primary: 0x303342, secondary: 0xE8B28B, accent: 0x2878E8, pants: 0xD4C3AE, shoes: 0x303342 }, // Ink Plum + Warm Chino + Cobalt
    { primary: 0xD9B96F, secondary: 0xF8F4EE, accent: 0x2878E8, pants: 0x2E476B, shoes: 0x5A3E2B }, // Soft Ochre Knit + Raw Denim
    { primary: 0x8F5339, secondary: 0x7BA9BD, accent: 0xE9D4A5, pants: 0x393E4C, shoes: 0x4A2E20 }, // Espresso Craft + Chambray
    { primary: 0x4B7F91, secondary: 0xF3E9DC, accent: 0xE98770, pants: 0x303342, shoes: 0x4A382E }, // Horizon Slate + Sunroom + Persimmon
    { primary: 0xEAE0D2, secondary: 0x2878E8, accent: 0xE98770, pants: 0x384152, shoes: 0x594031 }, // Warm Stone Coat + Cobalt + Persimmon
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
  const SHOT_MODES = [
    "wide_establishing", "medium_interaction", "ots_dialogue", "closeup_reaction", "tracking_pan",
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
    const s = String(lang || "").trim().toLowerCase().replace(/_/g, "-");
    if (!s) return "en";
    const base = s.split("-")[0];
    if (base === "in") return "id";
    if (["en", "zh", "vi", "id", "ja", "ko", "es", "fr", "de"].includes(base)) return base;
    return "en";
  }

  function makeSpec(partial, lang) {
    const pal = partial.pal || OUTFIT_PALETTES[0];
    const L = normLangCode(lang);
    const names = partial.names || null;
    const resolvedName = (names && (names[L] || names.en)) || partial.name || "Protagonist";
    const hSeed = hashStr(partial.id || resolvedName);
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
        eyeColor: ["#3B281E", "#4A3728", "#2B4C65", "#4D5D53"][hSeed % 4],
        brows: "flat",
        mouth: "neutral",
        beard: "none",
      }, partial.face || {}),
      hair: Object.assign({
        style: "cropped_side",
        color: "#231F20",
      }, partial.hair || {}),
      outfit: Object.assign({
        style: "tailored_blazer",
        primary: pal.primary,
        secondary: pal.secondary,
        accent: pal.accent,
        pants: pal.pants || 0x303342,
        shoes: pal.shoes || 0x4A3525,
        lowerStyle: partial.lowerStyle || "trousers",
      }, partial.outfit || {}),
      accessories: Array.isArray(partial.accessories) ? partial.accessories.slice(0, 3) : [],
      framingBias: partial.framingBias || "two_shot_wide",
    };
  }

  const BUILTIN_CASTS = {
    accounting_to_dev: {
      protagonist: {
        id: "textile_intern", name: "You", names: { en: "You", zh: "你", vi: "Bạn", id: "Anda", ja: "あなた", ko: "당신", es: "Tú", fr: "Vous", de: "Du" },
        role: "analyst", ageGroup: "young_adult",
        silhouette: "compact_energetic", personality: "ambitious",
        face: { shape: "oval", skinTone: "#ECC7AA", brows: "expressive", mouth: "tense_line", beard: "none" },
        hair: { style: "messy_tech", color: "#2A211D" },
        outfit: { style: "cardigan_knit", primary: 0x3F7D58, secondary: 0xFAF7F1, accent: 0xE8592C, pants: 0x303342, shoes: 0x4A3525 },
        accessories: ["glasses_round", "satchel"],
        framingBias: "over_shoulder",
      },
      companion: {
        id: "tech_mentor", name: "Tech Lead Chen", names: { en: "Tech Lead Chen", zh: "陈工", vi: "Kỹ sư trưởng Trần", id: "Tech Lead Chen", ja: "陳リード", ko: "천 테크리드", es: "Tech Lead Chen", fr: "Tech Lead Chen", de: "Tech Lead Chen" },
        role: "manager", ageGroup: "mid_career",
        silhouette: "tall_lean", personality: "reserved",
        face: { shape: "angular", skinTone: "#DFB38D", brows: "furrowed", mouth: "neutral", beard: "trimmed" },
        hair: { style: "cropped_side", color: "#231F20" },
        outfit: { style: "button_down", primary: 0xE8592C, secondary: 0xFAF7F1, accent: 0xD9B96F, pants: 0x303342, shoes: 0x3D2E24 },
        accessories: ["glasses_rect", "lanyard_badge", "folder_folio"],
        framingBias: "two_shot_wide",
      },
    },
    jaycent_elyssa: {
      protagonist: {
        id: "jaycent_huang", name: "Jaycent", names: { en: "Jaycent", zh: "杰森", vi: "Jaycent" },
        role: "entrepreneur", ageGroup: "senior_exec",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#DFB38D", brows: "furrowed", mouth: "tense_line", beard: "none" },
        hair: { style: "receding_silver", color: "#B8B2AA" },
        outfit: { style: "turtleneck_minimal", primary: 0x303342, secondary: 0x2878E8, accent: 0xD9B96F, pants: 0xD6C7B4, shoes: 0x303342 },
        accessories: ["glasses_rect", "watch_gold"],
        framingBias: "low_angle_power",
      },
      companion: {
        id: "elyssa_huang", name: "Elyssa", names: { en: "Elyssa", zh: "埃莉萨", vi: "Elyssa" },
        role: "investor", ageGroup: "mid_career",
        silhouette: "tall_lean", personality: "ambitious",
        face: { shape: "angular", skinTone: "#ECC7AA", brows: "arched", mouth: "confident_smile", beard: "none" },
        hair: { style: "bob_cut", color: "#231F20" },
        outfit: { style: "tailored_blazer", primary: 0xBA5A6A, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0x303342, shoes: 0x462E35, lowerStyle: "skirt_tailored" },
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
        hair: { style: "messy_tech", color: "#4A3222" },
        outfit: { style: "hoodie_layers", primary: 0x2878E8, secondary: 0xF3E9DC, accent: 0xE98770, pants: 0x363D4E, shoes: 0xF8F4EE },
        accessories: ["lanyard_badge", "satchel"],
        framingBias: "closeup_tense",
      },
      companion: {
        id: "board_chair", name: "Board Chair", names: { en: "Board Chair", zh: "董事会主席", vi: "Chủ tịch HĐQT", id: "Ketua Dewan", ja: "取締役会議長", ko: "이사회 의장", es: "Presidente del Consejo", fr: "Président du conseil", de: "Aufsichtsratsvorsitzender" },
        role: "regulator", ageGroup: "elder",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#DFB38D", brows: "furrowed", mouth: "neutral", beard: "gray_goatee" },
        hair: { style: "receding_silver", color: "#D6CFC7" },
        outfit: { style: "trench_coat", primary: 0xC49A6C, secondary: 0xF8F4EE, accent: 0xE98770, pants: 0x303342, shoes: 0x4A3525 },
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
        hair: { style: "cropped_side", color: "#342824" },
        outfit: { style: "tailored_blazer", primary: 0x303342, secondary: 0xF8F4EE, accent: 0xE98770, pants: 0x424B5C, shoes: 0x303342 },
        accessories: ["watch_gold"],
        framingBias: "over_shoulder",
      },
      companion: {
        id: "dana_cfo", name: "CFO Dana", names: { en: "CFO Dana", zh: "CFO 达娜", vi: "CFO Dana" },
        role: "manager", ageGroup: "mid_career",
        silhouette: "compact_energetic", personality: "anxious",
        face: { shape: "round", skinTone: "#C8936C", brows: "furrowed", mouth: "worried_arc", beard: "none" },
        hair: { style: "high_bun", color: "#231F20" },
        outfit: { style: "button_down", primary: 0x2878E8, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0xD8C8B4, shoes: 0x4A3525, lowerStyle: "skirt_tailored" },
        accessories: ["glasses_rect", "folder_folio", "lanyard_badge"],
        framingBias: "two_shot_wide",
      },
    },
    aging_parents: {
      protagonist: {
        id: "caregiver", name: "You", names: { en: "You", zh: "你", vi: "Bạn", id: "Anda", ja: "あなた", ko: "당신", es: "Tú", fr: "Vous", de: "Du" },
        role: "family", ageGroup: "mid_career",
        silhouette: "relaxed_soft", personality: "anxious",
        face: { shape: "oval", skinTone: "#ECC7AA", brows: "expressive", mouth: "worried_arc", beard: "none" },
        hair: { style: "ponytail", color: "#342824" },
        outfit: { style: "cardigan_knit", primary: 0x628578, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0x3A4352, shoes: 0x5C3D2E },
        accessories: ["scarf_knit", "satchel"],
        framingBias: "two_shot_wide",
      },
      companion: {
        id: "elder_parent", name: "Parent", names: { en: "Parent", zh: "父母", vi: "Cha mẹ", id: "Orang Tua", ja: "親", ko: "부모님", es: "Padres", fr: "Parent", de: "Elternteil" },
        role: "parent", ageGroup: "elder",
        silhouette: "relaxed_soft", personality: "reserved",
        face: { shape: "round", skinTone: "#DFB38D", brows: "flat", mouth: "neutral", beard: "none" },
        hair: { style: "receding_silver", color: "#D6CFC7" },
        outfit: { style: "cardigan_knit", primary: 0xB86B52, secondary: 0xF3E9DC, accent: 0xD9B96F, pants: 0x4A443F, shoes: 0x3D2E24 },
        accessories: ["glasses_round", "scarf_knit"],
        framingBias: "two_shot_wide",
      },
    },
    brick_cafe: {
      protagonist: {
        id: "cafe_owner", name: "Founder", names: { en: "Founder", zh: "店主", vi: "Chủ quán", id: "Pendiri", ja: "店主", ko: "창업자", es: "Fundador", fr: "Fondateur", de: "Gründer" },
        role: "freelancer", ageGroup: "young_adult",
        silhouette: "compact_energetic", personality: "friendly",
        face: { shape: "round", skinTone: "#C8936C", brows: "expressive", mouth: "confident_smile", beard: "none" },
        hair: { style: "high_bun", color: "#231F20" },
        outfit: { style: "apron_craft", primary: 0x8F5339, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0x2E476B, shoes: 0x4A2E20 },
        accessories: ["watch_gold"],
        framingBias: "two_shot_wide",
      },
      companion: {
        id: "landlord_partner", name: "Partner", names: { en: "Partner", zh: "合伙人", vi: "Đối tác", id: "Rekan", ja: "パートナー", ko: "파트너", es: "Socio", fr: "Partenaire", de: "Partner" },
        role: "partner", ageGroup: "mid_career",
        silhouette: "tall_lean", personality: "defensive",
        face: { shape: "angular", skinTone: "#ECC7AA", brows: "furrowed", mouth: "tense_line", beard: "trimmed" },
        hair: { style: "executive_sweep", color: "#52301C" },
        outfit: { style: "button_down", primary: 0x4B7F91, secondary: 0xF3E9DC, accent: 0xE98770, pants: 0x303342, shoes: 0x4A3525 },
        accessories: ["folder_folio"],
        framingBias: "over_shoulder",
      },
    },
    phd_work: {
      protagonist: {
        id: "researcher", name: "Researcher", names: { en: "Researcher", zh: "研究员", vi: "Nghiên cứu sinh", id: "Peneliti", ja: "研究者", ko: "연구원", es: "Investigador", fr: "Chercheur", de: "Forschende" },
        role: "student", ageGroup: "young_adult",
        silhouette: "tall_lean", personality: "reserved",
        face: { shape: "oval", skinTone: "#DFB38D", brows: "flat", mouth: "neutral", beard: "none" },
        hair: { style: "messy_tech", color: "#231F20" },
        outfit: { style: "lab_coat", primary: 0xF4EFE6, secondary: 0x2878E8, accent: 0xD9B96F, pants: 0x384152, shoes: 0x594031 },
        accessories: ["glasses_round", "lanyard_badge", "satchel"],
        framingBias: "over_shoulder",
      },
      companion: {
        id: "pi_advisor", name: "Advisor", names: { en: "Advisor", zh: "导师", vi: "Cố vấn", id: "Pembimbing", ja: "指導教員", ko: "지도교수", es: "Asesor", fr: "Directeur", de: "Betreuer" },
        role: "manager", ageGroup: "senior_exec",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#A6734E", brows: "arched", mouth: "neutral", beard: "trimmed" },
        hair: { style: "receding_silver", color: "#B8B2AA" },
        outfit: { style: "tailored_blazer", primary: 0x628578, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0x303342, shoes: 0x4A3525 },
        accessories: ["glasses_rect", "folder_folio"],
        framingBias: "high_angle_pressure",
      },
    },
    toxic_boss: {
      protagonist: {
        id: "employee_lead", name: "Lead", names: { en: "Lead", zh: "负责人", vi: "Trưởng nhóm", id: "Pemimpin Tim", ja: "リーダー", ko: "팀장", es: "Líder", fr: "Responsable", de: "Teamleitung" },
        role: "employee", ageGroup: "mid_career",
        silhouette: "compact_energetic", personality: "defensive",
        face: { shape: "oval", skinTone: "#ECC7AA", brows: "furrowed", mouth: "tense_line", beard: "none" },
        hair: { style: "bob_cut", color: "#52301C" },
        outfit: { style: "button_down", primary: 0x2878E8, secondary: 0xF8F4EE, accent: 0xD9B96F, pants: 0xD4C3AE, shoes: 0x4A3525 },
        accessories: ["lanyard_badge", "headset"],
        framingBias: "high_angle_pressure",
      },
      companion: {
        id: "micromanager", name: "Director", names: { en: "Director", zh: "总监", vi: "Giám đốc", id: "Direktur", ja: "部長", ko: "이사", es: "Director", fr: "Directeur", de: "Direktor" },
        role: "manager", ageGroup: "senior_exec",
        silhouette: "broad_exec", personality: "authoritative",
        face: { shape: "square", skinTone: "#F7DFCE", brows: "furrowed", mouth: "tense_line", beard: "trimmed" },
        hair: { style: "executive_sweep", color: "#342824" },
        outfit: { style: "tailored_blazer", primary: 0x303342, secondary: 0xE8B28B, accent: 0xE98770, pants: 0x303342, shoes: 0x231F20 },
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
    if (/父亲|爸爸|father|dad|\bcha\b|\bbố\b/.test(blob)) return { role: "parent", age: "elder", names: { en: "Father", zh: "父亲", vi: "Cha", id: "Ayah", ja: "父", ko: "아버지", es: "Padre", fr: "Père", de: "Vater" } };
    if (/母亲|妈妈|mother|mom|\bmẹ\b|\bmá\b/.test(blob)) return { role: "parent", age: "elder", names: { en: "Mother", zh: "母亲", vi: "Mẹ", id: "Ibu", ja: "母", ko: "어머니", es: "Madre", fr: "Mère", de: "Mutter" } };
    if (/父母|爸妈|parents|cha mẹ|bố mẹ/.test(blob)) return { role: "parent", age: "elder", names: { en: "Parents", zh: "父母", vi: "Cha mẹ", id: "Orang Tua", ja: "両親", ko: "부모님", es: "Padres", fr: "Parents", de: "Eltern" } };
    if (/未婚妻|fiancée|fiance|hôn thê/.test(blob)) return { role: "partner", age: "young_adult", names: { en: "Fiancée", zh: "未婚妻", vi: "Hôn thê", id: "Tunangan", ja: "婚約者", ko: "약혼녀", es: "Prometida", fr: "Fiancée", de: "Verlobte" } };
    if (/未婚夫|hôn phu/.test(blob)) return { role: "partner", age: "young_adult", names: { en: "Fiancé", zh: "未婚夫", vi: "Hôn phu", id: "Tunangan", ja: "婚約者", ko: "약혼남", es: "Prometido", fr: "Fiancé", de: "Verlobter" } };
    if (/妻子|太太|wife|\bvợ\b/.test(blob)) return { role: "partner", age: "mid_career", names: { en: "Spouse", zh: "妻子", vi: "Vợ", id: "Pasangan", ja: "配偶者", ko: "배우자", es: "Esposa", fr: "Épouse", de: "Partnerin" } };
    if (/丈夫|老公|husband|chồng/.test(blob)) return { role: "partner", age: "mid_career", names: { en: "Spouse", zh: "丈夫", vi: "Chồng", id: "Pasangan", ja: "配偶者", ko: "배우자", es: "Esposo", fr: "Époux", de: "Partner" } };
    if (/伴侣|partner|girlfriend|boyfriend|女友|男友|người yêu|bạn đời/.test(blob)) return { role: "partner", age: "mid_career", names: { en: "Partner", zh: "伴侣", vi: "Bạn đời", id: "Pasangan", ja: "パートナー", ko: "파트너", es: "Pareja", fr: "Partenaire", de: "Partner" } };
    if (/合伙人|联合创始人|cofounder|co-founder|đồng sáng lập/.test(blob)) return { role: "entrepreneur", age: "mid_career", names: { en: "Co-founder", zh: "合伙人", vi: "Đồng sáng lập", id: "Rekan Pendiri", ja: "共同創業者", ko: "공동창업자", es: "Cofundador", fr: "Cofondateur", de: "Mitgründer" } };
    if (/导师|教授|advisor|mentor|professor|giảng viên|cố vấn/.test(blob)) return { role: "manager", age: "senior_exec", names: { en: "Advisor", zh: "导师", vi: "Cố vấn", id: "Pembimbing", ja: "メンター", ko: "멘토", es: "Asesor", fr: "Conseiller", de: "Mentor" } };
    if (/投资人|风投|investor|nhà đầu tư/.test(blob)) return { role: "investor", age: "senior_exec", names: { en: "Investor", zh: "投资人", vi: "Nhà đầu tư", id: "Investor", ja: "投資家", ko: "투자자", es: "Inversor", fr: "Investisseur", de: "Investor" } };
    if (/老板|领导|总监|经理|boss|director|manager|sếp|giám đốc/.test(blob)) return { role: "manager", age: "senior_exec", names: { en: "Manager", zh: "上司", vi: "Quản lý", id: "Manajer", ja: "上司", ko: "매니저", es: "Gerente", fr: "Responsable", de: "Leitung" } };
    if (/招聘|猎头|HR|recruiter|tuyển dụng/i.test(blob)) return { role: "manager", age: "mid_career", names: { en: "Recruiter", zh: "招聘官", vi: "Nhà tuyển dụng", id: "Perekrut", ja: "採用担当", ko: "채용 담당자", es: "Reclutador", fr: "Recruteur", de: "Recruiter" } };
    if (/家人|家庭|family|gia đình/.test(blob)) return { role: "parent", age: "elder", names: { en: "Family", zh: "家人", vi: "Gia đình", id: "Keluarga", ja: "家族", ko: "가족", es: "Familia", fr: "Famille", de: "Familie" } };
    if (role1 === "student") return { role: "manager", age: "senior_exec", names: { en: "Advisor", zh: "导师", vi: "Cố vấn", id: "Pembimbing", ja: "メンター", ko: "멘토", es: "Asesor", fr: "Conseiller", de: "Mentor" } };
    if (role1 === "entrepreneur") return { role: "entrepreneur", age: "mid_career", names: { en: "Co-founder", zh: "合伙人", vi: "Đồng sáng lập", id: "Rekan Pendiri", ja: "共同創業者", ko: "공동창업자", es: "Cofundador", fr: "Cofondateur", de: "Mitgründer" } };
    if (role1 === "family") return { role: "parent", age: "elder", names: { en: "Family", zh: "家人", vi: "Gia đình", id: "Keluarga", ja: "家族", ko: "가족", es: "Familia", fr: "Famille", de: "Familie" } };
    if (role1 === "partner") return { role: "partner", age: "mid_career", names: { en: "Partner", zh: "伴侣", vi: "Bạn đời", id: "Pasangan", ja: "パートナー", ko: "파트너", es: "Pareja", fr: "Partenaire", de: "Partner" } };
    if (role1 === "investor") return { role: "investor", age: "senior_exec", names: { en: "Investor", zh: "投资人", vi: "Nhà đầu tư", id: "Investor", ja: "投資家", ko: "투자자", es: "Inversor", fr: "Investisseur", de: "Investor" } };
    if (role1 === "engineer" || role1 === "manager") return { role: "manager", age: "senior_exec", names: { en: "Lead", zh: "主管", vi: "Trưởng nhóm", id: "Pemimpin Tim", ja: "リーダー", ko: "팀장", es: "Líder", fr: "Responsable", de: "Leitung" } };
    return { role: "partner", age: "mid_career", names: { en: "Counterpart", zh: "同行者", vi: "Đối tác", id: "Rekan", ja: "相手", ko: "상대방", es: "Contraparte", fr: "Interlocuteur", de: "Gegenüber" } };
  }

  function outfitPoolForRole(role) {
    if (role === "student") return ["hoodie_layers", "cardigan_knit", "trench_coat", "button_down"];
    if (role === "engineer") return ["hoodie_layers", "turtleneck_minimal", "button_down", "cardigan_knit"];
    if (role === "entrepreneur") return ["turtleneck_minimal", "tailored_blazer", "hoodie_layers", "button_down"];
    if (role === "family" || role === "partner") return ["cardigan_knit", "trench_coat", "button_down", "hoodie_layers"];
    if (role === "freelancer") return ["apron_craft", "cardigan_knit", "trench_coat", "hoodie_layers"];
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
      names: { en: "You", zh: "你", vi: "Bạn", id: "Anda", ja: "あなた", ko: "당신", es: "Tú", fr: "Vous", de: "Du" },
      role: role1,
      ageGroup: age1,
      silhouette: pick1.silhouette,
      personality: pick1.personality,
      face: face1,
      hair: {
        style: age1 === "elder" ? "receding_silver" : pick1.hair,
        color: age1 === "elder" ? "#D6CFC7" : HAIR_COLORS[(h1 >>> 7) % (HAIR_COLORS.length - 1)],
      },
      outfit: {
        style: pick1.outfit,
        primary: pick1.pal.primary,
        secondary: pick1.pal.secondary,
        accent: pick1.pal.accent,
        pants: pick1.pal.pants,
        shoes: pick1.pal.shoes,
        lowerStyle: (pick1.hair === "long_waves" || pick1.hair === "bob_cut") && h1 % 3 === 0 ? "skirt_tailored" : "trousers",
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
        color: age2 === "elder" ? "#D6CFC7" : HAIR_COLORS[(h2 >>> 5) % (HAIR_COLORS.length - 1)],
      },
      outfit: {
        style: pick2.outfit,
        primary: pick2.pal.primary,
        secondary: pick2.pal.secondary,
        accent: pick2.pal.accent,
        pants: pick2.pal.pants,
        shoes: pick2.pal.shoes,
        lowerStyle: (pick2.hair === "bob_cut" || pick2.hair === "high_bun") && h2 % 2 === 0 ? "skirt_tailored" : "trousers",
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
        if (spec.name === "You") nextName = { en: "You", zh: "你", vi: "Bạn", id: "Anda", ja: "あなた", ko: "당신", es: "Tú", fr: "Vous", de: "Du" }[L] || "You";
        else if (spec.name === "Counterpart") {
          const cn = companionRoleAndNames(scenarioTextBlob(kase), roleFromScenario(kase)).names;
          nextName = cn[L] || cn.en;
        }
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
    if (BUILTIN_CASTS[cid]) {
      const pOver = (kase && kase.characters && kase.characters.protagonist && kase.characters.protagonist.outfit) ? kase.characters.protagonist : {};
      const cOver = (kase && kase.characters && kase.characters.companion && kase.characters.companion.outfit) ? kase.characters.companion : {};
      cast = {
        protagonist: makeSpec(Object.assign({}, BUILTIN_CASTS[cid].protagonist, pOver), L),
        companion: makeSpec(Object.assign({}, BUILTIN_CASTS[cid].companion, cOver), L),
      };
    } else if (kase && kase.characters && kase.characters.protagonist) {
      cast = {
        protagonist: makeSpec(kase.characters.protagonist, L),
        companion: makeSpec(kase.characters.companion || buildDynamicPair(kase, ev, choice, L).companion, L),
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
    OUTFIT_STYLES, OUTFIT_PALETTES, ACCESSORIES, PERSONALITIES, FRAMINGS,
    sessionLock, castForScenario, localizeCast, recordCastHistory, makeSpec,
  };

  // ==================== 2. SUNROOM + MULTICOLOR OMBRE MOODS, STAGES & WAYPOINTS ====================
  // Warm, luminous, art-directed lighting with #FAF7F1 / #E8C69B / #D9A6B8 / #7C83D8 rim accents
  const MOOD_PRESETS = {
    dawn:      { top: 0x7C83D8, mid: 0xD9A6B8, bot: 0xE8C69B, fog: 0xF5EFE6, hemiSky: 0xFAF7F1, hemiGnd: 0xB89F8D, sun: 0xFFE3BC, sunInt: 1.56, amb: 0.88, sunPos: [18, 15, 14], shaftOp: 0.22, lampInt: 0.45, rim: 0xE8C69B },
    day:       { top: 0x7C83D8, mid: 0xA58BC4, bot: 0xFAF7F1, fog: 0xF3EEE6, hemiSky: 0xFFFFFF, hemiGnd: 0xC2B6A6, sun: 0xFFF5E4, sunInt: 1.58, amb: 0.90, sunPos: [16, 24, 15], shaftOp: 0.20, lampInt: 0.25, rim: 0xE8C69B },
    dusk:      { top: 0x7C83D8, mid: 0xD9A6B8, bot: 0xE8A78F, fog: 0xF2E3DC, hemiSky: 0xFFEAD2, hemiGnd: 0x9C838C, sun: 0xF2A679, sunInt: 1.50, amb: 0.84, sunPos: [-18, 13, 14], shaftOp: 0.25, lampInt: 0.78, rim: 0xD9A6B8 },
    night:     { top: 0x494C8E, mid: 0xA58BC4, bot: 0xE8C69B, fog: 0xE5DCE6, hemiSky: 0xFAF7F1, hemiGnd: 0x7A6F84, sun: 0xF5C794, sunInt: 1.32, amb: 0.82, sunPos: [-14, 16, 14], shaftOp: 0.14, lampInt: 1.00, rim: 0x7C83D8 },
    cinematic: { top: 0x7C83D8, mid: 0xD9A6B8, bot: 0xE8C69B, fog: 0xF6EFE7, hemiSky: 0xFAF7F1, hemiGnd: 0xAE9998, sun: 0xFFE4BE, sunInt: 1.56, amb: 0.88, sunPos: [16, 17, 14], shaftOp: 0.24, lampInt: 0.55, rim: 0xE8C69B },
    storm:     { top: 0x5B5EA6, mid: 0xA6B8B0, bot: 0xFAF7F1, fog: 0xE2E5E4, hemiSky: 0xFAF7F1, hemiGnd: 0x838D8E, sun: 0xF4E6CE, sunInt: 1.28, amb: 0.82, sunPos: [12, 20, 14], shaftOp: 0.12, lampInt: 0.82, rim: 0x7C83D8 },
    overcast:  { top: 0x7BA9BD, mid: 0xA58BC4, bot: 0xFAF7F1, fog: 0xECE8E2, hemiSky: 0xFFFFFF, hemiGnd: 0x959B9D, sun: 0xFFF0D8, sunInt: 1.36, amb: 0.86, sunPos: [12, 22, 14], shaftOp: 0.14, lampInt: 0.65, rim: 0xD9A6B8 },
    love:      { top: 0x7C83D8, mid: 0xD9A6B8, bot: 0xE8C69B, fog: 0xF5E7E3, hemiSky: 0xFAF7F1, hemiGnd: 0xB58996, sun: 0xF2A987, sunInt: 1.50, amb: 0.88, sunPos: [-14, 15, 14], shaftOp: 0.24, lampInt: 0.72, rim: 0xD9A6B8 },
  };

  // 18 architectural diorama worlds spaced 20u along X
  const ZONE_POS = {
    night_apartment:   [-160, 0.2,  0.4],
    startup_apartment: [-140, 0.3, -0.3],
    home_desk:         [-120, 0.0, -0.4],
    studio:            [-100, 0.2,  0.3],
    cafe_table:        [ -80, 0.3,  0.5],
    hearth:            [ -60, 0.4, -0.2],
    archive:           [ -40, 0.5,  0.4],
    ledger:            [ -20, 0.5, -0.4],
    transit_bridge:    [   0, 0.6, -0.8],
    harbor:            [  20, 0.7,  0.4],
    office_tower:      [  40, 0.9,  0.3],
    boardroom:         [  60, 1.1, -0.4],
    penthouse:         [  80, 1.3,  0.4],
    senate:            [ 100, 1.4, -0.3],
    campus_quad:       [ 120, 1.5, -0.6],
    lab:               [ 140, 1.7,  0.3],
    airport_gate:      [ 160, 1.9,  0.5],
    horizon_overlook:  [ 180, 2.2, -0.9],
  };

  // Collision-free walkable waypoints per stage in local coordinates (spanning ~2.4u - 3.8u)
  const ZONE_WAYPOINTS = {
    default: {
      threshold:   [-2.05, 0,  1.05],
      center:      [-0.15, 0,  0.82],
      focal_left:  [-1.55, 0, -0.18],
      desk_prop:   [ 0.15, 0, -0.42],
      focal_right: [ 1.55, 0, -0.12],
      npc_mark:    [ 1.12, 0,  0.52],
    },
    airport_gate: {
      threshold:   [-2.20, 0,  1.08],
      center:      [-0.25, 0,  0.84],
      focal_left:  [-1.65, 0, -0.25], // Departure board gaze point
      desk_prop:   [ 0.20, 0, -0.52], // Boarding gate kiosk
      focal_right: [ 1.50, 0,  0.05], // Luggage & tarmac window
      npc_mark:    [ 1.18, 0,  0.58],
    },
    campus_quad: {
      threshold:   [-2.10, 0,  1.10],
      center:      [-0.10, 0,  0.85],
      focal_left:  [-1.55, 0, -0.20], // Quad stone bench & olive tree
      desk_prop:   [ 0.05, 0, -0.55], // Colonnade steps & notice board
      focal_right: [ 1.60, 0, -0.15], // Library arch walkway
      npc_mark:    [ 1.15, 0,  0.52],
    },
    cafe_table: {
      threshold:   [-2.05, 0,  1.05],
      center:      [-0.35, 0,  0.85],
      focal_left:  [-1.55, 0, -0.15], // Sunlit cafe window nook
      desk_prop:   [-0.15, 0, -0.35], // Bistro round table
      focal_right: [ 1.45, 0, -0.25], // Espresso bar counter
      npc_mark:    [ 0.92, 0,  0.42],
    },
    hearth: {
      threshold:   [-2.10, 0,  1.08],
      center:      [-0.25, 0,  0.86],
      focal_left:  [-1.55, 0, -0.18], // Sunlit window armchair
      desk_prop:   [ 0.00, 0, -0.32], // Family walnut table
      focal_right: [ 1.55, 0, -0.18], // Framed heirloom credenza
      npc_mark:    [ 1.05, 0,  0.48],
    },
    office_tower: {
      threshold:   [-2.15, 0,  1.05],
      center:      [-0.20, 0,  0.82],
      focal_left:  [-1.65, 0, -0.28], // Glass skyline curtain wall
      desk_prop:   [ 0.10, 0, -0.45], // Honey-oak executive desk
      focal_right: [ 1.65, 0, -0.18], // Strategy glass board & plant
      npc_mark:    [ 1.15, 0,  0.52],
    },
    boardroom: {
      threshold:   [-2.20, 0,  1.08],
      center:      [-0.30, 0,  0.88],
      focal_left:  [-1.75, 0, -0.22], // Head of boardroom table
      desk_prop:   [ 0.05, 0, -0.28], // Term-sheet table side
      focal_right: [ 1.70, 0, -0.22], // Presentation screen wall
      npc_mark:    [ 1.22, 0,  0.55],
    },
    transit_bridge: {
      threshold:   [-2.35, 0,  0.95],
      center:      [-0.25, 0,  0.68],
      focal_left:  [-1.75, 0, -0.32], // West promenade overlook
      desk_prop:   [ 0.15, 0, -0.48], // Bridge railing & skyline view
      focal_right: [ 1.85, 0, -0.18], // East boulevard lamp post
      npc_mark:    [ 1.18, 0,  0.48],
    },
  };

  function getZoneWaypoints(zoneName) {
    const z = ZONE_POS[zoneName] ? zoneName : "transit_bridge";
    const base = ZONE_POS[z];
    const local = ZONE_WAYPOINTS[z] || ZONE_WAYPOINTS.default;
    const out = {};
    for (const k of Object.keys(local)) {
      out[k] = [
        Number((base[0] + local[k][0]).toFixed(3)),
        Number((base[1] + local[k][1]).toFixed(3)),
        Number((base[2] + local[k][2]).toFixed(3)),
      ];
    }
    return out;
  }

  function clampToOpenFloor(posArr, zoneName) {
    const z = ZONE_POS[zoneName] ? zoneName : "transit_bridge";
    const base = ZONE_POS[z];
    return [
      Number(Math.max(base[0] - 1.55, Math.min(base[0] + 1.55, posArr[0])).toFixed(3)),
      base[1],
      Number(Math.max(base[2] - 0.30, Math.min(base[2] + 1.05, posArr[2])).toFixed(3)),
    ];
  }

  // Computes a guaranteed multi-segment waypoint route (distance >= 1.35u even inside the same zone)
  function computeWaypointRoute(curPosArr, zoneName, actorMode, action, choiceIdx, stepSeq) {
    const wps = getZoneWaypoints(zoneName);
    const order = ["focal_left", "desk_prop", "focal_right", "threshold", "center"];
    let targetKey = "desk_prop";
    if (typeof choiceIdx === "number" && choiceIdx >= 0) {
      if (choiceIdx === 0) targetKey = "focal_left";
      else if (choiceIdx === 1) targetKey = "desk_prop";
      else targetKey = "focal_right";
    } else if (action === "work_laptop" || action === "read_contract") {
      targetKey = "desk_prop";
    } else if (action === "wait_luggage") {
      targetKey = "focal_right";
    } else if (action === "look_horizon" || action === "headwind") {
      targetKey = "focal_left";
    } else if (action === "talk_table") {
      targetKey = "center";
    }

    const isDuo = String(actorMode || "").startsWith("duo");
    let dest = clampToOpenFloor(wps[targetKey].slice(), zoneName);

    if (isDuo) {
      if (actorMode === "duo_close") {
        dest = clampToOpenFloor([wps.center[0] - 0.62 + (choiceIdx === 2 ? 0.32 : choiceIdx === 0 ? -0.38 : 0), wps.center[1], wps.center[2] - 0.14], zoneName);
      } else if (actorMode === "duo_tension") {
        dest = clampToOpenFloor([wps.center[0] - 1.05 + (choiceIdx === 1 ? 0.32 : 0), wps.center[1], wps.center[2] - 0.08], zoneName);
      } else if (actorMode === "duo_split") {
        dest = clampToOpenFloor([wps.focal_left[0] + 0.15, wps.focal_left[1], wps.focal_left[2] + 0.52], zoneName);
      }
    }

    const dist2D = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
    // Never stay in place: if already near `dest`, pick the farthest safe open-floor landmark!
    if (curPosArr && dist2D(curPosArr, dest) < 1.25) {
      const candidates = isDuo
        ? [
            clampToOpenFloor([wps.focal_left[0] + 0.20, wps.focal_left[1], wps.focal_left[2] + 0.35], zoneName),
            clampToOpenFloor([wps.desk_prop[0] - 0.45, wps.desk_prop[1], wps.desk_prop[2] + 0.25], zoneName),
            clampToOpenFloor([wps.focal_right[0] - 0.65, wps.focal_right[1], wps.focal_right[2] + 0.65], zoneName),
            clampToOpenFloor([wps.threshold[0] + 0.65, wps.threshold[1], wps.threshold[2] - 0.10], zoneName),
          ]
        : order.map((k) => clampToOpenFloor(wps[k], zoneName));
      let best = candidates[0];
      let bestD = -1;
      candidates.forEach((cand, idx) => {
        const d = dist2D(curPosArr, cand) + (((stepSeq || 0) + idx) % 2 === 0 ? 0.22 : 0);
        if (d > bestD) { bestD = d; best = cand; }
      });
      dest = best.slice();
    }

    if (!curPosArr) return { targetKey, waypoints: [dest], totalDistance: 0 };

    // Build a smooth natural floor arc via an offset mid-waypoint clamped strictly inside open floor
    const mx = (curPosArr[0] + dest[0]) * 0.5 + ((stepSeq || 0) % 2 === 0 ? 0.24 : -0.24);
    const mz = (curPosArr[2] + dest[2]) * 0.5 + ((stepSeq || 0) % 2 === 0 ? 0.44 : -0.36);
    const mid = clampToOpenFloor([mx, dest[1], mz], zoneName);
    const total = Number((dist2D(curPosArr, mid) + dist2D(mid, dest)).toFixed(3));
    return {
      targetKey,
      waypoints: [mid, dest],
      totalDistance: total,
    };
  }

  // Deterministic 5-Shot Cinematic Camera Resolver
  function resolveCameraShot(ctx) {
    ctx = ctx || {};
    if (ctx.isWalking) return "tracking_pan";
    if (ctx.isEnding || ctx.nnConflict || ctx.atMilestone || ctx.band === "low" || Number(ctx.tension || 0) >= 0.54) {
      return "closeup_reaction";
    }
    if (ctx.chapterChanged || Number(ctx.turnIndex || 0) === 0) {
      return "wide_establishing";
    }
    const isDuo = String(ctx.actorMode || "").startsWith("duo");
    if (isDuo && (ctx.hasSpeaker || ctx.actorMode === "duo_tension" || ctx.actorMode === "duo_close")) {
      return "ots_dialogue";
    }
    return "medium_interaction";
  }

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

  // ==================== 3. WEBGL RESOURCE POOL & ATMOSPHERE HELPERS ====================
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
          color, o.roughness ?? 0.56, o.metalness ?? 0.06,
          o.emissive ?? 0, o.emissiveIntensity ?? 0,
          o.transparent ? 1 : 0, o.opacity ?? 1, o.side ?? 0,
        ].join("|");
        if (!mats.has(key)) {
          mats.set(key, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.56, metalness: 0.06 }, o)));
        }
        return mats.get(key);
      },
      basic(color, opts) {
        const o = opts || {};
        const key = ["B", color, o.transparent ? 1 : 0, o.opacity ?? 1, o.side ?? 0, o.depthWrite ?? 1].join("|");
        if (!mats.has(key)) {
          mats.set(key, new THREE.MeshBasicMaterial(Object.assign({ color }, o)));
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
    c.width = 32; c.height = 256;
    const ctx = c.getContext("2d");
    const tex = pool.trackTex(new THREE.CanvasTexture(c));
    const paint = (m) => {
      const hex = (n) => "#" + n.toString(16).padStart(6, "0");
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0.0, hex(m.top));
      g.addColorStop(0.48, hex(m.mid));
      g.addColorStop(0.84, hex(m.bot));
      g.addColorStop(1.0, "#FAF7F1");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 256);
      tex.needsUpdate = true;
    };
    paint(mood);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false });
    const dome = new THREE.Mesh(pool.geo("sky_sphere", () => new THREE.SphereGeometry(135, 24, 16)), mat);
    dome.userData.paint = paint;
    dome.userData.ownMat = mat;
    return dome;
  }

  function createHorizonBackdrop(pool) {
    const g = new THREE.Group();
    const hillMat1 = pool.mat(PAL.sageMist, { roughness: 0.88, transparent: true, opacity: 0.42 });
    const hillMat2 = pool.mat(PAL.horizon, { roughness: 0.88, transparent: true, opacity: 0.32 });
    const cityMat = pool.mat(PAL.afterglow, { roughness: 0.82, transparent: true, opacity: 0.48 });
    const hillGeo = pool.geo("bg_hill_sph", () => new THREE.SphereGeometry(1, 16, 10));

    // Soft rolling distant hills & sunlit architectural skyline silhouettes
    [
      [-140, -10, -44, 34, 14, 18], [-70, -10, -48, 38, 16, 20], [0, -10, -46, 36, 15, 18],
      [75, -10, -48, 40, 17, 20], [150, -10, -44, 35, 14, 18],
    ].forEach(([x, y, z, sx, sy, sz], i) => {
      const hill = new THREE.Mesh(hillGeo, i % 2 ? hillMat1 : hillMat2);
      hill.scale.set(sx, sy, sz);
      hill.position.set(x, y, z);
      g.add(hill);
    });

    const twGeo = pool.geo("bg_skyline_box", () => new THREE.BoxGeometry(1, 1, 1));
    for (let x = -165; x <= 185; x += 22) {
      const h = 7 + ((Math.abs(x * 13) % 7) * 1.8);
      const w = 3.2 + (Math.abs(x * 7) % 3);
      const tw = new THREE.Mesh(twGeo, cityMat);
      tw.scale.set(w, h, 2.5);
      tw.position.set(x, h * 0.42 - 3.2, -36 - (Math.abs(x) % 5));
      g.add(tw);
    }

    const cloudMat = pool.mat(PAL.cloudIvory, { roughness: 0.85, transparent: true, opacity: 0.68 });
    const sph = pool.geo("cloud_sph", () => new THREE.SphereGeometry(1.5, 10, 8));
    [[-130, 12, -26], [-65, 13.5, -28], [0, 12.5, -25], [68, 13, -27], [138, 12, -24]].forEach(([x, y, z]) => {
      const cl = new THREE.Group(); cl.position.set(x, y, z);
      const p1 = new THREE.Mesh(sph, cloudMat); p1.scale.set(2.2, 0.50, 0.9);
      const p2 = new THREE.Mesh(sph, cloudMat); p2.position.set(1.6, 0.22, 0.1); p2.scale.set(1.4, 0.44, 0.85);
      cl.add(p1, p2); g.add(cl);
    });
    return g;
  }

  // ==================== 4. ARTICULATED STYLIZED 3D CHARACTER RIG ====================
  const SILHOUETTE_PARAMS = {
    tall_lean:         { scaleY: 1.06, shW: 0.245, chest: 0.215, waist: 0.175, hip: 0.200, legH: 0.86, torsoH: 0.68 },
    broad_exec:        { scaleY: 1.04, shW: 0.315, chest: 0.275, waist: 0.235, hip: 0.245, legH: 0.80, torsoH: 0.70 },
    compact_energetic: { scaleY: 0.94, shW: 0.230, chest: 0.205, waist: 0.175, hip: 0.198, legH: 0.75, torsoH: 0.62 },
    relaxed_soft:      { scaleY: 0.98, shW: 0.268, chest: 0.242, waist: 0.228, hip: 0.242, legH: 0.77, torsoH: 0.65 },
    athletic:          { scaleY: 1.02, shW: 0.295, chest: 0.255, waist: 0.190, hip: 0.215, legH: 0.83, torsoH: 0.68 },
  };

  function createCharacter(specOrBool, pool) {
    const spec = typeof specOrBool === "boolean"
      ? (specOrBool ? BUILTIN_CASTS.jaycent_elyssa.companion : BUILTIN_CASTS.jaycent_elyssa.protagonist)
      : makeSpec(specOrBool || {});

    const p = SILHOUETTE_PARAMS[spec.silhouette] || SILHOUETTE_PARAMS.tall_lean;
    const isElder = spec.ageGroup === "elder";
    const root = new THREE.Group();

    const coatMat = pool.mat(spec.outfit.primary, { roughness: 0.52 });
    const secMat = pool.mat(spec.outfit.secondary, { roughness: 0.46 });
    const accMat = pool.mat(spec.outfit.accent, { roughness: 0.42, emissive: spec.outfit.accent, emissiveIntensity: 0.06 });
    const skinMat = pool.mat(hexToInt(spec.face.skinTone), { roughness: 0.48 });
    const blushMat = pool.mat(PAL.persimmon, { roughness: 0.6, transparent: true, opacity: 0.22 });
    const hairColor = isElder ? 0xD6CFC7 : hexToInt(spec.hair.color);
    const hairMat = pool.mat(hairColor, { roughness: 0.66 });
    const pantMat = pool.mat(spec.outfit.pants || PAL.inkPlum, { roughness: 0.64 });
    const shoeMat = pool.mat(spec.outfit.shoes || 0x4A3525, { roughness: 0.48 });
    const soleMat = pool.mat(PAL.cloudIvory, { roughness: 0.55 });
    const darkFeatureMat = pool.mat(PAL.inkPlum, { roughness: 0.34 });
    const irisMat = pool.mat(hexToInt(spec.face.eyeColor || "#3B281E"), { roughness: 0.28 });
    const whiteMat = pool.mat(PAL.cloudIvory, { roughness: 0.42 });
    const brassMat = pool.mat(PAL.softOchre, { roughness: 0.28, metalness: 0.58 });

    const thighLen = p.legH * 0.49;
    const calfLen = p.legH * 0.47;
    const isSkirt = spec.outfit.lowerStyle === "skirt_tailored";

    // 2-Segment Articulated Legs (Hip -> Thigh -> Knee Pivot -> Calf -> Two-Tone Sculpted Shoe)
    const thighGeo = pool.geo(`thigh_${thighLen.toFixed(2)}`, () => new THREE.CylinderGeometry(0.094, 0.078, thighLen, 12));
    const kneeGeo = pool.geo("knee_sph", () => new THREE.SphereGeometry(0.076, 10, 8));
    const calfGeo = pool.geo(`calf_${calfLen.toFixed(2)}`, () => new THREE.CylinderGeometry(0.076, 0.058, calfLen, 12));
    const shoeUpperGeo = pool.geo("shoe_up", () => new THREE.SphereGeometry(0.072, 12, 8));
    const shoeSoleGeo = pool.geo("shoe_sole", () => new THREE.BoxGeometry(0.115, 0.028, 0.235));

    const makeLeg = (xPos) => {
      const hipPivot = new THREE.Group();
      hipPivot.position.set(xPos, p.legH, 0);
      const thigh = new THREE.Mesh(thighGeo, pantMat);
      thigh.position.y = -thighLen * 0.5;
      thigh.castShadow = true;

      const kneeJoint = new THREE.Mesh(kneeGeo, isSkirt ? skinMat : pantMat);
      kneeJoint.position.y = -thighLen;

      const kneePivot = new THREE.Group();
      kneePivot.position.y = -thighLen;
      const calf = new THREE.Mesh(calfGeo, isSkirt ? skinMat : pantMat);
      calf.position.y = -calfLen * 0.5;
      calf.castShadow = true;

      const foot = new THREE.Group();
      foot.position.set(0, -calfLen - 0.012, 0.032);
      const sole = new THREE.Mesh(shoeSoleGeo, soleMat);
      sole.position.set(0, -0.012, 0.012);
      const upper = new THREE.Mesh(shoeUpperGeo, shoeMat);
      upper.scale.set(0.84, 0.62, 1.56);
      upper.position.set(0, 0.018, 0.01);
      upper.castShadow = true;
      foot.add(sole, upper);

      kneePivot.add(calf, foot);
      hipPivot.add(thigh, kneeJoint, kneePivot);
      return { hipPivot, kneePivot };
    };

    const builtLegL = makeLeg(-p.hip * 0.54);
    const builtLegR = makeLeg(p.hip * 0.54);
    const legL = builtLegL.hipPivot;
    const legR = builtLegR.hipPivot;
    const kneeL = builtLegL.kneePivot;
    const kneeR = builtLegR.kneePivot;
    root.add(legL, legR);

    // Body Group
    const body = new THREE.Group();
    body.position.y = p.legH;
    const baseBodyY = p.legH;

    // Sculpted Pelvis / Tailored Skirt or Trouser Seat
    const pelvis = new THREE.Mesh(
      pool.geo(`pelvis_${p.hip.toFixed(2)}_${isSkirt ? 1 : 0}`, () =>
        new THREE.CylinderGeometry(p.waist * 1.02, isSkirt ? p.hip * 1.38 : p.hip * 1.04, isSkirt ? 0.34 : 0.16, 16)
      ),
      isSkirt ? coatMat : pantMat
    );
    pelvis.position.y = isSkirt ? -0.07 : 0.02;
    pelvis.castShadow = true;
    body.add(pelvis);

    // Multi-layered Stylized Outfit & Tapered Torso (zero plain cylinder capsules)
    const outfitGroup = new THREE.Group();
    const oStyle = spec.outfit.style;
    const lowerTorso = new THREE.Mesh(
      pool.geo(`ltorso_${p.chest.toFixed(2)}_${p.waist.toFixed(2)}_${p.torsoH.toFixed(2)}`, () =>
        new THREE.CylinderGeometry(p.chest, p.waist, p.torsoH * 0.56, 16)
      ),
      oStyle === "apron_craft" || oStyle === "cardigan_knit" || oStyle === "tailored_blazer" || oStyle === "lab_coat" ? secMat : coatMat
    );
    lowerTorso.position.y = p.torsoH * 0.28;
    lowerTorso.castShadow = true;

    const upperChest = new THREE.Mesh(
      pool.geo(`utorso_${p.shW.toFixed(2)}_${p.chest.toFixed(2)}_${p.torsoH.toFixed(2)}`, () =>
        new THREE.CylinderGeometry(p.shW * 0.94, p.chest, p.torsoH * 0.48, 16)
      ),
      oStyle === "apron_craft" ? secMat : (oStyle === "lab_coat" ? whiteMat : coatMat)
    );
    upperChest.position.y = p.torsoH * 0.76;
    upperChest.castShadow = true;
    outfitGroup.add(lowerTorso, upperChest);

    const sleeveMat = oStyle === "lab_coat" ? whiteMat : (oStyle === "apron_craft" ? secMat : coatMat);
    const yoke = new THREE.Mesh(pool.geo("yoke_sph_v14", () => new THREE.SphereGeometry(1, 16, 10)), sleeveMat);
    yoke.scale.set(p.shW * 1.05, 0.088, 0.175);
    yoke.position.y = p.torsoH * 0.95;
    yoke.castShadow = true;
    outfitGroup.add(yoke);

    if (oStyle === "trench_coat" || oStyle === "lab_coat") {
      const cMat = oStyle === "lab_coat" ? whiteMat : coatMat;
      // Open-front flared long coat panels + collar
      const flare = new THREE.Mesh(
        pool.geo(`flare_${p.waist.toFixed(2)}`, () => new THREE.CylinderGeometry(p.waist * 1.08, p.hip * 1.54, 0.44, 16, 1, true, Math.PI * 0.18, Math.PI * 1.64)),
        cMat
      );
      flare.material = pool.mat(oStyle === "lab_coat" ? PAL.cloudIvory : spec.outfit.primary, { roughness: 0.5, side: THREE.DoubleSide });
      flare.position.y = 0.02;
      flare.castShadow = true;
      const lapelL = new THREE.Mesh(pool.geo("coat_lapel", () => new THREE.BoxGeometry(0.085, p.torsoH * 0.56, 0.045)), oStyle === "lab_coat" ? secMat : accMat);
      lapelL.position.set(-0.085, p.torsoH * 0.68, p.chest * 0.94); lapelL.rotation.z = 0.16;
      const lapelR = lapelL.clone(); lapelR.position.x = 0.085; lapelR.rotation.z = -0.16;
      outfitGroup.add(flare, lapelL, lapelR);
      if (oStyle === "trench_coat") {
        const belt = new THREE.Mesh(pool.geo(`belt_${p.waist.toFixed(2)}`, () => new THREE.TorusGeometry(p.waist * 1.10, 0.026, 8, 18)), brassMat);
        belt.rotation.x = Math.PI / 2; belt.position.y = p.torsoH * 0.34;
        outfitGroup.add(belt);
      }
    } else if (oStyle === "hoodie_layers") {
      // Sculpted layered gilet/vest over contrast hoodie + back hood
      const vestL = new THREE.Mesh(pool.geo("vest_panel", () => new THREE.BoxGeometry(0.11, p.torsoH * 0.86, 0.22)), coatMat);
      vestL.position.set(-p.chest * 0.56, p.torsoH * 0.50, 0.02);
      const vestR = vestL.clone(); vestR.position.x = p.chest * 0.56;
      const hood = new THREE.Mesh(pool.geo("hood_torus", () => new THREE.TorusGeometry(0.165, 0.058, 8, 16)), secMat);
      hood.rotation.x = Math.PI * 0.40; hood.position.set(0, p.torsoH + 0.02, -0.065);
      const drawL = new THREE.Mesh(pool.geo("hood_cord", () => new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6)), accMat);
      drawL.position.set(-0.045, p.torsoH * 0.78, p.chest * 0.98);
      const drawR = drawL.clone(); drawR.position.x = 0.045;
      outfitGroup.add(vestL, vestR, hood, drawL, drawR);
    } else if (oStyle === "apron_craft") {
      const bib = new THREE.Mesh(pool.geo("apron_bib", () => new THREE.BoxGeometry(p.waist * 1.45, p.torsoH * 0.88, 0.045)), coatMat);
      bib.position.set(0, p.torsoH * 0.34, p.chest * 0.92);
      const skirtApron = new THREE.Mesh(pool.geo("apron_low", () => new THREE.CylinderGeometry(p.waist * 1.06, p.hip * 1.24, 0.30, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9)), coatMat);
      skirtApron.position.y = -0.06;
      const neckLoop = new THREE.Mesh(pool.geo("apron_loop", () => new THREE.TorusGeometry(0.125, 0.015, 6, 14)), brassMat);
      neckLoop.rotation.x = Math.PI * 0.44; neckLoop.position.set(0, p.torsoH * 0.94, 0.03);
      const pocket = new THREE.Mesh(pool.geo("apron_pkt", () => new THREE.BoxGeometry(0.16, 0.11, 0.05)), accMat);
      pocket.position.set(0, p.torsoH * 0.22, p.chest * 0.96);
      outfitGroup.add(bib, skirtApron, neckLoop, pocket);
    } else if (oStyle === "cardigan_knit") {
      const shawlL = new THREE.Mesh(pool.geo("card_shawl", () => new THREE.BoxGeometry(0.105, p.torsoH * 0.92, 0.24)), coatMat);
      shawlL.position.set(-p.chest * 0.58, p.torsoH * 0.48, 0.02);
      const shawlR = shawlL.clone(); shawlR.position.x = p.chest * 0.58;
      const backKnit = new THREE.Mesh(pool.geo("card_back", () => new THREE.CylinderGeometry(p.shW * 0.95, p.hip * 1.12, p.torsoH * 0.94, 14, 1, false, Math.PI * 0.55, Math.PI * 1.9)), coatMat);
      backKnit.position.y = p.torsoH * 0.47;
      outfitGroup.add(shawlL, shawlR, backKnit);
    } else if (oStyle === "turtleneck_minimal") {
      const neckCol = new THREE.Mesh(pool.geo("tneck_col", () => new THREE.CylinderGeometry(0.102, 0.118, 0.13, 14)), coatMat);
      neckCol.position.y = p.torsoH + 0.055;
      const belt = new THREE.Mesh(pool.geo(`mbelt_${p.waist.toFixed(2)}`, () => new THREE.CylinderGeometry(p.waist * 1.05, p.waist * 1.05, 0.04, 16)), darkFeatureMat);
      belt.position.y = 0.08;
      const buckle = new THREE.Mesh(pool.geo("mbuckle", () => new THREE.BoxGeometry(0.055, 0.048, 0.03)), brassMat);
      buckle.position.set(0, 0.08, p.waist * 1.05);
      outfitGroup.add(neckCol, belt, buckle);
    } else {
      // tailored_blazer or button_down
      const collar = new THREE.Mesh(pool.geo("shirt_col", () => new THREE.TorusGeometry(0.105, 0.024, 6, 14)), whiteMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = p.torsoH + 0.015;
      outfitGroup.add(collar);
      if (oStyle === "tailored_blazer") {
        const jktL = new THREE.Mesh(pool.geo("blz_side", () => new THREE.BoxGeometry(0.115, p.torsoH * 0.94, 0.25)), coatMat);
        jktL.position.set(-p.chest * 0.58, p.torsoH * 0.48, 0.015);
        const jktR = jktL.clone(); jktR.position.x = p.chest * 0.58;
        const lapelL = new THREE.Mesh(pool.geo("blz_lapel", () => new THREE.BoxGeometry(0.068, p.torsoH * 0.48, 0.04)), coatMat);
        lapelL.position.set(-0.072, p.torsoH * 0.72, p.chest * 0.96); lapelL.rotation.z = 0.22;
        const lapelR = lapelL.clone(); lapelR.position.x = 0.072; lapelR.rotation.z = -0.22;
        const hemBack = new THREE.Mesh(pool.geo("blz_back", () => new THREE.CylinderGeometry(p.shW * 0.94, p.hip * 1.08, p.torsoH * 0.96, 14, 1, false, Math.PI * 0.55, Math.PI * 1.9)), coatMat);
        hemBack.position.y = p.torsoH * 0.48;
        outfitGroup.add(jktL, jktR, lapelL, lapelR, hemBack);
      } else {
        const tie = new THREE.Mesh(pool.geo("shirt_tie", () => new THREE.BoxGeometry(0.044, p.torsoH * 0.46, 0.025)), accMat);
        tie.position.set(0, p.torsoH * 0.66, p.chest * 0.96);
        outfitGroup.add(tie);
      }
    }
    body.add(outfitGroup);

    // Neck + Expressive Stylized Head
    const neck = new THREE.Mesh(pool.geo("neck_cyl", () => new THREE.CylinderGeometry(0.074, 0.092, 0.17, 12)), skinMat);
    neck.position.y = p.torsoH + 0.06;
    body.add(neck);

    const head = new THREE.Group();
    head.position.y = p.torsoH + 0.265;
    const shapeScale = {
      angular: [0.92, 1.06, 0.96],
      square:  [1.03, 0.98, 0.99],
      round:   [1.05, 0.96, 1.02],
      oval:    [0.95, 1.04, 0.97],
    }[spec.face.shape] || [0.96, 1.02, 0.98];

    const skull = new THREE.Mesh(pool.geo("head_sph", () => new THREE.SphereGeometry(0.195, 20, 16)), skinMat);
    skull.scale.set(shapeScale[0], shapeScale[1], shapeScale[2]);
    skull.castShadow = true;
    head.add(skull);

    const chin = new THREE.Mesh(pool.geo("chin_sph", () => new THREE.SphereGeometry(0.132, 14, 10)), skinMat);
    chin.position.set(0, -0.072, 0.026);
    chin.scale.set(spec.face.shape === "square" ? 1.02 : 0.86, 0.80, 0.88);
    head.add(chin);

    // Sculpted Ears
    const earGeo = pool.geo("ear_sph", () => new THREE.SphereGeometry(0.036, 8, 8));
    const earL = new THREE.Mesh(earGeo, skinMat); earL.scale.set(0.55, 1.15, 0.75); earL.position.set(-0.188 * shapeScale[0], -0.005, -0.01);
    const earR = earL.clone(); earR.position.x = 0.188 * shapeScale[0];
    head.add(earL, earR);

    // Subtle Sunroom cheek warmth
    const cheekGeo = pool.geo("cheek_sph", () => new THREE.SphereGeometry(0.034, 8, 6));
    const cheekL = new THREE.Mesh(cheekGeo, blushMat); cheekL.scale.set(1.2, 0.65, 0.35); cheekL.position.set(-0.105, -0.025, 0.165);
    const cheekR = cheekL.clone(); cheekR.position.x = 0.105;
    head.add(cheekL, cheekR);

    // Sculpted Nose
    const nose = new THREE.Mesh(pool.geo("nose_sph", () => new THREE.SphereGeometry(0.022, 8, 8)), skinMat);
    nose.scale.set(0.82, 1.22, 1.18);
    nose.position.set(0, -0.006, 0.192);
    head.add(nose);

    // Expressive Layered Eyes (Sclera + Iris + Pupil + Eyelid)
    const scleraGeo = pool.geo("eye_sclera", () => new THREE.SphereGeometry(0.030, 10, 8));
    const irisGeo = pool.geo("eye_iris", () => new THREE.SphereGeometry(0.019, 8, 8));
    const pupilGeo = pool.geo("eye_pupil", () => new THREE.SphereGeometry(0.010, 8, 6));
    const makeEye = (xOff) => {
      const eg = new THREE.Group();
      eg.position.set(xOff, 0.022, 0.168);
      const sc = new THREE.Mesh(scleraGeo, whiteMat); sc.scale.set(1.08, 0.92, 0.55);
      const ir = new THREE.Mesh(irisGeo, irisMat); ir.scale.set(1, 1, 0.55); ir.position.z = 0.011;
      const pu = new THREE.Mesh(pupilGeo, darkFeatureMat); pu.scale.set(1, 1, 0.55); pu.position.z = 0.018;
      eg.add(sc, ir, pu);
      return eg;
    };
    const eyeL = makeEye(-0.068);
    const eyeR = makeEye(0.068);
    head.add(eyeL, eyeR);

    // Expressive Brows & Mouth
    const browGeo = pool.geo("brow_cap", () => new THREE.SphereGeometry(0.032, 8, 6));
    const browL = new THREE.Mesh(browGeo, hairMat); browL.scale.set(1.24, 0.30, 0.45); browL.position.set(-0.068, 0.068, 0.178);
    const browR = new THREE.Mesh(browGeo, hairMat); browR.scale.set(1.24, 0.30, 0.45); browR.position.set(0.068, 0.068, 0.178);
    head.add(browL, browR);

    const mouth = new THREE.Mesh(pool.geo("mouth_sph", () => new THREE.SphereGeometry(0.032, 8, 6)), pool.mat(0x8C4A42, { roughness: 0.45 }));
    mouth.scale.set(1.12, 0.28, 0.42);
    mouth.position.set(0, -0.066, 0.178);
    head.add(mouth);

    if (spec.face.beard && spec.face.beard !== "none") {
      const beardOp = spec.face.beard === "stubble" ? 0.38 : 0.92;
      const bMat = spec.face.beard === "stubble"
        ? pool.mat(hairColor, { roughness: 0.78, transparent: true, opacity: beardOp })
        : hairMat;
      const beardMesh = new THREE.Mesh(pool.geo("beard_sph", () => new THREE.SphereGeometry(0.138, 12, 10)), bMat);
      beardMesh.scale.set(0.90, spec.face.beard === "gray_goatee" ? 0.62 : 0.46, 0.78);
      beardMesh.position.set(0, -0.095, 0.056);
      head.add(beardMesh);
    }

    // 8 Volumetric Sculpted Hairstyles
    const hairGrp = new THREE.Group();
    const hs = spec.hair.style;
    if (hs === "receding_silver") {
      const sideGeo = pool.geo("hs_rec_s", () => new THREE.SphereGeometry(0.076, 10, 8));
      const sideL = new THREE.Mesh(sideGeo, hairMat); sideL.scale.set(0.46, 0.96, 1.38); sideL.position.set(-0.174, 0.016, -0.025);
      const sideR = sideL.clone(); sideR.position.x = 0.174;
      const back = new THREE.Mesh(pool.geo("hs_rec_b", () => new THREE.SphereGeometry(0.198, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)), hairMat);
      back.position.set(0, 0.02, -0.058); back.rotation.x = -0.68;
      hairGrp.add(sideL, sideR, back);
    } else if (hs === "bob_cut") {
      const cap = new THREE.Mesh(pool.geo("hs_bob_cap", () => new THREE.SphereGeometry(0.220, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.60)), hairMat);
      cap.position.set(0, 0.026, -0.018);
      const lockGeo = pool.geo("hs_bob_l", () => new THREE.SphereGeometry(0.106, 12, 10));
      const lockL = new THREE.Mesh(lockGeo, hairMat); lockL.scale.set(0.56, 1.52, 1.08); lockL.position.set(-0.150, -0.055, -0.015);
      const lockR = lockL.clone(); lockR.position.x = 0.150;
      const fringe = new THREE.Mesh(pool.geo("hs_fringe", () => new THREE.SphereGeometry(0.125, 12, 8)), hairMat);
      fringe.scale.set(1.22, 0.42, 0.65); fringe.position.set(0.03, 0.135, 0.135); fringe.rotation.z = -0.14;
      const back = new THREE.Mesh(pool.geo("hs_bob_b", () => new THREE.SphereGeometry(0.188, 12, 10)), hairMat);
      back.scale.set(1.04, 1.22, 0.75); back.position.set(0, -0.055, -0.095);
      hairGrp.add(cap, lockL, lockR, fringe, back);
    } else if (hs === "long_waves") {
      const cap = new THREE.Mesh(pool.geo("hs_lw_cap", () => new THREE.SphereGeometry(0.220, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat);
      cap.position.set(0, 0.028, -0.02);
      const waveGeo = pool.geo("hs_lw_lock", () => new THREE.SphereGeometry(0.12, 12, 10));
      const wL = new THREE.Mesh(waveGeo, hairMat); wL.scale.set(0.68, 1.95, 0.95); wL.position.set(-0.145, -0.14, -0.05);
      const wR = wL.clone(); wR.position.x = 0.145;
      const wB = new THREE.Mesh(waveGeo, hairMat); wB.scale.set(1.35, 2.05, 0.85); wB.position.set(0, -0.16, -0.12);
      hairGrp.add(cap, wL, wR, wB);
    } else if (hs === "high_bun") {
      const cap = new THREE.Mesh(pool.geo("hs_bun_cap", () => new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), hairMat);
      cap.position.set(0, 0.02, -0.02);
      const bun = new THREE.Mesh(pool.geo("hs_bun_top", () => new THREE.SphereGeometry(0.108, 12, 10)), hairMat);
      bun.position.set(0, 0.225, -0.055);
      const tie = new THREE.Mesh(pool.geo("hs_bun_tie", () => new THREE.TorusGeometry(0.068, 0.016, 6, 14)), accMat);
      tie.rotation.x = Math.PI / 2; tie.position.set(0, 0.165, -0.05);
      hairGrp.add(cap, bun, tie);
    } else if (hs === "ponytail") {
      const cap = new THREE.Mesh(pool.geo("hs_pt_cap", () => new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), hairMat);
      cap.position.set(0, 0.02, -0.02);
      const tailH = new THREE.Mesh(pool.geo("hs_pt_cone", () => new THREE.ConeGeometry(0.082, 0.36, 12)), hairMat);
      tailH.position.set(0, -0.04, -0.225); tailH.rotation.x = 2.55;
      const tie = new THREE.Mesh(pool.geo("hs_pt_tie", () => new THREE.TorusGeometry(0.045, 0.014, 6, 12)), accMat);
      tie.position.set(0, 0.06, -0.19);
      hairGrp.add(cap, tailH, tie);
    } else if (hs === "messy_tech") {
      const cap = new THREE.Mesh(pool.geo("hs_mt_cap", () => new THREE.SphereGeometry(0.214, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)), hairMat);
      cap.position.set(0, 0.025, -0.02); hairGrp.add(cap);
      const tuftGeo = pool.geo("hs_mt_tuft", () => new THREE.SphereGeometry(0.075, 10, 8));
      [[-0.075, 0.19, 0.055], [0.045, 0.21, 0.075], [0.105, 0.17, -0.025], [-0.02, 0.20, -0.07], [-0.11, 0.15, 0.09]].forEach(([tx, ty, tz]) => {
        const tuft = new THREE.Mesh(tuftGeo, hairMat);
        tuft.scale.set(1.1, 0.78, 1.15);
        tuft.position.set(tx, ty, tz); hairGrp.add(tuft);
      });
    } else if (hs === "executive_sweep") {
      const cap = new THREE.Mesh(pool.geo("hs_ex_cap", () => new THREE.SphereGeometry(0.216, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54)), hairMat);
      cap.position.set(0, 0.035, -0.03); cap.rotation.x = -0.20;
      const crest = new THREE.Mesh(pool.geo("hs_sweep_c", () => new THREE.SphereGeometry(0.138, 12, 10)), hairMat);
      crest.scale.set(1.22, 0.46, 1.12);
      crest.position.set(0.025, 0.168, 0.035); crest.rotation.z = -0.16;
      hairGrp.add(cap, crest);
    } else {
      const cap = new THREE.Mesh(pool.geo("hs_cr_cap", () => new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), hairMat);
      cap.position.set(0, 0.022, -0.025); cap.rotation.x = -0.18;
      const part = new THREE.Mesh(pool.geo("hs_crop_p", () => new THREE.SphereGeometry(0.115, 10, 8)), hairMat);
      part.scale.set(1.16, 0.42, 0.98);
      part.position.set(-0.045, 0.168, 0.038);
      hairGrp.add(cap, part);
    }
    head.add(hairGrp);
    body.add(head);

    // 2-Segment Articulated Arms (Shoulder -> UpperArm -> ElbowPivot -> ForeArm -> Hand + Thumb)
    const uLen = p.torsoH * 0.46;
    const fLen = p.torsoH * 0.43;
    const shJointGeo = pool.geo("sh_joint", () => new THREE.SphereGeometry(0.078, 10, 8));
    const uArmGeo = pool.geo(`uarm_${uLen.toFixed(2)}`, () => new THREE.CylinderGeometry(0.066, 0.054, uLen, 10));
    const elJointGeo = pool.geo("el_joint", () => new THREE.SphereGeometry(0.052, 8, 6));
    const fArmGeo = pool.geo(`farm_${fLen.toFixed(2)}`, () => new THREE.CylinderGeometry(0.052, 0.041, fLen, 10));
    const handGeo = pool.geo("hand_sph", () => new THREE.SphereGeometry(0.046, 10, 8));
    const thumbGeo = pool.geo("thumb_sph", () => new THREE.SphereGeometry(0.018, 6, 6));
    const foreArmMat = oStyle === "apron_craft" || oStyle === "button_down" ? skinMat : sleeveMat;

    const buildArm = (sideSign) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(sideSign * (p.shW * 0.97), p.torsoH * 0.92, 0);
      const shoulderCap = new THREE.Mesh(shJointGeo, sleeveMat);
      shoulderCap.castShadow = true;

      const upperGrp = new THREE.Group();
      upperGrp.rotation.z = sideSign * 0.06;
      const upper = new THREE.Mesh(uArmGeo, sleeveMat);
      upper.position.y = -uLen * 0.5;
      upper.castShadow = true;
      const elbowSphere = new THREE.Mesh(elJointGeo, sleeveMat);
      elbowSphere.position.y = -uLen;

      const elbowPivot = new THREE.Group();
      elbowPivot.position.y = -uLen;
      const lower = new THREE.Mesh(fArmGeo, foreArmMat);
      lower.position.y = -fLen * 0.5;
      lower.castShadow = true;
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.scale.set(0.85, 1.12, 0.68);
      hand.position.y = -fLen - 0.025;
      const thumb = new THREE.Mesh(thumbGeo, skinMat);
      thumb.position.set(-sideSign * 0.032, -fLen - 0.01, 0.024);
      elbowPivot.add(lower, hand, thumb);

      upperGrp.add(upper, elbowSphere, elbowPivot);
      armPivot.add(shoulderCap, upperGrp);
      return { armPivot, elbowPivot };
    };
    const builtArmL = buildArm(-1);
    const builtArmR = buildArm(1);
    const armL = builtArmL.armPivot;
    const armR = builtArmR.armPivot;
    const elbowL = builtArmL.elbowPivot;
    const elbowR = builtArmR.elbowPivot;
    body.add(armL, armR);

    // 9 Detailed Accessories
    const accSet = new Set(spec.accessories || []);
    if (accSet.has("glasses_round") || accSet.has("glasses_rect")) {
      const isRound = accSet.has("glasses_round");
      const fGeo = isRound
        ? pool.geo("gl_r", () => new THREE.TorusGeometry(0.042, 0.007, 6, 14))
        : pool.geo("gl_sq_r", () => new THREE.TorusGeometry(0.042, 0.008, 4, 4));
      const gMat = isRound ? brassMat : darkFeatureMat;
      const gL = new THREE.Mesh(fGeo, gMat);
      if (!isRound) gL.rotation.z = Math.PI / 4;
      gL.position.set(-0.068, 0.022, 0.198);
      const gR = new THREE.Mesh(fGeo, gMat);
      if (!isRound) gR.rotation.z = Math.PI / 4;
      gR.position.set(0.068, 0.022, 0.198);
      const br = new THREE.Mesh(pool.geo("gl_br", () => new THREE.BoxGeometry(0.04, 0.007, 0.008)), brassMat);
      br.position.set(0, 0.024, 0.198);
      head.add(gL, gR, br);
    }
    if (accSet.has("scarf_knit")) {
      const scarf = new THREE.Mesh(pool.geo("scarf_t", () => new THREE.TorusGeometry(0.158, 0.048, 8, 16)), accMat);
      scarf.rotation.x = Math.PI / 2; scarf.position.y = p.torsoH + 0.02;
      const tail = new THREE.Mesh(pool.geo("scarf_tail", () => new THREE.BoxGeometry(0.075, 0.28, 0.035)), accMat);
      tail.position.set(0.085, p.torsoH * 0.74, p.chest * 1.02); tail.rotation.z = -0.12;
      body.add(scarf, tail);
    }
    if (accSet.has("lanyard_badge")) {
      const badge = new THREE.Mesh(pool.geo("lanyard_b", () => new THREE.BoxGeometry(0.095, 0.13, 0.018)), whiteMat);
      badge.position.set(0.045, p.torsoH * 0.56, p.chest * 1.04);
      const strip = new THREE.Mesh(pool.geo("lanyard_s", () => new THREE.BoxGeometry(0.022, 0.22, 0.014)), accMat);
      strip.position.set(0.038, p.torsoH * 0.78, p.chest * 1.01);
      body.add(badge, strip);
    }
    if (accSet.has("briefcase")) {
      const bc = new THREE.Mesh(pool.geo("briefcase", () => new THREE.BoxGeometry(0.085, 0.25, 0.34)), shoeMat);
      bc.position.set(0.055, -fLen - 0.08, 0.03);
      elbowR.add(bc);
    }
    if (accSet.has("folder_folio")) {
      const fl = new THREE.Mesh(pool.geo("folio", () => new THREE.BoxGeometry(0.042, 0.26, 0.21)), accMat);
      fl.position.set(-0.045, -fLen * 0.65, 0.06);
      elbowL.add(fl);
    }
    if (accSet.has("satchel")) {
      const bagMat = pool.mat(0x9C5A3C, { roughness: 0.62 });
      const bag = new THREE.Mesh(pool.geo("satchel", () => new THREE.BoxGeometry(0.125, 0.22, 0.24)), bagMat);
      bag.position.set(-(p.hip + 0.065), p.torsoH * 0.10, -0.03);
      const strap = new THREE.Mesh(pool.geo("satchel_strap", () => new THREE.CylinderGeometry(0.016, 0.016, p.torsoH * 1.12, 6)), bagMat);
      strap.position.set(-0.02, p.torsoH * 0.54, p.chest * 0.96);
      strap.rotation.z = -0.58;
      body.add(bag, strap);
    }
    if (accSet.has("watch_gold")) {
      const wt = new THREE.Mesh(pool.geo("watch_g", () => new THREE.TorusGeometry(0.048, 0.010, 6, 12)), brassMat);
      wt.rotation.x = Math.PI / 2; wt.position.set(0, -fLen * 0.88, 0);
      elbowL.add(wt);
    }
    if (accSet.has("headset")) {
      const band = new THREE.Mesh(pool.geo("hs_band", () => new THREE.TorusGeometry(0.135, 0.018, 6, 14, Math.PI * 1.3)), darkFeatureMat);
      band.rotation.x = Math.PI / 2; band.rotation.z = -Math.PI * 0.15;
      band.position.set(0, p.torsoH + 0.03, 0.01);
      body.add(band);
    }

    // Subtle warm sunlit ground contact ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: spec.outfit.primary, transparent: true, opacity: 0.24,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1,
    });
    const ring = new THREE.Mesh(pool.geo("char_ring", () => new THREE.RingGeometry(0.32, 0.42, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.015;

    root.add(ring, body);
    root.scale.setScalar(p.scaleY);
    root.userData = {
      spec, legL, legR, kneeL, kneeR, armL, armR, elbowL, elbowR,
      body, head, browL, browR, mouth, eyeL, eyeR, ring, ringMat, ownMat: ringMat,
      baseBodyY, isElder, gesture: "none", gestureUntil: 0,
    };
    applyExpression(root, "day", "moderate", false);
    return root;
  }

  function applyExpression(char, mood, outcomeBand, isTension) {
    const u = char && char.userData;
    if (!u || !u.browL) return;
    const pers = (u.spec && u.spec.personality) || "confident";
    const browMode = (isTension || outcomeBand === "low" || outcomeBand === "down" || mood === "storm" || pers === "anxious" || pers === "defensive")
      ? "furrowed"
      : (outcomeBand === "high" || outcomeBand === "up" || pers === "confident" || pers === "ambitious")
        ? "arched"
        : (u.spec && u.spec.face && u.spec.face.brows) || "flat";

    if (browMode === "furrowed") {
      u.browL.rotation.z = -0.24; u.browR.rotation.z = 0.24;
      u.browL.position.y = 0.060; u.browR.position.y = 0.060;
      u.mouth.scale.set(1.05, 0.22, 0.42);
    } else if (browMode === "arched") {
      u.browL.rotation.z = 0.14; u.browR.rotation.z = -0.14;
      u.browL.position.y = 0.074; u.browR.position.y = 0.074;
      u.mouth.scale.set(1.24, 0.36, 0.45);
    } else {
      u.browL.rotation.z = 0; u.browR.rotation.z = 0;
      u.browL.position.y = 0.068; u.browR.position.y = 0.068;
      u.mouth.scale.set(1.12, 0.28, 0.42);
    }
  }

  const PERSONALITY_POSE = {
    confident:     { pitch: -0.03, headPitch: -0.05, armIn: -0.05 },
    reserved:      { pitch:  0.02, headPitch:  0.02, armIn:  0.10 },
    ambitious:     { pitch: -0.03, headPitch: -0.04, armIn: -0.04 },
    anxious:       { pitch:  0.06, headPitch:  0.05, armIn:  0.14 },
    authoritative: { pitch: -0.04, headPitch: -0.06, armIn: -0.08 },
    friendly:      { pitch:  0.01, headPitch: -0.02, armIn: -0.05 },
    mysterious:    { pitch:  0.02, headPitch:  0.03, armIn:  0.09 },
    exhausted:     { pitch:  0.10, headPitch:  0.08, armIn:  0.05 },
    defensive:     { pitch:  0.03, headPitch:  0.02, armIn:  0.16 },
    expressive:    { pitch: -0.01, headPitch: -0.03, armIn: -0.07 },
  };

  function animateChar(char, t, walking, action, reduced, lookBiasY) {
    const u = char.userData;
    const pers = (u.spec && u.spec.personality) || "confident";
    const pose = PERSONALITY_POSE[pers] || PERSONALITY_POSE.confident;
    const elderOffset = u.isElder ? 0.06 : 0;

    // Periodic natural blink
    if (!reduced && u.eyeL && u.eyeR) {
      const blinkWave = Math.sin(t * 1.3 + (u.isElder ? 1.7 : 0.3));
      const blinkScale = blinkWave > 0.985 ? 0.14 : 0.92;
      u.eyeL.scale.y = blinkScale;
      u.eyeR.scale.y = blinkScale;
    }

    if (reduced) {
      u.legL.rotation.x = 0; u.legR.rotation.x = 0;
      u.kneeL.rotation.x = 0; u.kneeR.rotation.x = 0;
      u.body.position.y = u.baseBodyY;
      u.body.rotation.x = pose.pitch + elderOffset;
      u.head.rotation.x = pose.headPitch;
      u.head.rotation.y = lookBiasY || 0;
      const actBent = action === "work_laptop" || action === "read_contract";
      u.armL.rotation.x = actBent ? -0.45 : 0;
      u.armR.rotation.x = actBent ? -0.45 : 0;
      u.elbowL.rotation.x = actBent ? -0.65 : -0.12;
      u.elbowR.rotation.x = actBent ? -0.65 : -0.12;
      return;
    }

    if (walking) {
      const phase = t * 9.2;
      const swing = Math.sin(phase);
      u.legL.rotation.x = swing * 0.58;
      u.legR.rotation.x = -swing * 0.58;
      // Realistic trailing knee bend during forward recovery stride
      u.kneeL.rotation.x = Math.max(0, -swing) * 0.68 + 0.06;
      u.kneeR.rotation.x = Math.max(0, swing) * 0.68 + 0.06;

      u.armL.rotation.x = -swing * 0.44;
      u.armR.rotation.x = swing * 0.44;
      u.armL.rotation.z = -0.04;
      u.armR.rotation.z = 0.04;
      u.elbowL.rotation.x = -0.28 - Math.max(0, -swing) * 0.25;
      u.elbowR.rotation.x = -0.28 - Math.max(0, swing) * 0.25;

      u.body.position.y = u.baseBodyY + Math.abs(Math.cos(phase)) * 0.065;
      u.body.rotation.x = 0.08 + elderOffset;
      u.body.rotation.y = swing * 0.06;
      u.head.rotation.y += ((lookBiasY || 0) - u.head.rotation.y) * 0.18;
      u.head.rotation.x = -0.02;
      return;
    }

    // Smoothly settle legs & body twist after walking
    u.legL.rotation.x *= 0.82; u.legR.rotation.x *= 0.82;
    u.kneeL.rotation.x *= 0.82; u.kneeR.rotation.x *= 0.82;
    u.body.rotation.y *= 0.85;
    const b = Math.sin(t * 2.1);
    u.body.position.y = u.baseBodyY + b * 0.018;
    u.armL.rotation.z += (-pose.armIn - u.armL.rotation.z) * 0.12;
    u.armR.rotation.z += (pose.armIn - u.armR.rotation.z) * 0.12;

    // Arrival / Hover Interaction Gestures synchronized with choice beat
    const activeGesture = (u.gestureUntil > t && u.gesture !== "none") ? u.gesture : "";
    if (activeGesture === "reach_interact") {
      const gWave = Math.sin((u.gestureUntil - t) * 4.2);
      u.body.rotation.x += (0.09 - u.body.rotation.x) * 0.16;
      u.armR.rotation.x += (-0.72 - u.armR.rotation.x) * 0.18;
      u.elbowR.rotation.x += ((-0.58 + gWave * 0.14) - u.elbowR.rotation.x) * 0.20;
      u.armL.rotation.x += (-0.24 - u.armL.rotation.x) * 0.14;
      u.elbowL.rotation.x += (-0.32 - u.elbowL.rotation.x) * 0.14;
      u.head.rotation.x += (0.08 - u.head.rotation.x) * 0.15;
      return;
    }
    if (activeGesture === "confront_gesture") {
      const gWave = Math.sin(t * 5.2);
      u.body.rotation.x += (0.05 - u.body.rotation.x) * 0.16;
      u.armR.rotation.x += ((-0.52 + gWave * 0.18) - u.armR.rotation.x) * 0.18;
      u.elbowR.rotation.x += (-0.74 - u.elbowR.rotation.x) * 0.18;
      u.armL.rotation.x += ((-0.38 - gWave * 0.12) - u.armL.rotation.x) * 0.18;
      u.elbowL.rotation.x += (-0.62 - u.elbowL.rotation.x) * 0.18;
      u.head.rotation.y += (((lookBiasY || 0) + gWave * 0.06) - u.head.rotation.y) * 0.18;
      return;
    }
    if (activeGesture === "nod_confirm") {
      const nod = Math.sin((u.gestureUntil - t) * 8.5) * 0.16;
      u.head.rotation.x = nod;
      u.armR.rotation.x += (-0.38 - u.armR.rotation.x) * 0.16;
      u.elbowR.rotation.x += (-0.78 - u.elbowR.rotation.x) * 0.18;
      u.elbowL.rotation.x += (-0.22 - u.elbowL.rotation.x) * 0.14;
      return;
    }
    if (activeGesture === "anticipate_weigh") {
      u.armR.rotation.x += (-0.42 - u.armR.rotation.x) * 0.16;
      u.elbowR.rotation.x += (-0.88 - u.elbowR.rotation.x) * 0.18;
      u.armL.rotation.x += (-0.18 - u.armL.rotation.x) * 0.14;
      u.elbowL.rotation.x += (-0.35 - u.elbowL.rotation.x) * 0.14;
      u.head.rotation.y += ((lookBiasY || 0) - u.head.rotation.y) * 0.16;
      u.head.rotation.x += (-0.04 - u.head.rotation.x) * 0.14;
      return;
    }

    // Contextual Idle / Scene Actions with natural elbow bend
    if (action === "work_laptop") {
      u.body.rotation.x += ((0.12 + elderOffset) - u.body.rotation.x) * 0.1;
      u.armL.rotation.x += (-0.46 - u.armL.rotation.x) * 0.14;
      u.armR.rotation.x += (-0.46 - u.armR.rotation.x) * 0.14;
      u.elbowL.rotation.x += ((-0.72 + Math.sin(t * 7.5) * 0.08) - u.elbowL.rotation.x) * 0.18;
      u.elbowR.rotation.x += ((-0.72 - Math.sin(t * 7.5) * 0.08) - u.elbowR.rotation.x) * 0.18;
      u.head.rotation.x += (0.15 - u.head.rotation.x) * 0.1;
      u.head.rotation.y += ((lookBiasY || 0) - u.head.rotation.y) * 0.1;
    } else if (action === "read_contract") {
      u.body.rotation.x += ((0.06 + elderOffset) - u.body.rotation.x) * 0.1;
      u.armL.rotation.x += (-0.38 - u.armL.rotation.x) * 0.12;
      u.armR.rotation.x += (-0.42 - u.armR.rotation.x) * 0.12;
      u.elbowL.rotation.x += (-0.76 - u.elbowL.rotation.x) * 0.14;
      u.elbowR.rotation.x += (-0.68 - u.elbowR.rotation.x) * 0.14;
      u.head.rotation.y += (((lookBiasY || 0) + Math.sin(t * 1.4) * 0.10) - u.head.rotation.y) * 0.1;
      u.head.rotation.x += (0.14 - u.head.rotation.x) * 0.1;
    } else if (action === "talk_table") {
      u.body.rotation.x += ((pose.pitch + 0.04 + elderOffset) - u.body.rotation.x) * 0.1;
      u.armR.rotation.x += ((-0.34 + Math.sin(t * 3.2) * 0.16) - u.armR.rotation.x) * 0.14;
      u.elbowR.rotation.x += ((-0.66 + Math.cos(t * 3.2) * 0.14) - u.elbowR.rotation.x) * 0.14;
      u.armL.rotation.x += (-0.18 - u.armL.rotation.x) * 0.12;
      u.elbowL.rotation.x += (-0.36 - u.elbowL.rotation.x) * 0.12;
      u.head.rotation.y += (((lookBiasY || 0) + Math.sin(t * 1.5) * 0.10) - u.head.rotation.y) * 0.1;
    } else if (action === "wait_luggage") {
      u.body.rotation.x += ((pose.pitch + elderOffset) - u.body.rotation.x) * 0.1;
      u.armR.rotation.x += (-0.12 - u.armR.rotation.x) * 0.1;
      u.elbowR.rotation.x += (-0.22 - u.elbowR.rotation.x) * 0.1;
      u.armL.rotation.x += (-0.36 - u.armL.rotation.x) * 0.1;
      u.elbowL.rotation.x += ((-0.75 + Math.max(0, Math.sin(t * 0.9)) * 0.25) - u.elbowL.rotation.x) * 0.12;
      u.head.rotation.y += (((lookBiasY || 0) + Math.sin(t * 0.8) * 0.18) - u.head.rotation.y) * 0.08;
    } else {
      const fidget = pers === "anxious" ? Math.sin(t * 4.0) * 0.04 : b * 0.04;
      u.armL.rotation.x += (fidget - u.armL.rotation.x) * 0.1;
      u.armR.rotation.x += (-fidget - u.armR.rotation.x) * 0.1;
      u.elbowL.rotation.x += (-0.18 - u.elbowL.rotation.x) * 0.1;
      u.elbowR.rotation.x += ((pers === "confident" ? -0.45 : -0.18) - u.elbowR.rotation.x) * 0.1;
      u.body.rotation.x += ((pose.pitch + elderOffset) - u.body.rotation.x) * 0.1;
      u.head.rotation.x += (pose.headPitch - u.head.rotation.x) * 0.1;
      u.head.rotation.y += (((lookBiasY || 0) + Math.sin(t * 0.65) * 0.14) - u.head.rotation.y) * 0.08;
    }
  }

  // ==================== 5. STORY PROPS & 18 SUNROOM AFTER HOURS 3D DIORAMAS ====================
  function makeHeartHalf(side, mat) {
    const s = new THREE.Shape();
    if (side === "L") {
      s.moveTo(0, -0.42);
      s.bezierCurveTo(-0.52, -0.05, -0.58, 0.42, -0.24, 0.48);
      s.bezierCurveTo(-0.08, 0.52, -0.01, 0.32, 0, 0.22);
      s.lineTo(-0.04, 0.08); s.lineTo(0.04, -0.10); s.lineTo(-0.03, -0.24); s.lineTo(0, -0.42);
    } else {
      s.moveTo(0, -0.42);
      s.lineTo(-0.03, -0.24); s.lineTo(0.04, -0.10); s.lineTo(-0.04, 0.08); s.lineTo(0, 0.22);
      s.bezierCurveTo(0.01, 0.32, 0.08, 0.52, 0.24, 0.48);
      s.bezierCurveTo(0.58, 0.42, 0.52, -0.05, 0, -0.42);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 2 });
    geo.translate(0, 0, -0.09);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }

  function createStoryProp(kind, pool) {
    const g = new THREE.Group();
    if (!kind || kind === "none") return g;
    if (kind === "heart_whole" || kind === "heart_cracked") {
      const mat = pool.mat(kind === "heart_whole" ? PAL.persimmon : PAL.roseMauve, {
        roughness: 0.32, metalness: 0.12,
        emissive: kind === "heart_whole" ? PAL.persimmon : PAL.roseMauve,
        emissiveIntensity: 0.22,
      });
      const hL = makeHeartHalf("L", mat);
      const hR = makeHeartHalf("R", mat);
      if (kind === "heart_cracked") {
        hL.position.set(-0.20, 0, 0); hL.rotation.z = 0.22;
        hR.position.set(0.20, -0.04, 0); hR.rotation.z = -0.24;
      }
      g.add(hL, hR);
      g.userData = { kind, hL, hR };
    } else if (kind === "coin_stack") {
      const gold = pool.mat(PAL.softOchre, { roughness: 0.28, metalness: 0.48, emissive: PAL.softOchre, emissiveIntensity: 0.16 });
      const geo = pool.geo("coin_cyl", () => new THREE.CylinderGeometry(0.28, 0.28, 0.075, 16));
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Mesh(geo, gold);
        c.position.set((i % 2) * 0.10 - 0.05, i * 0.10, 0); g.add(c);
      }
    } else if (kind === "suitcase") {
      const b = new THREE.Mesh(pool.geo("prop_suit", () => new THREE.BoxGeometry(0.62, 0.48, 0.24)), pool.mat(PAL.cobalt, { roughness: 0.42 }));
      const h = new THREE.Mesh(pool.geo("prop_suith", () => new THREE.TorusGeometry(0.11, 0.026, 6, 12, Math.PI)), pool.mat(PAL.softOchre));
      h.position.y = 0.24; g.add(b, h);
    } else if (kind === "diploma") {
      const scroll = new THREE.Mesh(pool.geo("prop_dip", () => new THREE.CylinderGeometry(0.10, 0.10, 0.68, 12)), pool.mat(PAL.sunroom));
      scroll.rotation.z = Math.PI / 2.4;
      const band = new THREE.Mesh(pool.geo("prop_dipb", () => new THREE.TorusGeometry(0.11, 0.026, 6, 12)), pool.mat(PAL.persimmon));
      band.rotation.y = Math.PI / 2;
      g.add(scroll, band);
    } else if (kind === "contract") {
      const doc = new THREE.Mesh(pool.geo("prop_doc", () => new THREE.BoxGeometry(0.52, 0.68, 0.045)), pool.mat(PAL.cloudIvory, { emissive: PAL.sunroom, emissiveIntensity: 0.18 }));
      const seal = new THREE.Mesh(pool.geo("prop_seal", () => new THREE.CylinderGeometry(0.10, 0.10, 0.06, 12)), pool.mat(PAL.persimmon, { emissive: PAL.persimmon, emissiveIntensity: 0.2 }));
      seal.rotation.x = Math.PI / 2; seal.position.set(0.13, -0.18, 0.03);
      g.add(doc, seal);
    } else if (kind === "laptop") {
      const base = new THREE.Mesh(pool.geo("prop_lpb", () => new THREE.BoxGeometry(0.64, 0.045, 0.44)), pool.mat(PAL.inkPlum));
      const scr = new THREE.Mesh(pool.geo("prop_lps", () => new THREE.BoxGeometry(0.62, 0.40, 0.035)), pool.mat(PAL.cobalt, { emissive: PAL.cobalt, emissiveIntensity: 0.25 }));
      scr.position.set(0, 0.20, -0.20); scr.rotation.x = -0.22;
      g.add(base, scr);
    } else if (kind === "compass") {
      const ring = new THREE.Mesh(pool.geo("prop_cmpr", () => new THREE.TorusGeometry(0.34, 0.045, 8, 20)), pool.mat(PAL.softOchre, { metalness: 0.45 }));
      const needle = new THREE.Mesh(pool.geo("prop_cmpn", () => new THREE.OctahedronGeometry(0.16, 0)), pool.mat(PAL.persimmon, { emissive: PAL.persimmon, emissiveIntensity: 0.25 }));
      needle.scale.set(0.45, 1.45, 0.45);
      g.add(ring, needle);
    }
    return g;
  }

  function buildZone(name, pos, pool) {
    const g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);
    const sunShafts = [];
    const lampGlows = [];
    const pressureProps = [];

    // Bright, warm Sunroom After Hours architectural materials (zero dark #0F172A / #1E1B4B slabs)
    const ivoryWall = pool.mat(PAL.cloudIvory, { roughness: 0.72 });
    const sunroomWall = pool.mat(PAL.sunroom, { roughness: 0.70 });
    const afterglowWall = pool.mat(PAL.afterglow, { roughness: 0.72 });
    const sageWall = pool.mat(0xCEDAD4, { roughness: 0.72 });
    const limestoneMat = pool.mat(0xEFE8DC, { roughness: 0.64 });
    const travertineBase = pool.mat(0xD8C7B2, { roughness: 0.68 });
    const honeyOakMat = pool.mat(0xD6AE82, { roughness: 0.60 });
    const walnutMat = pool.mat(0x9C6B49, { roughness: 0.62 });
    const terracottaMat = pool.mat(0xD88C72, { roughness: 0.64 });
    const inkTrimMat = pool.mat(PAL.inkPlum, { roughness: 0.48, metalness: 0.18 });
    const brassTrimMat = pool.mat(PAL.softOchre, { roughness: 0.34, metalness: 0.48 });
    const cobaltAccent = pool.mat(PAL.cobalt, { roughness: 0.36, emissive: PAL.cobalt, emissiveIntensity: 0.14 });
    const persimmonAccent = pool.mat(PAL.persimmon, { roughness: 0.42, emissive: PAL.persimmon, emissiveIntensity: 0.12 });
    const roseAccent = pool.mat(PAL.roseMauve, { roughness: 0.46 });
    const sageFoliage = pool.mat(0x6E9887, { roughness: 0.65 });
    const oliveFoliage = pool.mat(0x84A57D, { roughness: 0.65 });
    const clearSkyGlass = pool.mat(0xCBE2F8, { roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.52 });
    const warmWindowGlow = pool.mat(0xFFEAC2, { roughness: 0.30, emissive: 0xF5B971, emissiveIntensity: 0.38 });
    const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xFFF4D6, roughness: 0.25, emissive: 0xF2A65A, emissiveIntensity: 0.55 });
    lampGlows.push(lampBulbMat);

    const addFloorSlab = (w, d, floorMat, edgeMat) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), floorMat);
      slab.position.set(0, -0.12, -0.15);
      slab.receiveShadow = true; slab.castShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.20, d + 0.26), edgeMat || travertineBase);
      base.position.set(0, -0.34, -0.15);
      const brassInlay = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.04, d + 0.06), brassTrimMat);
      brassInlay.position.set(0, -0.23, -0.15);
      g.add(slab, base, brassInlay);
    };

    const addCornerWalls = (w, d, h, wallMat, hasLeftWall) => {
      const backZ = -0.15 - d * 0.5 + 0.09;
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), wallMat);
      back.position.set(0, h * 0.5, backZ);
      back.receiveShadow = true; back.castShadow = true;
      const wainscot = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.58, 0.21), travertineBase);
      wainscot.position.set(0, 0.29, backZ + 0.01);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.10, 0.24), limestoneMat);
      cornice.position.set(0, h, backZ + 0.02);
      g.add(back, wainscot, cornice);
      if (hasLeftWall) {
        // Stepped cutaway side wall: full height only at rear corner, low wainscot forward so camera sightlines NEVER clip!
        const sideX = -w * 0.5 + 0.09;
        const rearDepth = d * 0.28;
        const sideRear = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, rearDepth), wallMat);
        sideRear.position.set(sideX, h * 0.5, backZ + rearDepth * 0.5);
        sideRear.receiveShadow = true; sideRear.castShadow = true;
        const lowDepth = d * 0.46;
        const sideLow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, lowDepth), travertineBase);
        sideLow.position.set(sideX, 0.29, backZ + rearDepth + lowDepth * 0.5);
        g.add(sideRear, sideLow);
      }
    };

    // Volumetric golden-hour sunbeam wedge + sunlit floor patch
    const addWindowBay = (x, y, z, w, h, withSunShaft) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.10), walnutMat);
      frame.position.set(x, y, z);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), warmWindowGlow);
      pane.position.set(x, y, z + 0.01);
      const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.14), walnutMat);
      mulV.position.set(x, y, z + 0.02);
      const mulH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.14), walnutMat);
      mulH.position.set(x, y, z + 0.02);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.07, 0.24), limestoneMat);
      sill.position.set(x, y - h * 0.5 - 0.04, z + 0.08);
      g.add(frame, pane, mulV, mulH, sill);

      if (withSunShaft !== false) {
        const shaftMat = new THREE.MeshBasicMaterial({
          color: 0xFFE6B3, transparent: true, opacity: 0.20,
          side: THREE.DoubleSide, depthWrite: false,
        });
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, 2.85), shaftMat);
        shaft.position.set(x + 0.32, y * 0.55, z + 1.05);
        shaft.rotation.x = -0.76;
        shaft.rotation.y = 0.18;
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.95, 1.35), shaftMat);
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(x + 0.45, 0.012, z + 1.55);
        sunShafts.push(shaftMat);
        g.add(shaft, patch);
      }
    };

    const addPottedPlant = (x, z, scale) => {
      const s = scale || 1;
      const pot = new THREE.Mesh(pool.geo("pot_cyl", () => new THREE.CylinderGeometry(0.20, 0.15, 0.34, 12)), terracottaMat);
      pot.scale.setScalar(s); pot.position.set(x, 0.17 * s, z); pot.castShadow = true;
      const stem = new THREE.Mesh(pool.geo("pot_stem", () => new THREE.CylinderGeometry(0.025, 0.035, 0.52, 6)), walnutMat);
      stem.scale.setScalar(s); stem.position.set(x, 0.52 * s, z);
      const leafGeo = pool.geo("pot_leaf", () => new THREE.SphereGeometry(0.22, 10, 8));
      [[-0.14, 0.72, 0.06], [0.15, 0.78, -0.05], [0, 0.92, 0.04], [-0.08, 0.85, -0.12]].forEach(([lx, ly, lz], i) => {
        const lf = new THREE.Mesh(leafGeo, i % 2 ? sageFoliage : oliveFoliage);
        lf.scale.set(1.15 * s, 0.58 * s, 0.95 * s);
        lf.position.set(x + lx * s, ly * s, z + lz * s);
        lf.castShadow = true;
        g.add(lf);
      });
      g.add(pot, stem);
    };

    const addFramedArt = (x, y, z, w, h, artMat) => {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.10, h + 0.10, 0.05), walnutMat);
      fr.position.set(x, y, z);
      const matBoard = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), ivoryWall);
      matBoard.position.set(x, y, z + 0.01);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.68, 0.07), artMat || persimmonAccent);
      inner.position.set(x, y, z + 0.015);
      g.add(fr, matBoard, inner);
    };

    const addFloorLamp = (x, z) => {
      const base = new THREE.Mesh(pool.geo("fl_base", () => new THREE.CylinderGeometry(0.18, 0.22, 0.06, 12)), brassTrimMat);
      base.position.set(x, 0.03, z);
      const stem = new THREE.Mesh(pool.geo("fl_stem", () => new THREE.CylinderGeometry(0.026, 0.032, 1.85, 8)), brassTrimMat);
      stem.position.set(x, 0.95, z);
      const shade = new THREE.Mesh(pool.geo("fl_shade", () => new THREE.CylinderGeometry(0.18, 0.28, 0.36, 14)), lampBulbMat);
      shade.position.set(x, 1.96, z);
      g.add(base, stem, shade);
    };

    const addPendant = (x, y, z, domeMat) => {
      const cord = new THREE.Mesh(pool.geo("pend_cord", () => new THREE.CylinderGeometry(0.014, 0.014, 0.68, 6)), brassTrimMat);
      cord.position.set(x, y + 0.34, z);
      const shade = new THREE.Mesh(pool.geo("pend_dome", () => new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), domeMat || terracottaMat);
      shade.position.set(x, y + 0.04, z);
      const bulb = new THREE.Mesh(pool.geo("pend_bulb", () => new THREE.SphereGeometry(0.09, 10, 8)), lampBulbMat);
      bulb.position.set(x, y - 0.02, z);
      g.add(cord, shade, bulb);
    };

    const addChair = (x, z, rotY, seatColorMat) => {
      const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rotY || 0;
      const legGeo = pool.geo("chair_leg", () => new THREE.CylinderGeometry(0.024, 0.020, 0.46, 8));
      [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
        const lg = new THREE.Mesh(legGeo, walnutMat); lg.position.set(lx, 0.23, lz); c.add(lg);
      });
      const seat = new THREE.Mesh(pool.geo("chair_seat", () => new THREE.BoxGeometry(0.46, 0.07, 0.46)), seatColorMat || sunroomWall);
      seat.position.y = 0.48; seat.castShadow = true;
      const back = new THREE.Mesh(pool.geo("chair_back", () => new THREE.BoxGeometry(0.44, 0.44, 0.06)), seatColorMat || walnutMat);
      back.position.set(0, 0.74, -0.20); back.castShadow = true;
      c.add(seat, back); g.add(c);
    };

    const addTree = (x, z, scale) => {
      const tr = new THREE.Mesh(pool.geo("tree_tr", () => new THREE.CylinderGeometry(0.08, 0.12, 0.72, 8)), walnutMat);
      tr.scale.setScalar(scale); tr.position.set(x, 0.36 * scale, z); g.add(tr);
      const c1 = new THREE.Mesh(pool.geo("tree_c1", () => new THREE.SphereGeometry(0.56, 12, 10)), sageFoliage);
      c1.scale.set(1.1 * scale, 0.88 * scale, 1.05 * scale); c1.position.set(x, 1.12 * scale, z); c1.castShadow = true;
      const c2 = new THREE.Mesh(pool.geo("tree_c2", () => new THREE.SphereGeometry(0.42, 10, 8)), oliveFoliage);
      c2.scale.setScalar(scale); c2.position.set(x + 0.24 * scale, 1.36 * scale, z + 0.12 * scale); c2.castShadow = true;
      g.add(c1, c2);
    };

    // Pressure clutter helper: subtle narrative stakes props that appear as tension/progress rises
    const addPressureStack = (x, y, z) => {
      const pg = new THREE.Group();
      pg.position.set(x, y, z);
      const f1 = new THREE.Mesh(pool.geo("pr_doc1", () => new THREE.BoxGeometry(0.32, 0.05, 0.24)), sunroomWall);
      const f2 = new THREE.Mesh(pool.geo("pr_doc2", () => new THREE.BoxGeometry(0.28, 0.05, 0.22)), persimmonAccent);
      f2.position.set(0.02, 0.05, -0.01); f2.rotation.y = 0.22;
      const cup = new THREE.Mesh(pool.geo("pr_cup", () => new THREE.CylinderGeometry(0.055, 0.045, 0.12, 10)), ivoryWall);
      cup.position.set(0.24, 0.06, 0.06);
      pg.add(f1, f2, cup);
      pg.visible = false;
      pressureProps.push(pg);
      g.add(pg);
    };

    if (name === "night_apartment") {
      // Warm Sunroom Apartment Loft
      addFloorSlab(8.2, 5.2, honeyOakMat, travertineBase);
      addCornerWalls(8.2, 5.2, 3.1, sunroomWall, true);
      addWindowBay(-1.35, 1.72, -2.62, 2.25, 1.50, true);
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.025, 2.6), afterglowWall); rug.position.set(-0.2, 0.014, -0.45); g.add(rug);
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.46, 0.88), limestoneMat); sofa.position.set(-1.55, 0.24, -1.82); sofa.castShadow = true;
      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.48, 0.22), limestoneMat); sofaBack.position.set(-1.55, 0.62, -2.15);
      const pil1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.16), persimmonAccent); pil1.position.set(-2.15, 0.58, -1.92); pil1.rotation.z = 0.18;
      const pil2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.16), roseAccent); pil2.position.set(-0.95, 0.58, -1.92); pil2.rotation.z = -0.15;
      const credenza = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 0.52), walnutMat); credenza.position.set(1.85, 0.34, -2.18); credenza.castShadow = true;
      g.add(sofa, sofaBack, pil1, pil2, credenza);
      addFramedArt(1.85, 1.75, -2.62, 1.25, 0.88, cobaltAccent);
      addFloorLamp(3.05, -2.05);
      addPottedPlant(-3.25, 1.15, 1.05); // Foreground left framing plant
      addPressureStack(1.85, 0.69, -2.15);
    } else if (name === "startup_apartment") {
      // Sunlit Co-Working Loft & Founder Garage Studio
      addFloorSlab(8.2, 5.2, honeyOakMat, travertineBase);
      addCornerWalls(8.2, 5.2, 3.1, ivoryWall, true);
      addWindowBay(-2.05, 1.72, -2.62, 1.85, 1.45, true);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.10, 1.02), walnutMat); desk.position.set(0.25, 0.82, -1.68); desk.castShadow = true; g.add(desk);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.88), inkTrimMat); legL.position.set(-0.95, 0.41, -1.68);
      const legR = legL.clone(); legR.position.x = 1.45; g.add(legL, legR);
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 0.05), cobaltAccent); m1.position.set(-0.22, 1.20, -1.86);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 0.05), persimmonAccent); m2.position.set(0.76, 1.20, -1.86);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.02, 0.06), sunroomWall); board.position.set(2.25, 1.75, -2.60);
      g.add(m1, m2, board);
      addPendant(0.25, 2.55, -1.68, brassTrimMat);
      addPottedPlant(3.25, -1.85, 1.0);
      addPressureStack(1.15, 0.88, -1.55);
    } else if (name === "home_desk") {
      // Bright Sunroom Study & Home Office
      addFloorSlab(8.0, 5.0, honeyOakMat, travertineBase);
      addCornerWalls(8.0, 5.0, 3.0, sunroomWall, true);
      addWindowBay(-1.55, 1.68, -2.52, 1.95, 1.42, true);
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.025, 2.5), sageWall); rug.position.set(0, 0.014, -0.5); g.add(rug);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.11, 0.98), walnutMat); desk.position.set(0.10, 0.82, -1.58); desk.castShadow = true; g.add(desk);
      const dLegL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.86), walnutMat); dLegL.position.set(-0.92, 0.41, -1.58);
      const dLegR = dLegL.clone(); dLegR.position.x = 1.12; g.add(dLegL, dLegR);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.60, 0.05), cobaltAccent); screen.position.set(0.08, 1.22, -1.76); g.add(screen);
      const bookcase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.28, 0.42), walnutMat); bookcase.position.set(2.45, 1.14, -2.22); bookcase.castShadow = true; g.add(bookcase);
      addFloorLamp(-2.95, -1.90);
      addPottedPlant(3.25, 0.95, 0.95);
      addPressureStack(0.82, 0.88, -1.48);
    } else if (name === "studio") {
      // Sunlit Creative & Artisan Design Studio
      addFloorSlab(8.2, 5.0, limestoneMat, travertineBase);
      addCornerWalls(8.2, 5.0, 3.0, ivoryWall, true);
      addWindowBay(-1.95, 1.70, -2.52, 1.85, 1.45, true);
      const pinboard = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.18, 0.06), sunroomWall); pinboard.position.set(0.65, 1.72, -2.50); g.add(pinboard);
      [[-0.05, 1.82, cobaltAccent], [0.65, 1.68, persimmonAccent], [1.32, 1.80, brassTrimMat]].forEach(([px, py, pm]) => {
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.07), pm); card.position.set(px, py, -2.48); g.add(card);
      });
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.10, 0.96), honeyOakMat); table.position.set(0.20, 0.82, -1.52); table.castShadow = true; g.add(table);
      const tLegL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.84), inkTrimMat); tLegL.position.set(-0.90, 0.41, -1.52);
      const tLegR = tLegL.clone(); tLegR.position.x = 1.30; g.add(tLegL, tLegR);
      addPendant(-0.45, 2.52, -1.52, terracottaMat);
      addPendant(0.95, 2.52, -1.52, brassTrimMat);
      addPottedPlant(-3.20, 0.90, 1.0);
      addPressureStack(0.95, 0.88, -1.42);
    } else if (name === "cafe_table") {
      // Warm Boutique Corner Cafe & Espresso Bar
      addFloorSlab(8.2, 5.2, terracottaMat, travertineBase);
      addCornerWalls(8.2, 5.2, 3.1, sunroomWall, true);
      addWindowBay(-1.65, 1.70, -2.62, 2.15, 1.48, true);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.02, 0.78), walnutMat); bar.position.set(1.95, 0.51, -1.98); bar.castShadow = true;
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.08, 0.86), limestoneMat); barTop.position.set(1.95, 1.05, -1.98);
      const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.42), brassTrimMat); espresso.position.set(1.65, 1.30, -2.02);
      const pastryCase = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.42, 0.46), clearSkyGlass); pastryCase.position.set(2.55, 1.28, -1.96);
      g.add(bar, barTop, espresso, pastryCase);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.08, 20), honeyOakMat); top.position.set(-0.35, 0.78, -1.28); top.castShadow = true;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.76, 12), inkTrimMat); ped.position.set(-0.35, 0.38, -1.28);
      const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.11, 10), ivoryWall); cup1.position.set(-0.58, 0.87, -1.24);
      const cup2 = cup1.clone(); cup2.position.set(-0.10, 0.87, -1.32);
      g.add(top, ped, cup1, cup2);
      addChair(-1.42, -1.28, Math.PI / 2, roseAccent);
      addChair(0.72, -1.28, -Math.PI / 2, sageWall);
      addPendant(-0.35, 2.48, -1.28, persimmonAccent);
      addPendant(1.95, 2.52, -1.98, brassTrimMat);
      addPottedPlant(-3.35, 1.12, 1.08);
      addPressureStack(-0.35, 0.83, -1.05);
    } else if (name === "hearth") {
      // Warm Family Dining & Sunroom Hearth
      addFloorSlab(8.2, 5.2, honeyOakMat, travertineBase);
      addCornerWalls(8.2, 5.2, 3.1, sunroomWall, true);
      addWindowBay(-1.95, 1.72, -2.62, 1.85, 1.44, true);
      const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.025, 24), afterglowWall); rug.position.set(0, 0.014, -1.25); g.add(rug);
      const table = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.10, 22), walnutMat); table.position.set(0, 0.80, -1.38); table.castShadow = true;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.78, 12), walnutMat); ped.position.set(0, 0.39, -1.38);
      const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), persimmonAccent); teapot.position.set(0, 0.96, -1.38);
      g.add(table, ped, teapot);
      addFramedArt(0.55, 1.82, -2.62, 1.45, 0.92, brassTrimMat);
      addChair(-1.35, -1.38, Math.PI / 2, ivoryWall);
      addChair(1.35, -1.38, -Math.PI / 2, ivoryWall);
      addPendant(0, 2.52, -1.38, brassTrimMat);
      addPottedPlant(3.15, -1.85, 1.05);
      addPressureStack(0.45, 0.86, -1.25);
    } else if (name === "archive") {
      // Sunlit University Reading Hall & Library
      addFloorSlab(8.2, 5.2, honeyOakMat, travertineBase);
      addCornerWalls(8.2, 5.2, 3.2, ivoryWall, true);
      addWindowBay(-2.25, 1.80, -2.62, 1.55, 1.55, true);
      [-0.35, 1.35, 2.85].forEach((x, idx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.55, 0.42), walnutMat);
        shelf.position.set(x, 1.28, -2.35); shelf.castShadow = true; g.add(shelf);
        const books = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.28, 0.30), idx % 2 ? cobaltAccent : persimmonAccent);
        books.position.set(x, 1.55, -2.28); g.add(books);
      });
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.10, 0.92), walnutMat); desk.position.set(-0.15, 0.80, -1.25); desk.castShadow = true; g.add(desk);
      const dLegL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.80, 0.80), walnutMat); dLegL.position.set(-1.15, 0.40, -1.25);
      const dLegR = dLegL.clone(); dLegR.position.x = 0.85; g.add(dLegL, dLegR);
      addFloorLamp(-3.15, -1.85);
      addPressureStack(0.45, 0.86, -1.18);
    } else if (name === "ledger") {
      // Boutique Financial & Runway Strategy Studio
      addFloorSlab(8.0, 5.0, limestoneMat, travertineBase);
      addCornerWalls(8.0, 5.0, 3.0, sageWall, true);
      addWindowBay(-2.05, 1.70, -2.52, 1.75, 1.42, true);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.95, 1.55, 0.08), ivoryWall); board.position.set(0.85, 1.68, -2.48); g.add(board);
      [[0.05, 0.58, sageFoliage], [0.58, 0.92, cobaltAccent], [1.12, 0.52, persimmonAccent], [1.65, 1.08, brassTrimMat]].forEach(([x, h, mat]) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, h, 0.12), mat);
        bar.position.set(x, 1.08 + h * 0.5, -2.42); g.add(bar);
      });
      const credenza = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.76, 0.76), honeyOakMat); credenza.position.set(0.35, 0.38, -1.68); credenza.castShadow = true; g.add(credenza);
      addFloorLamp(-3.05, -1.85);
      addPottedPlant(3.20, 0.85, 0.98);
      addPressureStack(0.95, 0.77, -1.58);
    } else if (name === "transit_bridge") {
      // Golden-Hour City Boulevard & Pedestrian Overpass
      addFloorSlab(9.4, 4.8, limestoneMat, travertineBase);
      for (let cx = -3.2; cx <= 3.2; cx += 0.8) {
        const zebra = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 1.15), ivoryWall);
        zebra.position.set(cx, 0.015, 0.25); g.add(zebra);
      }
      const railBack = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.09, 0.10), brassTrimMat); railBack.position.set(0, 0.98, -2.25); g.add(railBack);
      for (const x of [-2.9, 2.9]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.6, 0.36), cobaltAccent); pylon.position.set(x, 1.8, -2.15); pylon.castShadow = true; g.add(pylon);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), lampBulbMat); cap.position.set(x, 3.68, -2.15); g.add(cap);
      }
      const arch = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.22, 0.32), cobaltAccent); arch.position.set(0, 3.28, -2.15); g.add(arch);
      addTree(-3.95, -1.75, 0.96); addTree(3.95, -1.75, 0.96);
    } else if (name === "harbor") {
      // Sunlit Waterfront Promenade
      const water = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.10, 10.5), pool.mat(0x5C97B8, { roughness: 0.22, metalness: 0.28, transparent: true, opacity: 0.78 }));
      water.position.set(0, -0.44, -0.4); g.add(water);
      addFloorSlab(8.2, 5.0, honeyOakMat, walnutMat);
      [-3.0, -1.0, 1.0, 3.0].forEach((x) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 10), walnutMat);
        pil.position.set(x, 0.55, -2.25); pil.castShadow = true; g.add(pil);
      });
      const rope = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 0.06), brassTrimMat); rope.position.set(0, 1.05, -2.25); g.add(rope);
      addFloorLamp(3.3, -1.85);
      addTree(-3.4, 0.95, 0.92);
    } else if (name === "office_tower") {
      // Sunlit Glass Executive Workspace
      addFloorSlab(8.4, 5.2, limestoneMat, travertineBase);
      const glassWall = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.2, 0.10), clearSkyGlass); glassWall.position.set(0, 1.6, -2.62); g.add(glassWall);
      [-3.9, -1.95, 0, 1.95, 3.9].forEach((mx) => {
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, 0.16), walnutMat); mul.position.set(mx, 1.6, -2.62); g.add(mul);
      });
      // Sunlit outside skyline towers
      [[-2.3, 2.9, afterglowWall], [0.2, 3.7, cobaltAccent], [2.5, 3.2, limestoneMat]].forEach(([x, h, mat]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.15, h, 0.85), mat); b.position.set(x, h * 0.5 - 0.2, -3.75); g.add(b);
      });
      addWindowBay(-1.95, 1.65, -2.58, 1.75, 2.2, true);
      const execDesk = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.11, 1.05), honeyOakMat); execDesk.position.set(0.10, 0.82, -1.48); execDesk.castShadow = true;
      const deskFront = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.76, 0.72), walnutMat); deskFront.position.set(0.10, 0.38, -1.48);
      g.add(execDesk, deskFront);
      addPendant(0.10, 2.68, -1.48, brassTrimMat);
      addPottedPlant(3.25, -1.85, 1.08);
      addPottedPlant(-3.35, 0.95, 0.95);
      addPressureStack(0.85, 0.88, -1.38);
    } else if (name === "boardroom") {
      // Sunlit Architectural Glass Boardroom
      addFloorSlab(8.6, 5.2, honeyOakMat, travertineBase);
      addCornerWalls(8.6, 5.2, 3.1, ivoryWall, true);
      addWindowBay(-2.35, 1.72, -2.62, 1.95, 1.52, true);
      const table = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.11, 1.38), walnutMat); table.position.set(0.15, 0.82, -1.38); table.castShadow = true; g.add(table);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 0.86), brassTrimMat); legL.position.set(-1.05, 0.41, -1.38);
      const legR = legL.clone(); legR.position.x = 1.35; g.add(legL, legR);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.28, 0.07), sunroomWall); screen.position.set(1.25, 1.88, -2.58);
      const chartBar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.22, 0.08), cobaltAccent); chartBar.position.set(1.25, 2.10, -2.56);
      const chartWarm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.08), persimmonAccent); chartWarm.position.set(1.00, 1.74, -2.56);
      g.add(screen, chartBar, chartWarm);
      addChair(-1.85, -1.38, Math.PI / 2, sunroomWall);
      addChair(2.15, -1.38, -Math.PI / 2, sunroomWall);
      addPendant(-0.55, 2.62, -1.38, ivoryWall);
      addPendant(0.95, 2.62, -1.38, ivoryWall);
      addPottedPlant(3.45, 0.85, 1.05);
      addPressureStack(0.65, 0.88, -1.28);
    } else if (name === "penthouse") {
      // Sunroom Skyline Terrace Suite
      addFloorSlab(8.6, 5.2, limestoneMat, travertineBase);
      const glassWall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.2, 0.10), clearSkyGlass); glassWall.position.set(0, 1.6, -2.60); g.add(glassWall);
      [-3.9, -1.3, 1.3, 3.9].forEach((mx) => {
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.2, 0.16), brassTrimMat); mul.position.set(mx, 1.6, -2.60); g.add(mul);
      });
      addWindowBay(0, 1.65, -2.56, 2.35, 2.3, true);
      const lTable = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 20), honeyOakMat); lTable.position.set(0, 0.68, -1.38); lTable.castShadow = true;
      const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.64, 14), brassTrimMat); lBase.position.set(0, 0.32, -1.38);
      g.add(lTable, lBase);
      addFloorLamp(-3.15, -1.85); addFloorLamp(3.15, -1.85);
      addPottedPlant(-3.45, 0.95, 1.1);
    } else if (name === "senate") {
      // Warm Civic Chamber & Hearing Hall
      addFloorSlab(8.6, 5.4, limestoneMat, travertineBase);
      addCornerWalls(8.6, 5.4, 3.2, sunroomWall, false);
      const dais = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.44, 1.45), walnutMat); dais.position.set(0, 0.22, -1.85); dais.castShadow = true; g.add(dais);
      for (const x of [-2.4, -0.8, 0.8, 2.4]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.75, 14), limestoneMat); col.position.set(x, 1.55, -2.48); col.castShadow = true; g.add(col);
      }
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 0.44), persimmonAccent); frieze.position.set(0, 3.02, -2.48); g.add(frieze);
    } else if (name === "campus_quad") {
      // Sunlit Limestone University Quad
      addFloorSlab(8.6, 5.4, limestoneMat, travertineBase);
      const lawnL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 4.6), oliveFoliage); lawnL.position.set(-3.1, 0.025, -0.15);
      const lawnR = lawnL.clone(); lawnR.position.x = 3.1; g.add(lawnL, lawnR);
      const hall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.15, 0.65), sunroomWall); hall.position.set(0, 1.08, -2.35); hall.castShadow = true; g.add(hall);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), terracottaMat);
      dome.position.set(0, 2.15, -2.35); dome.castShadow = true; g.add(dome);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), brassTrimMat); finial.position.set(0, 3.48, -2.35); g.add(finial);
      for (const x of [-1.45, -0.48, 0.48, 1.45]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.05, 12), ivoryWall); col.position.set(x, 1.02, -1.92); col.castShadow = true; g.add(col);
      }
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 0.44), honeyOakMat); bench.position.set(-1.95, 0.21, -0.85); g.add(bench);
      addTree(3.15, -1.25, 1.06); addTree(-3.15, 0.65, 0.98);
    } else if (name === "lab") {
      // Bright Cleanroom & Hardware Prototype Studio
      addFloorSlab(8.2, 5.2, ivoryWall, travertineBase);
      addCornerWalls(8.2, 5.2, 3.1, sageWall, true);
      addWindowBay(-2.15, 1.72, -2.62, 1.75, 1.45, true);
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.28, 0.62), inkTrimMat); rack.position.set(2.35, 1.14, -2.12); rack.castShadow = true; g.add(rack);
      [0.65, 1.15, 1.65].forEach((y, i) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.66), i % 2 ? brassTrimMat : cobaltAccent);
        led.position.set(2.35, y, -2.12); g.add(led);
      });
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.11, 0.96), honeyOakMat); bench.position.set(0.15, 0.84, -1.58); bench.castShadow = true; g.add(bench);
      const bLegL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.84, 0.84), brassTrimMat); bLegL.position.set(-0.95, 0.42, -1.58);
      const bLegR = bLegL.clone(); bLegR.position.x = 1.25; g.add(bLegL, bLegR);
      addPendant(0.15, 2.62, -1.58, cobaltAccent);
      addPressureStack(0.85, 0.90, -1.48);
    } else if (name === "airport_gate") {
      // Sunlit International Departure Gate Terminal
      addFloorSlab(8.8, 5.4, limestoneMat, travertineBase);
      const glassWall = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.25, 0.10), clearSkyGlass); glassWall.position.set(0, 1.62, -2.68); g.add(glassWall);
      [-3.8, -1.9, 0, 1.9, 3.8].forEach((mx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.25, 10), travertineBase); col.position.set(mx, 1.62, -2.62); g.add(col);
      });
      addWindowBay(-1.95, 1.68, -2.62, 1.85, 2.35, true);
      // Stylized aircraft tailfin outside tarmac window
      const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3.2, 12), ivoryWall);
      fuselage.rotation.z = Math.PI / 2; fuselage.position.set(1.8, 0.95, -3.85);
      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 0.12), cobaltAccent);
      tailFin.position.set(3.05, 1.55, -3.85); tailFin.rotation.z = -0.28;
      g.add(fuselage, tailFin);

      // Split-flap Departure Board + Gate Podium + Seating + Carry-on Luggage
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.12, 0.16), inkTrimMat); board.position.set(-0.65, 2.22, -2.18); board.castShadow = true;
      const strip1 = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.22, 0.18), brassTrimMat); strip1.position.set(-0.65, 2.46, -2.17);
      const strip2 = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.16, 0.18), cobaltAccent); strip2.position.set(-0.90, 2.08, -2.17);
      const strip3 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.18), persimmonAccent); strip3.position.set(-1.15, 1.84, -2.17);
      const podium = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.06, 0.52), honeyOakMat); podium.position.set(0.55, 0.53, -1.48); podium.castShadow = true;
      const bag1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.76, 0.32), cobaltAccent); bag1.position.set(2.15, 0.38, -0.95); bag1.castShadow = true;
      const bag2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.28), persimmonAccent); bag2.position.set(2.68, 0.29, -1.05); bag2.castShadow = true;
      g.add(board, strip1, strip2, strip3, podium, bag1, bag2);
      addChair(-2.35, -1.45, 0.15, cobaltAccent);
      addChair(-1.75, -1.45, 0.15, cobaltAccent);
      addPottedPlant(3.45, 0.85, 1.0);
    } else {
      // horizon_overlook: Golden-Hour Architectural Observation Terrace
      addFloorSlab(8.6, 5.4, limestoneMat, travertineBase);
      const step = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 2.2), sunroomWall); step.position.set(0, 0.09, -1.65); step.receiveShadow = true; g.add(step);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.08, 0.08), brassTrimMat); rail.position.set(0, 0.96, -2.62); g.add(rail);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 12, 28), brassTrimMat); ring.position.set(0, 1.92, -1.95); g.add(ring);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), persimmonAccent); crystal.position.set(0, 1.92, -1.95); crystal.castShadow = true; g.add(crystal);
      g.userData.crystal = crystal;
      addTree(-3.25, -1.25, 0.95); addTree(3.25, -1.25, 0.95);
    }

    g.userData.sunShafts = sunShafts;
    g.userData.lampGlows = lampGlows;
    g.userData.pressureProps = pressureProps;
    return g;
  }

  function buildBridge(a, b, pool) {
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const dist = va.distanceTo(vb);
    const len = Math.max(0.8, dist - 8.8);
    const grp = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.14, len),
      pool.mat(0xEAE0D2, { roughness: 0.58 })
    );
    deck.receiveShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.03, Math.max(0.4, len - 0.3)),
      pool.mat(PAL.softOchre, { emissive: PAL.softOchre, emissiveIntensity: 0.22 })
    );
    stripe.position.y = 0.08;
    grp.add(deck, stripe);
    grp.position.copy(va).add(vb).multiplyScalar(0.5);
    grp.position.y -= 0.22;
    grp.lookAt(vb.x, grp.position.y, vb.z);
    return grp;
  }

  function createParticles(count, spread, color) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = Math.random() * 9 + 0.6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: color || PAL.sunGold, size: 0.13, transparent: true, opacity: 0.52 });
    return new THREE.Points(geo, mat);
  }

  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse((ch) => {
      if (ch.userData && ch.userData.ownMat) ch.userData.ownMat.dispose();
    });
    if (obj.userData && Array.isArray(obj.userData.sunShafts)) {
      obj.userData.sunShafts.forEach((m) => m.dispose());
    }
    if (obj.userData && Array.isArray(obj.userData.lampGlows)) {
      obj.userData.lampGlows.forEach((m) => m.dispose());
    }
  }

  // ==================== 6. HERO TITLE STAGE & 5-SHOT CINEMATIC PLAY STAGE ====================
  function mountHero(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    const pool = createPool();
    const reduced = prefersReducedMotion();
    const scene = new THREE.Scene();
    const m = MOOD_PRESETS.dawn;
    scene.background = new THREE.Color(m.fog);
    scene.fog = new THREE.FogExp2(m.fog, 0.013);

    const measureEl = () => {
      const rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      const nw = Math.round((el && el.clientWidth) || (rect && rect.width) || 0);
      const nh = Math.round((el && el.clientHeight) || (rect && rect.height) || 0);
      return { nw, nh };
    };
    const heroFov = (nw) => (nw < 700 ? 48 : nw < 1024 ? 43 : 39);
    const initDim = measureEl();
    const w = initDim.nw >= 10 ? initDim.nw : (window.innerWidth || 1200);
    const h = initDim.nh >= 10 ? initDim.nh : Math.max(440, Math.min(760, (window.innerHeight || 720) - 48));
    const camera = new THREE.PerspectiveCamera(heroFov(w), w / h, 0.1, 220);
    camera.position.set(1.2, 5.2, 13.2);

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
    const hemi = new THREE.HemisphereLight(m.hemiSky, m.hemiGnd, 0.96);
    const sun = new THREE.DirectionalLight(m.sun, 1.56);
    sun.position.set(16, 20, 14); sun.castShadow = true; sun.shadow.mapSize.set(512, 512);
    const warmFill = new THREE.PointLight(PAL.ombrePeach, 0.72, 28);
    warmFill.position.set(3.2, 3.2, 3.0);
    const ombreRim = new THREE.DirectionalLight(PAL.ombreIndigo, 0.36);
    ombreRim.position.set(-8, 8, -10);
    scene.add(dome, backdrop, hemi, sun, warmFill, ombreRim);

    const center = buildZone("horizon_overlook", [3.4, 0, 0], pool);
    const islA = buildZone("airport_gate", [-3.0, 0.7, -8.8], pool);
    const islB = buildZone("cafe_table", [5.2, 1.1, -9.6], pool);
    const islC = buildZone("boardroom", [12.4, 0.6, -6.0], pool);
    scene.add(center, islA, islB, islC);
    scene.add(buildBridge([3.4, 0, 0], [-3.0, 0.7, -8.8], pool));
    scene.add(buildBridge([3.4, 0, 0], [5.2, 1.1, -9.6], pool));
    scene.add(buildBridge([3.4, 0, 0], [12.4, 0.6, -6.0], pool));

    const protagonist = createCharacter(BUILTIN_CASTS.sam_board_coup.protagonist, pool);
    const companion = createCharacter(BUILTIN_CASTS.jaycent_elyssa.companion, pool);
    protagonist.position.set(2.85, 0, 0.75); protagonist.rotation.y = Math.PI - 0.25;
    companion.position.set(4.25, 0, 0.45); companion.rotation.y = -Math.PI + 0.45;
    scene.add(protagonist, companion);

    const pts = createParticles(65, 28, PAL.sunGold);
    scene.add(pts);

    let mx = 0, my = 0, targetYaw = Math.PI - 0.25, raf = 0, disposed = false;
    let lastW = initDim.nw, lastH = initDim.nh;
    const onMove = (e) => { mx = (e.clientX / window.innerWidth - 0.5) * 2; my = (e.clientY / window.innerHeight - 0.5) * 2; };
    const onResize = () => {
      if (disposed || !el) return;
      const { nw, nh } = measureEl();
      if (nw < 10 || nh < 10) return;
      if (nw === lastW && nh === lastH) return;
      lastW = nw; lastH = nh;
      camera.fov = heroFov(nw);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      renderer.render(scene, camera);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize);
      ro.observe(el);
    }
    if ((initDim.nw < 10 || initDim.nh < 10) && typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => { if (!disposed) onResize(); });
    }

    const clock = new THREE.Clock();
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      animateChar(protagonist, t, false, "look_horizon", reduced, mx * 0.22);
      animateChar(companion, t + 0.8, false, "talk_table", reduced, -0.2);
      if (center.userData.crystal && !reduced) center.userData.crystal.rotation.y = t * 0.75;
      protagonist.rotation.y += (targetYaw - protagonist.rotation.y) * 0.08;
      if (!reduced) pts.rotation.y = t * 0.025;
      const cx = -0.4 + mx * 1.2 + (reduced ? 0 : Math.sin(t * 0.24) * 0.32);
      const cy = 5.1 - my * 0.45;
      camera.position.x += (cx - camera.position.x) * 0.05;
      camera.position.y += (cy - camera.position.y) * 0.05;
      camera.lookAt(1.8, 1.15, -3.4);
      renderer.render(scene, camera);
    };
    tick();

    return {
      lookAtPath(idx) {
        const yaws = [Math.PI + 0.5, Math.PI - 0.2, Math.PI - 0.7];
        targetYaw = yaws[idx % 3] !== undefined ? yaws[idx % 3] : Math.PI - 0.2;
      },
      dispose() {
        disposed = true; cancelAnimationFrame(raf);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("resize", onResize);
        if (ro) { ro.disconnect(); ro = null; }
        renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
        disposeObject(dome);
        [center, islA, islB, islC].forEach(disposeObject);
        disposeObject(protagonist);
        disposeObject(companion);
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

    let curZone = resolveZone(initialZone, opts.kase, opts.ev);
    let curMood = resolveMood(initialMood, opts.kase, opts.ev);
    let targetMood = MOOD_PRESETS[curMood] || MOOD_PRESETS.cinematic;
    scene.background = new THREE.Color(targetMood.fog);
    scene.fog = new THREE.FogExp2(targetMood.fog, 0.012);

    const measureEl = () => {
      const rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      const nw = Math.round((el && el.clientWidth) || (rect && rect.width) || 0);
      const nh = Math.round((el && el.clientHeight) || (rect && rect.height) || 0);
      return { nw, nh };
    };
    const initDim = measureEl();
    const w = initDim.nw >= 10 ? initDim.nw : (window.innerWidth || 1280);
    const h = initDim.nh >= 10 ? initDim.nh : Math.max(480, (window.innerHeight || 720) - 56);
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 220);
    let viewW = w, viewH = h;

    const applyCameraFraming = (nw, nh) => {
      if (nw < 10 || nh < 10) return;
      viewW = nw; viewH = nh;
      camera.aspect = nw / nh;
      const shellEl = el.parentElement;
      const overlayEl = shellEl && shellEl.querySelector ? shellEl.querySelector(".play3d-overlay") : null;
      const topEl = shellEl && shellEl.querySelector ? shellEl.querySelector(".play3d-top") : null;
      const elRect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;

      if (nw >= 1024) {
        // Desktop (1440x900, 1366x768): frame 3D characters + props cleanly in the left ~62-65% open stage
        // beside the right .play3d-overlay card, clear of .hud at top-left and .strip-tools at bottom-left.
        let cardReserve = Math.min(460, Math.max(400, Math.round(nw * 0.345))) + 16;
        if (overlayEl && overlayEl.getBoundingClientRect) {
          const oRect = overlayEl.getBoundingClientRect();
          if (oRect.width > 120 && oRect.left > nw * 0.45) {
            cardReserve = Math.max(cardReserve, Math.round(nw - oRect.left));
          }
        }
        camera.setViewOffset(nw, nh, Math.round(cardReserve * 0.52), -Math.round(nh * 0.03), nw, nh);
      } else if (nw >= 700) {
        // Tablet (768x1024): center characters in upper stage above bottom .play3d-overlay / .game-dock
        let oy = Math.round(nh * 0.165);
        if (overlayEl && elRect && overlayEl.getBoundingClientRect && !overlayEl.classList.contains("is-end")) {
          const oRect = overlayEl.getBoundingClientRect();
          const tRect = topEl && topEl.getBoundingClientRect ? topEl.getBoundingClientRect() : null;
          const topClear = tRect && tRect.height > 0 ? Math.min(130, Math.max(70, tRect.bottom - elRect.top + 8)) : 96;
          const dockH = oRect.height > 40 ? Math.min(nh * 0.48, oRect.height + 16) : nh * 0.40;
          const openMid = (topClear + (nh - dockH)) * 0.5;
          oy = Math.max(Math.round(nh * 0.13), Math.min(Math.round(nh * 0.21), Math.round(nh * 0.5 - openMid)));
        }
        camera.setViewOffset(nw, nh, 0, oy, nw, nh);
      } else {
        // Mobile (390x844): frame characters + props cleanly in the upper stage above bottom .game-dock & below .hud
        let oy = Math.round(nh * 0.205);
        if (overlayEl && elRect && overlayEl.getBoundingClientRect && !overlayEl.classList.contains("is-end")) {
          const oRect = overlayEl.getBoundingClientRect();
          const tRect = topEl && topEl.getBoundingClientRect ? topEl.getBoundingClientRect() : null;
          const topClear = tRect && tRect.height > 0 ? Math.min(145, Math.max(84, tRect.bottom - elRect.top + 8)) : 114;
          const dockH = oRect.height > 40 ? Math.min(nh * 0.58, oRect.height + 12) : nh * 0.46;
          const openMid = (topClear + (nh - dockH)) * 0.5;
          oy = Math.max(Math.round(nh * 0.165), Math.min(Math.round(nh * 0.235), Math.round(nh * 0.5 - openMid)));
        }
        camera.setViewOffset(nw, nh, 0, oy, nw, nh);
      }
      camera.updateProjectionMatrix();
    };
    applyCameraFraming(w, h);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor(targetMood.fog, 1);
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

    const dome = createSkyDome(targetMood, pool);
    const backdrop = createHorizonBackdrop(pool);
    const hemi = new THREE.HemisphereLight(targetMood.hemiSky, targetMood.hemiGnd, targetMood.amb);
    const sun = new THREE.DirectionalLight(targetMood.sun, targetMood.sunInt);
    sun.position.set(targetMood.sunPos[0], targetMood.sunPos[1], targetMood.sunPos[2]);
    sun.castShadow = true; sun.shadow.mapSize.set(512, 512);
    const warmRim = new THREE.PointLight(targetMood.rim || PAL.ombrePeach, 0.85, 26);
    const ombreBackRim = new THREE.DirectionalLight(PAL.ombreIndigo, 0.36);
    ombreBackRim.position.set(-8, 7, -10);
    scene.add(dome, backdrop, hemi, sun, warmRim, ombreBackRim);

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

    const initWps = getZoneWaypoints(curZone);
    protagonist.position.set(initWps.center[0], initWps.center[1], initWps.center[2]);
    companion.position.set(initWps.npc_mark[0], initWps.npc_mark[1], initWps.npc_mark[2]);
    scene.add(protagonist, companion);

    let propGroup = new THREE.Group();
    scene.add(propGroup);

    const pts = createParticles(65, 44, PAL.sunGold);
    scene.add(pts);

    // State for Waypoint Choreography & 5-Shot Camera Rig
    let curAction = initialAction || "look_horizon";
    let curActor = resolveActorMode(initialActor, opts.kase, opts.ev);
    let curTension = Math.max(0, Math.min(1, Number(opts.tension || 0)));
    let turnIndex = Number(opts.turnIndex || (opts.run && opts.run.history ? opts.run.history.length : 0));
    let hasSpeaker = Boolean(opts.hasPerspective);
    let stepSeq = 0;
    let lastWalkDistance = 0;
    let totalWalkDistance = 0;
    let activeWaypointQueue = [];
    let anchorPos = new THREE.Vector3(initWps.center[0], initWps.center[1], initWps.center[2]);
    let targetPos = anchorPos.clone();
    let compTargetPos = new THREE.Vector3(initWps.npc_mark[0], initWps.npc_mark[1], initWps.npc_mark[2]);
    let curShot = resolveCameraShot({
      turnIndex,
      actorMode: curActor,
      hasSpeaker,
      tension: curTension,
      isWalking: false,
    });
    const shotsVisited = new Set([curShot]);
    let rimTargetColor = new THREE.Color(targetMood.rim || PAL.ombrePeach);
    let lookHeadBias = 0;
    let camLookTarget = new THREE.Vector3(protagonist.position.x, protagonist.position.y + 1.05, protagonist.position.z - 0.35);
    let walkVel = new THREE.Vector3();
    let raf = 0, disposed = false;

    const updateEnvironmentPressure = () => {
      const zg = zoneObjs[curZone];
      if (!zg) return;
      const showClutter = curTension >= 0.32 || turnIndex >= 2;
      (zg.userData.pressureProps || []).forEach((pObj) => { pObj.visible = showClutter; });
      const shaftAlpha = Math.max(0.08, (targetMood.shaftOp || 0.2) * (1 - curTension * 0.25));
      (zg.userData.sunShafts || []).forEach((sm) => { sm.opacity = shaftAlpha; });
      const lampIntensity = (targetMood.lampInt || 0.45) + curTension * 0.35;
      (zg.userData.lampGlows || []).forEach((lm) => { lm.emissiveIntensity = lampIntensity; });
    };

    const syncCompanionAndProp = (zoneName, actorMode, propKind, forceSnapCompanion) => {
      curActor = resolveActorMode(actorMode, opts.kase, opts.ev);
      const isDuo = curActor.startsWith("duo");
      companion.visible = isDuo;
      const wps = getZoneWaypoints(zoneName);
      if (isDuo) {
        let rawComp = wps.npc_mark;
        if (curActor === "duo_close") {
          rawComp = [wps.center[0] + 0.88, wps.center[1], wps.center[2] - 0.06];
        } else if (curActor === "duo_tension") {
          rawComp = [wps.focal_right[0] - 0.28, wps.focal_right[1], wps.focal_right[2] + 0.42];
        } else if (curActor === "duo_split") {
          rawComp = [wps.focal_right[0] - 0.05, wps.focal_right[1], wps.focal_right[2] + 0.52];
        }
        const safeComp = clampToOpenFloor(rawComp, zoneName);
        compTargetPos.set(safeComp[0], safeComp[1], safeComp[2]);
        if (forceSnapCompanion || companion.position.distanceTo(compTargetPos) > 6) {
          companion.position.copy(compTargetPos);
        }
      }

      scene.remove(propGroup);
      const effRaw = resolveProp(propKind, opts.kase, opts.ev);
      const effectiveProp = effRaw && effRaw !== "none" ? effRaw : (curActor === "duo_close" ? "heart_whole" : curActor === "duo_split" ? "heart_cracked" : "none");
      propGroup = createStoryProp(effectiveProp, pool);
      const zPos = ZONE_POS[zoneName] || ZONE_POS.transit_bridge;
      propGroup.position.set(zPos[0], zPos[1] + 2.38, zPos[2] + 0.45);
      scene.add(propGroup);
    };

    // Computes target camera position, lookAt, and FOV for each of the 5 Cinematic Shots
    // Always anchored to the active diorama's open floor so characters & NPCs NEVER leave frame or hide behind walls
    const computeCameraRigGoal = (t, shot) => {
      const zCenter = ZONE_POS[curZone] || [protagonist.position.x, protagonist.position.y, protagonist.position.z];
      const pPos = protagonist.position;
      const cPos = companion.position;
      const isDuo = companion.visible;
      const rawMidX = isDuo ? (pPos.x * 0.52 + cPos.x * 0.48) : pPos.x;
      const midX = Math.max(zCenter[0] - 1.25, Math.min(zCenter[0] + 1.25, rawMidX));
      const rawMidZ = isDuo ? (pPos.z * 0.52 + cPos.z * 0.48) : pPos.z;
      const midZ = Math.max(zCenter[2] - 0.35, Math.min(zCenter[2] + 1.15, rawMidZ));
      const portraitBoost = viewW < 700 ? 6 : viewW < 1024 ? 2 : 0;
      const responsivePull = viewW < 700 ? 3.95 : viewW < 1024 ? 2.45 : 1.15;
      const sway = reduced ? 0 : Math.sin(t * 0.32) * 0.12;
      const clampCamX = (cx) => Math.max(zCenter[0] - 1.15, Math.min(zCenter[0] + 1.65, cx));

      if (shot === "wide_establishing") {
        return {
          fov: 45 + portraitBoost,
          pos: new THREE.Vector3(zCenter[0] + 0.75 + sway, zCenter[1] + 3.85, zCenter[2] + 9.55 + responsivePull),
          look: new THREE.Vector3(zCenter[0] + 0.05, zCenter[1] + 1.05, zCenter[2] - 0.65),
        };
      }
      if (shot === "ots_dialogue" && isDuo) {
        const angleBias = cPos.x >= pPos.x ? -0.68 : 0.68;
        return {
          fov: 37 + portraitBoost,
          pos: new THREE.Vector3(clampCamX(midX + angleBias + sway * 0.35), zCenter[1] + 2.18, Math.max(pPos.z, cPos.z) + 5.55 + responsivePull * (viewW < 700 ? 1.0 : 0.85)),
          look: new THREE.Vector3(midX, zCenter[1] + 1.14, midZ - 0.18),
        };
      }
      if (shot === "closeup_reaction") {
        return {
          fov: 33 + (viewW < 700 ? 8 : viewW < 1024 ? 4 : 0),
          pos: new THREE.Vector3(clampCamX(midX + (isDuo ? 0.32 : 0.38) + sway * 0.25), zCenter[1] + 1.98, midZ + 4.95 + responsivePull * (viewW < 700 ? 1.05 : 0.82)),
          look: new THREE.Vector3(midX, zCenter[1] + 1.18, midZ - 0.15),
        };
      }
      if (shot === "tracking_pan") {
        const leadX = Math.max(-0.85, Math.min(0.85, walkVel.x * 0.45));
        return {
          fov: 40 + portraitBoost,
          pos: new THREE.Vector3(clampCamX(midX + leadX + 0.55), zCenter[1] + 2.82, midZ + 7.45 + responsivePull),
          look: new THREE.Vector3(midX + leadX * 0.65, zCenter[1] + 1.08, midZ - 0.32),
        };
      }
      // medium_interaction (Shot 2 default)
      return {
        fov: 39 + portraitBoost,
        pos: new THREE.Vector3(clampCamX(midX + 0.55 + sway), zCenter[1] + 2.72, midZ + 7.20 + responsivePull - curTension * 0.30),
        look: new THREE.Vector3(midX, zCenter[1] + 1.08, midZ - 0.42),
      };
    };

    const publishDebugState = (walkingNow) => {
      camera.updateMatrixWorld();
      const pNdc = new THREE.Vector3(protagonist.position.x, protagonist.position.y + 1.0, protagonist.position.z).project(camera);
      const cNdc = new THREE.Vector3(companion.position.x, companion.position.y + 1.0, companion.position.z).project(camera);
      const state = {
        zone: curZone,
        mood: curMood,
        shot: curShot,
        shotsVisited: Array.from(shotsVisited),
        fov: Number(camera.fov.toFixed(2)),
        cameraPos: [Number(camera.position.x.toFixed(3)), Number(camera.position.y.toFixed(3)), Number(camera.position.z.toFixed(3))],
        protagonistPos: [Number(protagonist.position.x.toFixed(3)), Number(protagonist.position.y.toFixed(3)), Number(protagonist.position.z.toFixed(3))],
        companionPos: [Number(companion.position.x.toFixed(3)), Number(companion.position.y.toFixed(3)), Number(companion.position.z.toFixed(3))],
        protagonistNdc: [Number(pNdc.x.toFixed(3)), Number(pNdc.y.toFixed(3))],
        companionNdc: [Number(cNdc.x.toFixed(3)), Number(cNdc.y.toFixed(3))],
        companionVisible: companion.visible,
        isWalking: Boolean(walkingNow),
        lastWalkDistance: Number(lastWalkDistance.toFixed(3)),
        totalWalkDistance: Number(totalWalkDistance.toFixed(3)),
        gesture: protagonist.userData.gesture || "none",
        tension: Number(curTension.toFixed(2)),
        castColors: {
          protagonistPrimary: cast.protagonist.outfit.primary,
          companionPrimary: cast.companion.outfit.primary,
        },
      };
      window.__wiWorld3DDebug = state;
      return state;
    };

    syncCompanionAndProp(curZone, curActor, initialProp);
    updateEnvironmentPressure();
    const g0 = computeCameraRigGoal(0, curShot);
    camera.fov = g0.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(g0.pos);
    camLookTarget.copy(g0.look);
    camera.lookAt(camLookTarget);
    publishDebugState(false);

    let lastW = initDim.nw, lastH = initDim.nh;
    const onResize = () => {
      if (disposed || !el) return;
      const { nw, nh } = measureEl();
      if (nw < 10 || nh < 10) return;
      applyCameraFraming(nw, nh);
      if (nw !== lastW || nh !== lastH) {
        lastW = nw; lastH = nh;
        renderer.setSize(nw, nh);
      }
      renderer.render(scene, camera);
    };
    window.addEventListener("resize", onResize);
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize);
      ro.observe(el);
      const overlayEl = el.parentElement && el.parentElement.querySelector ? el.parentElement.querySelector(".play3d-overlay") : null;
      if (overlayEl) ro.observe(overlayEl);
    }
    if ((initDim.nw < 10 || initDim.nh < 10) && typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => { if (!disposed) onResize(); });
    }

    const clock = new THREE.Clock();
    const tmpFog = new THREE.Color();
    const tmpSun = new THREE.Color();
    let postWalkShot = "medium_interaction";

    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      // Multi-waypoint stride for protagonist
      const diff = new THREE.Vector3().subVectors(targetPos, protagonist.position);
      let dist = diff.length();
      if (dist <= 0.09 && activeWaypointQueue.length > 0) {
        const nextWp = activeWaypointQueue.shift();
        targetPos.set(nextWp[0], nextWp[1], nextWp[2]);
        diff.subVectors(targetPos, protagonist.position);
        dist = diff.length();
      }

      const walking = !reduced && dist > 0.09;
      if (dist > 0.09) {
        if (reduced) {
          const stepD = protagonist.position.distanceTo(targetPos);
          totalWalkDistance += stepD;
          protagonist.position.copy(targetPos);
          while (activeWaypointQueue.length > 0) {
            const wp = activeWaypointQueue.shift();
            const v = new THREE.Vector3(wp[0], wp[1], wp[2]);
            totalWalkDistance += protagonist.position.distanceTo(v);
            protagonist.position.copy(v);
          }
          anchorPos.copy(protagonist.position);
          curShot = postWalkShot;
          shotsVisited.add(curShot);
          walkVel.set(0, 0, 0);
        } else {
          // Natural human walking speed (~2.65 units/sec) so stride is clearly visible
          const speed = Math.min(dist, Math.max(2.55, dist * 1.45) * dt);
          diff.normalize();
          walkVel.copy(diff).multiplyScalar(speed / Math.max(0.008, dt) * 0.25);
          protagonist.position.addScaledVector(diff, speed);
          totalWalkDistance += speed;
          const yaw = Math.atan2(diff.x, diff.z);
          let dYaw = yaw - protagonist.rotation.y;
          while (dYaw > Math.PI) dYaw -= Math.PI * 2;
          while (dYaw < -Math.PI) dYaw += Math.PI * 2;
          protagonist.rotation.y += dYaw * 0.20;
        }
      } else {
        walkVel.multiplyScalar(0.82);
        if (curShot === "tracking_pan") {
          curShot = postWalkShot;
          shotsVisited.add(curShot);
          // Trigger arrival interaction gesture when reaching waypoint!
          protagonist.userData.gestureUntil = t + 1.35;
          if (!protagonist.userData.gesture || protagonist.userData.gesture === "none" || protagonist.userData.gesture === "anticipate_weigh") {
            protagonist.userData.gesture = companion.visible ? "confront_gesture" : (curAction === "work_laptop" || curAction === "read_contract" ? "reach_interact" : "nod_confirm");
          }
        }
        const faceYaw = companion.visible
          ? (curActor === "duo_split" ? -1.25 : Math.atan2(companion.position.x - protagonist.position.x, companion.position.z - protagonist.position.z) * 0.75)
          : lookHeadBias * 0.42;
        let dYaw = faceYaw - protagonist.rotation.y;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        protagonist.rotation.y += dYaw * 0.12;
      }
      animateChar(protagonist, t, walking, curAction, reduced, lookHeadBias);

      // Companion waypoint stride & reaction
      if (companion.visible) {
        const cdiff = new THREE.Vector3().subVectors(compTargetPos, companion.position);
        const cdist = cdiff.length();
        const cwalk = !reduced && cdist > 0.09;
        if (cdist > 0.09) {
          if (reduced) {
            companion.position.copy(compTargetPos);
          } else {
            const cspeed = Math.min(cdist, Math.max(2.2, cdist * 1.35) * dt);
            cdiff.normalize();
            companion.position.addScaledVector(cdiff, cspeed);
            const cyaw = Math.atan2(cdiff.x, cdiff.z);
            companion.rotation.y += (cyaw - companion.rotation.y) * 0.16;
          }
        } else {
          const cFace = curActor === "duo_split"
            ? 1.25
            : Math.atan2(protagonist.position.x - companion.position.x, protagonist.position.z - companion.position.z) * 0.8;
          companion.rotation.y += (cFace - companion.rotation.y) * 0.12;
        }
        animateChar(companion, t + 0.6, cwalk, curActor === "duo_close" ? "talk_table" : "read_contract", reduced, -lookHeadBias * 0.5);
      }

      // Story prop gentle hover
      if (propGroup.children.length) {
        const zBaseY = (ZONE_POS[curZone] || [0, 0, 0])[1];
        propGroup.position.y = zBaseY + 2.38 + (reduced ? 0 : Math.sin(t * 2.3) * 0.08);
        if (propGroup.userData.kind === "heart_whole") {
          const sc = reduced ? 1 : (1 + Math.sin(t * 3.4) * 0.06);
          propGroup.scale.set(sc, sc, sc);
          if (!reduced) propGroup.rotation.y = Math.sin(t * 1.1) * 0.24;
        } else if (propGroup.userData.kind === "heart_cracked") {
          const gap = 0.22 + (reduced ? 0 : Math.sin(t * 2.1) * 0.04);
          propGroup.userData.hL.position.x = -gap;
          propGroup.userData.hR.position.x = gap;
          if (!reduced) propGroup.rotation.y = Math.sin(t * 0.9) * 0.16;
        } else if (!reduced) {
          propGroup.rotation.y = t * 0.75;
        }
      }

      if (zoneObjs.horizon_overlook && zoneObjs.horizon_overlook.userData.crystal && !reduced) {
        zoneObjs.horizon_overlook.userData.crystal.rotation.y = t * 0.85;
      }

      const midX = companion.visible ? (protagonist.position.x + companion.position.x) * 0.5 : protagonist.position.x;
      for (const zName of zoneNames) {
        zoneObjs[zName].visible = Math.abs(zoneObjs[zName].position.x - midX) < 42;
      }
      for (const br of bridges) {
        br.visible = Math.abs(br.position.x - midX) < 42;
      }

      // Smooth Sunroom + Multicolor Ombre atmosphere & lighting shift
      tmpFog.setHex(targetMood.fog);
      scene.fog.color.lerp(tmpFog, 0.06);
      if (scene.background && scene.background.lerp) scene.background.lerp(tmpFog, 0.06);
      scene.fog.density = 0.011 + curTension * 0.004;
      tmpSun.setHex(curTension > 0.55 ? PAL.persimmon : targetMood.sun);
      sun.color.lerp(tmpSun, 0.05);
      sun.position.set(midX + targetMood.sunPos[0], targetMood.sunPos[1] - curTension * 3.2, targetMood.sunPos[2]);
      warmRim.color.lerp(rimTargetColor, 0.08);
      warmRim.position.set(midX - 1.2, protagonist.position.y + 2.6, protagonist.position.z + 2.2);
      ombreBackRim.position.set(midX - 8, protagonist.position.y + 7, protagonist.position.z - 10);
      dome.position.set(midX, protagonist.position.y, protagonist.position.z);
      pts.position.set(midX, 0, protagonist.position.z);
      if (!reduced) pts.rotation.y = t * 0.02;

      // Smooth 5-Shot Camera Rig interpolation (cubic-bezier-like damped easing)
      const activeShot = walking ? "tracking_pan" : curShot;
      const goal = computeCameraRigGoal(t, activeShot);
      const damp = reduced ? 0.35 : (activeShot === "tracking_pan" ? 0.11 : 0.085);
      camera.position.lerp(goal.pos, damp);
      camLookTarget.lerp(goal.look, damp * 1.15);
      if (Math.abs(camera.fov - goal.fov) > 0.05) {
        camera.fov += (goal.fov - camera.fov) * damp;
        applyCameraFraming(viewW, viewH);
      }
      camera.lookAt(camLookTarget);

      publishDebugState(walking);
      renderer.render(scene, camera);
    };
    tick();

    const walkToFn = (zone, action, mood, actorMode, propKind, beatMeta) => {
      beatMeta = beatMeta || {};
      const nextZone = resolveZone(zone, opts.kase, opts.ev);
      const zoneChanged = nextZone !== curZone;
      curZone = nextZone;
      curAction = action || "look_horizon";
      curMood = resolveMood(mood, opts.kase, opts.ev);
      if (MOOD_PRESETS[curMood]) {
        targetMood = MOOD_PRESETS[curMood];
        rimTargetColor.setHex(targetMood.rim || PAL.ombrePeach);
        dome.userData.paint(targetMood);
      }

      if (typeof beatMeta.turnIndex === "number") turnIndex = beatMeta.turnIndex;
      else if (beatMeta.phase !== "turn_start") turnIndex += 1;
      if (typeof beatMeta.hasSpeaker === "boolean") hasSpeaker = beatMeta.hasSpeaker;

      syncCompanionAndProp(curZone, actorMode, propKind, zoneChanged);
      updateEnvironmentPressure();

      // If transitioning at turn_start (e.g., nextMoment() into new event), update shot & snap camera on zone change!
      if (beatMeta.phase === "turn_start") {
        curShot = resolveCameraShot({
          turnIndex,
          chapterChanged: Boolean(beatMeta.chapterChanged || zoneChanged),
          actorMode: curActor,
          hasSpeaker,
          atMilestone: Boolean(beatMeta.atMilestone),
          tension: curTension,
          isWalking: false,
        });
        shotsVisited.add(curShot);
        if (zoneChanged) {
          activeWaypointQueue = [];
          const wps = getZoneWaypoints(curZone);
          const safeStart = clampToOpenFloor(wps.threshold, curZone);
          const safeCenter = clampToOpenFloor(wps.center, curZone);
          protagonist.position.set(safeStart[0], safeStart[1], safeStart[2]);
          anchorPos.set(safeCenter[0], safeCenter[1], safeCenter[2]);
          targetPos.copy(anchorPos);
          lastWalkDistance = Number(protagonist.position.distanceTo(targetPos).toFixed(3));
          const snappedGoal = computeCameraRigGoal(clock.getElapsedTime(), curShot);
          camera.fov = snappedGoal.fov;
          applyCameraFraming(viewW, viewH);
          camera.position.copy(snappedGoal.pos);
          camLookTarget.copy(snappedGoal.look);
          camera.lookAt(camLookTarget);
        }
        publishDebugState(false);
        return;
      }

      // Committing a choice or ending: ALWAYS perform real multi-waypoint traversal (>1.35u)
      stepSeq += 1;
      if (zoneChanged) {
        activeWaypointQueue = [];
        const wps = getZoneWaypoints(curZone);
        const safeStart = clampToOpenFloor(wps.threshold, curZone);
        protagonist.position.set(safeStart[0], safeStart[1], safeStart[2]);
        const snappedGoal = computeCameraRigGoal(clock.getElapsedTime(), "wide_establishing");
        camera.fov = snappedGoal.fov;
        applyCameraFraming(viewW, viewH);
        camera.position.copy(snappedGoal.pos);
        camLookTarget.copy(snappedGoal.look);
        camera.lookAt(camLookTarget);
      }

      const curArr = [protagonist.position.x, protagonist.position.y, protagonist.position.z];
      const route = computeWaypointRoute(
        curArr,
        curZone,
        curActor,
        curAction,
        typeof beatMeta.choiceIdx === "number" ? beatMeta.choiceIdx : -1,
        stepSeq
      );

      activeWaypointQueue = route.waypoints.slice();
      const firstWp = activeWaypointQueue.shift();
      if (firstWp) targetPos.set(firstWp[0], firstWp[1], firstWp[2]);
      const finalWp = route.waypoints[route.waypoints.length - 1] || firstWp;
      if (finalWp) anchorPos.set(finalWp[0], finalWp[1], finalWp[2]);
      lastWalkDistance = route.totalDistance;

      // Choose arrival interaction gesture & post-walk camera shot
      protagonist.userData.gesture = beatMeta.nnConflict || curActor === "duo_tension"
        ? "confront_gesture"
        : (curAction === "work_laptop" || curAction === "read_contract" ? "reach_interact" : "nod_confirm");

      postWalkShot = resolveCameraShot({
        turnIndex,
        chapterChanged: zoneChanged,
        actorMode: curActor,
        hasSpeaker,
        nnConflict: Boolean(beatMeta.nnConflict),
        atMilestone: Boolean(beatMeta.atMilestone),
        band: beatMeta.band || "",
        isEnding: Boolean(beatMeta.isEnding),
        tension: curTension,
        isWalking: false,
      });
      curShot = "tracking_pan";
      shotsVisited.add("tracking_pan");
      shotsVisited.add(postWalkShot);

      applyExpression(protagonist, curMood, beatMeta.band || "moderate", curTension > 0.45 || Boolean(beatMeta.nnConflict));
      applyExpression(companion, curMood, beatMeta.band || "moderate", curTension > 0.45 || Boolean(beatMeta.nnConflict));
      publishDebugState(true);
    };

    return {
      walkTo: walkToFn,
      setZone: walkToFn,
      syncTurn(normSpec, meta) {
        if (!normSpec) return;
        walkToFn(normSpec.zone, normSpec.action, normSpec.mood, normSpec.actorMode, normSpec.prop, Object.assign({ phase: "turn_start" }, meta || {}));
      },
      setTension(t01) {
        curTension = Math.max(0, Math.min(1, Number(t01 || 0)));
        if (curTension > 0.5) rimTargetColor.setHex(PAL.persimmon);
        else rimTargetColor.setHex(targetMood.rim || PAL.ombrePeach);
        updateEnvironmentPressure();
        applyExpression(protagonist, curMood, curTension > 0.52 ? "low" : "moderate", curTension > 0.45);
        applyExpression(companion, curMood, curTension > 0.52 ? "low" : "moderate", curTension > 0.45);
      },
      preview(react, idx, meta) {
        meta = meta || {};
        // Meaningful preparatory step toward hovered choice waypoint (never rotate-in-place!)
        if (!react && !meta.choice) {
          lookHeadBias = 0;
          if (activeWaypointQueue.length === 0) targetPos.copy(anchorPos);
          protagonist.userData.gesture = "none";
          rimTargetColor.setHex(targetMood.rim || PAL.ombrePeach);
          applyExpression(protagonist, curMood, "moderate", curTension > 0.45);
          return;
        }

        const wps = getZoneWaypoints(curZone);
        const targetLm = idx === 0 ? wps.focal_left : idx === 2 ? wps.focal_right : wps.desk_prop;
        const stepVec = new THREE.Vector3(targetLm[0] - anchorPos.x, 0, targetLm[2] - anchorPos.z);
        if (stepVec.length() > 0.05 && activeWaypointQueue.length === 0) {
          stepVec.normalize().multiplyScalar(0.68);
          targetPos.set(anchorPos.x + stepVec.x, anchorPos.y, anchorPos.z + stepVec.z);
        }
        lookHeadBias = idx === 0 ? -0.45 : idx === 2 ? 0.45 : 0.08;
        protagonist.userData.gesture = "anticipate_weigh";
        protagonist.userData.gestureUntil = clock.getElapsedTime() + 1.2;

        if (react === "up" || react === "high") rimTargetColor.setHex(PAL.sageMist);
        else if (react === "down" || react === "low") rimTargetColor.setHex(PAL.persimmon);
        else if (react === "mix" || react === "moderate") rimTargetColor.setHex(PAL.softOchre);
        else rimTargetColor.setHex(PAL.cobalt);
        applyExpression(protagonist, curMood, react, curTension > 0.45);
      },
      getDebugState() {
        return publishDebugState(protagonist.position.distanceTo(targetPos) > 0.09);
      },
      dispose() {
        disposed = true; cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        if (ro) { ro.disconnect(); ro = null; }
        renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
        disposeObject(dome);
        for (const zName of zoneNames) disposeObject(zoneObjs[zName]);
        disposeObject(protagonist);
        disposeObject(companion);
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
    SHOT_MODES,
    resolveZone,
    resolveMood,
    resolveActorMode,
    resolveProp,
    normalizeSceneSpec,
    getZoneWaypoints,
    computeWaypointRoute,
    resolveCameraShot,
  };
})();
