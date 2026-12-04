/* WHAT IF? v5 Non-Human Visual Engine (Enriched Studio Pass).
 * Stylized 2.5D axonometric architectural environments + art-directed hero objects on a lit plinth.
 * Strict visual rule: ZERO human photography, ZERO cartoon people/avatars, ZERO blob mascots.
 * Pure SVG (viewBox 880x480), responsive, GPU-light CSS animations respecting prefers-reduced-motion. */
(function () {
  "use strict";
  let uid = 0;
  const gid = (p) => p + (++uid);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const ATM = {
    dawn:     { sky1: "#0F192B", sky2: "#263B5B", horizon: "#3B5275", glow: "#E59843", accent: "#4E86FF", plane1: "#1D2C46", plane2: "#142034", top: "#2B4166", floor: "#0C1422", line: "rgba(195,218,250,.22)" },
    day:      { sky1: "#132238", sky2: "#2B466B", horizon: "#3E608C", glow: "#63A4FF", accent: "#2F6BFF", plane1: "#223654", plane2: "#17263D", top: "#314C73", floor: "#0E1829", line: "rgba(200,222,252,.24)" },
    dusk:     { sky1: "#14192E", sky2: "#312C4D", horizon: "#4B3B5E", glow: "#E08B36", accent: "#748EFF", plane1: "#242845", plane2: "#191D34", top: "#35395E", floor: "#0E1122", line: "rgba(222,192,165,.21)" },
    night:    { sky1: "#090F1A", sky2: "#15233A", horizon: "#223759", glow: "#2B6BFF", accent: "#3B82F6", plane1: "#162339", plane2: "#0F1929", top: "#223554", floor: "#080E18", line: "rgba(145,182,242,.20)" },
    overcast: { sky1: "#131B24", sky2: "#263342", horizon: "#384859", glow: "#D44C52", accent: "#8FA3BF", plane1: "#1F2B39", plane2: "#16202B", top: "#2C3B4D", floor: "#0C131B", line: "rgba(182,198,218,.20)" },
  };

  const ALIAS = {
    terminal: ["terminal", "boarding_pass"],
    office: ["office", "offer_letter"],
    campus: ["campus", "admission_letter"],
    studio: ["studio", "laptop_build"],
    lab: ["lab", "laptop_build"],
    consulate: ["consulate", "visa_dossier"],
    viaduct: ["viaduct", "compass_node"],
    apartment: ["apartment", "keycard_lease"],
    boardroom: ["boardroom", "term_sheet"],
    ledger: ["ledger", "runway_ledger"],
    archive: ["archive", "thesis_volume"],
    horizon: ["horizon", "compass_node"],
    crossroads: ["viaduct", "compass_node"],
    fly: ["terminal", "boarding_pass"],
    newcity: ["viaduct", "keycard_lease"],
    paperwork: ["consulate", "visa_dossier"],
    letter: ["archive", "offer_letter"],
    search: ["studio", "laptop_build"],
    homecall: ["apartment", "dual_clock"],
    storm: ["viaduct", "compass_node"],
    team: ["boardroom", "contract_scroll"],
    study: ["campus", "thesis_volume"],
    calendar: ["ledger", "dual_clock"],
    interview: ["office", "offer_letter"],
    idea: ["lab", "laptop_build"],
    night: ["studio", "runway_ledger"],
    customers: ["lab", "runway_ledger"],
    launch: ["lab", "laptop_build"],
    money: ["ledger", "runway_ledger"],
    pitch: ["boardroom", "term_sheet"],
    graduation: ["campus", "thesis_volume"],
    home: ["apartment", "keycard_lease"],
    celebrate: ["horizon", "compass_node"],
    mentor: ["archive", "compass_node"],
    message: ["studio", "dual_clock"],
  };

  const NAMES = Object.keys(ALIAS);

  function backdrop(p, time) {
    const sg = gid("sg"), rg = gid("rg"), fg = gid("fg"), beam = gid("bm");
    const stars = time === "night" || time === "dusk"
      ? `<g fill="#E2ECFF" opacity=".5">${[[95,48],[185,84],[295,38],[415,66],[545,42],[685,54],[790,88],[465,108]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%2?1.2:1.7}"/>`).join("")}</g>`
      : "";
    return `
      <defs>
        <linearGradient id="${sg}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.sky1}"/>
          <stop offset="68%" stop-color="${p.sky2}"/>
          <stop offset="100%" stop-color="${p.horizon}"/>
        </linearGradient>
        <radialGradient id="${rg}" cx="68%" cy="32%" r="58%">
          <stop offset="0%" stop-color="${p.glow}" stop-opacity=".30"/>
          <stop offset="100%" stop-color="${p.glow}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${fg}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.plane2}"/>
          <stop offset="100%" stop-color="${p.floor}"/>
        </linearGradient>
        <linearGradient id="${beam}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".07"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="880" height="332" fill="url(#${sg})"/>
      <rect width="880" height="480" fill="url(#${rg})"/>
      ${stars}
      <polygon points="0,332 880,332 880,480 0,480" fill="url(#${fg})"/>
      <line x1="0" y1="332" x2="880" y2="332" stroke="${p.line}" stroke-width="1.2"/>
      <!-- Isometric perspective floor grid -->
      <g stroke="${p.line}" stroke-width="0.9" fill="none" opacity=".5">
        <path d="M0,362 L880,362 M0,398 L880,398 M0,438 L880,438"/>
        <path d="M90,332 L-10,480 M210,332 L135,480 M330,332 L285,480 M440,332 L440,480 M550,332 L595,480 M670,332 L745,480 M790,332 L890,480"/>
      </g>
      <!-- Subtle volumetric architectural light shaft -->
      <polygon points="180,0 380,0 560,332 290,332" fill="url(#${beam})"/>`;
  }

  function isoBox(cx, cy, w, d, h, topC, leftC, rightC, stroke) {
    const s = stroke ? ` stroke="${stroke}" stroke-width="1"` : "";
    const shadow = `<polygon points="${cx - w - 8},${cy + 4} ${cx},${cy + d + 8} ${cx + w + 10},${cy + 4} ${cx},${cy - d}" fill="rgba(4,9,18,.42)"/>`;
    const pTop = `${cx},${cy - h - d} ${cx + w},${cy - h} ${cx},${cy - h + d} ${cx - w},${cy - h}`;
    const pLeft = `${cx - w},${cy - h} ${cx},${cy - h + d} ${cx},${cy + d} ${cx - w},${cy}`;
    const pRight = `${cx + w},${cy - h} ${cx},${cy - h + d} ${cx},${cy + d} ${cx + w},${cy}`;
    return `${shadow}<polygon points="${pLeft}" fill="${leftC}"${s}/><polygon points="${pRight}" fill="${rightC}"${s}/><polygon points="${pTop}" fill="${topC}"${s}/>`;
  }

  function isoSlab(cx, cy, w, d, h, p) {
    return isoBox(cx, cy, w, d, h, p.top, p.plane1, p.plane2, p.line);
  }

  // ---------- 12 Enriched Architectural Environments ----------
  function envSvg(name, p) {
    switch (name) {
      case "terminal":
        return `
          <!-- Distant runway & control tower silhouette -->
          <rect x="135" y="218" width="12" height="114" fill="${p.plane1}" opacity=".75"/>
          <polygon points="122,218 160,218 154,204 128,204" fill="${p.top}" stroke="${p.line}"/>
          <line x1="70" y1="308" x2="790" y2="308" stroke="${p.glow}" stroke-width="1.5" stroke-dasharray="3 12" opacity=".55"/>
          <!-- Soaring glass concourse truss -->
          <path d="M36,332 L112,102 L768,102 L844,332 Z" fill="${p.plane2}" fill-opacity=".62" stroke="${p.line}" stroke-width="1.5"/>
          <path d="M92,162 L788,162 M66,242 L814,242" stroke="${p.line}" stroke-width="1.1" opacity=".7"/>
          <g stroke="${p.line}" stroke-width="1.5" opacity=".78">
            <line x1="210" y1="102" x2="165" y2="332"/><line x1="335" y1="102" x2="318" y2="332"/>
            <line x1="465" y1="102" x2="472" y2="332"/><line x1="595" y1="102" x2="630" y2="332"/>
          </g>
          <!-- Departure split-flap telemetry board -->
          <rect x="215" y="122" width="320" height="66" rx="6" fill="#0A1220" stroke="${p.accent}" stroke-opacity=".65" stroke-width="1.4"/>
          <g fill="${p.glow}" opacity=".9">
            <rect x="233" y="136" width="54" height="6" rx="2"/><rect x="298" y="136" width="112" height="6" rx="2" fill="#E2ECFF" opacity=".82"/>
            <rect x="424" y="136" width="42" height="6" rx="2" fill="#14B88A"/>
            <rect x="233" y="152" width="46" height="5" rx="2" fill="#60A5FA"/><rect x="298" y="152" width="136" height="5" rx="2" fill="#E2ECFF" opacity=".55"/>
            <rect x="233" y="167" width="62" height="5" rx="2" fill="#FBBF24"/><rect x="298" y="167" width="94" height="5" rx="2" fill="#E2ECFF" opacity=".45"/>
          </g>
          ${isoSlab(295, 392, 145, 42, 12, p)}
          <path class="obs-drift" d="M125,274 Q375,186 585,222" stroke="${p.accent}" stroke-width="2.2" stroke-dasharray="6 7" fill="none" opacity=".85"/>
          <circle cx="585" cy="222" r="4.5" fill="${p.glow}"/>`;

      case "office":
        return `
          ${isoBox(155, 344, 62, 30, 178, p.top, p.plane1, p.plane2, p.line)}
          ${isoBox(295, 356, 86, 42, 244, "#37537D", "#223654", p.plane2, p.line)}
          ${isoBox(455, 346, 70, 34, 196, p.top, p.plane1, p.plane2, p.line)}
          <!-- Illuminated architectural tower windows -->
          <g opacity=".55">
            ${[0,1,2,3,4,5,6].map(r=>`
              <rect x="236" y="${142+r*24}" width="42" height="7" rx="1" fill="${r%3===0?p.glow:'#8CC0FF'}"/>
              <rect x="308" y="${152+r*24}" width="48" height="7" rx="1" fill="${r%2===0?'#93C5FD':p.glow}" opacity=".75"/>
              <rect x="406" y="${176+r*22}" width="34" height="6" rx="1" fill="#93C5FD" opacity=".6"/>
            `).join("")}
          </g>
          <!-- Foreground executive terrace & glass balustrade -->
          ${isoSlab(335, 412, 210, 62, 14, p)}
          <polyline points="125,392 335,336 545,392" fill="none" stroke="${p.accent}" stroke-opacity=".45" stroke-width="1.5"/>`;

      case "campus":
        return `
          <!-- Terraced quadrangle podium -->
          ${isoSlab(355, 386, 235, 78, 14, p)}
          ${isoSlab(355, 368, 195, 64, 14, p)}
          <!-- Cantilevered library pavilion -->
          ${isoBox(355, 346, 156, 52, 134, "#385278", "#233754", "#18273E", p.line)}
          <!-- Colonnade ribs & warm reading-room glow -->
          <rect x="235" y="232" width="240" height="78" fill="${p.glow}" opacity=".12"/>
          <g stroke="${p.line}" stroke-width="2">
            ${[-115,-78,-41,-4,33,70,107].map(dx=>`<line x1="${355+dx}" y1="216" x2="${355+dx}" y2="338"/>`).join("")}
          </g>
          <!-- Roof clerestory & clock emblem -->
          ${isoBox(355, 206, 92, 30, 24, "#44628F", p.top, p.plane1, p.line)}
          <circle cx="355" cy="196" r="10" fill="#0E1726" stroke="${p.glow}" stroke-width="2"/>`;

      case "studio":
        return `
          <!-- Architectural study interior -->
          <rect x="76" y="84" width="690" height="248" rx="4" fill="${p.plane2}" stroke="${p.line}"/>
          <!-- Panoramic night/dusk window -->
          <rect x="114" y="114" width="256" height="156" rx="4" fill="${p.sky1}" stroke="${p.line}" stroke-width="1.5"/>
          <g fill="${p.plane1}">
            <rect x="136" y="206" width="34" height="64"/><rect x="178" y="182" width="42" height="88"/>
            <rect x="228" y="196" width="36" height="74"/><rect x="274" y="168" width="48" height="102"/>
          </g>
          <g fill="${p.glow}" opacity=".55">
            <rect x="188" y="196" width="8" height="5"/><rect x="202" y="212" width="8" height="5"/>
            <rect x="286" y="184" width="10" height="5"/><rect x="302" y="204" width="10" height="5"/>
          </g>
          <line x1="242" y1="114" x2="242" y2="270" stroke="${p.line}" stroke-width="2"/>
          <line x1="114" y1="192" x2="370" y2="192" stroke="${p.line}" stroke-width="2"/>
          <!-- Bookshelf & warm task-lamp cone -->
          <g stroke="${p.line}" fill="${p.plane1}">
            <rect x="415" y="122" width="150" height="14"/><rect x="415" y="162" width="150" height="14"/>
          </g>
          <polygon points="495,108 615,332 375,332" fill="${p.glow}" opacity=".11"/>
          <path d="M495,84 L495,108 M474,108 L516,108" stroke="${p.glow}" stroke-width="2.5"/>
          ${isoSlab(360, 404, 215, 58, 16, p)}`;

      case "lab":
        return `
          ${isoBox(185, 362, 92, 42, 138, p.top, p.plane1, p.plane2, p.line)}
          <!-- Server / build status blades -->
          <g fill="#14B88A" opacity=".8">
            ${[0,1,2,3].map(i=>`<rect x="122" y="${252+i*18}" width="36" height="4" rx="1"/><circle cx="168" cy="${254+i*18}" r="2.2" fill="${i===2?p.glow:'#14B88A'}"/>`).join("")}
          </g>
          <!-- Central telemetry glass wall -->
          <rect x="275" y="116" width="268" height="164" rx="8" fill="#091220" stroke="${p.accent}" stroke-opacity=".65" stroke-width="1.6"/>
          <g stroke="rgba(148,163,184,.15)" stroke-width="1">
            <line x1="295" y1="156" x2="523" y2="156"/><line x1="295" y1="196" x2="523" y2="196"/><line x1="295" y1="236" x2="523" y2="236"/>
          </g>
          <path d="M298,244 L342,222 L386,228 L434,178 L482,162 L518,144" fill="none" stroke="#14B88A" stroke-width="2.6"/>
          <path d="M298,254 L352,246 L406,236 L462,216 L518,222" fill="none" stroke="${p.glow}" stroke-width="2" stroke-dasharray="5 5"/>
          <circle cx="434" cy="178" r="4.2" fill="#14B88A"/><circle cx="518" cy="144" r="4.5" fill="#F8FAFC"/>
          ${isoSlab(365, 408, 190, 54, 14, p)}`;

      case "consulate":
        return `
          <!-- Monumental civic colonnade -->
          <rect x="96" y="104" width="640" height="228" fill="${p.plane2}" stroke="${p.line}"/>
          <rect x="82" y="86" width="668" height="24" fill="${p.top}" stroke="${p.line}"/>
          ${[145,235,325,415,505,595,685].map(x=>`
            <rect x="${x-14}" y="110" width="28" height="222" fill="${p.plane1}" stroke="${p.line}"/>
            <line x1="${x-6}" y1="116" x2="${x-6}" y2="326" stroke="${p.line}" opacity=".45"/>
          `).join("")}
          <!-- Illuminated registry counter & seal -->
          ${isoBox(365, 378, 185, 48, 36, "#2E4569", p.plane1, "#132036", p.line)}
          <circle cx="365" cy="176" r="28" fill="#0D1728" stroke="${p.glow}" stroke-width="2"/>
          <polygon points="365,158 379,176 365,194 351,176" fill="none" stroke="${p.accent}" stroke-width="1.8"/>`;

      case "viaduct":
        return `
          <!-- Background skyline towers -->
          ${isoBox(135, 332, 46, 22, 132, p.top, p.plane1, p.plane2, p.line)}
          ${isoBox(235, 332, 38, 18, 96, p.top, p.plane1, p.plane2, p.line)}
          ${isoBox(495, 332, 52, 24, 154, p.top, p.plane1, p.plane2, p.line)}
          <!-- Elevated diverging 3-way viaduct -->
          <path d="M0,422 Q245,374 375,346" fill="none" stroke="#93C5FD" stroke-width="6" opacity=".35"/>
          <path d="M0,422 Q245,374 375,346 Q525,302 880,228" fill="none" stroke="${p.accent}" stroke-width="3.6"/>
          <path d="M375,346 Q545,344 880,338" fill="none" stroke="#14B88A" stroke-width="3.2"/>
          <path d="M375,346 Q535,388 880,434" fill="none" stroke="${p.glow}" stroke-width="3" stroke-dasharray="8 6"/>
          <circle class="viz-pulse" cx="375" cy="346" r="14" fill="none" stroke="#60A5FA" stroke-width="1.5"/>
          <circle cx="375" cy="346" r="7" fill="#F8FAFC" stroke="${p.accent}" stroke-width="3"/>`;

      case "apartment":
        return `
          <rect x="74" y="82" width="690" height="250" fill="${p.plane2}" stroke="${p.line}"/>
          <rect x="122" y="108" width="540" height="186" fill="${p.sky1}" stroke="${p.line}" stroke-width="1.5"/>
          <!-- Distant skyline with lit windows -->
          ${[155,220,285,365,445,525,590].map((x,i)=>`
            <rect x="${x}" y="${214-(i%3)*28}" width="${44+(i%2)*14}" height="${80+(i%3)*28}" fill="${p.plane1}"/>
            <rect x="${x+10}" y="${228-(i%3)*22}" width="8" height="5" fill="${i%2?p.glow:'#93C5FD'}" opacity=".65"/>
            <rect x="${x+24}" y="${244-(i%2)*18}" width="8" height="5" fill="#93C5FD" opacity=".5"/>
          `).join("")}
          <!-- Glass balcony railing -->
          <rect x="122" y="248" width="540" height="46" fill="#60A5FA" opacity=".08"/>
          <line x1="122" y1="248" x2="662" y2="248" stroke="${p.line}" stroke-width="2"/>
          ${[190,280,370,460,550].map(x=>`<line x1="${x}" y1="248" x2="${x}" y2="294" stroke="${p.line}"/>`).join("")}
          ${isoSlab(345, 404, 195, 52, 14, p)}`;

      case "boardroom":
        return `
          <!-- Architectural glass wall panels -->
          <g stroke="${p.line}" fill="${p.plane2}" opacity=".75">
            <rect x="120" y="108" width="160" height="190"/><rect x="290" y="108" width="160" height="190"/><rect x="460" y="108" width="160" height="190"/>
          </g>
          <!-- Isometric briefing table + holographic trajectory projection -->
          ${isoBox(355, 396, 205, 64, 22, "#243858", p.plane1, "#121E33", p.line)}
          <polygon points="225,366 355,326 485,366 355,406" fill="#0D192B" stroke="${p.accent}" stroke-opacity=".6"/>
          <path d="M245,268 Q355,198 485,222" fill="none" stroke="${p.accent}" stroke-width="2.4"/>
          <path d="M245,268 Q355,254 485,274" fill="none" stroke="#14B88A" stroke-width="2"/>
          <path d="M245,268 Q355,292 485,310" fill="none" stroke="${p.glow}" stroke-width="2" stroke-dasharray="5 5"/>
          <circle cx="245" cy="268" r="4.5" fill="#F8FAFC"/>
          <circle cx="485" cy="222" r="4" fill="${p.accent}"/><circle cx="485" cy="274" r="4" fill="#14B88A"/>`;

      case "ledger":
        return `
          <!-- Calibrated isometric capital & runway columns -->
          ${[
            [145, 62, p.top], [220, 88, p.top], [295, 74, p.top],
            [370, 128, "#2563EB"], [445, 152, "#14B88A"], [520, 96, "#D4822A"]
          ].map(([x, h, c]) => isoBox(x, 368, 28, 15, h, c, p.plane1, p.plane2, p.line)).join("")}
          <path d="M145,292 L220,264 L295,278 L370,224 L445,198 L520,256" fill="none" stroke="#F8FAFC" stroke-width="2.2" opacity=".88"/>
          ${[ [145,292],[220,264],[295,278],[370,224],[445,198],[520,256] ].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.8" fill="${p.glow}"/>`).join("")}
          <line x1="105" y1="242" x2="565" y2="242" stroke="#D4822A" stroke-width="1.3" stroke-dasharray="5 5" opacity=".7"/>`;

      case "archive":
        return `
          <!-- Deep symmetrical evidence stacks -->
          ${[0,1,2,3].map(i=>`
            ${isoBox(125+i*54, 344+i*6, 22, 12, 198-i*16, p.top, p.plane1, p.plane2, p.line)}
            <g fill="${i%2?p.glow:'#60A5FA'}" opacity=".55">
              <rect x="${112+i*54}" y="${178+i*12}" width="16" height="4"/><rect x="${112+i*54}" y="${208+i*12}" width="16" height="4"/><rect x="${112+i*54}" y="${238+i*12}" width="16" height="4"/>
            </g>
          `).join("")}
          <!-- Central illuminated dossier monolith -->
          <rect x="335" y="128" width="210" height="196" rx="6" fill="#0D182A" stroke="${p.accent}" stroke-opacity=".6" stroke-width="1.5"/>
          <rect x="358" y="152" width="68" height="8" rx="2" fill="${p.accent}"/>
          <g fill="rgba(226,236,255,.32)">
            <rect x="358" y="174" width="164" height="5" rx="2"/><rect x="358" y="190" width="142" height="5" rx="2"/>
            <rect x="358" y="216" width="164" height="5" rx="2"/><rect x="358" y="232" width="128" height="5" rx="2"/>
            <rect x="358" y="258" width="152" height="5" rx="2"/><rect x="358" y="274" width="110" height="5" rx="2"/>
          </g>
          ${isoSlab(440, 398, 165, 44, 12, p)}`;

      default: // horizon
        return `
          <!-- Observatory astrolabe terrace -->
          ${isoSlab(345, 388, 205, 62, 14, p)}
          <circle cx="345" cy="332" r="138" fill="none" stroke="${p.line}" stroke-width="1.2"/>
          <circle cx="345" cy="332" r="210" fill="none" stroke="${p.line}" stroke-width="1" stroke-dasharray="4 7"/>
          <path d="M115,382 Q315,248 615,134" fill="none" stroke="${p.accent}" stroke-width="2.8"/>
          <path d="M115,382 Q345,298 625,232" fill="none" stroke="#14B88A" stroke-width="2.4"/>
          <path d="M115,382 Q365,346 620,324" fill="none" stroke="${p.glow}" stroke-width="2.2" stroke-dasharray="7 5"/>
          <circle cx="115" cy="382" r="5" fill="#F8FAFC"/>
          <circle cx="615" cy="134" r="4.5" fill="${p.accent}"/><circle cx="625" cy="232" r="4.5" fill="#14B88A"/>`;
    }
  }

  // ---------- 12 Art-Directed Foreground Hero Objects on Lit Plinth ----------
  function objectSvg(obj, p) {
    const gGlow = gid("og");
    const plinth = `
      <defs>
        <radialGradient id="${gGlow}" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="${p.accent}" stop-opacity=".28"/>
          <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="0" cy="0" r="98" fill="url(#${gGlow})"/>
      <ellipse cx="0" cy="84" rx="104" ry="20" fill="rgba(4,9,18,.62)"/>
      <polygon points="-96,68 0,42 96,68 0,94" fill="#16243B" stroke="rgba(180,208,248,.32)" stroke-width="1.2"/>`;
    let inner = "";
    switch (obj) {
      case "visa_dossier":
        inner = `
          <rect x="-76" y="-56" width="152" height="108" rx="8" fill="#1B2D48" stroke="#7BA2DA" stroke-width="1.5"/>
          <rect x="-64" y="-42" width="128" height="80" rx="4" fill="#F8FAFC"/>
          <rect x="-52" y="-28" width="52" height="8" rx="2" fill="#1E5EFF"/>
          <rect x="-52" y="-13" width="94" height="5" rx="2" fill="#94A3B8"/>
          <rect x="-52" y="-1" width="74" height="5" rx="2" fill="#CBD5E1"/>
          <circle cx="36" cy="16" r="17" fill="#FEF3C7" stroke="#D4822A" stroke-width="2.2"/>
          <circle cx="36" cy="16" r="11" fill="none" stroke="#D4822A" stroke-width="1" stroke-dasharray="3 2"/>`;
        break;
      case "offer_letter":
        inner = `
          <rect x="-62" y="-66" width="124" height="126" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-46" y="-48" width="46" height="8" rx="2" fill="#0F172A"/>
          <rect x="-46" y="-31" width="92" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-46" y="-19" width="80" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-46" y="-4" width="92" height="26" rx="4" fill="#EBF2FF" stroke="#B8CFFF"/>
          <rect x="-36" y="6" width="40" height="6" rx="2" fill="#0E8A64"/>
          <path d="M-44,40 Q-20,30 -2,40 T38,36" fill="none" stroke="#1E5EFF" stroke-width="2.2" stroke-linecap="round"/>`;
        break;
      case "runway_ledger":
        inner = `
          <rect x="-82" y="-50" width="164" height="102" rx="10" fill="#101B2E" stroke="#4D6FA3" stroke-width="1.5"/>
          <rect x="-66" y="-32" width="56" height="7" rx="2" fill="#94A3B8"/>
          <rect x="-66" y="-12" width="132" height="10" rx="5" fill="#1E2F4A"/>
          <rect x="-66" y="-12" width="82" height="10" rx="5" fill="#D4822A"/>
          <path d="M-66,32 L-32,22 L6,26 L42,8 L66,16" fill="none" stroke="#14B88A" stroke-width="2.5"/>
          <line x1="-66" y1="34" x2="66" y2="34" stroke="rgba(255,255,255,.2)"/>`;
        break;
      case "laptop_build":
        inner = `
          <polygon points="-88,44 88,44 72,58 -72,58" fill="#3B4F6B"/>
          <rect x="-72" y="-50" width="144" height="94" rx="7" fill="#0D1626" stroke="#6888B8" stroke-width="1.5"/>
          <rect x="-62" y="-40" width="124" height="74" rx="3" fill="#15243C"/>
          <rect x="-52" y="-30" width="44" height="6" rx="2" fill="#1E5EFF"/>
          <rect x="-52" y="-18" width="90" height="4" rx="2" fill="#64748B"/>
          <rect x="-52" y="-8" width="68" height="4" rx="2" fill="#64748B"/>
          <rect x="-52" y="5" width="38" height="20" rx="3" fill="#0E8A64" opacity=".88"/>
          <rect x="-8" y="5" width="58" height="20" rx="3" fill="#1F3352"/>`;
        break;
      case "dual_clock":
        inner = `
          <circle cx="-36" cy="-2" r="42" fill="#122036" stroke="#6085B8" stroke-width="2"/>
          <line x1="-36" y1="-2" x2="-36" y2="-24" stroke="#F8FAFC" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="-36" y1="-2" x2="-17" y2="6" stroke="#1E5EFF" stroke-width="2" stroke-linecap="round"/>
          <circle cx="36" cy="-2" r="42" fill="#182740" stroke="#D4822A" stroke-width="2"/>
          <line x1="36" y1="-2" x2="51" y2="-17" stroke="#F8FAFC" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="36" y1="-2" x2="25" y2="17" stroke="#D4822A" stroke-width="2" stroke-linecap="round"/>`;
        break;
      case "term_sheet":
        inner = `
          <rect x="-70" y="-58" width="140" height="114" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-70" y="-58" width="140" height="16" rx="6" fill="#1E293B"/>
          <rect x="-54" y="-31" width="52" height="7" rx="2" fill="#1E5EFF"/>
          <rect x="-54" y="-16" width="108" height="22" rx="3" fill="#FEF3C7" stroke="#D4822A"/>
          <rect x="-44" y="-8" width="72" height="6" rx="2" fill="#92400E"/>
          <rect x="-54" y="16" width="88" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-54" y="28" width="66" height="5" rx="2" fill="#CBD5E1"/>`;
        break;
      case "boarding_pass":
        inner = `
          <rect x="-88" y="-40" width="176" height="80" rx="9" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-88" y="-40" width="176" height="19" rx="9" fill="#1E5EFF"/>
          <line x1="32" y1="-40" x2="32" y2="40" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 4"/>
          <rect x="-70" y="-8" width="30" height="13" rx="2" fill="#0F172A"/>
          <path d="M-32,-2 L-6,-2 M-12,-7 L-6,-2 L-12,3" stroke="#1E5EFF" stroke-width="2" fill="none"/>
          <rect x="0" y="-8" width="24" height="13" rx="2" fill="#0F172A"/>
          <rect x="-70" y="14" width="80" height="6" rx="2" fill="#CBD5E1"/>
          <g fill="#1E293B">${[46,52,58,62,68,74].map((x,i)=>`<rect x="${x}" y="-8" width="${i%2?2:3}" height="30"/>`).join("")}</g>`;
        break;
      case "thesis_volume":
        inner = `
          <rect x="-60" y="-62" width="120" height="122" rx="6" fill="#1B3258" stroke="#769BD0" stroke-width="1.5"/>
          <rect x="-60" y="-62" width="18" height="122" rx="3" fill="#10203A"/>
          <rect x="-30" y="-36" width="72" height="8" rx="2" fill="#F8FAFC"/>
          <rect x="-30" y="-20" width="52" height="5" rx="2" fill="#93C5FD"/>
          <line x1="-30" y1="16" x2="42" y2="16" stroke="#D4822A" stroke-width="2.5"/>
          <rect x="-30" y="28" width="42" height="5" rx="2" fill="#94A3B8"/>`;
        break;
      case "admission_letter":
        inner = `
          <rect x="-68" y="-60" width="136" height="118" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <polygon points="0,-44 15,-29 0,-14 -15,-29" fill="#1E5EFF"/>
          <rect x="-46" y="-3" width="92" height="6" rx="2" fill="#0F172A"/>
          <rect x="-40" y="10" width="80" height="5" rx="2" fill="#94A3B8"/>
          <rect x="-32" y="21" width="64" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-46" y="34" width="46" height="12" rx="6" fill="#FEF3C7" stroke="#D4822A"/>`;
        break;
      case "keycard_lease":
        inner = `
          <rect x="-80" y="-42" width="160" height="88" rx="10" fill="#1D304D" stroke="#6E8FC0" stroke-width="1.5"/>
          <rect x="-62" y="-22" width="26" height="20" rx="4" fill="#D4822A"/>
          <rect x="-24" y="-20" width="74" height="6" rx="2" fill="#E2ECFF"/>
          <rect x="-24" y="-8" width="50" height="5" rx="2" fill="#94A3B8"/>
          <path d="M-62,24 L-10,24 L-10,10 L40,10 L40,24 L62,24" fill="none" stroke="#60A5FA" stroke-width="1.5" opacity=".82"/>`;
        break;
      case "contract_scroll":
        inner = `
          <rect x="-66" y="-60" width="132" height="118" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-48" y="-42" width="62" height="7" rx="2" fill="#0F172A"/>
          <rect x="-48" y="-26" width="96" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-48" y="-14" width="88" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-48" y="-2" width="76" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-48" y="20" width="40" height="19" rx="3" fill="#E8F0FE" stroke="#1E5EFF"/>
          <rect x="4" y="20" width="44" height="19" rx="3" fill="#ECFDF5" stroke="#0E8A64"/>`;
        break;
      default: // compass_node
        inner = `
          <circle cx="0" cy="-2" r="50" fill="#101C2F" stroke="#5B82C4" stroke-width="2"/>
          <circle cx="0" cy="-2" r="34" fill="none" stroke="rgba(190,215,250,.32)" stroke-dasharray="4 4"/>
          <path d="M-38,16 Q-6,2 32,-24" fill="none" stroke="#3B82F6" stroke-width="3" stroke-linecap="round"/>
          <path d="M-38,16 Q0,12 38,10" fill="none" stroke="#14B88A" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M-38,16 Q-4,24 28,32" fill="none" stroke="#D4822A" stroke-width="2.4" stroke-dasharray="4 4" stroke-linecap="round"/>
          <circle cx="0" cy="-2" r="6" fill="#F8FAFC"/>`;
    }
    return `<g transform="translate(652,238)" class="obs-obj">${plinth}${inner}</g>`;
  }

  function scene(name, _avatarUnused, opts, caption) {
    opts = opts || {};
    const mapped = ALIAS[name] || ALIAS.viaduct;
    const envName = mapped[0];
    const objName = opts.obj || mapped[1];
    const time = opts.time || (name === "storm" ? "overcast" : name === "night" ? "night" : "day");
    const p = ATM[time] || ATM.day;
    const body = backdrop(p, time) + envSvg(envName, p) + objectSvg(objName, p);
    return `<svg class="scene-svg" viewBox="0 0 880 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(caption || envName)}">${body}</svg>`;
  }

  const COLOR = {
    rise: "#1E5EFF", coin: "#D4822A", check: "#0E8A64", heart: "#C73A40",
    door: "#6366F1", target: "#0E8A64", star: "#D4822A", book: "#1E5EFF",
    users: "#0284C7", clock: "#64748B",
  };
  const ICON = {
    rise: `<path d="M4 18L10 12L14 15L20 7M20 7H15M20 7V12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    coin: `<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 8V16M9.5 10.5H13.5C14.3 10.5 14.3 12 13.5 12H10.5C9.7 12 9.7 13.5 10.5 13.5H14.5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    check: `<path d="M4 12.5L9.5 18L20 6.5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    heart: `<path d="M12 20C12 20 4 14.5 4 9.2C4 6.5 6.2 4.5 8.8 4.5C10.4 4.5 11.4 5.3 12 6.3C12.6 5.3 13.6 4.5 15.2 4.5C17.8 4.5 20 6.5 20 9.2C20 14.5 12 20 12 20Z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>`,
    door: `<rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="15" cy="12" r="1.3" fill="currentColor"/>`,
    target: `<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="3" fill="currentColor"/>`,
    star: `<polygon points="12,3 14.8,9 21,9.6 16.3,13.8 17.7,20 12,16.8 6.3,20 7.7,13.8 3,9.6 9.2,9" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>`,
    book: `<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11C11.6 4 12 4.4 12 5V19C12 18.4 11.4 18 10.8 18H5.5C4.7 18 4 17.3 4 16.5V5.5ZM20 5.5C20 4.7 19.3 4 18.5 4H13C12.4 4 12 4.4 12 5V19C12 18.4 12.6 18 13.2 18H18.5C19.3 18 20 17.3 20 16.5V5.5Z" stroke="currentColor" stroke-width="1.8" fill="none"/>`,
    users: `<circle cx="9" cy="8.5" r="3" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M3.5 19C3.5 16 6 14 9 14C12 14 14.5 16 14.5 19" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="16.5" cy="9.5" r="2.2" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M16.5 14C18.8 14 20.5 15.6 20.5 18" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    clock: `<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 7.5V12L15 14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  };

  function icon(kind, size) {
    size = size || 18;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICON[kind] || ICON.rise}</svg>`;
  }

  function kindOf(ind) {
    if (!ind) return "rise";
    if (ind.icon && ICON[ind.icon]) return ind.icon;
    const id = String(ind.id || "");
    if (/cash|money|runway|fund|fin/i.test(id)) return "coin";
    if (/time|cap/i.test(id)) return "clock";
    if (/well|burn|fit/i.test(id)) return "heart";
    if (/net|trust/i.test(id)) return "users";
    if (/acad|study/i.test(id)) return "book";
    if (/valid|read|prep/i.test(id)) return "check";
    if (/flex|opt/i.test(id)) return "door";
    return "rise";
  }

  function wiIcon() {
    return `<svg class="wi-icon" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#132036" stroke="#2D4A7C" stroke-width="1.5"/>
      <path d="M11 26 Q18 20 29 12" fill="none" stroke="#1E5EFF" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M11 26 Q20 24 30 22" fill="none" stroke="#14B88A" stroke-width="2" stroke-linecap="round"/>
      <path d="M11 26 Q19 28 28 30" fill="none" stroke="#D4822A" stroke-width="1.8" stroke-dasharray="3 3" stroke-linecap="round"/>
      <circle cx="11" cy="26" r="2.8" fill="#F8FAFC"/>
    </svg>`;
  }

  window.WhatIfArt = { NAMES, COLOR, scene, icon, kindOf, wiIcon };
})();
