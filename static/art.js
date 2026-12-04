/* WHAT IF? v5 Non-Human Visual Engine.
 * Stylized 2.5D axonometric architectural environments + art-directed hero objects.
 * Strict visual rule: ZERO human photography, ZERO cartoon people/avatars, ZERO blob mascots.
 * Pure SVG (viewBox 880x480), responsive, GPU-light CSS animations respecting prefers-reduced-motion. */
(function () {
  "use strict";
  let uid = 0;
  const gid = (p) => p + (++uid);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Atmospheric palettes (Mineral Nocturne / Architectural Daylight / Dusk / Overcast)
  const ATM = {
    dawn:     { sky1: "#121C2E", sky2: "#283D5C", glow: "#D4822A", accent: "#4E86FF", plane1: "#1B2840", plane2: "#141E30", floor: "#0E1624", line: "rgba(180,205,240,.18)" },
    day:      { sky1: "#16243A", sky2: "#2C4568", glow: "#5EA0FF", accent: "#2F6BFF", plane1: "#20334E", plane2: "#17253B", floor: "#101A2B", line: "rgba(190,215,250,.20)" },
    dusk:     { sky1: "#161B30", sky2: "#332E4D", glow: "#D4822A", accent: "#6F88FF", plane1: "#222640", plane2: "#181C32", floor: "#101324", line: "rgba(215,185,155,.18)" },
    night:    { sky1: "#0A101B", sky2: "#162238", glow: "#1E5EFF", accent: "#3B82F6", plane1: "#141F33", plane2: "#0E1726", floor: "#090F1A", line: "rgba(130,170,235,.16)" },
    overcast: { sky1: "#151D26", sky2: "#283442", glow: "#C73A40", accent: "#8FA3BF", plane1: "#1E2936", plane2: "#161F2A", floor: "#0E151D", line: "rgba(175,190,210,.16)" },
  };

  // Map legacy/AI template names to the 12 architectural environments + matching hero objects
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
    // Custom AI template fallbacks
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
    const sg = gid("sg"), rg = gid("rg");
    const stars = time === "night" || time === "dusk"
      ? `<g fill="#E2ECFF" opacity=".45">${[[110,58],[215,92],[340,46],[520,74],[675,52],[780,104],[440,122]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%2?1.3:1.8}"/>`).join("")}</g>`
      : "";
    return `
      <defs>
        <linearGradient id="${sg}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.sky1}"/><stop offset="100%" stop-color="${p.sky2}"/>
        </linearGradient>
        <radialGradient id="${rg}" cx="72%" cy="28%" r="55%">
          <stop offset="0%" stop-color="${p.glow}" stop-opacity=".28"/>
          <stop offset="100%" stop-color="${p.glow}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="880" height="480" fill="url(#${sg})"/>
      <rect width="880" height="480" fill="url(#${rg})"/>
      ${stars}
      <g stroke="${p.line}" stroke-width="1" fill="none" opacity=".55">
        <path d="M0,330 L880,330 M0,385 L880,385 M0,440 L880,440"/>
        <path d="M120,330 L40,480 M280,330 L220,480 M440,330 L440,480 M600,330 L660,480 M760,330 L840,480"/>
      </g>`;
  }

  // Isometric box helper: origin (cx, cy) = bottom-center vertex, w/d = iso half-spans, h = vertical height
  function isoBox(cx, cy, w, d, h, topC, leftC, rightC, stroke) {
    const s = stroke ? ` stroke="${stroke}" stroke-width="1"` : "";
    const pTop = `${cx},${cy - h - d} ${cx + w},${cy - h} ${cx},${cy - h + d} ${cx - w},${cy - h}`;
    const pLeft = `${cx - w},${cy - h} ${cx},${cy - h + d} ${cx},${cy + d} ${cx - w},${cy}`;
    const pRight = `${cx + w},${cy - h} ${cx},${cy - h + d} ${cx},${cy + d} ${cx + w},${cy}`;
    return `<polygon points="${pLeft}" fill="${leftC}"${s}/><polygon points="${pRight}" fill="${rightC}"${s}/><polygon points="${pTop}" fill="${topC}"${s}/>`;
  }

  // ---------- 12 Architectural Environments ----------
  function envSvg(name, p) {
    switch (name) {
      case "terminal":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          <path d="M40,330 L120,120 L760,120 L840,330 Z" fill="${p.plane2}" stroke="${p.line}" stroke-width="1.5"/>
          <g stroke="${p.line}" stroke-width="1.5" opacity=".7">
            <line x1="220" y1="120" x2="180" y2="330"/><line x1="360" y1="120" x2="345" y2="330"/>
            <line x1="520" y1="120" x2="535" y2="330"/><line x1="660" y1="120" x2="700" y2="330"/>
            <line x1="90" y1="210" x2="790" y2="210"/>
          </g>
          <rect x="290" y="142" width="300" height="48" rx="6" fill="#0B1220" stroke="${p.accent}" stroke-opacity=".5"/>
          <g fill="${p.glow}" opacity=".85">
            <rect x="310" y="156" width="64" height="6" rx="2"/><rect x="388" y="156" width="96" height="6" rx="2" fill="#E2ECFF" opacity=".7"/>
            <rect x="310" y="170" width="48" height="5" rx="2" fill="#78A9FF"/><rect x="388" y="170" width="130" height="5" rx="2" fill="#E2ECFF" opacity=".45"/>
          </g>
          <path class="obs-drift" d="M160,255 Q440,195 740,235" stroke="${p.accent}" stroke-width="2" stroke-dasharray="6 8" fill="none" opacity=".65"/>
          <circle cx="740" cy="235" r="4" fill="${p.glow}"/>`;
      case "office":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          ${isoBox(210, 345, 72, 36, 195, "#2A3E5E", p.plane1, p.plane2, p.line)}
          ${isoBox(350, 355, 86, 42, 235, "#324A70", "#1E304B", p.plane2, p.line)}
          ${isoBox(690, 348, 76, 38, 175, "#283C5B", p.plane1, p.plane2, p.line)}
          <g fill="${p.glow}" opacity=".35">
            ${[0,1,2,3,4,5].map(r=>`<rect x="305" y="${155+r*24}" width="32" height="8" rx="1"/><rect x="362" y="${165+r*24}" width="34" height="8" rx="1" fill="#8CC0FF" opacity=".5"/>`).join("")}
          </g>
          <polygon points="110,410 470,350 770,405 410,468" fill="${p.plane1}" stroke="${p.line}" opacity=".9"/>`;
      case "campus":
        return `
          <polygon points="0,335 880,335 880,480 0,480" fill="${p.floor}"/>
          ${isoBox(440, 348, 220, 76, 26, "#283B57", p.plane1, p.plane2, p.line)}
          ${isoBox(440, 322, 175, 58, 128, "#314768", "#20324D", "#17253A", p.line)}
          <g stroke="${p.line}" stroke-width="1.5" opacity=".75">
            ${[-110,-65,-20,25,70,115].map(dx=>`<line x1="${440+dx}" y1="215" x2="${440+dx}" y2="335"/>`).join("")}
          </g>
          <polygon points="265,194 440,136 615,194 440,252" fill="#3B547A" stroke="${p.line}"/>
          <circle cx="440" cy="182" r="14" fill="none" stroke="${p.glow}" stroke-width="2" opacity=".75"/>`;
      case "studio":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          <rect x="110" y="96" width="660" height="234" rx="4" fill="${p.plane2}" stroke="${p.line}"/>
          <rect x="150" y="132" width="230" height="142" rx="4" fill="${p.sky1}" stroke="${p.line}"/>
          <g stroke="${p.line}" opacity=".55"><line x1="265" y1="132" x2="265" y2="274"/><line x1="150" y1="203" x2="380" y2="203"/></g>
          <polygon points="560,115 690,330 430,330" fill="${p.glow}" opacity=".09"/>
          <path d="M560,96 L560,122 M540,122 L580,122" stroke="${p.glow}" stroke-width="2.5"/>
          <polygon points="160,395 450,342 740,395 450,452" fill="${p.plane1}" stroke="${p.line}"/>`;
      case "lab":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          ${isoBox(250, 355, 110, 52, 130, "#2A3E5D", p.plane1, p.plane2, p.line)}
          ${isoBox(635, 352, 95, 46, 155, "#263956", p.plane1, p.plane2, p.line)}
          <rect x="330" y="138" width="220" height="132" rx="8" fill="#0B1322" stroke="${p.accent}" stroke-opacity=".55" stroke-width="1.5"/>
          <path d="M352,238 L392,216 L434,224 L476,184 L528,168" fill="none" stroke="#14B88A" stroke-width="2.5"/>
          <path d="M352,246 L402,240 L452,232 L500,218 L528,225" fill="none" stroke="${p.glow}" stroke-width="2" stroke-dasharray="5 5"/>
          <circle cx="476" cy="184" r="4" fill="#14B88A"/><circle cx="528" cy="168" r="4" fill="#14B88A"/>`;
      case "consulate":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          <rect x="130" y="108" width="620" height="222" fill="${p.plane2}" stroke="${p.line}"/>
          ${[185,285,385,495,595,695].map(x=>`<rect x="${x-14}" y="122" width="28" height="208" fill="${p.plane1}" stroke="${p.line}"/>`).join("")}
          <rect x="115" y="96" width="650" height="22" fill="#2D4262" stroke="${p.line}"/>
          <circle cx="440" cy="175" r="24" fill="none" stroke="${p.glow}" stroke-width="2" opacity=".7"/>
          <circle cx="440" cy="175" r="14" fill="none" stroke="${p.line}" stroke-width="1.5"/>`;
      case "viaduct":
        return `
          <polygon points="0,335 880,335 880,480 0,480" fill="${p.floor}"/>
          ${isoBox(150, 335, 48, 22, 120, "#23344F", p.plane1, p.plane2, p.line)}
          ${isoBox(730, 335, 56, 26, 145, "#23344F", p.plane1, p.plane2, p.line)}
          <path d="M0,418 Q300,368 440,340 Q580,312 880,256" fill="none" stroke="${p.accent}" stroke-width="4" opacity=".75"/>
          <path d="M0,418 Q310,378 440,352 Q590,348 880,344" fill="none" stroke="#14B88A" stroke-width="3" opacity=".65"/>
          <path d="M0,418 Q300,388 440,366 Q580,392 880,430" fill="none" stroke="${p.glow}" stroke-width="3" stroke-dasharray="7 6" opacity=".75"/>
          <circle cx="440" cy="348" r="8" fill="#0E1520" stroke="#fff" stroke-width="2.5"/>`;
      case "apartment":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          <rect x="90" y="90" width="700" height="240" fill="${p.plane2}" stroke="${p.line}"/>
          <rect x="145" y="118" width="590" height="175" fill="${p.sky1}" stroke="${p.line}"/>
          ${[190,260,330,430,520,610,670].map((x,i)=>`<rect x="${x}" y="${225-(i%3)*26}" width="${38+(i%2)*14}" height="${68+(i%3)*26}" fill="${p.plane1}" opacity=".85"/>`).join("")}
          <line x1="145" y1="262" x2="735" y2="262" stroke="${p.line}" stroke-width="2"/>
          <line x1="145" y1="278" x2="735" y2="278" stroke="${p.line}" stroke-width="1.5"/>`;
      case "boardroom":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          <polygon points="150,380 440,315 730,380 440,448" fill="#1E2F49" stroke="${p.line}" stroke-width="1.5"/>
          <polygon points="240,368 440,324 640,368 440,414" fill="#132036" stroke="${p.accent}" stroke-opacity=".5"/>
          <path d="M295,250 Q440,190 585,220" fill="none" stroke="${p.accent}" stroke-width="2" opacity=".7"/>
          <path d="M295,250 Q440,240 585,268" fill="none" stroke="${p.glow}" stroke-width="2" stroke-dasharray="5 5" opacity=".7"/>
          <circle cx="295" cy="250" r="4" fill="#fff"/><circle cx="585" cy="220" r="4" fill="${p.accent}"/><circle cx="585" cy="268" r="4" fill="${p.glow}"/>`;
      case "ledger":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          ${[0,1,2,3,4,5,6].map(i=>isoBox(190+i*82, 355, 26, 14, 48 + ((i*37)%115), i===4?"#D4822A":"#2D466D", p.plane1, p.plane2, p.line)).join("")}
          <path d="M160,260 L272,225 L354,242 L436,192 L518,168 L600,206 L682,175" fill="none" stroke="${p.glow}" stroke-width="2.5"/>`;
      case "archive":
        return `
          <polygon points="0,330 880,330 880,480 0,480" fill="${p.floor}"/>
          ${[0,1,2,3].map(i=>`<rect x="${120+i*42}" y="${105+i*14}" width="26" height="${225-i*14}" fill="${p.plane1}" stroke="${p.line}"/><rect x="${734-i*42}" y="${105+i*14}" width="26" height="${225-i*14}" fill="${p.plane1}" stroke="${p.line}"/>`).join("")}
          <rect x="330" y="152" width="220" height="178" fill="#101B2D" stroke="${p.accent}" stroke-opacity=".45"/>
          <line x1="360" y1="200" x2="520" y2="200" stroke="${p.line}"/><line x1="360" y1="235" x2="520" y2="235" stroke="${p.line}"/><line x1="360" y1="270" x2="520" y2="270" stroke="${p.line}"/>`;
      default: // horizon
        return `
          <polygon points="0,335 880,335 880,480 0,480" fill="${p.floor}"/>
          <circle cx="440" cy="335" r="145" fill="none" stroke="${p.line}" stroke-width="1"/>
          <circle cx="440" cy="335" r="220" fill="none" stroke="${p.line}" stroke-width="1" stroke-dasharray="4 6"/>
          <path d="M120,390 Q340,265 760,145" fill="none" stroke="${p.accent}" stroke-width="2.5" opacity=".8"/>
          <path d="M120,390 Q390,310 760,245" fill="none" stroke="#14B88A" stroke-width="2" opacity=".7"/>
          <path d="M120,390 Q410,355 760,340" fill="none" stroke="${p.glow}" stroke-width="2" stroke-dasharray="6 5" opacity=".7"/>`;
    }
  }

  // ---------- 12 Art-Directed Foreground Hero Objects ----------
  function objectSvg(obj, p) {
    const base = `<ellipse cx="0" cy="76" rx="108" ry="22" fill="rgba(5,10,18,.55)"/>`;
    let inner = "";
    switch (obj) {
      case "visa_dossier":
        inner = `
          <rect x="-78" y="-58" width="156" height="112" rx="8" fill="#1B2B44" stroke="#6E94C9" stroke-width="1.5"/>
          <rect x="-66" y="-44" width="132" height="84" rx="4" fill="#F4F6F9"/>
          <rect x="-54" y="-30" width="52" height="8" rx="2" fill="#1E5EFF"/>
          <rect x="-54" y="-14" width="96" height="5" rx="2" fill="#94A3B8"/>
          <rect x="-54" y="-2" width="76" height="5" rx="2" fill="#CBD5E1"/>
          <circle cx="38" cy="18" r="18" fill="none" stroke="#D4822A" stroke-width="2.5"/>
          <circle cx="38" cy="18" r="12" fill="none" stroke="#D4822A" stroke-width="1" stroke-dasharray="3 2"/>`;
        break;
      case "offer_letter":
        inner = `
          <rect x="-64" y="-68" width="128" height="132" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-48" y="-50" width="46" height="8" rx="2" fill="#111827"/>
          <rect x="-48" y="-32" width="96" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-48" y="-20" width="84" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-48" y="-4" width="96" height="28" rx="4" fill="#EEF3FA" stroke="#DCE3EE"/>
          <rect x="-38" y="6" width="38" height="6" rx="2" fill="#0E8A64"/>
          <path d="M-46,44 Q-22,34 -4,44 T38,40" fill="none" stroke="#1E5EFF" stroke-width="2.2" stroke-linecap="round"/>`;
        break;
      case "runway_ledger":
        inner = `
          <rect x="-84" y="-52" width="168" height="106" rx="10" fill="#121C2E" stroke="#3C547A" stroke-width="1.5"/>
          <rect x="-68" y="-34" width="56" height="7" rx="2" fill="#94A3B8"/>
          <rect x="-68" y="-12" width="136" height="10" rx="5" fill="#1E2D45"/>
          <rect x="-68" y="-12" width="84" height="10" rx="5" fill="#D4822A"/>
          <path d="M-68,36 L-34,26 L4,30 L42,12 L68,20" fill="none" stroke="#14B88A" stroke-width="2.5"/>
          <line x1="-68" y1="36" x2="68" y2="36" stroke="rgba(255,255,255,.2)"/>`;
        break;
      case "laptop_build":
        inner = `
          <polygon points="-92,48 92,48 74,62 -74,62" fill="#33455E"/>
          <rect x="-74" y="-52" width="148" height="98" rx="7" fill="#0F1827" stroke="#5A759D" stroke-width="1.5"/>
          <rect x="-64" y="-42" width="128" height="78" rx="3" fill="#15233A"/>
          <rect x="-54" y="-32" width="46" height="6" rx="2" fill="#1E5EFF"/>
          <rect x="-54" y="-20" width="94" height="4" rx="2" fill="#64748B"/>
          <rect x="-54" y="-10" width="72" height="4" rx="2" fill="#64748B"/>
          <rect x="-54" y="4" width="38" height="22" rx="3" fill="#0E8A64" opacity=".8"/>
          <rect x="-8" y="4" width="60" height="22" rx="3" fill="#1E2F4A"/>`;
        break;
      case "dual_clock":
        inner = `
          <circle cx="-38" cy="0" r="44" fill="#132035" stroke="#5272A0" stroke-width="2"/>
          <line x1="-38" y1="0" x2="-38" y2="-24" stroke="#F8FAFC" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="-38" y1="0" x2="-18" y2="8" stroke="#1E5EFF" stroke-width="2" stroke-linecap="round"/>
          <circle cx="38" cy="0" r="44" fill="#182740" stroke="#D4822A" stroke-width="2"/>
          <line x1="38" y1="0" x2="54" y2="-16" stroke="#F8FAFC" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="38" y1="0" x2="26" y2="20" stroke="#D4822A" stroke-width="2" stroke-linecap="round"/>`;
        break;
      case "term_sheet":
        inner = `
          <rect x="-72" y="-60" width="144" height="120" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-72" y="-60" width="144" height="16" rx="6" fill="#1E293B"/>
          <rect x="-56" y="-32" width="54" height="7" rx="2" fill="#1E5EFF"/>
          <rect x="-56" y="-16" width="112" height="24" rx="3" fill="#FEF3C7" stroke="#D4822A"/>
          <rect x="-46" y="-7" width="76" height="6" rx="2" fill="#92400E"/>
          <rect x="-56" y="18" width="90" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-56" y="30" width="68" height="5" rx="2" fill="#CBD5E1"/>`;
        break;
      case "boarding_pass":
        inner = `
          <rect x="-92" y="-42" width="184" height="84" rx="9" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-92" y="-42" width="184" height="20" rx="9" fill="#1E5EFF"/>
          <line x1="34" y1="-42" x2="34" y2="42" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 4"/>
          <rect x="-74" y="-8" width="32" height="14" rx="2" fill="#111827"/>
          <path d="M-32,-1 L-6,-1 M-12,-6 L-6,-1 L-12,4" stroke="#1E5EFF" stroke-width="2" fill="none"/>
          <rect x="0" y="-8" width="26" height="14" rx="2" fill="#111827"/>
          <rect x="-74" y="16" width="84" height="6" rx="2" fill="#CBD5E1"/>
          <g fill="#1E293B">${[48,54,60,64,70,76].map((x,i)=>`<rect x="${x}" y="-8" width="${i%2?2:3}" height="32"/>`).join("")}</g>`;
        break;
      case "thesis_volume":
        inner = `
          <rect x="-62" y="-66" width="124" height="132" rx="6" fill="#1B3052" stroke="#688CC4" stroke-width="1.5"/>
          <rect x="-62" y="-66" width="18" height="132" rx="3" fill="#10203A"/>
          <rect x="-32" y="-38" width="76" height="8" rx="2" fill="#F8FAFC"/>
          <rect x="-32" y="-22" width="56" height="5" rx="2" fill="#93C5FD"/>
          <line x1="-32" y1="18" x2="44" y2="18" stroke="#D4822A" stroke-width="2.5"/>
          <rect x="-32" y="30" width="44" height="5" rx="2" fill="#94A3B8"/>`;
        break;
      case "admission_letter":
        inner = `
          <rect x="-70" y="-62" width="140" height="124" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <polygon points="0,-46 16,-30 0,-14 -16,-30" fill="#1E5EFF" opacity=".9"/>
          <rect x="-48" y="-2" width="96" height="6" rx="2" fill="#111827"/>
          <rect x="-42" y="12" width="84" height="5" rx="2" fill="#94A3B8"/>
          <rect x="-34" y="24" width="68" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-48" y="38" width="46" height="12" rx="6" fill="#FEF3C7" stroke="#D4822A"/>`;
        break;
      case "keycard_lease":
        inner = `
          <rect x="-82" y="-44" width="164" height="94" rx="10" fill="#1E2F4A" stroke="#6482B0" stroke-width="1.5"/>
          <rect x="-64" y="-24" width="28" height="22" rx="4" fill="#D4822A"/>
          <rect x="-24" y="-22" width="78" height="6" rx="2" fill="#E2ECFF"/>
          <rect x="-24" y="-10" width="52" height="5" rx="2" fill="#94A3B8"/>
          <path d="M-64,28 L-10,28 L-10,12 L42,12 L42,28 L64,28" fill="none" stroke="#60A5FA" stroke-width="1.5" opacity=".75"/>`;
        break;
      case "contract_scroll":
        inner = `
          <rect x="-68" y="-62" width="136" height="124" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
          <rect x="-50" y="-44" width="64" height="7" rx="2" fill="#111827"/>
          <rect x="-50" y="-28" width="100" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-50" y="-16" width="92" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-50" y="-4" width="80" height="5" rx="2" fill="#CBD5E1"/>
          <rect x="-50" y="22" width="42" height="20" rx="3" fill="#E8F0FE" stroke="#1E5EFF"/>
          <rect x="4" y="22" width="46" height="20" rx="3" fill="#ECFDF5" stroke="#0E8A64"/>`;
        break;
      default: // compass_node
        inner = `
          <circle cx="0" cy="0" r="54" fill="#111C2E" stroke="#4D73B3" stroke-width="2"/>
          <circle cx="0" cy="0" r="36" fill="none" stroke="rgba(190,215,250,.28)" stroke-dasharray="4 4"/>
          <path d="M-42,18 Q-6,4 34,-24" fill="none" stroke="#1E5EFF" stroke-width="3" stroke-linecap="round"/>
          <path d="M-42,18 Q0,14 40,12" fill="none" stroke="#14B88A" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M-42,18 Q-4,26 30,34" fill="none" stroke="#D4822A" stroke-width="2.5" stroke-dasharray="4 4" stroke-linecap="round"/>
          <circle cx="0" cy="0" r="6" fill="#F8FAFC"/>`;
    }
    return `<g transform="translate(655,248)" class="obs-obj">${base}${inner}</g>`;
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

  // ---------- Clean Geometric Indicator Icons (No Emoji, No Cartoon) ----------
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

  // Minimal geometric Observatory Compass emblem (replaces cartoon Wi mascot)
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
