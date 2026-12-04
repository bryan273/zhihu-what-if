/* WHAT IF? v6 Expressive Daylight Story Visual Engine.
 * Bright, immediately readable illustrated story centerpieces (viewBox 800x460) that react live on hover & outcome.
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
    crossroads: ["viaduct", "compass_node"],
    fly: ["terminal", "boarding_pass"],
    newcity: ["viaduct", "keycard_lease"],
    paperwork: ["consulate", "visa_dossier"],
    letter: ["office", "offer_letter"],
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

  function envBackdrop(envName, p, time) {
    const sg = gid("sky"), glow = gid("gl");
    const isNight = false;
    const sunEl = isNight
      ? `<circle cx="670" cy="76" r="24" fill="#FEF3C7"/><circle cx="681" cy="69" r="22" fill="${p.sky1}"/>`
      : `<circle cx="670" cy="82" r="34" fill="${p.sun}" opacity=".55"/>`;

    let bg = "";
    if (envName === "terminal" || envName === "viaduct" || envName === "horizon") {
      bg = `
        <path d="M0,305 Q200,270 400,295 T800,280 L800,340 L0,340 Z" fill="${isNight ? "#1A2740" : "#D4E1F5"}" opacity=".75"/>
        <path d="M120,340 Q320,278 680,190" fill="none" stroke="${p.accent}" stroke-width="2.5" stroke-dasharray="6 7" opacity=".45"/>
        <rect x="70" y="215" width="46" height="125" rx="4" fill="${isNight ? "#223354" : "#CBD9EE"}" opacity=".65"/>
        <rect x="690" y="195" width="54" height="145" rx="4" fill="${isNight ? "#223354" : "#CBD9EE"}" opacity=".65"/>`;
    } else if (envName === "campus" || envName === "consulate" || envName === "archive") {
      bg = `
        <rect x="115" y="110" width="570" height="230" rx="8" fill="${isNight ? "#1E2D49" : "#FFFFFF"}" fill-opacity="${isNight ? ".45" : ".55"}" stroke="${p.deskLine}"/>
        ${[160, 260, 540, 640].map((x) => `<rect x="${x}" y="120" width="24" height="220" rx="3" fill="${isNight ? "#2A3D61" : "#DCE6F5"}" opacity=".75"/>`).join("")}
        <polygon points="100,112 400,52 700,112" fill="${isNight ? "#283A5C" : "#D1DFF2"}" opacity=".7"/>`;
    } else {
      // Modern windowed office / studio / lab / apartment skyline
      bg = `
        <rect x="88" y="62" width="624" height="238" rx="14" fill="${isNight ? "#152136" : "#FFFFFF"}" fill-opacity="${isNight ? ".7" : ".65"}" stroke="${p.deskLine}" stroke-width="2"/>
        ${[130, 195, 255, 515, 575, 635].map((x, i) => `<rect x="${x}" y="${190 - (i % 3) * 28}" width="44" height="${110 + (i % 3) * 28}" rx="4" fill="${isNight ? "#233657" : "#D6E2F3"}" opacity=".78"/>`).join("")}
        <line x1="88" y1="210" x2="712" y2="210" stroke="${p.deskLine}" stroke-width="1.5" opacity=".6"/>`;
    }

    return `
      <defs>
        <linearGradient id="${sg}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.sky1}"/><stop offset="100%" stop-color="${p.sky2}"/>
        </linearGradient>
        <radialGradient id="${glow}" cx="50%" cy="48%" r="44%">
          <stop offset="0%" stop-color="${p.accent}" stop-opacity=".18"/><stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="460" fill="url(#${sg})"/>
      ${sunEl}
      ${bg}
      <!-- Clean desk / ground plane -->
      <rect y="330" width="800" height="130" fill="${p.desk}"/>
      <line x1="0" y1="330" x2="800" y2="330" stroke="${p.deskLine}" stroke-width="2"/>
      <circle cx="400" cy="220" r="210" fill="url(#${glow})"/>`;
  }

  // ---------- Large, Clear, Recognizable Central Story Props ----------
  function centerpiece(obj, p, react) {
    const auraColor =
      react === "up" || react === "high" ? "#10B981" :
      react === "down" || react === "low" ? "#F59E0B" :
      "#2563EB";
    const aura = react
      ? `<circle cx="0" cy="-6" r="158" fill="${auraColor}" opacity=".13" class="hero-aura"/>`
      : "";
    const shadow = `<ellipse cx="0" cy="118" rx="165" ry="22" fill="rgba(15,23,42,.14)"/>`;
    let art = "";

    switch (obj) {
      case "boarding_pass":
        art = `
          <!-- Oversized International Boarding Pass + Route Plane -->
          <g transform="rotate(-3)">
            <rect x="-175" y="-82" width="350" height="168" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
            <rect x="-175" y="-82" width="350" height="40" rx="18" fill="#2563EB"/>
            <rect x="-175" y="-56" width="350" height="14" fill="#2563EB"/>
            <text x="-148" y="-55" fill="#FFFFFF" font-family="Be Vietnam Pro,sans-serif" font-size="14" font-weight="700" letter-spacing="1.5">BOARDING PASS · INTL</text>
            <line x1="76" y1="-42" x2="76" y2="86" stroke="#CBD5E1" stroke-width="2.5" stroke-dasharray="6 6"/>
            <rect x="-148" y="-14" width="76" height="32" rx="6" fill="#EFF6FF"/>
            <text x="-110" y="7" text-anchor="middle" fill="#1E40AF" font-family="Be Vietnam Pro,sans-serif" font-size="17" font-weight="700">HOME</text>
            <path d="M-56,2 L-4,2 M-14,-6 L-4,2 L-14,10" stroke="#2563EB" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            <rect x="8" y="-14" width="56" height="32" rx="6" fill="#ECFDF5"/>
            <text x="36" y="7" text-anchor="middle" fill="#065F46" font-family="Be Vietnam Pro,sans-serif" font-size="16" font-weight="700">DEST</text>
            <rect x="-148" y="34" width="142" height="10" rx="5" fill="#E2E8F0"/>
            <rect x="-148" y="54" width="96" height="8" rx="4" fill="#CBD5E1"/>
            <!-- Barcode stub -->
            <g fill="#1E293B">${[96,104,110,118,124,132,140,146,154].map((x,i)=>`<rect x="${x}" y="-14" width="${i%2?3:5}" height="76" rx="1"/>`).join("")}</g>
          </g>`;
        break;

      case "visa_dossier":
        art = `
          <!-- Passport + Official Visa Clearance Dossier -->
          <rect x="-148" y="-96" width="210" height="186" rx="14" fill="#1E3A8A" stroke="#1E40AF" stroke-width="2.5"/>
          <circle cx="-43" cy="-12" r="34" fill="none" stroke="#FBBF24" stroke-width="2.5"/>
          <ellipse cx="-43" cy="-12" rx="16" ry="34" fill="none" stroke="#FBBF24" stroke-width="1.8"/>
          <line x1="-77" y1="-12" x2="-9" y2="-12" stroke="#FBBF24" stroke-width="1.8"/>
          <text x="-43" y="54" text-anchor="middle" fill="#FDE68A" font-family="Be Vietnam Pro,sans-serif" font-size="14" font-weight="700" letter-spacing="2">PASSPORT</text>
          <!-- Overlapping Visa Document & Stamp -->
          <g transform="translate(56, 16) rotate(4)">
            <rect x="-92" y="-78" width="184" height="156" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
            <rect x="-70" y="-54" width="76" height="12" rx="4" fill="#2563EB"/>
            <rect x="-70" y="-32" width="140" height="8" rx="4" fill="#E2E8F0"/>
            <rect x="-70" y="-16" width="114" height="8" rx="4" fill="#E2E8F0"/>
            <circle cx="34" cy="30" r="32" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
            <text x="34" y="35" text-anchor="middle" fill="#B45309" font-family="Be Vietnam Pro,sans-serif" font-size="12" font-weight="700">VISA</text>
          </g>`;
        break;

      case "offer_letter":
        art = `
          <!-- Crisp Offer Contract & Compensation Comparison -->
          <rect x="-140" y="-108" width="280" height="214" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
          <rect x="-112" y="-82" width="108" height="14" rx="5" fill="#1E293B"/>
          <rect x="-112" y="-56" width="224" height="9" rx="4" fill="#E2E8F0"/>
          <rect x="-112" y="-38" width="186" height="9" rx="4" fill="#E2E8F0"/>
          <!-- Offer package highlight card -->
          <rect x="-112" y="-12" width="224" height="58" rx="10" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/>
          <rect x="-94" y="6" width="84" height="10" rx="5" fill="#2563EB"/>
          <rect x="-94" y="24" width="128" height="8" rx="4" fill="#93C5FD"/>
          <circle cx="82" cy="17" r="16" fill="#10B981"/>
          <path d="M74,17 L80,23 L91,11" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <!-- Signature line -->
          <path d="M-104,76 Q-68,58 -40,76 T24,70" fill="none" stroke="#2563EB" stroke-width="3" stroke-linecap="round"/>
          <line x1="-112" y1="86" x2="112" y2="86" stroke="#CBD5E1" stroke-width="2"/>`;
        break;

      case "runway_ledger":
        art = `
          <!-- Startup Runway Dashboard & Cash Gauge -->
          <rect x="-175" y="-96" width="350" height="196" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
          <text x="-148" y="-60" fill="#64748B" font-family="Be Vietnam Pro,sans-serif" font-size="13" font-weight="700">CASH RUNWAY &amp; TRACTION</text>
          <!-- Runway bar -->
          <rect x="-148" y="-42" width="296" height="22" rx="11" fill="#F1F5F9"/>
          <rect x="-148" y="-42" width="178" height="22" rx="11" fill="#F59E0B"/>
          <!-- Mini growth bars -->
          <rect x="-140" y="38" width="34" height="34" rx="6" fill="#DBEAFE"/>
          <rect x="-92" y="24" width="34" height="48" rx="6" fill="#93C5FD"/>
          <rect x="-44" y="10" width="34" height="62" rx="6" fill="#3B82F6"/>
          <rect x="4" y="2" width="34" height="70" rx="6" fill="#10B981"/>
          <!-- Trend curve -->
          <path d="M62,62 L94,48 L122,52 L148,16" fill="none" stroke="#10B981" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="148" cy="16" r="6" fill="#10B981"/>`;
        break;

      case "laptop_build":
        art = `
          <!-- Modern Studio Laptop + Live Launch UI -->
          <rect x="-156" y="-98" width="312" height="186" rx="14" fill="#1E293B" stroke="#334155" stroke-width="3"/>
          <rect x="-142" y="-84" width="284" height="158" rx="8" fill="#F8FAFC"/>
          <!-- App UI inside screen -->
          <rect x="-126" y="-68" width="96" height="14" rx="5" fill="#2563EB"/>
          <rect x="-126" y="-44" width="184" height="9" rx="4" fill="#CBD5E1"/>
          <rect x="-126" y="-26" width="142" height="9" rx="4" fill="#E2E8F0"/>
          <rect x="-126" y="0" width="82" height="58" rx="8" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="2"/>
          <rect x="-32" y="0" width="82" height="58" rx="8" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/>
          <rect x="62" y="0" width="64" height="58" rx="8" fill="#FEF3C7" stroke="#FDE68A" stroke-width="2"/>
          <!-- Laptop base -->
          <polygon points="-188,88 188,88 168,108 -168,108" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2"/>`;
        break;

      case "admission_letter":
        art = `
          <!-- University Admission Dossier & Golden Scholarship Seal -->
          <rect x="-148" y="-102" width="296" height="204" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
          <!-- Academic mortarboard crest -->
          <polygon points="0,-78 46,-58 0,-38 -46,-58" fill="#2563EB"/>
          <path d="M-26,-48 L-26,-30 Q0,-18 26,-30 L26,-48" fill="#1D4ED8"/>
          <rect x="-98" y="-4" width="196" height="12" rx="5" fill="#1E293B"/>
          <rect x="-78" y="20" width="156" height="8" rx="4" fill="#CBD5E1"/>
          <rect x="-58" y="38" width="116" height="8" rx="4" fill="#E2E8F0"/>
          <!-- Scholarship ribbon seal -->
          <circle cx="88" cy="54" r="28" fill="#FEF3C7" stroke="#F59E0B" stroke-width="3"/>
          <polygon points="88,38 93,49 105,50 96,58 98,70 88,64 78,70 80,58 71,50 83,49" fill="#F59E0B"/>`;
        break;

      case "thesis_volume":
        art = `
          <!-- Open Academic Book & Research Tabs -->
          <path d="M-164,-78 Q-82,-96 0,-70 Q82,-96 164,-78 L164,86 Q82,68 0,94 Q-82,68 -164,86 Z" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.5"/>
          <line x1="0" y1="-70" x2="0" y2="94" stroke="#CBD5E1" stroke-width="2.5"/>
          <rect x="-136" y="-46" width="106" height="12" rx="4" fill="#2563EB"/>
          <rect x="-136" y="-22" width="96" height="8" rx="4" fill="#CBD5E1"/>
          <rect x="-136" y="-6" width="104" height="8" rx="4" fill="#E2E8F0"/>
          <rect x="-136" y="10" width="84" height="8" rx="4" fill="#E2E8F0"/>
          <rect x="28" y="-46" width="106" height="58" rx="8" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/>
          <path d="M44,-6 L68,-26 L94,-16 L118,-34" fill="none" stroke="#2563EB" stroke-width="3" stroke-linecap="round"/>
          <rect x="28" y="26" width="96" height="8" rx="4" fill="#CBD5E1"/>
          <rect x="28" y="42" width="76" height="8" rx="4" fill="#E2E8F0"/>`;
        break;

      case "term_sheet":
      case "contract_scroll":
        art = `
          <!-- Co-founder Equity & Term Sheet -->
          <rect x="-158" y="-102" width="316" height="204" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
          <rect x="-158" y="-102" width="316" height="32" rx="16" fill="#1E293B"/>
          <text x="-132" y="-81" fill="#F8FAFC" font-family="Be Vietnam Pro,sans-serif" font-size="13" font-weight="700">AGREEMENT &amp; EQUITY</text>
          <!-- Pie / split ring -->
          <circle cx="-72" cy="18" r="52" fill="#EFF6FF" stroke="#2563EB" stroke-width="14" stroke-dasharray="196 130"/>
          <circle cx="-72" cy="18" r="52" fill="none" stroke="#10B981" stroke-width="14" stroke-dasharray="90 236" stroke-dashoffset="-196"/>
          <!-- Terms bars -->
          <rect x="12" y="-34" width="122" height="24" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/>
          <rect x="24" y="-26" width="76" height="8" rx="4" fill="#B45309"/>
          <rect x="12" y="4" width="118" height="10" rx="5" fill="#CBD5E1"/>
          <rect x="12" y="24" width="98" height="10" rx="5" fill="#E2E8F0"/>
          <rect x="12" y="44" width="110" height="10" rx="5" fill="#E2E8F0"/>`;
        break;

      case "dual_clock":
        art = `
          <!-- Dual Timezone / Competing Deadlines Clocks -->
          <circle cx="-84" cy="0" r="78" fill="#FFFFFF" stroke="#2563EB" stroke-width="5"/>
          <line x1="-84" y1="0" x2="-84" y2="-44" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/>
          <line x1="-84" y1="0" x2="-48" y2="16" stroke="#2563EB" stroke-width="4" stroke-linecap="round"/>
          <circle cx="-84" cy="0" r="6" fill="#2563EB"/>
          <circle cx="84" cy="0" r="78" fill="#FFFFFF" stroke="#F59E0B" stroke-width="5"/>
          <line x1="84" y1="0" x2="112" y2="-34" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/>
          <line x1="84" y1="0" x2="62" y2="38" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
          <circle cx="84" cy="0" r="6" fill="#F59E0B"/>`;
        break;

      case "keycard_lease":
        art = `
          <!-- City Relocation Keycard & Lease Blueprint -->
          <rect x="-164" y="-86" width="328" height="178" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
          <rect x="-136" y="-56" width="60" height="44" rx="8" fill="#F59E0B"/>
          <rect x="-56" y="-52" width="164" height="14" rx="5" fill="#1E293B"/>
          <rect x="-56" y="-28" width="112" height="9" rx="4" fill="#94A3B8"/>
          <path d="M-136,48 L-40,48 L-40,12 L52,12 L52,48 L136,48" fill="none" stroke="#2563EB" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="52" cy="12" r="7" fill="#10B981"/>`;
        break;

      default: // compass_node
        art = `
          <!-- Interactive Decision Compass & Diverging Paths -->
          <circle cx="0" cy="0" r="96" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>
          <circle cx="0" cy="0" r="74" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2" stroke-dasharray="6 6"/>
          <path d="M-64,28 Q-8,8 56,-42" fill="none" stroke="#2563EB" stroke-width="5.5" stroke-linecap="round"/>
          <path d="M-64,28 Q0,20 66,14" fill="none" stroke="#10B981" stroke-width="5" stroke-linecap="round"/>
          <path d="M-64,28 Q-4,44 50,56" fill="none" stroke="#F59E0B" stroke-width="4.5" stroke-dasharray="7 6" stroke-linecap="round"/>
          <circle cx="-64" cy="28" r="8" fill="#1E293B"/>
          <circle cx="56" cy="-42" r="7" fill="#2563EB"/>
          <circle cx="66" cy="14" r="7" fill="#10B981"/>
          <circle cx="50" cy="56" r="7" fill="#F59E0B"/>`;
    }

    const cls = react ? `hero-prop react-${react}` : "hero-prop";
    return `<g transform="translate(400,224)" class="${cls}">${aura}${shadow}${art}</g>`;
  }

  function scene(name, _avatarUnused, opts, caption) {
    opts = opts || {};
    const mapped = ALIAS[name] || ALIAS.viaduct;
    const envName = mapped[0];
    const objName = opts.obj || mapped[1];
    const time = opts.time || (name === "storm" ? "overcast" : name === "night" ? "night" : "day");
    const p = MOODS[time] || MOODS.day;
    const body = envBackdrop(envName, p, time) + centerpiece(objName, p, opts.react || "");
    return `<svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(caption || envName)}">${body}</svg>`;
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
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#2563EB"/>
      <path d="M11 26 Q18 20 29 12" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M11 26 Q20 24 30 22" fill="none" stroke="#93C5FD" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M11 26 Q19 28 28 30" fill="none" stroke="#FDE68A" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>
      <circle cx="11" cy="26" r="3" fill="#FFFFFF"/>
    </svg>`;
  }

  window.WhatIfArt = { NAMES, COLOR, scene, icon, kindOf, wiIcon };
})();
