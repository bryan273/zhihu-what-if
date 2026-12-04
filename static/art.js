/* WHAT IF? v10 Expressive Daylight Story Visual Engine (25 Distinct Objects + 17 Environments + Choice Thumbnails).
 * Strict visual rule: ZERO real human photography, ZERO cartoon people/avatars, ZERO blob mascots. */
(function () {
  "use strict";
  let uid = 0;
  const gid = (p) => p + (++uid);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const MOODS = {
    day:      { sky1: "#CFE4FF", sky2: "#EFF6FF", desk: "#E4ECF7", deskLine: "#C8D6EA", sun: "#FBBF24", accent: "#2563EB", warm: "#F59E0B", ink: "#1E293B" },
    dawn:     { sky1: "#FDE3C8", sky2: "#FFF7ED", desk: "#EFE9E2", deskLine: "#DDD1C3", sun: "#F59E0B", accent: "#2563EB", warm: "#EA580C", ink: "#1E293B" },
    dusk:     { sky1: "#D9E2FA", sky2: "#FBE8D6", desk: "#E7E5F0", deskLine: "#CFCBDF", sun: "#F97316", accent: "#4F46E5", warm: "#D97706", ink: "#1E293B" },
    night:    { sky1: "#D9E4FF", sky2: "#F1F5FF", desk: "#E5EAF5", deskLine: "#C9D4E8", sun: "#F59E0B", accent: "#2563EB", warm: "#EA580C", ink: "#1E293B" },
    overcast: { sky1: "#D5DFEC", sky2: "#EEF2F7", desk: "#DFE6EF", deskLine: "#C3CEDD", sun: "#94A3B8", accent: "#475569", warm: "#DC2626", ink: "#1E293B" },
    love:     { sky1: "#FFE4E6", sky2: "#FFF7ED", desk: "#F9ECEC", deskLine: "#EBD3D6", sun: "#F43F5E", accent: "#E11D48", warm: "#F59E0B", ink: "#1E293B" },
    storm:    { sky1: "#CBD5E1", sky2: "#E2E8F0", desk: "#D6DEE9", deskLine: "#B8C4D4", sun: "#64748B", accent: "#334155", warm: "#DC2626", ink: "#1E293B" },
    // v12 Category-Directed Editorial Cinematic Palettes
    career_power:          { dark: true, sky1: "#0B1220", sky2: "#1B2E4B", desk: "#111A2B", deskLine: "#243757", sun: "#3B82F6", accent: "#3B82F6", warm: "#F59E0B", ink: "#F8FAFC" },
    love_relationships:    { dark: true, sky1: "#181326", sky2: "#3E2233", desk: "#1E1729", deskLine: "#472C3D", sun: "#E05A47", accent: "#E05A47", warm: "#F59E0B", ink: "#F8FAFC" },
    marriage_family:       { dark: true, sky1: "#141A29", sky2: "#332B29", desk: "#1B202E", deskLine: "#3D383A", sun: "#E8A85A", accent: "#E05A47", warm: "#E8A85A", ink: "#F8FAFC" },
    money_survival:        { dark: true, sky1: "#0B141D", sky2: "#16303B", desk: "#101B25", deskLine: "#213E4A", sun: "#10B981", accent: "#10B981", warm: "#F59E0B", ink: "#F8FAFC" },
    ethics_dilemmas:       { dark: true, sky1: "#10131C", sky2: "#262D40", desk: "#161A26", deskLine: "#343D54", sun: "#E05A47", accent: "#E05A47", warm: "#60A5FA", ink: "#F8FAFC" },
    identity_life:         { dark: true, sky1: "#111830", sky2: "#293B6B", desk: "#171F3A", deskLine: "#35497A", sun: "#FDBA74", accent: "#60A5FA", warm: "#FDBA74", ink: "#F8FAFC" },
    unexpected_situations: { dark: true, sky1: "#0C1522", sky2: "#21354C", desk: "#121D2D", deskLine: "#2C4561", sun: "#38BDF8", accent: "#38BDF8", warm: "#E05A47", ink: "#F8FAFC" },
  };

  const ALIAS = {
    terminal: ["terminal", "boarding_pass"],
    office: ["office", "offer_letter"],
    campus: ["campus", "admission_letter"],
    studio: ["studio", "laptop_build"],
    lab: ["lab", "laptop_build"],
    consulate: ["consulate", "visa_dossier"],
    viaduct: ["viaduct", "dual_clock"],
    apartment: ["apartment", "keycard_lease"],
    boardroom: ["boardroom", "term_sheet"],
    ledger: ["ledger", "runway_ledger"],
    archive: ["archive", "thesis_volume"],
    horizon: ["horizon", "compass_node"],
    hearth: ["hearth", "wedding_rings"],
    penthouse: ["penthouse", "silicon_wafer"],
    senate: ["senate", "gavel_subpoena"],
    cafe: ["cafe", "cafe_espresso"],
    harbor: ["harbor", "family_bridge"],
    crossroads: ["viaduct", "compass_node"],
    fly: ["terminal", "boarding_pass"],
    newcity: ["viaduct", "keycard_lease"],
    paperwork: ["consulate", "visa_dossier"],
    letter: ["office", "offer_letter"],
    search: ["studio", "laptop_build"],
    homecall: ["apartment", "dual_clock"],
    storm: ["viaduct", "compass_node"],
    team: ["boardroom", "term_sheet"],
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
    message: ["cafe", "secret_chat"],
  };
  const NAMES = Object.keys(ALIAS);

  function envBackdrop(envName, p) {
    const sg = gid("sky"), glow = gid("gl");
    const isDark = !!p.dark;
    const archFill = isDark ? "rgba(255,255,255,.06)" : "#FFFFFF";
    const archOp = isDark ? "1" : ".58";
    const colFill = isDark ? "rgba(255,255,255,.09)" : "#D6E2F3";
    const sunEl = `<circle cx="670" cy="88" r="${isDark ? 68 : 34}" fill="${p.sun}" opacity="${isDark ? ".24" : ".55"}"/>${isDark ? `<circle cx="670" cy="88" r="22" fill="${p.sun}" opacity=".55"/>` : ""}`;
    let bg = "";
    if (envName === "terminal" || envName === "viaduct" || envName === "horizon" || envName === "harbor") {
      bg = `
        <path d="M0,305 Q200,270 400,295 T800,280 L800,340 L0,340 Z" fill="${colFill}" opacity=".75"/>
        <path d="M120,340 Q320,278 680,190" fill="none" stroke="${p.accent}" stroke-width="2.5" stroke-dasharray="6 7" opacity=".55"/>
        <rect x="70" y="215" width="46" height="125" rx="4" fill="${colFill}" opacity=".7"/>
        <rect x="690" y="195" width="54" height="145" rx="4" fill="${colFill}" opacity=".7"/>`;
    } else if (envName === "campus" || envName === "consulate" || envName === "archive" || envName === "senate") {
      bg = `
        <rect x="115" y="110" width="570" height="230" rx="8" fill="${archFill}" fill-opacity="${archOp}" stroke="${p.deskLine}"/>
        ${[160, 260, 540, 640].map((x) => `<rect x="${x}" y="120" width="24" height="220" rx="3" fill="${colFill}" opacity=".78"/>`).join("")}
        <polygon points="100,112 400,52 700,112" fill="${colFill}" opacity=".68"/>`;
    } else if (envName === "hearth" || envName === "cafe") {
      bg = `
        <rect x="110" y="74" width="580" height="256" rx="22" fill="${archFill}" fill-opacity="${archOp}" stroke="${p.deskLine}" stroke-width="2"/>
        <path d="M150,110 Q400,62 650,110" fill="none" stroke="${p.warm}" stroke-width="3" opacity=".42"/>
        <circle cx="220" cy="148" r="28" fill="${p.warm}" opacity=".2"/>
        <circle cx="580" cy="148" r="28" fill="${p.accent}" opacity=".18"/>`;
    } else if (envName === "penthouse") {
      bg = `
        <rect x="70" y="54" width="660" height="260" rx="16" fill="${archFill}" fill-opacity="${archOp}" stroke="${p.deskLine}" stroke-width="2"/>
        ${[110, 175, 240, 520, 585, 650].map((x, i) => `<rect x="${x}" y="${150 - (i % 3) * 26}" width="40" height="${164 + (i % 3) * 26}" rx="4" fill="${colFill}" opacity=".72"/>`).join("")}
        <line x1="70" y1="242" x2="730" y2="242" stroke="${p.accent}" stroke-width="2" opacity=".32"/>`;
    } else {
      bg = `
        <rect x="88" y="62" width="624" height="238" rx="14" fill="${archFill}" fill-opacity="${archOp}" stroke="${p.deskLine}" stroke-width="2"/>
        ${[130, 195, 255, 515, 575, 635].map((x, i) => `<rect x="${x}" y="${190 - (i % 3) * 28}" width="44" height="${110 + (i % 3) * 28}" rx="4" fill="${colFill}" opacity=".75"/>`).join("")}
        <line x1="88" y1="210" x2="712" y2="210" stroke="${p.deskLine}" stroke-width="1.5" opacity=".6"/>`;
    }
    const gridLines = isDark ? `<line x1="0" y1="90" x2="800" y2="90" stroke="rgba(255,255,255,.04)" stroke-width="1"/><line x1="400" y1="0" x2="400" y2="330" stroke="rgba(255,255,255,.04)" stroke-width="1"/>` : "";
    return `
      <defs>
        <linearGradient id="${sg}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.sky1}"/><stop offset="100%" stop-color="${p.sky2}"/>
        </linearGradient>
        <radialGradient id="${glow}" cx="50%" cy="48%" r="48%">
          <stop offset="0%" stop-color="${p.accent}" stop-opacity="${isDark ? ".28" : ".18"}"/><stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="460" fill="url(#${sg})"/>
      ${gridLines}
      ${sunEl}
      ${bg}
      <rect y="330" width="800" height="130" fill="${p.desk}"/>
      <line x1="0" y1="330" x2="800" y2="330" stroke="${p.deskLine}" stroke-width="2"/>
      <circle cx="400" cy="220" r="220" fill="url(#${glow})"/>`;
  }

  function centerpiece(obj, p, react) {
    const auraColor = react === "up" || react === "high" ? "#10B981" : react === "down" || react === "low" ? "#F59E0B" : "#2563EB";
    const aura = react ? `<circle cx="0" cy="-6" r="158" fill="${auraColor}" opacity=".13" class="hero-aura"/>` : "";
    const shadow = `<ellipse cx="0" cy="118" rx="165" ry="22" fill="rgba(15,23,42,.14)"/>`;
    let art = "";

    switch (obj) {
      case "boarding_pass":
        art = `<g transform="rotate(-3)"><rect x="-175" y="-82" width="350" height="168" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/><rect x="-175" y="-82" width="350" height="40" rx="18" fill="#2563EB"/><rect x="-175" y="-56" width="350" height="14" fill="#2563EB"/><text x="-148" y="-55" fill="#FFFFFF" font-family="Be Vietnam Pro,sans-serif" font-size="14" font-weight="700" letter-spacing="1.5">BOARDING PASS · INTL</text><line x1="76" y1="-42" x2="76" y2="86" stroke="#CBD5E1" stroke-width="2.5" stroke-dasharray="6 6"/><rect x="-148" y="-14" width="76" height="32" rx="6" fill="#EFF6FF"/><text x="-110" y="7" text-anchor="middle" fill="#1E40AF" font-family="Be Vietnam Pro,sans-serif" font-size="17" font-weight="700">HOME</text><path d="M-56,2 L-4,2 M-14,-6 L-4,2 L-14,10" stroke="#2563EB" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="-14" width="56" height="32" rx="6" fill="#ECFDF5"/><text x="36" y="7" text-anchor="middle" fill="#065F46" font-family="Be Vietnam Pro,sans-serif" font-size="16" font-weight="700">DEST</text><rect x="-148" y="34" width="142" height="10" rx="5" fill="#E2E8F0"/><rect x="-148" y="54" width="96" height="8" rx="4" fill="#CBD5E1"/><g fill="#1E293B">${[96,104,110,118,124,132,140,146,154].map((x,i)=>`<rect x="${x}" y="-14" width="${i%2?3:5}" height="76" rx="1"/>`).join("")}</g></g>`;
        break;
      case "visa_dossier":
        art = `<rect x="-148" y="-96" width="210" height="186" rx="14" fill="#1E3A8A" stroke="#1E40AF" stroke-width="2.5"/><circle cx="-43" cy="-12" r="34" fill="none" stroke="#FBBF24" stroke-width="2.5"/><ellipse cx="-43" cy="-12" rx="16" ry="34" fill="none" stroke="#FBBF24" stroke-width="1.8"/><line x1="-77" y1="-12" x2="-9" y2="-12" stroke="#FBBF24" stroke-width="1.8"/><text x="-43" y="54" text-anchor="middle" fill="#FDE68A" font-family="Be Vietnam Pro,sans-serif" font-size="14" font-weight="700" letter-spacing="2">PASSPORT</text><g transform="translate(56, 16) rotate(4)"><rect x="-92" y="-78" width="184" height="156" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/><rect x="-70" y="-54" width="76" height="12" rx="4" fill="#2563EB"/><rect x="-70" y="-32" width="140" height="8" rx="4" fill="#E2E8F0"/><rect x="-70" y="-16" width="114" height="8" rx="4" fill="#E2E8F0"/><circle cx="34" cy="30" r="32" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/><text x="34" y="35" text-anchor="middle" fill="#B45309" font-family="Be Vietnam Pro,sans-serif" font-size="12" font-weight="700">VISA</text></g>`;
        break;
      case "offer_letter":
        art = `<rect x="-140" y="-108" width="280" height="214" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/><rect x="-112" y="-82" width="108" height="14" rx="5" fill="#1E293B"/><rect x="-112" y="-56" width="224" height="9" rx="4" fill="#E2E8F0"/><rect x="-112" y="-38" width="186" height="9" rx="4" fill="#E2E8F0"/><rect x="-112" y="-12" width="224" height="58" rx="10" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/><rect x="-94" y="6" width="84" height="10" rx="5" fill="#2563EB"/><rect x="-94" y="24" width="128" height="8" rx="4" fill="#93C5FD"/><circle cx="82" cy="17" r="16" fill="#10B981"/><path d="M74,17 L80,23 L91,11" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M-104,76 Q-68,58 -40,76 T24,70" fill="none" stroke="#2563EB" stroke-width="3" stroke-linecap="round"/><line x1="-112" y1="86" x2="112" y2="86" stroke="#CBD5E1" stroke-width="2"/>`;
        break;
      case "runway_ledger":
        art = `<rect x="-175" y="-96" width="350" height="196" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/><text x="-148" y="-60" fill="#64748B" font-family="Be Vietnam Pro,sans-serif" font-size="13" font-weight="700">CASH RUNWAY &amp; TRACTION</text><rect x="-148" y="-42" width="296" height="22" rx="11" fill="#F1F5F9"/><rect x="-148" y="-42" width="178" height="22" rx="11" fill="#F59E0B"/><rect x="-140" y="38" width="34" height="34" rx="6" fill="#DBEAFE"/><rect x="-92" y="24" width="34" height="48" rx="6" fill="#93C5FD"/><rect x="-44" y="10" width="34" height="62" rx="6" fill="#3B82F6"/><rect x="4" y="2" width="34" height="70" rx="6" fill="#10B981"/><path d="M62,62 L94,48 L122,52 L148,16" fill="none" stroke="#10B981" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="148" cy="16" r="6" fill="#10B981"/>`;
        break;
      case "laptop_build":
        art = `<rect x="-156" y="-98" width="312" height="186" rx="14" fill="#1E293B" stroke="#334155" stroke-width="3"/><rect x="-142" y="-84" width="284" height="158" rx="8" fill="#F8FAFC"/><rect x="-126" y="-68" width="96" height="14" rx="5" fill="#2563EB"/><rect x="-126" y="-44" width="184" height="9" rx="4" fill="#CBD5E1"/><rect x="-126" y="-26" width="142" height="9" rx="4" fill="#E2E8F0"/><rect x="-126" y="0" width="82" height="58" rx="8" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="2"/><rect x="-32" y="0" width="82" height="58" rx="8" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/><rect x="62" y="0" width="64" height="58" rx="8" fill="#FEF3C7" stroke="#FDE68A" stroke-width="2"/><polygon points="-188,88 188,88 168,108 -168,108" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/>`;
        break;
      case "admission_letter":
        art = `<rect x="-148" y="-102" width="296" height="204" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/><polygon points="0,-78 46,-58 0,-38 -46,-58" fill="#2563EB"/><path d="M-26,-48 L-26,-30 Q0,-18 26,-30 L26,-48" fill="#1D4ED8"/><rect x="-98" y="-4" width="196" height="12" rx="5" fill="#1E293B"/><rect x="-78" y="20" width="156" height="8" rx="4" fill="#CBD5E1"/><rect x="-58" y="38" width="116" height="8" rx="4" fill="#E2E8F0"/><circle cx="88" cy="54" r="28" fill="#FEF3C7" stroke="#F59E0B" stroke-width="3"/><polygon points="88,38 93,49 105,50 96,58 98,70 88,64 78,70 80,58 71,50 83,49" fill="#F59E0B"/>`;
        break;
      case "thesis_volume":
        art = `<path d="M-164,-78 Q-82,-96 0,-70 Q82,-96 164,-78 L164,86 Q82,68 0,94 Q-82,68 -164,86 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.5"/><line x1="0" y1="-70" x2="0" y2="94" stroke="#CBD5E1" stroke-width="2.5"/><rect x="-136" y="-46" width="106" height="12" rx="4" fill="#2563EB"/><rect x="-136" y="-22" width="96" height="8" rx="4" fill="#CBD5E1"/><rect x="-136" y="-6" width="104" height="8" rx="4" fill="#E2E8F0"/><rect x="-136" y="10" width="84" height="8" rx="4" fill="#E2E8F0"/><rect x="28" y="-46" width="106" height="58" rx="8" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/><path d="M44,-6 L68,-26 L94,-16 L118,-34" fill="none" stroke="#2563EB" stroke-width="3" stroke-linecap="round"/><rect x="28" y="26" width="96" height="8" rx="4" fill="#CBD5E1"/><rect x="28" y="42" width="76" height="8" rx="4" fill="#E2E8F0"/>`;
        break;
      case "term_sheet":
      case "contract_scroll":
        art = `<rect x="-158" y="-102" width="316" height="204" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/><rect x="-158" y="-102" width="316" height="32" rx="16" fill="#1E293B"/><text x="-132" y="-81" fill="#F8FAFC" font-family="Be Vietnam Pro,sans-serif" font-size="13" font-weight="700">AGREEMENT &amp; EQUITY</text><circle cx="-72" cy="18" r="52" fill="#EFF6FF" stroke="#2563EB" stroke-width="14" stroke-dasharray="196 130"/><circle cx="-72" cy="18" r="52" fill="none" stroke="#10B981" stroke-width="14" stroke-dasharray="90 236" stroke-dashoffset="-196"/><rect x="12" y="-34" width="122" height="24" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/><rect x="24" y="-26" width="76" height="8" rx="4" fill="#B45309"/><rect x="12" y="4" width="118" height="10" rx="5" fill="#CBD5E1"/><rect x="12" y="24" width="98" height="10" rx="5" fill="#E2E8F0"/><rect x="12" y="44" width="110" height="10" rx="5" fill="#E2E8F0"/>`;
        break;
      case "dual_clock":
        art = `<circle cx="-84" cy="0" r="78" fill="#FFFFFF" stroke="#2563EB" stroke-width="5"/><line x1="-84" y1="0" x2="-84" y2="-44" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/><line x1="-84" y1="0" x2="-48" y2="16" stroke="#2563EB" stroke-width="4" stroke-linecap="round"/><circle cx="-84" cy="0" r="6" fill="#2563EB"/><circle cx="84" cy="0" r="78" fill="#FFFFFF" stroke="#F59E0B" stroke-width="5"/><line x1="84" y1="0" x2="112" y2="-34" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/><line x1="84" y1="0" x2="62" y2="38" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/><circle cx="84" cy="0" r="6" fill="#F59E0B"/>`;
        break;
      case "keycard_lease":
        art = `<rect x="-164" y="-86" width="328" height="178" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/><rect x="-136" y="-56" width="60" height="44" rx="8" fill="#F59E0B"/><rect x="-56" y="-52" width="164" height="14" rx="5" fill="#1E293B"/><rect x="-56" y="-28" width="112" height="9" rx="4" fill="#94A3B8"/><path d="M-136,48 L-40,48 L-40,12 L52,12 L52,48 L136,48" fill="none" stroke="#2563EB" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="52" cy="12" r="7" fill="#10B981"/>`;
        break;

      // ---------- 14 NEW v10 DISTINCT STORY CENTERPIECES ----------
      case "silicon_wafer":
        art = `<circle cx="0" cy="0" r="102" fill="#0F172A" stroke="#10B981" stroke-width="4"/><circle cx="0" cy="0" r="84" fill="#1E293B" stroke="#34D399" stroke-width="1.5" stroke-dasharray="6 4"/><rect x="-52" y="-52" width="104" height="104" rx="12" fill="#10B981" opacity=".2" stroke="#10B981" stroke-width="2.5"/><rect x="-26" y="-26" width="52" height="52" rx="6" fill="#10B981"/><path d="M-92,0 L-52,0 M52,0 L92,0 M0,-92 L0,-52 M0,52 L0,92" stroke="#34D399" stroke-width="3"/><circle cx="62" cy="-54" r="18" fill="#F43F5E" opacity=".92"/><path d="M55,-54 L62,-48 L69,-54" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>`;
        break;
      case "wedding_rings":
        art = `<circle cx="-44" cy="4" r="64" fill="none" stroke="#F59E0B" stroke-width="14"/><circle cx="-44" cy="4" r="64" fill="none" stroke="#FEF3C7" stroke-width="3"/><circle cx="44" cy="4" r="64" fill="none" stroke="#E11D48" stroke-width="14"/><circle cx="44" cy="4" r="64" fill="none" stroke="#FFE4E6" stroke-width="3"/><polygon points="44,-76 58,-58 44,-44 30,-58" fill="#38BDF8" stroke="#FFFFFF" stroke-width="2"/>`;
        break;
      case "split_heart_glass":
        art = `<path d="M-12,-42 C-34,-86 -98,-80 -106,-28 C-112,20 -58,64 -16,92 L-22,42 L-6,12 L-24,-14 Z" fill="#F43F5E" stroke="#BE123C" stroke-width="3"/><path d="M16,-36 C38,-82 102,-74 108,-22 C114,24 62,68 20,94 L24,46 L8,16 L26,-10 Z" fill="#FB7185" stroke="#BE123C" stroke-width="3"/><path d="M-2,-56 L4,-18 L-6,16 L6,52 L-2,84" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-dasharray="6 6"/>`;
        break;
      case "gavel_subpoena":
        art = `<rect x="-152" y="-92" width="220" height="184" rx="14" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.5"/><rect x="-126" y="-66" width="128" height="14" rx="5" fill="#DC2626"/><rect x="-126" y="-40" width="166" height="9" rx="4" fill="#CBD5E1"/><rect x="-126" y="-22" width="144" height="9" rx="4" fill="#E2E8F0"/><g transform="translate(62,18) rotate(-32)"><rect x="-44" y="-24" width="88" height="36" rx="8" fill="#1E293B"/><rect x="-8" y="12" width="16" height="82" rx="6" fill="#B45309"/></g><rect x="26" y="76" width="106" height="16" rx="6" fill="#475569"/>`;
        break;
      case "shield_boundary":
        art = `<path d="M0,-104 L92,-68 L92,8 C92,66 48,96 0,112 C-48,96 -92,66 -92,8 L-92,-68 Z" fill="#FFFFFF" stroke="#2563EB" stroke-width="6"/><path d="M0,-82 L68,-54 L68,6 C68,50 34,74 0,88 C-34,74 -68,50 -68,6 L-68,-54 Z" fill="#EFF6FF"/><path d="M-28,6 L-6,28 L34,-20" fill="none" stroke="#10B981" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
        break;
      case "secret_chat":
        art = `<rect x="-112" y="-104" width="148" height="210" rx="22" fill="#1E293B" stroke="#334155" stroke-width="3"/><rect x="-98" y="-82" width="120" height="166" rx="10" fill="#F8FAFC"/><rect x="-84" y="-62" width="84" height="26" rx="10" fill="#FFE4E6"/><rect x="-56" y="-24" width="66" height="26" rx="10" fill="#DBEAFE"/><rect x="-84" y="14" width="90" height="26" rx="10" fill="#FEF3C7"/><circle cx="72" cy="-34" r="44" fill="#F43F5E"/><text x="72" y="-22" text-anchor="middle" fill="#FFFFFF" font-family="Be Vietnam Pro,sans-serif" font-size="30" font-weight="700">1</text>`;
        break;
      case "cafe_espresso":
        art = `<ellipse cx="0" cy="72" rx="126" ry="26" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/><path d="M-74,-34 L74,-34 L58,64 Q0,84 -58,64 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="3"/><path d="M72,-18 C108,-18 108,32 64,36" fill="none" stroke="#94A3B8" stroke-width="10" stroke-linecap="round"/><ellipse cx="0" cy="-34" rx="74" ry="16" fill="#92400E"/><path d="M-24,-62 Q-14,-86 -24,-104 M4,-64 Q14,-88 4,-108 M30,-60 Q40,-84 30,-100" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>`;
        break;
      case "mortgage_house":
        art = `<polygon points="0,-104 128,-12 -128,-12" fill="#2563EB"/><rect x="-98" y="-12" width="196" height="114" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/><rect x="-26" y="34" width="52" height="68" rx="6" fill="#F59E0B"/><rect x="-74" y="14" width="34" height="34" rx="5" fill="#DBEAFE" stroke="#93C5FD" stroke-width="2"/><rect x="40" y="14" width="34" height="34" rx="5" fill="#DBEAFE" stroke="#93C5FD" stroke-width="2"/>`;
        break;
      case "baby_crib":
        art = `<rect x="-132" y="-42" width="264" height="122" rx="16" fill="#FFFBEB" stroke="#F59E0B" stroke-width="5"/><line x1="-132" y1="36" x2="132" y2="36" stroke="#F59E0B" stroke-width="5"/>${[-96,-64,-32,0,32,64,96].map((x)=>`<line x1="${x}" y1="-42" x2="${x}" y2="36" stroke="#FCD34D" stroke-width="5"/>`).join("")}<circle cx="0" cy="-82" r="24" fill="#F43F5E" opacity=".88"/><circle cx="-46" cy="-70" r="14" fill="#38BDF8"/><circle cx="46" cy="-70" r="14" fill="#10B981"/>`;
        break;
      case "family_bridge":
        art = `<path d="M-168,64 Q-84,-64 0,64 Q84,-64 168,64" fill="none" stroke="#2563EB" stroke-width="10" stroke-linecap="round"/><line x1="-176" y1="64" x2="176" y2="64" stroke="#1E293B" stroke-width="8" stroke-linecap="round"/><circle cx="-118" cy="-16" r="28" fill="#FEF3C7" stroke="#F59E0B" stroke-width="4"/><circle cx="118" cy="-16" r="28" fill="#FFE4E6" stroke="#E11D48" stroke-width="4"/>`;
        break;
      case "stock_candle":
        art = `<rect x="-170" y="-96" width="340" height="196" rx="16" fill="#0F172A" stroke="#334155" stroke-width="2.5"/><g stroke-width="4"><line x1="-112" y1="-56" x2="-112" y2="54" stroke="#10B981"/><rect x="-126" y="-26" width="28" height="58" rx="4" fill="#10B981"/><line x1="-54" y1="-64" x2="-54" y2="42" stroke="#10B981"/><rect x="-68" y="-44" width="28" height="54" rx="4" fill="#10B981"/><line x1="6" y1="-48" x2="6" y2="72" stroke="#EF4444"/><rect x="-8" y="-22" width="28" height="68" rx="4" fill="#EF4444"/><line x1="66" y1="-16" x2="66" y2="80" stroke="#EF4444"/><rect x="52" y="4" width="28" height="54" rx="4" fill="#EF4444"/><line x1="122" y1="-72" x2="122" y2="34" stroke="#38BDF8"/><rect x="108" y="-48" width="28" height="56" rx="4" fill="#38BDF8"/></g>`;
        break;
      case "backpack_nomad":
        art = `<rect x="-82" y="-76" width="164" height="178" rx="42" fill="#2563EB" stroke="#1D4ED8" stroke-width="4"/><path d="M-36,-76 C-36,-112 36,-112 36,-76" fill="none" stroke="#1E3A8A" stroke-width="10"/><rect x="-56" y="10" width="112" height="66" rx="16" fill="#EFF6FF" stroke="#93C5FD" stroke-width="3"/><circle cx="0" cy="-26" r="22" fill="#F59E0B"/><path d="M-12,-26 L12,-26 M0,-38 L0,-14" stroke="#FFFFFF" stroke-width="3"/>`;
        break;
      case "stage_mic":
        art = `<rect x="-34" y="-102" width="68" height="106" rx="34" fill="#1E293B" stroke="#475569" stroke-width="4"/><line x1="-26" y1="-68" x2="26" y2="-68" stroke="#94A3B8" stroke-width="3"/><line x1="-26" y1="-48" x2="26" y2="-48" stroke="#94A3B8" stroke-width="3"/><path d="M-58,-28 C-58,34 58,34 58,-28" fill="none" stroke="#2563EB" stroke-width="8" stroke-linecap="round"/><line x1="0" y1="22" x2="0" y2="92" stroke="#2563EB" stroke-width="8"/><line x1="-48" y1="92" x2="48" y2="92" stroke="#1E293B" stroke-width="8" stroke-linecap="round"/>`;
        break;
      case "handshake_split":
        art = `<rect x="-158" y="-74" width="136" height="156" rx="14" fill="#EFF6FF" stroke="#2563EB" stroke-width="4"/><rect x="22" y="-74" width="136" height="156" rx="14" fill="#FEF2F2" stroke="#EF4444" stroke-width="4"/><path d="M-12,-96 L14,-34 L-10,18 L16,96" fill="none" stroke="#F59E0B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="-132" y="-36" width="84" height="12" rx="4" fill="#2563EB"/><rect x="48" y="-36" width="84" height="12" rx="4" fill="#EF4444"/>`;
        break;
      default: // compass_node
        art = `<circle cx="0" cy="0" r="96" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/><circle cx="0" cy="0" r="74" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2" stroke-dasharray="6 6"/><path d="M-64,28 Q-8,8 56,-42" fill="none" stroke="#2563EB" stroke-width="5.5" stroke-linecap="round"/><path d="M-64,28 Q0,20 66,14" fill="none" stroke="#10B981" stroke-width="5" stroke-linecap="round"/><path d="M-64,28 Q-4,44 50,56" fill="none" stroke="#F59E0B" stroke-width="4.5" stroke-dasharray="7 6" stroke-linecap="round"/><circle cx="-64" cy="28" r="8" fill="#1E293B"/><circle cx="56" cy="-42" r="7" fill="#2563EB"/><circle cx="66" cy="14" r="7" fill="#10B981"/><circle cx="50" cy="56" r="7" fill="#F59E0B"/>`;
    }

    const cls = react ? `hero-prop react-${react}` : "hero-prop";
    return `<g transform="translate(400,224)" class="${cls}">${aura}${shadow}${art}</g>`;
  }

  function scene(name, _avatarUnused, opts, caption) {
    opts = opts || {};
    const mapped = ALIAS[name] || ALIAS.viaduct;
    const envName = mapped[0];
    const objName = opts.obj || mapped[1];
    const time = (opts.cat && MOODS[opts.cat]) ? opts.cat : (opts.time || (name === "storm" ? "overcast" : name === "night" ? "night" : "day"));
    const p = MOODS[time] || MOODS.day;
    const body = envBackdrop(envName, p) + centerpiece(objName, p, opts.react || "");
    return `<svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(caption || envName)}">${body}</svg>`;
  }

  // Distinct mini thumbnail for each in-play choice card (guarantees Choices 1, 2, 3 NEVER show the same picture!)
  const PROP_TO_OBJ = {
    heart_whole: "wedding_rings", heart_cracked: "split_heart_glass", coin_stack: "runway_ledger",
    contract: "term_sheet", suitcase: "boarding_pass", diploma: "admission_letter",
    laptop: "laptop_build", compass: "compass_node",
  };
  const ZONE_TO_ENV = {
    home_desk: "studio", transit_bridge: "viaduct", office_tower: "boardroom",
    cafe_table: "cafe", campus_quad: "campus", airport_gate: "terminal",
    night_apartment: "apartment", horizon_overlook: "horizon",
  };
  const FALLBACK_CHOICE_TRIO = [
    ["boardroom", "day", "offer_letter"],
    ["cafe", "dawn", "shield_boundary"],
    ["horizon", "dusk", "compass_node"],
  ];

  function choiceThumb(choice, idx, allChoices) {
    const used = new Set();
    const pickFor = (c, i) => {
      const env = (c && c.artEnv && ALIAS[c.artEnv]) ? c.artEnv : (ZONE_TO_ENV[c && c.zone] || FALLBACK_CHOICE_TRIO[i % 3][0]);
      const mood = (c && c.mood && MOODS[c.mood]) ? c.mood : FALLBACK_CHOICE_TRIO[i % 3][1];
      let obj = (c && c.artObj) || PROP_TO_OBJ[c && c.prop] || FALLBACK_CHOICE_TRIO[i % 3][2];
      if (used.has(obj)) {
        const alts = ["shield_boundary", "compass_node", "dual_clock", "term_sheet", "secret_chat", "runway_ledger", "stage_mic", "handshake_split", "wedding_rings", "laptop_build"];
        obj = alts.find((x) => !used.has(x)) || FALLBACK_CHOICE_TRIO[i % 3][2];
      }
      used.add(obj);
      return { env, mood, obj };
    };
    const list = Array.isArray(allChoices) && allChoices.length ? allChoices : [choice];
    let picked = FALLBACK_CHOICE_TRIO[idx % 3];
    for (let i = 0; i <= idx; i++) {
      const r = pickFor(list[i] || choice, i);
      if (i === idx) picked = [r.env, r.mood, r.obj];
    }
    return scene(picked[0], null, { time: picked[1], obj: picked[2] }, "");
  }

  const COLOR = {
    rise: "#2563EB", coin: "#D97706", check: "#059669", heart: "#E11D48",
    door: "#6366F1", target: "#059669", star: "#D97706", book: "#2563EB",
    users: "#0284C7", clock: "#475569",
  };
  const ICON = {
    rise: `<path d="M4 18L10 12L14 15L20 7M20 7H15M20 7V12" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    coin: `<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 8V16M9.5 10.5H13.5C14.3 10.5 14.3 12 13.5 12H10.5C9.7 12 9.7 13.5 10.5 13.5H14.5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    check: `<path d="M4 12.5L9.5 18L20 6.5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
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
    if (/cash|money|runway|fund|fin|lev/i.test(id)) return "coin";
    if (/time|cap/i.test(id)) return "clock";
    if (/well|burn|fit|marit|bond/i.test(id)) return "heart";
    if (/net|trust|board|team/i.test(id)) return "users";
    if (/acad|study/i.test(id)) return "book";
    if (/valid|read|prep|gov|safe/i.test(id)) return "check";
    if (/flex|opt|agen/i.test(id)) return "door";
    return "rise";
  }

  function wiIcon() {
    return `<svg class="wi-icon" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#2563EB"/>
      <path d="M11 26 Q18 20 29 12" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M11 26 Q20 24 30 22" fill="none" stroke="#93C5FD" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M11 26 Q19 28 28 30" fill="none" stroke="#FDE68A" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>
      <circle cx="11" cy="26" r="3" fill="#FFFFFF"/>
    </svg>`;
  }

  function heroVisual() {
    const g1 = gid("hv1"), g2 = gid("hv2");
    return `<svg class="hero-branch-svg" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="${g1}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0B1220"/><stop offset="55%" stop-color="#131F36"/><stop offset="100%" stop-color="#1D1B2A"/>
        </linearGradient>
        <radialGradient id="${g2}" cx="72%" cy="46%" r="44%">
          <stop offset="0%" stop-color="#3B82F6" stop-opacity=".28"/><stop offset="55%" stop-color="#E05A47" stop-opacity=".12"/><stop offset="100%" stop-color="#0B1220" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="620" fill="url(#${g1})"/>
      <rect width="1200" height="620" fill="url(#${g2})"/>
      <g stroke="rgba(255,255,255,.06)" stroke-width="1">
        <line x1="0" y1="155" x2="1200" y2="155"/><line x1="0" y1="310" x2="1200" y2="310"/><line x1="0" y1="465" x2="1200" y2="465"/>
        <line x1="620" y1="0" x2="620" y2="620"/><line x1="860" y1="0" x2="860" y2="620"/><line x1="1080" y1="0" x2="1080" y2="620"/>
      </g>
      <path d="M560,340 C690,340 760,170 1120,120" fill="none" stroke="#3B82F6" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>
      <path d="M560,340 C720,340 830,315 1140,305" fill="none" stroke="#94A3B8" stroke-width="2.4" stroke-dasharray="7 8" stroke-linecap="round" opacity=".7"/>
      <path d="M560,340 C695,340 770,485 1110,515" fill="none" stroke="#E05A47" stroke-width="3.2" stroke-linecap="round" opacity=".88"/>
      <circle cx="560" cy="340" r="16" fill="#0B1220" stroke="#F8FAFC" stroke-width="3"/>
      <circle cx="560" cy="340" r="6" fill="#3B82F6"/>
      <circle cx="810" cy="212" r="7" fill="#3B82F6"/>
      <circle cx="965" cy="148" r="9" fill="#0B1220" stroke="#60A5FA" stroke-width="2.5"/>
      <circle cx="835" cy="442" r="7" fill="#E05A47"/>
      <circle cx="980" cy="492" r="9" fill="#0B1220" stroke="#F07167" stroke-width="2.5"/>
    </svg>`;
  }

  function stepVisual(step) {
    if (step === 1) {
      return `<svg class="step-svg" viewBox="0 0 280 140" aria-hidden="true">
        <rect width="280" height="140" rx="12" fill="#0F172A"/>
        <rect x="34" y="24" width="60" height="92" rx="6" fill="#1E293B" stroke="#334155" stroke-width="1.5"/>
        <rect x="110" y="18" width="60" height="104" rx="6" fill="#1D4ED8" fill-opacity=".26" stroke="#3B82F6" stroke-width="2"/>
        <rect x="186" y="24" width="60" height="92" rx="6" fill="#1E293B" stroke="#E05A47" stroke-opacity=".55" stroke-width="1.5"/>
        <circle cx="140" cy="70" r="12" fill="#3B82F6"/>
        <path d="M135 70h10M141 66l4 4-4 4" stroke="#FFF" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    }
    if (step === 2) {
      return `<svg class="step-svg" viewBox="0 0 280 140" aria-hidden="true">
        <rect width="280" height="140" rx="12" fill="#0F172A"/>
        <path d="M36 72 H112" stroke="#94A3B8" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M112 72 Q158 72 228 34" fill="none" stroke="#3B82F6" stroke-width="3" stroke-linecap="round"/>
        <path d="M112 72 Q158 72 228 108" fill="none" stroke="#E05A47" stroke-width="3" stroke-linecap="round"/>
        <circle cx="112" cy="72" r="9" fill="#F8FAFC"/>
        <circle cx="228" cy="34" r="7" fill="#3B82F6"/>
        <circle cx="228" cy="108" r="7" fill="#E05A47"/>
      </svg>`;
    }
    return `<svg class="step-svg" viewBox="0 0 280 140" aria-hidden="true">
      <rect width="280" height="140" rx="12" fill="#0F172A"/>
      <rect x="44" y="34" width="84" height="72" rx="8" fill="#10B981" fill-opacity=".16" stroke="#10B981" stroke-width="1.8"/>
      <rect x="152" y="34" width="84" height="72" rx="8" fill="#E05A47" fill-opacity=".16" stroke="#E05A47" stroke-width="1.8"/>
      <path d="M68 70l12 12 24-24" fill="none" stroke="#34D399" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M178 58l32 24M210 58l-32 24" fill="none" stroke="#F07167" stroke-width="2.8" stroke-linecap="round"/>
    </svg>`;
  }

  window.WhatIfArt = { NAMES, COLOR, scene, choiceThumb, icon, kindOf, wiIcon, heroVisual, stepVisual };
})();
