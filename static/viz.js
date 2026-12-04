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
          <stop offset="0%" stop-color="#F8FAFC"/><stop offset="55%" stop-color="#EFF6FF"/><stop offset="100%" stop-color="#FEF3C7"/>
        </linearGradient>
        <radialGradient id="hvGlow" cx="76%" cy="42%" r="48%">
          <stop offset="0%" stop-color="#2563EB" stop-opacity=".14"/><stop offset="100%" stop-color="#2563EB" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="hvOchre" cx="84%" cy="78%" r="36%">
          <stop offset="0%" stop-color="#F59E0B" stop-opacity=".14"/><stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="hvScrim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#F8FAFC" stop-opacity=".96"/>
          <stop offset="48%" stop-color="#F8FAFC" stop-opacity=".82"/>
          <stop offset="68%" stop-color="#F8FAFC" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="960" height="440" fill="url(#hvBg)"/>
      <rect width="960" height="440" fill="url(#hvGlow)"/>
      <rect width="960" height="440" fill="url(#hvOchre)"/>
      <g stroke="rgba(15,23,42,.05)" stroke-width="1">
        ${[80,160,240,320,400].map(y=>`<line x1="0" y1="${y}" x2="960" y2="${y}"/>`).join("")}
        ${[140,280,420,560,700,840].map(x=>`<line x1="${x}" y1="0" x2="${x}" y2="440"/>`).join("")}
      </g>
      <!-- Uncertainty cone -->
      <path d="M545,222 C655,148 780,104 950,74 L950,378 C780,346 655,298 545,222 Z" fill="rgba(37,99,235,.07)"/>
      <!-- Primary diverging trajectories -->
      <path d="M440,226 L545,222 C660,214 765,138 945,104" fill="none" stroke="#2563EB" stroke-width="3" opacity=".88"/>
      <path d="M545,222 C665,224 775,218 945,210" fill="none" stroke="#10B981" stroke-width="2.6" opacity=".85"/>
      <path d="M545,222 C655,248 765,302 945,334" fill="none" stroke="#F59E0B" stroke-width="2.4" stroke-dasharray="7 6" opacity=".88"/>
      <!-- Secondary sub-branches -->
      <path d="M695,168 C770,132 850,146 945,154" fill="none" stroke="#60A5FA" stroke-width="1.6" stroke-dasharray="4 4" opacity=".7"/>
      <path d="M710,220 C790,252 865,268 945,274" fill="none" stroke="#34D399" stroke-width="1.6" stroke-dasharray="4 4" opacity=".68"/>
      <!-- Committed checkpoint nodes -->
      <circle cx="470" cy="225" r="5" fill="#FFFFFF" stroke="#2563EB" stroke-width="2.5"/>
      <!-- Active decision fork -->
      <circle class="viz-pulse" cx="545" cy="222" r="16" fill="none" stroke="#2563EB" stroke-width="1.8"/>
      <circle cx="545" cy="222" r="7.5" fill="#FFFFFF" stroke="#2563EB" stroke-width="3.2"/>
      <!-- Conditional milestone & shock nodes -->
      <circle cx="695" cy="168" r="5.5" fill="#2563EB"/>
      <circle cx="710" cy="220" r="5.5" fill="#10B981"/>
      <polygon points="700,268 707,275 700,282 693,275" fill="#F59E0B"/>
      <circle cx="845" cy="122" r="4.5" fill="#3B82F6"/>
      <circle cx="855" cy="215" r="4.5" fill="#10B981"/>
      <circle cx="850" cy="318" r="4.5" fill="#F59E0B"/>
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
      ghosts += `<path d="${sd}" fill="none" stroke="rgba(148,163,184,.34)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    }

    // Conditional future cone if run is active
    let cone = "";
    if (!ended) {
      const fx = W - 26;
      const spread = run.mode === "stress_test" ? 44 : 34;
      cone = `
        <path d="M${curPt.x},${curPt.y} C${curPt.x+55},${curPt.y-spread} ${fx-45},${curPt.y-spread*1.15} ${fx},${Math.max(16,curPt.y-spread*1.2)} L${fx},${Math.min(H-16,curPt.y+spread*1.2)} C${fx-45},${curPt.y+spread*1.15} ${curPt.x+55},${curPt.y+spread} ${curPt.x},${curPt.y} Z" fill="rgba(30,94,255,.11)"/>
        <path d="M${curPt.x},${curPt.y} Q${(curPt.x+fx)/2},${Math.max(18,curPt.y-spread)} ${fx},${Math.max(18,curPt.y-spread)}" fill="none" stroke="#3B82F6" stroke-width="1.6" stroke-dasharray="4 4" opacity=".75"/>
        <path d="M${curPt.x},${curPt.y} Q${(curPt.x+fx)/2},${curPt.y} ${fx},${curPt.y}" fill="none" stroke="#14B88A" stroke-width="1.6" stroke-dasharray="4 4" opacity=".7"/>
        <path d="M${curPt.x},${curPt.y} Q${(curPt.x+fx)/2},${Math.min(H-18,curPt.y+spread)} ${fx},${Math.min(H-18,curPt.y+spread)}" fill="none" stroke="#D4822A" stroke-width="1.6" stroke-dasharray="4 4" opacity=".75"/>
        <circle cx="${fx}" cy="${Math.max(18,curPt.y-spread)}" r="3.5" fill="#3B82F6" opacity=".8"/>
        <circle cx="${fx}" cy="${curPt.y}" r="3.5" fill="#14B88A" opacity=".8"/>
        <circle cx="${fx}" cy="${Math.min(H-18,curPt.y+spread)}" r="3.5" fill="#D4822A" opacity=".8"/>`;
    }

    const nodes = pts.map((p, i) => {
      const isLast = i === pts.length - 1;
      if (isLast && !ended) {
        return `<circle class="viz-pulse" cx="${p.x}" cy="${p.y}" r="10" fill="none" stroke="#3B82F6" stroke-width="1.5"/><circle cx="${p.x}" cy="${p.y}" r="5.5" fill="#F8FAFC" stroke="#1E5EFF" stroke-width="2.5"/>`;
      }
      if (p.kind === "shock") {
        return `<polygon points="${p.x},${p.y-6} ${p.x+6},${p.y} ${p.x},${p.y+6} ${p.x-6},${p.y}" fill="#D4822A" stroke="#0E1520" stroke-width="1.5"><title>${esc(p.title)}</title></polygon>`;
      }
      return `<circle cx="${p.x}" cy="${p.y}" r="${isLast ? 6 : 4.5}" fill="${isLast ? "#14B88A" : "#3B82F6"}" stroke="#0E1520" stroke-width="1.5"><title>${esc(p.title || "Start")}</title></circle>`;
    }).join("");

    return `<svg class="traj-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Trajectory visualization">
      <line x1="16" y1="${midY}" x2="${W-16}" y2="${midY}" stroke="rgba(148,163,184,.18)" stroke-dasharray="2 4"/>
      ${ghosts}${cone}
      <path d="${pathD}" fill="none" stroke="#3B82F6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${nodes}
    </svg>`;
  }

  /** Multi-run state trajectory sparkline for a single indicator */
  function sparkline(valuesList, colors) {
    const W = 220, H = 52, pad = 6;
    const maxLen = Math.max(2, ...valuesList.map((a) => a.length));
    let paths = "";
    valuesList.forEach((vals, idx) => {
      if (!vals || vals.length < 2) return;
      const d = vals.map((v, i) => {
        const x = pad + ((W - pad * 2) * i) / (maxLen - 1);
        const y = H - pad - ((H - pad * 2) * Math.max(0, Math.min(100, v))) / 100;
        return (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
      }).join(" ");
      paths += `<path d="${d}" fill="none" stroke="${(colors && colors[idx]) || "#1E5EFF"}" stroke-width="${idx === 0 ? 2.2 : 1.7}" stroke-dasharray="${idx === 0 ? "" : "4 3"}" stroke-linecap="round"/>`;
    });
    return `<svg class="spark-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <line x1="${pad}" y1="${H/2}" x2="${W-pad}" y2="${H/2}" stroke="rgba(100,116,139,.22)" stroke-dasharray="2 3"/>
      ${paths}
    </svg>`;
  }

  window.WhatIfViz = { heroCanvas, trajectoryMap, sparkline };
})();
