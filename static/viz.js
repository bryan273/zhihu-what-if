/* WHAT IF? v5 Generative Trajectory & Uncertainty Visualization Engine (Pure SVG, no dependencies).
 * Visualizes committed paths, world-event diamonds, active decision forks, conditional future cones,
 * sibling replay branches, and multi-indicator trajectory sparklines. */
(function () {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /** Home Daylight Observatory Hero generative multi-path backdrop */
  function heroCanvas() {
    return `<svg class="hero-viz-svg" viewBox="0 0 960 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hvBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FAF7F1"/><stop offset="52%" stop-color="#F3E9DC"/><stop offset="100%" stop-color="#EADCE2"/>
        </linearGradient>
        <radialGradient id="hvGlow" cx="76%" cy="42%" r="48%">
          <stop offset="0%" stop-color="#5B5EA6" stop-opacity=".16"/><stop offset="100%" stop-color="#5B5EA6" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="hvOchre" cx="84%" cy="78%" r="36%">
          <stop offset="0%" stop-color="#E8A78F" stop-opacity=".18"/><stop offset="100%" stop-color="#E8A78F" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="hvScrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FAF7F1" stop-opacity=".96"/>
          <stop offset="48%" stop-color="#FAF7F1" stop-opacity=".82"/>
          <stop offset="68%" stop-color="#FAF7F1" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="960" height="440" fill="url(#hvBg)"/>
      <rect width="960" height="440" fill="url(#hvGlow)"/>
      <rect width="960" height="440" fill="url(#hvOchre)"/>
      <g stroke="rgba(35, 30, 41,.06)" stroke-width="1">
        ${[80,160,240,320,400].map(y=>`<line x1="0" y1="${y}" x2="960" y2="${y}"/>`).join("")}
        ${[140,280,420,560,700,840].map(x=>`<line x1="${x}" y1="0" x2="${x}" y2="440"/>`).join("")}
      </g>
      <!-- Uncertainty cone -->
      <path d="M545,222 C655,148 780,104 950,74 L950,378 C780,346 655,298 545,222 Z" fill="rgba(91, 94, 166,.08)"/>
      <!-- Primary diverging trajectories -->
      <path d="M440,226 L545,222 C660,214 765,138 945,104" fill="none" stroke="#5B5EA6" stroke-width="3" opacity=".9"/>
      <path d="M545,222 C665,224 775,218 945,210" fill="none" stroke="#7D5472" stroke-width="2.6" opacity=".88"/>
      <path d="M545,222 C655,248 765,302 945,334" fill="none" stroke="#E8A78F" stroke-width="2.4" stroke-dasharray="7 6" opacity=".9"/>
      <!-- Secondary sub-branches -->
      <path d="M695,168 C770,132 850,146 945,154" fill="none" stroke="#7C83D8" stroke-width="1.6" stroke-dasharray="4 4" opacity=".75"/>
      <path d="M710,220 C790,252 865,268 945,274" fill="none" stroke="#D9A6B8" stroke-width="1.6" stroke-dasharray="4 4" opacity=".78"/>
      <!-- Committed checkpoint nodes -->
      <circle cx="470" cy="225" r="5" fill="#FFFFFF" stroke="#5B5EA6" stroke-width="2.5"/>
      <!-- Active decision fork -->
      <circle class="viz-pulse" cx="545" cy="222" r="16" fill="none" stroke="#5B5EA6" stroke-width="1.8"/>
      <circle cx="545" cy="222" r="7.5" fill="#FFFFFF" stroke="#5B5EA6" stroke-width="3.2"/>
      <!-- Conditional milestone & shock nodes -->
      <circle cx="695" cy="168" r="5.5" fill="#5B5EA6"/>
      <circle cx="710" cy="220" r="5.5" fill="#7D5472"/>
      <polygon points="700,268 707,275 700,282 693,275" fill="#E8A78F"/>
      <circle cx="845" cy="122" r="4.5" fill="#5B5EA6"/>
      <circle cx="855" cy="215" r="4.5" fill="#D9A6B8"/>
      <circle cx="850" cy="318" r="4.5" fill="#E8A78F"/>
      <rect width="960" height="440" fill="url(#hvScrim)"/>
    </svg>`;
  }

  /** Live Trajectory & Uncertainty Cone for active/completed runs */
  function trajectoryMap(kase, run, siblings) {
    if (!run || !kase) return "";
    const hist = run.history || [];
    const ended = run.status === "ended";
    const W = 720, H = 132, padL = 34, padR = ended ? 44 : 150;
    const totalPts = Math.max(2, hist.length + (ended ? 1 : 2));
    const usableW = W - padL - padR;
    const xAt = (i) => padL + (usableW * i) / Math.max(1, totalPts - 1);
    const midY = 68;

    // Derive slight vertical drift from average indicator shift so the line reflects real trajectory
    const avgShift = (vars) => {
      const ks = Object.keys(vars || {});
      if (!ks.length) return 0;
      const mean = ks.reduce((s, k) => s + vars[k], 0) / ks.length;
      return Math.max(-34, Math.min(34, (50 - mean) * 1.1));
    };

    const pts = [{ x: xAt(0), y: midY + avgShift(run.startVars), kind: "start" }];
    hist.forEach((h, i) => {
      pts.push({
        x: xAt(i + 1),
        y: midY + avgShift(h.after),
        kind: h.shock ? "shock" : "done",
        title: h.outcomeTitle || h.label || h.eventId,
      });
    });

    const curPt = pts[pts.length - 1];
    const pathD = pts.map((p, i) => (i === 0 ? `M${p.x.toFixed(1)},${p.y.toFixed(1)}` : `L${p.x.toFixed(1)},${p.y.toFixed(1)}`)).join(" ");

    // Sibling ghost trajectories
    let ghosts = "";
    for (const s of (siblings || []).slice(0, 3)) {
      if (!s || s.id === run.id || !(s.history || []).length) continue;
      const sPts = [{ x: xAt(0), y: midY + avgShift(s.startVars) }];
      s.history.forEach((h, i) => {
        const xi = padL + (usableW * (i + 1)) / Math.max(1, Math.max(totalPts - 1, s.history.length));
        sPts.push({ x: Math.min(W - 24, xi), y: midY + avgShift(h.after) });
      });
      const sd = sPts.map((p, i) => (i === 0 ? `M${p.x.toFixed(1)},${p.y.toFixed(1)}` : `L${p.x.toFixed(1)},${p.y.toFixed(1)}`)).join(" ");
      ghosts += `<path d="${sd}" fill="none" stroke="rgba(164, 154, 147,.34)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    }

    // Conditional future cone if run is active
    let cone = "";
    if (!ended) {
      const fx = W - 26;
      const spread = run.mode === "stress_test" ? 44 : 34;
      cone = `
        <path d="M${curPt.x},${curPt.y} C${curPt.x+55},${curPt.y-spread} ${fx-45},${curPt.y-spread*1.15} ${fx},${Math.max(16,curPt.y-spread*1.2)} L${fx},${Math.min(H-16,curPt.y+spread*1.2)} C${fx-45},${curPt.y+spread*1.15} ${curPt.x+55},${curPt.y+spread} ${curPt.x},${curPt.y} Z" fill="rgba(91, 94, 166,.12)"/>
        <path d="M${curPt.x},${curPt.y} Q${(curPt.x+fx)/2},${Math.max(18,curPt.y-spread)} ${fx},${Math.max(18,curPt.y-spread)}" fill="none" stroke="#5B5EA6" stroke-width="1.6" stroke-dasharray="4 4" opacity=".82"/>
        <path d="M${curPt.x},${curPt.y} Q${(curPt.x+fx)/2},${curPt.y} ${fx},${curPt.y}" fill="none" stroke="#7D5472" stroke-width="1.6" stroke-dasharray="4 4" opacity=".78"/>
        <path d="M${curPt.x},${curPt.y} Q${(curPt.x+fx)/2},${Math.min(H-18,curPt.y+spread)} ${fx},${Math.min(H-18,curPt.y+spread)}" fill="none" stroke="#E8A78F" stroke-width="1.6" stroke-dasharray="4 4" opacity=".82"/>
        <circle cx="${fx}" cy="${Math.max(18,curPt.y-spread)}" r="3.5" fill="#5B5EA6" opacity=".88"/>
        <circle cx="${fx}" cy="${curPt.y}" r="3.5" fill="#D9A6B8" opacity=".88"/>
        <circle cx="${fx}" cy="${Math.min(H-18,curPt.y+spread)}" r="3.5" fill="#E8A78F" opacity=".88"/>`;
    }

    const nodes = pts.map((p, i) => {
      const isLast = i === pts.length - 1;
      if (isLast && !ended) {
        return `<circle class="viz-pulse" cx="${p.x}" cy="${p.y}" r="10" fill="none" stroke="#5B5EA6" stroke-width="1.5"/><circle cx="${p.x}" cy="${p.y}" r="5.5" fill="#FAF7F1" stroke="#5B5EA6" stroke-width="2.5"/>`;
      }
      if (p.kind === "shock") {
        return `<polygon points="${p.x},${p.y-6} ${p.x+6},${p.y} ${p.x},${p.y+6} ${p.x-6},${p.y}" fill="#E8A78F" stroke="#231E29" stroke-width="1.5"><title>${esc(p.title)}</title></polygon>`;
      }
      return `<circle cx="${p.x}" cy="${p.y}" r="${isLast ? 6 : 4.5}" fill="${isLast ? "#7D5472" : "#5B5EA6"}" stroke="#231E29" stroke-width="1.5"><title>${esc(p.title || "Start")}</title></circle>`;
    }).join("");

    return `<svg class="traj-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Trajectory visualization">
      <line x1="16" y1="${midY}" x2="${W-16}" y2="${midY}" stroke="rgba(35, 30, 41,.14)" stroke-dasharray="2 4"/>
      ${ghosts}${cone}
      <path d="${pathD}" fill="none" stroke="#5B5EA6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${nodes}
    </svg>`;
  }

  /** Multi-run state trajectory sparkline for a single indicator */
  function sparkline(valuesList, colors) {
    const W = 220, H = 52, pad = 6;
    const maxLen = Math.max(2, ...valuesList.map((a) => a.length));
    const fallbackPalette = ["#5B5EA6", "#7D5472", "#D9A6B8", "#E8A78F", "#231E29"];
    let paths = "";
    valuesList.forEach((vals, idx) => {
      if (!vals || vals.length < 2) return;
      const d = vals.map((v, i) => {
        const x = pad + ((W - pad * 2) * i) / (maxLen - 1);
        const y = H - pad - ((H - pad * 2) * Math.max(0, Math.min(100, v))) / 100;
        return (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
      }).join(" ");
      paths += `<path d="${d}" fill="none" stroke="${(colors && colors[idx]) || fallbackPalette[idx % fallbackPalette.length]}" stroke-width="${idx === 0 ? 2.2 : 1.7}" stroke-dasharray="${idx === 0 ? "" : "4 3"}" stroke-linecap="round"/>`;
    });
    return `<svg class="spark-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <line x1="${pad}" y1="${H/2}" x2="${W-pad}" y2="${H/2}" stroke="rgba(35, 30, 41,.18)" stroke-dasharray="2 3"/>
      ${paths}
    </svg>`;
  }

  const VIZ_I18N = {
    en: {
      s_ic: "Initial Conditions",
      s_dec: "Decision",
      s_ie: "Intermediate Events",
      s_tp: "Turning Points",
      s_con: "Consequences",
      ctl_controllable: "Controllable",
      ctl_external: "External",
      ctl_mixed: "Mixed",
      cf_toggle: "What might have happened if...",
      cf_hide: "Hide counterfactuals",
      cf_badge: "L3 · Hypothetical alternative",
      cf_instead: "Instead of",
      cf_whatif: "What if",
      cf_shift: "Plausible shift",
      cf_branch: "Branch from here",
      irrev: "Hard to reverse",
      warn_prefix: "Warning sign:",
      alt_prefix: "Alternative causes:",
      stage_empty: "Pending as the path unfolds.",
      gain: "Gain",
      cost: "Cost",
      risk: "Risk",
      remains: "Remains",
    },
    zh: {
      s_ic: "初始条件",
      s_dec: "关键决策",
      s_ie: "中间过程",
      s_tp: "关键转折点",
      s_con: "结果与代价",
      ctl_controllable: "可控因素",
      ctl_external: "外部因素",
      ctl_mixed: "交互影响",
      cf_toggle: "如果当时换一种选择会怎样？",
      cf_hide: "收起反事实推演",
      cf_badge: "L3 · 假设性推演",
      cf_instead: "原选择",
      cf_whatif: "如果改为",
      cf_shift: "可能转向",
      cf_branch: "从此处重开分支",
      irrev: "难以逆转",
      warn_prefix: "早期信号：",
      alt_prefix: "其他可能成因：",
      stage_empty: "随着推进逐步显现。",
      gain: "获得",
      cost: "付出",
      risk: "风险",
      remains: "保留",
    },
    vi: {
      s_ic: "Điều kiện ban đầu",
      s_dec: "Quyết định",
      s_ie: "Diễn biến trung gian",
      s_tp: "Bước ngoặt",
      s_con: "Hệ quả",
      ctl_controllable: "Trong tầm kiểm soát",
      ctl_external: "Yếu tố bên ngoài",
      ctl_mixed: "Tác động kép",
      cf_toggle: "Điều gì có thể xảy ra nếu...",
      cf_hide: "Ẩn giả định đối chứng",
      cf_badge: "L3 · Giả thuyết đối chứng",
      cf_instead: "Thay vì",
      cf_whatif: "Nếu đã chọn",
      cf_shift: "Hướng rẽ khả dĩ",
      cf_branch: "Rẽ nhánh từ đây",
      irrev: "Khó đảo ngược",
      warn_prefix: "Dấu hiệu cảnh báo:",
      alt_prefix: "Nguyên nhân thay thế:",
      stage_empty: "Sẽ rõ dần theo diễn biến.",
      gain: "Đạt được",
      cost: "Trả giá",
      risk: "Rủi ro",
      remains: "Còn lại",
    },
    id: {
      s_ic: "Kondisi Awal",
      s_dec: "Keputusan",
      s_ie: "Kejadian Perantara",
      s_tp: "Titik Balik",
      s_con: "Konsekuensi",
      ctl_controllable: "Dalam kendali",
      ctl_external: "Eksternal",
      ctl_mixed: "Campuran",
      cf_toggle: "Apa yang mungkin terjadi jika...",
      cf_hide: "Sembunyikan kontrafaktual",
      cf_badge: "L3 · Alternatif hipotetis",
      cf_instead: "Alih-alih",
      cf_whatif: "Bagaimana jika",
      cf_shift: "Pergeseran masuk akal",
      cf_branch: "Cabangkan dari sini",
      irrev: "Sulit dibalik",
      warn_prefix: "Tanda peringatan:",
      alt_prefix: "Penyebab alternatif:",
      stage_empty: "Menunggu alur jalur terungkap.",
      gain: "Perolehan",
      cost: "Biaya",
      risk: "Risiko",
      remains: "Tersisa",
    },
    ja: {
      s_ic: "初期条件",
      s_dec: "決断",
      s_ie: "途中の出来事",
      s_tp: "転換点",
      s_con: "帰結",
      ctl_controllable: "制御可能",
      ctl_external: "外部要因",
      ctl_mixed: "複合",
      cf_toggle: "もし別を選んでいたら...",
      cf_hide: "反事実を隠す",
      cf_badge: "L3 · 仮想的な代替案",
      cf_instead: "実際の選択",
      cf_whatif: "もし",
      cf_shift: "起こり得る変化",
      cf_branch: "ここから分岐",
      irrev: "元に戻しにくい",
      warn_prefix: "警戒サイン:",
      alt_prefix: "別の要因:",
      stage_empty: "展開に応じて明らかになります。",
      gain: "利得",
      cost: "代償",
      risk: "リスク",
      remains: "残るもの",
    },
    ko: {
      s_ic: "초기 조건",
      s_dec: "결정",
      s_ie: "중간 사건",
      s_tp: "전환점",
      s_con: "결과",
      ctl_controllable: "통제 가능",
      ctl_external: "외부 요인",
      ctl_mixed: "복합",
      cf_toggle: "만약 다르게 선택했다면...",
      cf_hide: "반사실 숨기기",
      cf_badge: "L3 · 가상 대안",
      cf_instead: "기존 선택",
      cf_whatif: "만약",
      cf_shift: "가능한 변화",
      cf_branch: "여기서 분기",
      irrev: "되돌리기 어려움",
      warn_prefix: "경고 신호:",
      alt_prefix: "대안 원인:",
      stage_empty: "경로가 전개되면 표시됩니다.",
      gain: "얻은 것",
      cost: "비용",
      risk: "위험",
      remains: "남는 것",
    },
    es: {
      s_ic: "Condiciones iniciales",
      s_dec: "Decisión",
      s_ie: "Eventos intermedios",
      s_tp: "Puntos de giro",
      s_con: "Consecuencias",
      ctl_controllable: "Controlable",
      ctl_external: "Externo",
      ctl_mixed: "Mixto",
      cf_toggle: "Qué habría pasado si...",
      cf_hide: "Ocultar contrafácticos",
      cf_badge: "L3 · Alternativa hipotética",
      cf_instead: "En lugar de",
      cf_whatif: "Qué pasaría si",
      cf_shift: "Giro plausible",
      cf_branch: "Ramificar desde aquí",
      irrev: "Difícil de revertir",
      warn_prefix: "Señal de alerta:",
      alt_prefix: "Causas alternativas:",
      stage_empty: "Pendiente según avance la ruta.",
      gain: "Ganancia",
      cost: "Coste",
      risk: "Riesgo",
      remains: "Permanece",
    },
    fr: {
      s_ic: "Conditions initiales",
      s_dec: "Décision",
      s_ie: "Événements intermédiaires",
      s_tp: "Tournants",
      s_con: "Conséquences",
      ctl_controllable: "Contrôlable",
      ctl_external: "Externe",
      ctl_mixed: "Mixte",
      cf_toggle: "Que se serait-il passé si...",
      cf_hide: "Masquer les contrefactuels",
      cf_badge: "L3 · Alternative hypothétique",
      cf_instead: "Au lieu de",
      cf_whatif: "Et si",
      cf_shift: "Évolution plausible",
      cf_branch: "Bifurquer d'ici",
      irrev: "Difficile à inverser",
      warn_prefix: "Signal d'alerte :",
      alt_prefix: "Causes alternatives :",
      stage_empty: "À venir au fil de la voie.",
      gain: "Gain",
      cost: "Coût",
      risk: "Risque",
      remains: "Reste",
    },
    de: {
      s_ic: "Ausgangslage",
      s_dec: "Entscheidung",
      s_ie: "Zwischenereignisse",
      s_tp: "Wendepunkte",
      s_con: "Konsequenzen",
      ctl_controllable: "Kontrollierbar",
      ctl_external: "Extern",
      ctl_mixed: "Gemischt",
      cf_toggle: "Was wäre passiert, wenn...",
      cf_hide: "Gegenentwürfe ausblenden",
      cf_badge: "L3 · Hypothetische Alternative",
      cf_instead: "Statt",
      cf_whatif: "Was wäre wenn",
      cf_shift: "Plausible Verschiebung",
      cf_branch: "Ab hier verzweigen",
      irrev: "Schwer umkehrbar",
      warn_prefix: "Warnsignal:",
      alt_prefix: "Alternative Ursachen:",
      stage_empty: "Zeigt sich im weiteren Verlauf.",
      gain: "Gewinn",
      cost: "Kosten",
      risk: "Risiko",
      remains: "Bleibt",
    },
  };

  function cleanText(s) {
    return String(s == null ? "" : s)
      .replace(/\s*\u2014\s*/g, ", ")
      .replace(/\s*\u2013\s*/g, " - ")
      .replace(/\b([a-z]+_[a-z0-9_]+)\b/g, (m) => m.replace(/_/g, " "))
      .trim();
  }

  function lbl(opts, key) {
    const L = (opts && opts.lang) || "en";
    if (opts && typeof opts.t === "function") {
      const custom = opts.t("cm_" + key);
      if (custom && custom !== "cm_" + key) return cleanText(custom);
    }
    const dict = VIZ_I18N[L] || VIZ_I18N.en;
    return dict[key] || VIZ_I18N.en[key] || key;
  }

  function buildCausalModel(kase, run, opts) {
    opts = opts || {};
    const k = kase || {};
    const hasRun = !!(run && run.id && run.status && run.status !== "none");
    const backendMap = (opts.causalMap && Array.isArray(opts.causalMap.nodes) && opts.causalMap.nodes.length)
      ? opts.causalMap
      : (hasRun && run.conclusion && run.conclusion.causalMap && Array.isArray(run.conclusion.causalMap.nodes) && run.conclusion.causalMap.nodes.length)
        ? run.conclusion.causalMap
        : (k.causalMap && Array.isArray(k.causalMap.nodes) && k.causalMap.nodes.length ? k.causalMap : null);

    const model = {
      initialConditions: [],
      decisions: [],
      intermediateEvents: [],
      turningPoints: [],
      consequences: [],
      counterfactuals: [],
      edges: [],
    };

    if (backendMap) {
      const edgeByTarget = {};
      for (const e of backendMap.edges || []) {
        if (e && e.to) {
          edgeByTarget[e.to] = edgeByTarget[e.to] || [];
          edgeByTarget[e.to].push(e);
        }
      }
      model.edges = (backendMap.edges || []).slice();
      for (const node of backendMap.nodes || []) {
        if (!node) continue;
        const st = node.stage;
        const alts = [];
        for (const ed of edgeByTarget[node.id] || []) {
          for (const ac of ed.alternativeCauses || []) {
            if (ac && !alts.includes(ac)) alts.push(cleanText(ac));
          }
        }
        const lvl = Number(node.provenanceLevel) || 3;
        if (st === "initial_condition") {
          model.initialConditions.push({ id: node.id, label: cleanText(node.label), detail: cleanText(node.detail), provenanceLevel: lvl });
        } else if (st === "decision") {
          model.decisions.push({ step: model.decisions.length, eventId: node.id, label: cleanText(node.label), choiceLabel: cleanText(node.detail || node.label), pathTitle: "", provenanceLevel: lvl });
        } else if (st === "intermediate_event") {
          model.intermediateEvents.push({
            step: model.intermediateEvents.length,
            title: cleanText(node.label),
            detail: cleanText(node.detail),
            kind: node.control === "external" ? "external" : (node.control === "mixed" ? "mixed" : "controllable"),
            warningSign: cleanText(node.warningSign),
            alternativeCauses: alts,
            provenanceLevel: lvl,
          });
        } else if (st === "turning_point") {
          model.turningPoints.push({
            step: model.turningPoints.length,
            title: cleanText(node.label),
            reason: cleanText(node.detail),
            warningSign: cleanText(node.warningSign),
            irreversible: !!node.irreversible,
            alternativeCauses: alts,
            provenanceLevel: lvl,
          });
        } else if (st === "consequence") {
          model.consequences.push({ label: cleanText(node.label), kind: "remains", deltaText: cleanText(node.detail), provenanceLevel: lvl });
        }
      }
    }

    // Merge / synthesize live run history or preview path
    if (hasRun) {
      const hist = run.history || [];
      if (!model.initialConditions.length) {
        const ps = run.profileSummary || {};
        if ((ps.currentPosition || []).length) {
          model.initialConditions.push({ id: "ic_pos", label: cleanText(ps.currentPosition.slice(0, 2).join(", ")), detail: cleanText((ps.nonNegotiables || []).slice(0, 2).join(", ")), provenanceLevel: 1 });
        }
        for (const ind of (k.indicators || []).slice(0, 2)) {
          const sv = run.startVars && run.startVars[ind.id] !== undefined ? run.startVars[ind.id] : (ind.start ?? 50);
          model.initialConditions.push({ id: "ic_" + ind.id, label: cleanText(ind.label), detail: `${sv}/100`, provenanceLevel: 4 });
        }
        if (run.worldContext) {
          const wcText = Object.entries(run.worldContext).slice(0, 2).map(([wk, wv]) => `${cleanText(wk)}: ${cleanText(wv)}`).join(" | ");
          if (wcText) model.initialConditions.push({ id: "ic_wc", label: cleanText(wcText), detail: "", provenanceLevel: 4 });
        }
      }

      if (hist.length) {
        const pathObj = (k.paths || []).find((p) => p.id === run.pathId);
        // Prefer real played decisions/intermediate steps over generic map placeholders when history exists
        const playedDecisions = [];
        const playedInter = [];
        hist.forEach((h, idx) => {
          const ev = (k.events && k.events[h.eventId]) || {};
          playedDecisions.push({
            step: idx,
            eventId: h.eventId,
            label: cleanText(ev.title || h.eventId),
            choiceLabel: cleanText(h.label),
            pathTitle: cleanText(pathObj && pathObj.title),
            provenanceLevel: 4,
          });
          const isExternal = !!(h.shock || h.stress || (h.triggeredDelayed && h.triggeredDelayed.length) || h.outcomeBand === "low" || (ev.causalNode && ev.causalNode.control === "external"));
          const kind = (ev.causalNode && ev.causalNode.control) || (isExternal ? "external" : "controllable");
          playedInter.push({
            step: idx,
            title: cleanText(h.outcomeTitle || h.label),
            detail: cleanText(h.outcomeText || (ev.why && ev.why.text) || ""),
            kind: kind === "external" ? "external" : (kind === "mixed" ? "mixed" : "controllable"),
            warningSign: cleanText((ev.causalNode && ev.causalNode.warningSign) || ""),
            alternativeCauses: ((ev.causalNode && ev.causalNode.alternativeCauses) || []).map(cleanText),
            provenanceLevel: Number((ev.causalNode && ev.causalNode.provenanceLevel) || 4),
          });
        });
        model.decisions = playedDecisions;
        model.intermediateEvents = playedInter;

        const memTps = (run.memoryState && Array.isArray(run.memoryState.turningPoints)) ? run.memoryState.turningPoints : [];
        if (memTps.length) {
          model.turningPoints = memTps.map((tp) => ({
            step: tp.step ?? 0,
            title: cleanText(tp.title || tp.eventId),
            reason: cleanText(tp.choiceLabel),
            warningSign: cleanText(tp.warningSign),
            irreversible: !!tp.irreversible,
            provenanceLevel: 4,
          }));
        } else if (!model.turningPoints.length) {
          const firstConflict = (run.nonNegotiableConflicts || [])[0];
          if (firstConflict) {
            model.turningPoints.push({
              step: firstConflict.step ?? 0,
              title: cleanText(firstConflict.label || firstConflict.nnId),
              reason: cleanText(firstConflict.choiceLabel),
              warningSign: "",
              irreversible: firstConflict.severity === "crossed",
              provenanceLevel: 4,
            });
          } else {
            const topH = hist.slice().sort((a, b) => {
              const ma = Object.values(a.deltas || {}).reduce((s, v) => s + Math.abs(v), 0);
              const mb = Object.values(b.deltas || {}).reduce((s, v) => s + Math.abs(v), 0);
              return mb - ma;
            })[0];
            if (topH) {
              model.turningPoints.push({
                step: topH.step ?? 0,
                title: cleanText(topH.outcomeTitle || topH.label),
                reason: cleanText(topH.label),
                warningSign: "",
                irreversible: false,
                provenanceLevel: 4,
              });
            }
          }
        }

        const deltas = (k.indicators || []).map((ind) => {
          const sv = run.startVars && run.startVars[ind.id] !== undefined ? run.startVars[ind.id] : (ind.start ?? 50);
          const cv = run.vars && run.vars[ind.id] !== undefined ? run.vars[ind.id] : sv;
          return { ind, diff: cv - sv };
        }).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
        const dynCons = deltas.filter((x) => x.diff !== 0).slice(0, 4).map((x) => ({
          label: cleanText(x.ind.label),
          kind: x.diff > 0 ? "gain" : "cost",
          deltaText: (x.diff > 0 ? "+" : "") + x.diff,
          provenanceLevel: 4,
        }));
        if (dynCons.length) model.consequences = dynCons;
      }

      // Counterfactuals from unchosen choices in played events + backend counterfactuals
      const cfList = [];
      for (let i = 0; i < hist.length && cfList.length < 3; i++) {
        const h = hist[i];
        const ev = k.events && k.events[h.eventId];
        const alt = ev && Array.isArray(ev.choices) ? ev.choices.find((c) => c.id !== h.choiceId) : null;
        if (alt) {
          cfList.push({
            id: "cf_h_" + i,
            atStep: i,
            eventTitle: cleanText(ev.title || h.eventId),
            insteadOf: cleanText(h.label),
            whatIf: cleanText(alt.label),
            plausibleOutcome: cleanText(alt.tradeoff || ""),
            canBranchHere: true,
            provenanceLevel: 3,
          });
        }
      }
      const rawCfs = (opts.counterfactuals && opts.counterfactuals.length) ? opts.counterfactuals : (k.counterfactuals || []);
      for (const cf of rawCfs) {
        if (cfList.length >= 4) break;
        cfList.push({
          id: cf.id || ("cf_ai_" + cfList.length),
          atStep: typeof cf.atStep === "number" ? cf.atStep : null,
          eventTitle: cleanText(cf.title),
          insteadOf: "",
          whatIf: cleanText(cf.ifChanged || cf.whatIf),
          plausibleOutcome: cleanText(cf.likelyShift || cf.uncertaintyNote || ""),
          canBranchHere: typeof cf.atStep === "number",
          provenanceLevel: Number(cf.level) === 4 ? 4 : 3,
        });
      }
      if (!cfList.length) {
        for (const p of (k.paths || []).filter((x) => x.id !== run.pathId).slice(0, 2)) {
          cfList.push({
            id: "cf_p_" + p.id,
            atStep: null,
            eventTitle: cleanText(p.title),
            insteadOf: cleanText(((k.paths || []).find((x) => x.id === run.pathId) || {}).title || run.pathId),
            whatIf: cleanText(p.summary || p.title),
            plausibleOutcome: cleanText((p.best && p.best[0]) || (p.costs && p.costs[0]) || ""),
            canBranchHere: false,
            provenanceLevel: 3,
          });
        }
      }
      model.counterfactuals = cfList;
    } else {
      // Pre-run preview for #/roads/:id or #/scenario/:id
      const paths = k.paths || [];
      const previewPath = paths.find((p) => p.id === opts.previewPathId) || paths[0];
      if (!model.initialConditions.length) {
        for (const ind of (k.indicators || []).slice(0, 3)) {
          model.initialConditions.push({ id: "ic_" + ind.id, label: cleanText(ind.label), detail: `${ind.start ?? 50}/100`, provenanceLevel: 4 });
        }
      }
      if (previewPath) {
        if (!model.decisions.length) {
          model.decisions.push({ step: 0, eventId: previewPath.start_event || previewPath.id, label: cleanText(previewPath.title), choiceLabel: cleanText(previewPath.summary), pathTitle: cleanText(previewPath.title), provenanceLevel: 4 });
        }
        if (!model.intermediateEvents.length) {
          for (const a of (previewPath.assumptions || []).slice(0, 2)) {
            model.intermediateEvents.push({ step: 0, title: cleanText(a), detail: "", kind: "controllable", warningSign: "", alternativeCauses: [], provenanceLevel: 3 });
          }
          for (const st of (k.stress || []).slice(0, 1)) {
            const stEv = k.events && k.events[st.event];
            if (stEv) model.intermediateEvents.push({ step: 1, title: cleanText(stEv.title), detail: cleanText(stEv.narrative), kind: "external", warningSign: "", alternativeCauses: [], provenanceLevel: 4 });
          }
        }
        if (!model.turningPoints.length) {
          model.turningPoints.push({
            step: 1,
            title: cleanText((previewPath.causalAnchor && previewPath.causalAnchor.earlyWarningSign) || (previewPath.assumptions && previewPath.assumptions[0]) || previewPath.title),
            reason: cleanText((previewPath.causalAnchor && previewPath.causalAnchor.keyMechanism) || previewPath.summary),
            warningSign: cleanText((previewPath.causalAnchor && previewPath.causalAnchor.earlyWarningSign) || ""),
            irreversible: false,
            provenanceLevel: 3,
          });
        }
        if (!model.consequences.length) {
          if (previewPath.best && previewPath.best[0]) model.consequences.push({ label: cleanText(previewPath.best[0]), kind: "gain", deltaText: "+", provenanceLevel: 3 });
          if (previewPath.costs && previewPath.costs[0]) model.consequences.push({ label: cleanText(previewPath.costs[0]), kind: "cost", deltaText: "-", provenanceLevel: 3 });
        }
      }
      const rawCfs = (opts.counterfactuals && opts.counterfactuals.length) ? opts.counterfactuals : (k.counterfactuals || []);
      for (const cf of rawCfs.slice(0, 3)) {
        model.counterfactuals.push({
          id: cf.id || ("cf_ai_" + model.counterfactuals.length),
          atStep: null,
          eventTitle: cleanText(cf.title),
          insteadOf: "",
          whatIf: cleanText(cf.ifChanged || cf.whatIf),
          plausibleOutcome: cleanText(cf.likelyShift || cf.uncertaintyNote || ""),
          canBranchHere: false,
          provenanceLevel: Number(cf.level) === 4 ? 4 : 3,
        });
      }
      if (!model.counterfactuals.length && previewPath) {
        for (const alt of paths.filter((p) => p.id !== previewPath.id).slice(0, 2)) {
          model.counterfactuals.push({
            id: "cf_prev_" + alt.id,
            atStep: null,
            eventTitle: cleanText(alt.title),
            insteadOf: cleanText(previewPath.title),
            whatIf: cleanText(alt.summary || alt.title),
            plausibleOutcome: cleanText((alt.best && alt.best[0]) || (alt.costs && alt.costs[0]) || ""),
            canBranchHere: false,
            provenanceLevel: 3,
          });
        }
      }
    }

    return model;
  }

  function causalMap(kase, run, opts) {
    opts = opts || {};
    const m = buildCausalModel(kase, run, opts);
    const showCf = opts.showCounterfactuals !== false;
    const stages = [
      { key: "ic", label: lbl(opts, "s_ic"), color: "#7C83D8", count: m.initialConditions.length, x: 76 },
      { key: "dec", label: lbl(opts, "s_dec"), color: "#5B5EA6", count: m.decisions.length, x: 228 },
      { key: "ie", label: lbl(opts, "s_ie"), color: "#A58BC4", count: m.intermediateEvents.length, x: 380 },
      { key: "tp", label: lbl(opts, "s_tp"), color: "#7D5472", count: m.turningPoints.length, x: 532 },
      { key: "con", label: lbl(opts, "s_con"), color: "#E8A78F", count: m.consequences.length, x: 684 },
    ];

    const spineSvg = `<svg class="cm-spine-svg" viewBox="0 0 760 102" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(lbl(opts, "s_ic"))} -> ${esc(lbl(opts, "s_con"))}">
      <defs>
        <linearGradient id="cmLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#7C83D8"/><stop offset="26%" stop-color="#A58BC4"/><stop offset="54%" stop-color="#D9A6B8"/><stop offset="78%" stop-color="#E8A78F"/><stop offset="100%" stop-color="#E8C69B"/>
        </linearGradient>
      </defs>
      <path d="M76,42 L684,42" stroke="url(#cmLine)" stroke-width="3" stroke-linecap="round" opacity=".75"/>
      ${stages.map((st, idx) => `
        ${idx < stages.length - 1 ? `<polygon points="${st.x + 70},37 ${st.x + 80},42 ${st.x + 70},47" fill="${st.color}" opacity=".75"/>` : ""}
        <circle cx="${st.x}" cy="42" r="18" fill="#FAF7F1" stroke="${st.color}" stroke-width="3"/>
        <text x="${st.x}" y="47" text-anchor="middle" font-size="13" font-weight="700" fill="${st.color}">${st.count}</text>
        <text x="${st.x}" y="82" text-anchor="middle" font-size="11.5" font-weight="700" fill="#231E29">${esc(st.label)}</text>
      `).join("")}
    </svg>`;

    const ctlBadge = (kind) => {
      const k = kind === "external" ? "ctl_external" : kind === "mixed" ? "ctl_mixed" : "ctl_controllable";
      const cls = kind === "external" ? "ext" : kind === "mixed" ? "mix" : "ctl";
      return `<span class="cm-ctl ${cls}">${esc(lbl(opts, k))}</span>`;
    };

    const renderList = (items, fn) => items.length ? items.map(fn).join("") : `<p class="cm-empty">${esc(lbl(opts, "stage_empty"))}</p>`;

    const cfSection = m.counterfactuals.length ? `
      <div class="cm-cf-wrap">
        <div class="cm-cf-head">
          <button type="button" class="btn ghost xs cm-cf-toggle" data-cf-toggle="1">${esc(showCf ? lbl(opts, "cf_hide") : lbl(opts, "cf_toggle"))}</button>
        </div>
        ${showCf ? `<div class="cm-cf-grid">
          ${m.counterfactuals.map((cf) => `
            <article class="cm-cf-card">
              <div class="cm-cf-top">
                <span class="cm-prov l${cf.provenanceLevel || 3}">${esc(lbl(opts, "cf_badge"))}</span>
                ${cf.eventTitle ? `<strong class="cm-cf-ev">${esc(cf.eventTitle)}</strong>` : ""}
              </div>
              ${cf.insteadOf ? `<p class="cm-cf-row"><span class="cm-cf-k">${esc(lbl(opts, "cf_instead"))}:</span> ${esc(cf.insteadOf)}</p>` : ""}
              <p class="cm-cf-row"><span class="cm-cf-k">${esc(lbl(opts, "cf_whatif"))}:</span> <strong>${esc(cf.whatIf)}</strong></p>
              ${cf.plausibleOutcome ? `<p class="cm-cf-row muted"><span class="cm-cf-k">${esc(lbl(opts, "cf_shift"))}:</span> ${esc(cf.plausibleOutcome)}</p>` : ""}
              ${cf.canBranchHere && typeof cf.atStep === "number" ? `<button type="button" class="btn sm ghost cm-branch-btn" data-branch-step="${cf.atStep}">${esc(lbl(opts, "cf_branch"))}</button>` : ""}
            </article>
          `).join("")}
        </div>` : ""}
      </div>
    ` : "";

    return `<div class="cm-root">
      ${spineSvg}
      <div class="cm-stages">
        <div class="cm-col">
          <h4 class="cm-col-h ic">${esc(lbl(opts, "s_ic"))}</h4>
          ${renderList(m.initialConditions, (ic) => `<div class="cm-node"><div class="cm-node-top"><span class="cm-prov l${ic.provenanceLevel || 2}">L${ic.provenanceLevel || 2}</span><strong>${esc(ic.label)}</strong></div>${ic.detail ? `<p>${esc(ic.detail)}</p>` : ""}</div>`)}
        </div>
        <div class="cm-col">
          <h4 class="cm-col-h dec">${esc(lbl(opts, "s_dec"))}</h4>
          ${renderList(m.decisions, (d) => `<div class="cm-node"><div class="cm-node-top"><span class="cm-prov l${d.provenanceLevel || 4}">L${d.provenanceLevel || 4}</span><strong>${esc(d.choiceLabel || d.label)}</strong></div>${d.label && d.choiceLabel && d.label !== d.choiceLabel ? `<p>${esc(d.label)}</p>` : ""}</div>`)}
        </div>
        <div class="cm-col">
          <h4 class="cm-col-h ie">${esc(lbl(opts, "s_ie"))}</h4>
          ${renderList(m.intermediateEvents, (ie) => `<div class="cm-node"><div class="cm-node-top">${ctlBadge(ie.kind)}<span class="cm-prov l${ie.provenanceLevel || 4}">L${ie.provenanceLevel || 4}</span></div><strong>${esc(ie.title)}</strong>${ie.detail ? `<p>${esc(ie.detail)}</p>` : ""}${ie.warningSign ? `<p class="cm-warn">${esc(lbl(opts, "warn_prefix"))} ${esc(ie.warningSign)}</p>` : ""}${(ie.alternativeCauses || []).length ? `<p class="cm-alt">${esc(lbl(opts, "alt_prefix"))} ${esc(ie.alternativeCauses.join(" / "))}</p>` : ""}</div>`)}
        </div>
        <div class="cm-col">
          <h4 class="cm-col-h tp">${esc(lbl(opts, "s_tp"))}</h4>
          ${renderList(m.turningPoints, (tp) => `<div class="cm-node tp"><div class="cm-node-top"><span class="cm-prov l${tp.provenanceLevel || 3}">L${tp.provenanceLevel || 3}</span>${tp.irreversible ? `<span class="cm-irrev">${esc(lbl(opts, "irrev"))}</span>` : ""}</div><strong>${esc(tp.title)}</strong>${tp.reason ? `<p>${esc(tp.reason)}</p>` : ""}${tp.warningSign ? `<p class="cm-warn">${esc(lbl(opts, "warn_prefix"))} ${esc(tp.warningSign)}</p>` : ""}</div>`)}
        </div>
        <div class="cm-col">
          <h4 class="cm-col-h con">${esc(lbl(opts, "s_con"))}</h4>
          ${renderList(m.consequences, (cn) => `<div class="cm-node"><div class="cm-node-top"><span class="cm-prov l${cn.provenanceLevel || 4}">L${cn.provenanceLevel || 4}</span>${cn.deltaText ? `<span class="cm-delta ${cn.kind}">${esc(cn.deltaText)}</span>` : ""}</div><strong>${esc(cn.label)}</strong></div>`)}
        </div>
      </div>
      ${cfSection}
    </div>`;
  }

  function pathBalanceBar(offersCount, costsCount, conflictsCount, opts) {
    opts = opts || {};
    const g = Math.max(1, Number(offersCount || 0));
    const c = Math.max(1, Number(costsCount || 0));
    const n = Math.max(0, Number(conflictsCount || 0));
    const total = g + c + n;
    const gw = Math.round((g / total) * 180);
    const cw = Math.round((c / total) * 180);
    const nw = Math.max(0, 180 - gw - cw);
    const aria = cleanText(`${lbl(opts, "gain")}: ${g}, ${lbl(opts, "cost")}: ${c}${n ? ", " + lbl(opts, "risk") + ": " + n : ""}`);
    return `<svg class="cmp-bal-svg" viewBox="0 0 180 10" width="180" height="10" role="img" aria-label="${esc(aria)}">
      <rect x="0" y="1" width="${gw}" height="8" rx="4" fill="#5E8C76"/>
      <rect x="${gw + 2}" y="1" width="${Math.max(4, cw - 2)}" height="8" rx="4" fill="#D9A24F"/>
      ${nw > 2 ? `<rect x="${gw + cw + 2}" y="1" width="${nw - 2}" height="8" rx="4" fill="#C25670"/>` : ""}
    </svg>`;
  }

  window.WhatIfViz = { heroCanvas, trajectoryMap, sparkline, buildCausalModel, causalMap, pathBalanceBar };
})();
