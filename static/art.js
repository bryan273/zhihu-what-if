/* WHAT IF? 2D scene kit. Every scene is code-drawn SVG (viewBox 800x450) with CSS animation classes from game.css.
   Templates take the player's avatar, so the same character walks through every scene. No photos, no external art. */
(function () {
  const C = {
    ink: "#1d2433", blue: "#1772F6", blueD: "#0f56c4", sun: "#FFC94A", mint: "#3CCB9A", coral: "#FF6B6B", plum: "#7B61FF",
    wall: "#E6EEFC", wall2: "#D6E2F8", floor: "#C3D1EE", wood: "#E9AE72", woodD: "#C9874F", paper: "#FFFFFF", pants: "#2E3A59", shadow: "rgba(29,36,51,.14)",
  };
  const SKY = {
    day: ["#9ED4FF", "#E6F4FF"], dusk: ["#FF9E7A", "#7C74E0"], night: ["#141C45", "#38418C"], dawn: ["#FFD39A", "#9CC7FF"],
  };
  let uid = 0;
  let REACT = null;   // the player's face after a choice (happy / worried), set per render
  const id = (p) => p + (++uid);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- avatar ----------
  const SKINS = ["#F6D3B8", "#E9B48E", "#C98B60", "#8B5A3C"];
  const HAIRC = ["#2A2433", "#5B3A29", "#B5651D", "#E3C16F"];
  const TOPS = ["#1772F6", "#3CCB9A", "#FF6B6B", "#7B61FF", "#FFB020", "#14B8C4"];
  const HAIRS = ["short", "bob", "bun", "curly", "long", "buzz"];
  const AVATARS = [
    { skin: 0, hair: "bob", hc: 0, top: 0 }, { skin: 2, hair: "short", hc: 0, top: 1 }, { skin: 1, hair: "bun", hc: 1, top: 2 },
    { skin: 3, hair: "curly", hc: 0, top: 3 }, { skin: 0, hair: "long", hc: 2, top: 5 }, { skin: 2, hair: "buzz", hc: 1, top: 4 },
  ];
  function av(a) { a = a || AVATARS[0]; return { skin: SKINS[a.skin] || SKINS[0], hc: HAIRC[a.hc] || HAIRC[0], top: TOPS[a.top] || TOPS[0], hair: a.hair || "bob" }; }

  function hairBack(h, c) {
    if (h === "long") return `<path d="M-30,-168 Q-34,-118 -26,-96 L26,-96 Q34,-118 30,-168 Z" fill="${c}"/>`;
    if (h === "bob") return `<path d="M-31,-170 Q-34,-136 -28,-124 L28,-124 Q34,-136 31,-170 Z" fill="${c}"/>`;
    return "";
  }
  function hairFront(h, c) {
    switch (h) {
      case "short": return `<path d="M-27,-166 Q-24,-194 2,-193 Q27,-191 28,-164 Q14,-176 -4,-174 Q-18,-172 -27,-160 Z" fill="${c}"/>`;
      case "bun": return `<circle cx="0" cy="-196" r="11" fill="${c}"/><path d="M-27,-160 Q-26,-190 0,-190 Q26,-190 27,-160 Q16,-176 0,-176 Q-16,-176 -27,-160 Z" fill="${c}"/>`;
      case "curly": return `<g fill="${c}"><circle cx="-20" cy="-176" r="11"/><circle cx="-4" cy="-186" r="12"/><circle cx="13" cy="-184" r="11"/><circle cx="24" cy="-170" r="9"/><circle cx="-27" cy="-162" r="8"/></g>`;
      case "long": return `<path d="M-28,-158 Q-26,-192 0,-192 Q26,-192 28,-158 Q12,-178 -6,-172 Q-18,-168 -28,-158 Z" fill="${c}"/>`;
      case "buzz": return `<path d="M-26,-164 Q-22,-188 0,-188 Q22,-188 26,-164 Q12,-174 0,-174 Q-12,-174 -26,-164 Z" fill="${c}" opacity=".9"/>`;
      default: return `<path d="M-30,-160 Q-28,-194 0,-193 Q28,-194 30,-160 Q20,-178 2,-178 Q-12,-170 -30,-160 Z" fill="${c}"/>`;
    }
  }
  function mouth(m) {
    if (m === "happy") return `<path d="M-8,-150 Q0,-141 8,-150" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    if (m === "worried") return `<path d="M-7,-145 Q0,-151 7,-145" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    if (m === "wow") return `<ellipse cx="0" cy="-147" rx="4" ry="5" fill="${C.ink}"/>`;
    return `<path d="M-6,-147 L6,-147" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`;
  }
  const ARMS = {
    stand: [[-28, -120, -34, -92, -32, -66], [28, -120, 34, -92, 32, -66]],
    wave: [[-28, -120, -34, -92, -32, -66], [28, -120, 48, -140, 52, -172]],
    cheer: [[-28, -120, -50, -146, -56, -176], [28, -120, 50, -146, 56, -176]],
    think: [[-28, -120, -34, -92, -32, -66], [28, -120, 30, -100, 12, -138]],
    worry: [[-28, -120, -34, -92, -32, -66], [28, -120, 44, -150, 18, -180]],
    phone: [[-28, -120, -34, -92, -32, -66], [28, -120, 36, -104, 22, -150]],
    hold: [[-28, -120, -26, -96, -8, -96], [28, -120, 26, -96, 8, -96]],
    type: [[-28, -120, -30, -96, -14, -84], [28, -120, 30, -96, 14, -84]],
    point: [[-28, -120, -34, -92, -32, -66], [28, -120, 56, -122, 84, -128]],
    talk: [[-28, -120, -34, -92, -32, -66], [28, -120, 40, -100, 46, -112]],
  };
  /** person: origin = feet centre. opts {pose, mood, a (avatar index or object), s scale, flip, walk, sit, top, cls, other} */
  function person(x, y, o) {
    o = o || {};
    const A = o.other ? o.other : av(o.a);
    const top = o.top || A.top;
    const s = o.s || 1.22, pose = o.pose || "stand";
    const arms = ARMS[pose] || ARMS.stand;
    const arm = (p, k) => `<path class="${o.armcls && k === 1 ? o.armcls : ""}" d="M${p[0]},${p[1]} Q${p[2]},${p[3]} ${p[4]},${p[5]}" stroke="${top}" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="${p[4]}" cy="${p[5]}" r="7.5" fill="${A.skin}"/>`;
    const legs = o.sit ? "" :
      o.walk ? `<g class="a-legl"><path d="M-11,-62 L-11,-6" stroke="${C.pants}" stroke-width="17" stroke-linecap="round"/><ellipse cx="-9" cy="-3" rx="12" ry="6" fill="${C.ink}"/></g><g class="a-legr"><path d="M11,-62 L11,-6" stroke="${C.pants}" stroke-width="17" stroke-linecap="round"/><ellipse cx="13" cy="-3" rx="12" ry="6" fill="${C.ink}"/></g>` :
      `<path d="M-11,-62 L-11,-6 M11,-62 L11,-6" stroke="${C.pants}" stroke-width="17" stroke-linecap="round"/><ellipse cx="-12" cy="-3" rx="12" ry="6" fill="${C.ink}"/><ellipse cx="12" cy="-3" rx="12" ry="6" fill="${C.ink}"/>`;
    const tr = `translate(${x},${y}) scale(${o.flip ? -s : s},${s})`;
    return `<g transform="${tr}"><g class="${o.cls || "a-bob"}">
      ${o.noshadow || o.sit ? "" : `<ellipse cx="0" cy="0" rx="40" ry="8" fill="${C.shadow}"/>`}
      ${legs}
      ${hairBack(A.hair, A.hc)}
      <rect x="-30" y="-130" width="60" height="76" rx="22" fill="${top}"/>
      <rect x="-7" y="-136" width="14" height="10" rx="4" fill="${A.skin}"/>
      ${arm(arms[0], 0)}${arm(arms[1], 1)}
      <circle cx="0" cy="-160" r="27" fill="${A.skin}"/>
      ${hairFront(A.hair, A.hc)}
      <g class="a-blink"><ellipse cx="-9" cy="-160" rx="3.4" ry="4.4" fill="${C.ink}"/><ellipse cx="9" cy="-160" rx="3.4" ry="4.4" fill="${C.ink}"/></g>
      <circle cx="-16" cy="-150" r="4.5" fill="#FF8FA3" opacity=".45"/><circle cx="16" cy="-150" r="4.5" fill="#FF8FA3" opacity=".45"/>
      ${mouth(REACT && !o.other ? REACT : o.mood)}
      ${pose === "phone" ? `<rect x="14" y="-170" width="15" height="26" rx="4" fill="${C.ink}"/>` : ""}
    </g></g>`;
  }
  const OTHERS = [
    { skin: "#E9B48E", hc: "#2A2433", top: "#5B6B8C", hair: "short" }, { skin: "#C98B60", hc: "#2A2433", top: "#9B7BD8", hair: "bun" },
    { skin: "#F6D3B8", hc: "#B5651D", top: "#3B9C7E", hair: "long" }, { skin: "#8B5A3C", hc: "#2A2433", top: "#E07A5F", hair: "curly" },
  ];
  const npc = (x, y, i, o) => person(x, y, Object.assign({ other: OTHERS[i % OTHERS.length] }, o || {}));

  // ---------- Wi, the guide ----------
  function wi(x, y, s, mood) {
    s = s || 1;
    return `<g transform="translate(${x},${y}) scale(${s})"><g class="a-float">
      <path d="M0,-58 Q4,-72 14,-74" stroke="${C.blueD}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="16" cy="-75" r="7" fill="${C.sun}"/>
      <path d="M-40,-10 Q-44,-56 0,-58 Q44,-56 40,-10 Q38,14 0,14 Q-38,14 -40,-10 Z" fill="${C.blue}"/>
      <path d="M-28,-36 Q-22,-50 -6,-50" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none" stroke-linecap="round"/>
      <g class="a-blink"><ellipse cx="-13" cy="-22" rx="8" ry="10" fill="#fff"/><ellipse cx="13" cy="-22" rx="8" ry="10" fill="#fff"/><circle cx="-11" cy="-20" r="4.5" fill="${C.ink}"/><circle cx="15" cy="-20" r="4.5" fill="${C.ink}"/></g>
      ${mood === "worried" ? `<path d="M-7,-2 Q0,-7 7,-2" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<path d="M-8,-5 Q0,3 8,-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`}
    </g></g>`;
  }

  // ---------- backgrounds ----------
  function sky(t, h) {
    const g = id("sky"); const [a, b] = SKY[t] || SKY.day;
    let extra = "";
    if (t === "night") extra = `<g fill="#fff">${[[80, 40], [190, 80], [320, 30], [470, 70], [600, 40], [720, 90], [260, 110], [660, 130]].map(([x, y], i) => `<circle class="a-twinkle" style="animation-delay:${i * .4}s" cx="${x}" cy="${y}" r="2"/>`).join("")}</g><circle cx="690" cy="70" r="26" fill="#FFF3C4"/><circle cx="702" cy="62" r="24" fill="${a}"/>`;
    else if (t === "dusk") extra = `<circle cx="640" cy="${Math.min(h - 70, 300)}" r="44" fill="#FFD27A" opacity=".85"/>`;
    else extra = `<circle cx="680" cy="72" r="34" fill="#FFE07A"/>` + cloud(120, 70, 1, "a-drift") + cloud(460, 50, .8, "a-drift2");
    return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="${h}" fill="url(#${g})"/>${extra}`;
  }
  function cloud(x, y, s, cls) {
    return `<g class="${cls || ""}"><g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity=".92"><ellipse cx="0" cy="0" rx="42" ry="18"/><ellipse cx="-24" cy="4" rx="26" ry="14"/><ellipse cx="26" cy="5" rx="28" ry="13"/><ellipse cx="4" cy="-12" rx="24" ry="16"/></g></g>`;
  }
  function skyline(y, color, seed, cls) {
    let x = -20, out = ""; let r = seed || 7;
    const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    while (x < 840) {
      const w = 40 + rnd() * 50, h = 60 + rnd() * 120;
      out += `<rect x="${x.toFixed(0)}" y="${(y - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3"/>`;
      x += w + 6;
    }
    return `<g class="${cls || ""}" fill="${color}">${out}</g>`;
  }
  function windows(y, seed, t) {
    if (t !== "night" && t !== "dusk") return "";
    let r = seed || 3, out = "";
    const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    for (let i = 0; i < 40; i++) out += `<rect x="${(rnd() * 800).toFixed(0)}" y="${(y - 20 - rnd() * 140).toFixed(0)}" width="6" height="8" fill="#FFE48A" opacity="${(.5 + rnd() * .5).toFixed(2)}"/>`;
    return out;
  }
  function room(t, o) {
    o = o || {};
    const win = o.nowin ? "" : `<g><rect x="${o.wx || 480}" y="50" width="250" height="170" rx="12" fill="#fff"/><svg x="${(o.wx || 480) + 8}" y="58" width="234" height="154" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice">${sky(t, 450)}${skyline(450, t === "night" ? "#2A3270" : "#A9BEE8", 11)}${windows(450, 5, t)}</svg><path d="M${(o.wx || 480) + 125},58 V212 M${(o.wx || 480) + 8},135 H${(o.wx || 480) + 242}" stroke="#fff" stroke-width="6"/></g>`;
    const n = t === "night";
    const deco = o.nodeco ? "" : `<rect x="${o.wx ? 60 : 70}" y="70" width="86" height="66" rx="6" fill="${n ? "#5A64A8" : "#fff"}"/><rect x="${o.wx ? 68 : 78}" y="78" width="70" height="50" rx="3" fill="${n ? "#7C86C8" : "#BFE0D0"}"/><path d="M${o.wx ? 72 : 82},124 l18,-20 l14,12 l12,-8 l20,16z" fill="${n ? "#9AA3DE" : "#7CC79A"}"/>`;
    return `<rect width="800" height="450" fill="${n ? "#3F4A8A" : C.wall}"/>${deco}${win}<rect y="330" width="800" height="120" fill="${n ? "#2F3870" : C.floor}"/><rect y="326" width="800" height="8" fill="${n ? "#2A3266" : C.wall2}"/><ellipse cx="400" cy="400" rx="300" ry="30" fill="${n ? "#3A4480" : "#B3C3E6"}"/>`;
  }
  function street(t, o) {
    o = o || {};
    return `${sky(t, 360)}${skyline(330, t === "night" ? "#2A3270" : "#B9CCF2", 21, o.move ? "a-pan-slow" : "")}${skyline(345, t === "night" ? "#202766" : "#93AEE6", 4, o.move ? "a-pan" : "")}${windows(340, 9, t)}<rect y="330" width="800" height="120" fill="${t === "night" ? "#3B4380" : "#B8C3DA"}"/><rect y="330" width="800" height="14" fill="${t === "night" ? "#4A5394" : "#D3DBEC"}"/><g class="${o.move ? "a-pan" : ""}">${[0, 160, 320, 480, 640, 800].map((x) => `<rect x="${x}" y="392" width="70" height="8" rx="4" fill="#fff" opacity=".7"/>`).join("")}</g>`;
  }
  function hills(t) {
    return `${sky(t, 450)}<path d="M0,300 Q160,230 330,280 T800,260 V450 H0Z" fill="${t === "night" ? "#2E3B7A" : t === "dusk" ? "#8E7FD6" : "#9ED9A9"}"/><path d="M0,340 Q200,300 420,330 T800,320 V450 H0Z" fill="${t === "night" ? "#26306B" : t === "dusk" ? "#6E64C2" : "#79C78C"}"/>`;
  }

  // ---------- props ----------
  const chair = (x, y, col) => `<rect x="${x - 40}" y="${y - 120}" width="80" height="110" rx="20" fill="${col || "#5B6B8C"}"/>`;
  const sitAt = (x, deskY, o) => chair(x, deskY + 10) + person(x, deskY + 74, Object.assign({ sit: true }, o));
  const desk = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="16" rx="6" fill="${C.wood}"/><rect x="${x + 14}" y="${y + 16}" width="12" height="${330 - y + 10}" fill="${C.woodD}"/><rect x="${x + w - 26}" y="${y + 16}" width="12" height="${330 - y + 10}" fill="${C.woodD}"/>`;
  function laptop(x, y, screen, glow) {
    return `<g transform="translate(${x},${y})"><rect x="-62" y="-80" width="124" height="80" rx="8" fill="${C.ink}"/><rect x="-55" y="-73" width="110" height="66" rx="4" fill="${glow || "#DCE9FF"}"/><g transform="translate(-55,-73)">${screen || ""}</g><path d="M-76,0 H76 L68,8 H-68Z" fill="#7C8AA8"/></g>`;
  }
  function phone(x, y, s, buzz) {
    return `<g transform="translate(${x},${y}) scale(${s || 1})"><g class="${buzz ? "a-buzz" : ""}"><rect x="-22" y="-40" width="44" height="80" rx="9" fill="${C.ink}"/><rect x="-18" y="-34" width="36" height="64" rx="5" fill="#DCE9FF"/><circle cx="0" cy="-10" r="9" fill="${C.blue}"/><rect x="-12" y="6" width="24" height="5" rx="2" fill="#9DB3DA"/><rect x="-12" y="15" width="16" height="5" rx="2" fill="#9DB3DA"/></g></g>`;
  }
  const plant = (x, y) => `<g transform="translate(${x},${y})"><path d="M0,-10 Q-26,-60 -8,-86 M0,-10 Q4,-70 20,-90 M0,-10 Q24,-44 34,-58" stroke="#3E9C6B" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-20,-14 H20 L14,22 H-14Z" fill="${C.coral}"/></g>`;
  function bubble(x, y, w, h, inner, cls, tail) {
    return `<g class="${cls || "a-pop"}" style="transform-origin:${x}px ${y + h}px"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="#fff" stroke="${C.ink}" stroke-opacity=".08" stroke-width="2"/>${tail === false ? "" : `<path d="M${x + 22},${y + h - 2} l-6,16 l20,-16z" fill="#fff"/>`}${inner || ""}</g>`;
  }
  const lines = (x, y, n, w, col) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * 14}" width="${i === n - 1 ? w * .6 : w}" height="7" rx="3.5" fill="${col || "#C7D3EA"}"/>`).join("");
  const check = (x, y, s, cls, col) => `<g transform="translate(${x},${y}) scale(${s || 1})"><circle r="15" fill="${col || C.mint}"/><path class="${cls || ""}" d="M-7,0 L-2,6 L8,-6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g>`;
  const cross = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s || 1})"><circle r="15" fill="${C.coral}"/><path d="M-6,-6 L6,6 M6,-6 L-6,6" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;
  const qmark = (x, y, s, cls) => `<g class="${cls || ""}" transform="translate(${x},${y}) scale(${s || 1})"><circle r="17" fill="${C.sun}"/><text x="0" y="8" text-anchor="middle" font-size="24" font-weight="800" fill="${C.ink}" font-family="Fredoka,Arial">?</text></g>`;
  const heart = (x, y, s, cls) => `<g class="${cls || ""}" transform="translate(${x},${y}) scale(${s || 1})"><path d="M0,10 C-22,-6 -14,-24 0,-14 C14,-24 22,-6 0,10Z" fill="${C.coral}"/></g>`;
  const coin = (x, y, s, cls, d) => `<g class="${cls || ""}" style="animation-delay:${d || 0}s"><g transform="translate(${x},${y}) scale(${s || 1})"><circle r="14" fill="#F5B400"/><circle r="10" fill="${C.sun}"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#B07800" font-family="Arial">$</text></g></g>`;
  function envelope(x, y, s, open, mark) {
    return `<g transform="translate(${x},${y}) scale(${s || 1})">${open ? `<g class="a-rise-in"><rect x="-56" y="-92" width="112" height="96" rx="6" fill="#fff"/>${lines(-42, -76, 4, 84)}${mark || ""}</g>` : ""}<rect x="-64" y="-40" width="128" height="80" rx="8" fill="#F2D27E"/><path d="M-64,-36 L0,8 L64,-36" fill="none" stroke="#D9B25A" stroke-width="4"/></g>`;
  }
  function docs(x, y, n) {
    let o = ""; for (let i = 0; i < n; i++) o += `<g transform="translate(${x + i * 6},${y - i * 10}) rotate(${(i % 2 ? 3 : -4)})"><rect x="-44" y="-56" width="88" height="112" rx="6" fill="#fff" stroke="#D6DEEE" stroke-width="2"/>${lines(-32, -40, 5, 64)}</g>`;
    return o;
  }
  function calendar(x, y, label) {
    return `<g transform="translate(${x},${y})"><rect x="-70" y="-80" width="140" height="150" rx="12" fill="#fff"/><rect x="-70" y="-80" width="140" height="38" rx="12" fill="${C.coral}"/><rect x="-70" y="-56" width="140" height="14" fill="${C.coral}"/><circle cx="-36" cy="-84" r="6" fill="${C.ink}"/><circle cx="36" cy="-84" r="6" fill="${C.ink}"/>
      <g class="a-flip" style="transform-origin:0px -42px"><rect x="-64" y="-42" width="128" height="106" fill="#fff"/></g>
      <text x="0" y="36" text-anchor="middle" font-size="54" font-weight="700" fill="${C.ink}" font-family="Fredoka,Arial">${esc(label || "12")}</text></g>`;
  }
  function clock(x, y, r, fast) {
    return `<g transform="translate(${x},${y})"><circle r="${r}" fill="#fff" stroke="${C.ink}" stroke-width="5"/><g class="${fast ? "a-spin-fast" : "a-spin"}"><path d="M0,0 V${-r * .7}" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/></g><g class="a-spin-slow"><path d="M0,0 H${r * .45}" stroke="${C.coral}" stroke-width="5" stroke-linecap="round"/></g><circle r="4" fill="${C.ink}"/></g>`;
  }
  function board(x, y, w, h, inner) { return `<g transform="translate(${x},${y})"><rect x="0" y="0" width="${w}" height="${h}" rx="10" fill="#fff" stroke="#CBD6EE" stroke-width="4"/>${inner || ""}<rect x="${w / 2 - 6}" y="${h}" width="12" height="${330 - y - h}" fill="#9AA8C7"/></g>`; }
  function chart(w, h, up) {
    const bars = up === false ? [70, 56, 44, 30] : [26, 40, 56, 78];
    return bars.map((b, i) => `<rect class="a-grow" style="animation-delay:${i * .15}s;transform-origin:0 ${h - 12}px" x="${18 + i * (w - 30) / 4}" y="${h - 12 - b * (h - 30) / 80}" width="${(w - 30) / 4 - 12}" height="${b * (h - 30) / 80}" rx="4" fill="${i === 3 ? (up === false ? C.coral : C.mint) : "#A9C4F5"}"/>`).join("");
  }
  function plane(cls) { return `<g class="${cls || ""}"><g transform="scale(1)"><path d="M-38,0 Q-30,-9 30,-6 Q44,-4 44,0 Q44,4 30,6 Q-30,9 -38,0Z" fill="#fff"/><path d="M-4,-4 L-20,-30 L-8,-30 L18,-4Z M-4,4 L-20,30 L-8,30 L18,4Z M-30,-2 L-40,-18 L-32,-18 L-22,-2Z" fill="#D3E2FF"/><circle cx="26" cy="-1" r="3" fill="${C.blue}"/></g></g>`; }
  function suitcase(x, y, col) { return `<g transform="translate(${x},${y})"><rect x="-30" y="-70" width="60" height="70" rx="10" fill="${col || C.plum}"/><rect x="-12" y="-82" width="24" height="14" rx="5" fill="none" stroke="${C.ink}" stroke-width="5"/><rect x="-30" y="-44" width="60" height="8" fill="#fff" opacity=".4"/><circle cx="-18" cy="2" r="5" fill="${C.ink}"/><circle cx="18" cy="2" r="5" fill="${C.ink}"/></g>`; }
  function signpost(x, y, n) {
    const arms = [[-1, -150, C.blue], [1, -112, C.mint], [-1, -74, C.sun]].slice(0, n || 3);
    return `<g transform="translate(${x},${y})"><rect x="-7" y="-180" width="14" height="180" rx="5" fill="#9B6B43"/>${arms.map(([d, yy, col], i) => `<g class="a-sway" style="animation-delay:${i * .3}s;transform-origin:0px ${yy}px"><path d="M0,${yy - 16} H${d * 96} L${d * 112},${yy} L${d * 96},${yy + 16} H0Z" fill="${col}"/></g>`).join("")}</g>`;
  }
  function building(x, y, w, h, col) {
    return `<g transform="translate(${x},${y})"><path d="M${-w / 2 - 14},${-h} L0,${-h - 46} L${w / 2 + 14},${-h}Z" fill="${col || "#D9E3F7"}"/><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${col || "#EEF3FC"}"/>${[-.36, -.12, .12, .36].map((f) => `<rect x="${f * w - 8}" y="${-h + 16}" width="16" height="${h - 30}" fill="#C9D6F0"/>`).join("")}<rect x="${-w / 2 - 10}" y="-14" width="${w + 20}" height="14" fill="#C9D6F0"/></g>`;
  }
  function rain() { return `<g class="a-rain" stroke="#9FB6E8" stroke-width="3" stroke-linecap="round" opacity=".8">${Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 53) % 820},${(i * 37) % 300} l-10,24"/>`).join("")}</g>`; }
  function storm(x, y) { return `<g class="a-float" transform="translate(${x},${y})"><g fill="#6C7AA6"><ellipse cx="0" cy="0" rx="70" ry="30"/><ellipse cx="-44" cy="8" rx="40" ry="22"/><ellipse cx="46" cy="8" rx="44" ry="22"/><ellipse cx="6" cy="-22" rx="40" ry="26"/></g><path class="a-flash" d="M4,26 L-14,60 L4,60 L-8,92 L24,48 L6,48 L16,26Z" fill="${C.sun}"/></g>`; }
  function confetti() { const cols = [C.blue, C.mint, C.coral, C.sun, C.plum]; return `<g>${Array.from({ length: 28 }, (_, i) => `<rect class="a-confetti" style="animation-delay:${(i % 9) * .25}s" x="${(i * 29) % 800}" y="-20" width="10" height="16" rx="2" fill="${cols[i % 5]}"/>`).join("")}</g>`; }
  function lamp(x, y, on) { return `<g transform="translate(${x},${y})">${on ? `<path class="a-glow" d="M-30,-60 L-90,40 H90 L30,-60Z" fill="#FFE9A8" opacity=".35"/>` : ""}<path d="M-30,-60 H30 L18,-90 H-18Z" fill="${C.sun}"/><rect x="-4" y="-60" width="8" height="60" fill="${C.ink}"/><rect x="-24" y="-4" width="48" height="8" rx="4" fill="${C.ink}"/></g>`; }
  function books(x, y) { return `<g transform="translate(${x},${y})"><rect x="-40" y="-14" width="80" height="14" rx="3" fill="${C.plum}"/><rect x="-34" y="-28" width="70" height="14" rx="3" fill="${C.mint}"/><rect x="-38" y="-42" width="74" height="14" rx="3" fill="${C.coral}"/></g>`; }
  function rocket(cls) { return `<g class="${cls || ""}"><path d="M0,-70 Q24,-40 20,10 H-20 Q-24,-40 0,-70Z" fill="#fff"/><circle cy="-26" r="10" fill="${C.blue}"/><path d="M-20,-6 L-38,18 L-20,12Z M20,-6 L38,18 L20,12Z" fill="${C.coral}"/><path class="a-flame" d="M-12,12 Q0,50 12,12Z" fill="${C.sun}"/></g>`; }
  function bulb(x, y) { return `<g transform="translate(${x},${y})"><g class="a-glow"><circle r="46" fill="#FFF1B8" opacity=".6"/></g><circle r="26" fill="${C.sun}"/><rect x="-11" y="22" width="22" height="16" rx="4" fill="#9AA8C7"/>${[0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a})" d="M0,-36 V-46" stroke="${C.sun}" stroke-width="5" stroke-linecap="round"/>`).join("")}</g>`; }
  function cap(x, y, cls) { return `<g class="${cls || ""}" transform="translate(${x},${y})"><path d="M-44,0 L0,-20 L44,0 L0,20Z" fill="${C.ink}"/><rect x="-22" y="4" width="44" height="18" rx="4" fill="${C.ink}"/><path d="M30,4 V30" stroke="${C.sun}" stroke-width="4"/><circle cx="30" cy="32" r="5" fill="${C.sun}"/></g>`; }
  function stall(x, y) { return `<g transform="translate(${x},${y})"><rect x="-110" y="-90" width="220" height="90" fill="#fff"/><path d="M-124,-90 H124 L110,-130 H-110Z" fill="${C.coral}"/>${[-88, -44, 0, 44, 88].map((xx, i) => `<path d="M${xx - 22},-90 Q${xx},-66 ${xx + 22},-90" fill="${i % 2 ? "#fff" : C.coral}"/>`).join("")}<rect x="-110" y="-40" width="220" height="40" fill="${C.wood}"/></g>`; }

  // ---------- frame ----------
  const svg = (inner, label) => `<svg class="scene-svg" viewBox="0 0 800 450" role="img" aria-label="${esc(label || "")}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;

  // ---------- templates ----------
  const T = {
    message(a, p) { const t = p.time || "day"; return room(t) + plant(90, 330) + `<rect x="150" y="268" width="250" height="62" rx="20" fill="${C.plum}"/><rect x="140" y="236" width="270" height="44" rx="18" fill="#8E78FF"/>` + person(270, 330, { a, pose: "phone", mood: p.mood || "wow", s: 1, cls: "a-bob" }) + phone(360, 140, 1.1, true) + bubble(400, 60, 220, 92, `<circle cx="436" cy="104" r="20" fill="${C.blue}"/><path d="M426,97 h20 v14 h-20z M426,97 l10,8 l10,-8" fill="none" stroke="#fff" stroke-width="3"/>${lines(468, 88, 3, 130)}`, "a-pop d1"); },
    paperwork(a, p) { return room(p.time || "day") + desk(80, 250, 360) + docs(170, 248, 4) + `<g class="a-stamp" style="transform-origin:330px 230px"><rect x="306" y="170" width="48" height="40" rx="8" fill="${C.coral}"/><rect x="296" y="208" width="68" height="20" rx="6" fill="${C.ink}"/></g>` + person(560, 330, { a, pose: "think", mood: "worried" }) + `<g class="a-pop d1">${check(640, 150, 1, "a-draw")}</g><g class="a-pop d2">${qmark(690, 196, 1)}</g><g class="a-pop d3">${cross(642, 236, 1)}</g>`; },
    letter(a, p) { const good = p.good !== false; return room(p.time || "day", { wx: 520 }) + desk(60, 270, 300) + envelope(210, 250, 1.1, true, good ? check(30, -10, 1.1, "a-draw") : "") + person(470, 330, { a, pose: good ? "cheer" : "hold", mood: good ? "happy" : "wow" }) + (p.two ? envelope(120, 262, .7, true, `<g class="a-pop d2">${clock(30, -40, 22, true)}</g>`) : ""); },
    search(a, p) { const t = p.time || "day"; const card = (x, y, col, d) => `<g class="a-slide" style="animation-delay:${d}s"><rect x="${x}" y="${y}" width="96" height="22" rx="6" fill="#fff"/><rect x="${x + 6}" y="${y + 6}" width="10" height="10" rx="3" fill="${col}"/><rect x="${x + 22}" y="${y + 8}" width="60" height="6" rx="3" fill="#C7D3EA"/></g>`; return room(t) + sitAt(220, 260, { a, pose: "type", mood: "flat", armcls: "a-typing" }) + desk(120, 260, 420) + laptop(360, 260, card(7, 6, C.blue, 0) + card(7, 32, C.mint, .4) + (p.two ? "" : card(7, 58, C.coral, .8)), "#EEF4FF") + (p.two ? laptop(490, 260, card(7, 6, C.sun, .2) + card(7, 32, C.plum, .6), "#FFF6E0") : "") + `<g class="a-pop d2">${qmark(640, 120, 1.1, "a-float")}</g>`; },
    newcity(a, p) { const t = p.time || "day"; return street(t, { move: true }) + person(330, 400, { a, walk: true, mood: "wow", cls: "a-walkbob" }) + suitcase(410, 400, C.plum) + `<g class="a-pop d1">${bubble(420, 150, 150, 70, `<text x="495" y="194" text-anchor="middle" font-size="30" fill="${C.ink}">?!</text>`)}</g>`; },
    homecall(a, p) { const t = p.time || "night"; return room(t) + sitAt(280, 260, { a, pose: "talk", mood: p.mood || "flat", armcls: "a-wave" }) + desk(200, 260, 380) + laptop(430, 260, `<rect x="0" y="0" width="110" height="66" fill="#FFE6D6"/><rect x="35" y="44" width="40" height="22" rx="10" fill="#3B9C7E"/><circle cx="55" cy="30" r="15" fill="#F6D3B8"/><path d="M40,28 Q40,12 55,12 Q70,12 70,28 Q62,20 55,20 Q48,20 40,28Z" fill="#B5651D"/><circle cx="50" cy="30" r="2" fill="#1d2433"/><circle cx="60" cy="30" r="2" fill="#1d2433"/><path d="M50,36 Q55,40 60,36" stroke="#1d2433" stroke-width="2" fill="none"/>`, "#FFE6D6") + `<g class="a-pop d1">${heart(520, 150, 1.4, "a-beat")}</g>`; },
    crossroads(a, p) { const t = p.time || "dusk", px = p.px || 330, sx = p.sx || 470; return hills(t) + `<path d="M${px + 70},450 L${px + 60},330 Q${px + 50},300 ${px - 30},280 M${px + 60},330 Q${px + 90},300 ${px + 190},276 M${px + 62},330 L${px + 70},250" stroke="#F3E3C3" stroke-width="26" fill="none" stroke-linecap="round" opacity=".9"/>` + signpost(sx, 330, p.n || 3) + person(px, 400, { a, pose: "think", mood: "flat" }) + `<g class="a-pop d1">${qmark(px + 50, 190, 1.2, "a-float")}</g>` + (p.wi ? wi(p.wx || 140, 300, .9) : ""); },
    storm(a, p) { return street(p.time || "dusk") + `<rect width="800" height="450" fill="#1d2433" opacity=".25"/>` + storm(420, 90) + rain() + person(380, 400, { a, pose: "worry", mood: "worried" }) + (p.sign ? `<g class="a-pop d1"><rect x="520" y="230" width="150" height="70" rx="10" fill="#fff"/><path d="M545,250 h100 M545,270 h70" stroke="${C.coral}" stroke-width="10" stroke-linecap="round"/></g>` : ""); },
    office(a, p) { const t = p.time || "day"; return room(t) + board(560, 110, 160, 110, chart(160, 110, p.down ? false : true)) + sitAt(220, 260, { a, pose: "type", mood: p.mood || "flat", armcls: "a-typing" }) + desk(120, 260, 380) + laptop(360, 260, `<g transform="translate(0,0)">${chart(110, 66, p.down ? false : true)}</g>`) + plant(530, 330); },
    team(a, p) { return room(p.time || "day", { nowin: true }) + `<rect x="80" y="60" width="300" height="170" rx="12" fill="#fff" stroke="#CBD6EE" stroke-width="4"/>${[[110, 90, C.sun], [190, 96, C.mint], [270, 88, C.coral], [140, 160, C.plum], [230, 158, "#8FD3FF"]].map(([x, y, c], i) => `<rect class="a-pop" style="animation-delay:${.2 + i * .15}s" x="${x}" y="${y}" width="62" height="52" rx="4" fill="${c}"/>`).join("")}` + `<rect x="160" y="300" width="520" height="30" rx="12" fill="${C.wood}"/>` + npc(560, 330, 0, { pose: "talk", mood: "happy", armcls: "a-wave" }) + npc(680, 330, 1, { pose: "stand", mood: "flat" }) + person(440, 330, { a, pose: p.pose || "point", mood: p.mood || "happy" }); },
    study(a, p) { const t = p.time || "night"; return room(t) + lamp(140, 260, t === "night") + desk(80, 260, 380) + books(380, 258) + laptop(270, 260, lines(10, 12, 3, 80)) + person(560, 330, { a, pose: "hold", mood: "flat" }) + `<g class="a-pop d1">${bubble(600, 110, 120, 70, `<g transform="translate(660,145)">${books(0, 14)}</g>`)}</g>`; },
    calendar(a, p) { return room(p.time || "day", { wx: 520 }) + calendar(250, 190, p.label || "12") + clock(400, 120, 34) + person(620, 330, { a, pose: "think", mood: "flat" }); },
    interview(a, p) { return room(p.time || "day", { nowin: true }) + sitAt(270, 270, { a, pose: "talk", mood: "flat", armcls: "a-wave" }) + chair(530, 280, "#7C8AA8") + npc(530, 344, 0, { pose: "hold", mood: "flat", sit: true, flip: true }) + `<rect x="180" y="270" width="440" height="20" rx="8" fill="${C.wood}"/><rect x="200" y="290" width="14" height="40" fill="${C.woodD}"/><rect x="586" y="290" width="14" height="40" fill="${C.woodD}"/>` + bubble(200, 50, 150, 74, lines(222, 72, 3, 100), "a-pop d1") + bubble(470, 90, 150, 74, lines(492, 112, 3, 100), "a-pop d3"); },
    idea(a, p) { return room(p.time || "dawn") + desk(260, 270, 300) + laptop(410, 270, "") + bulb(310, 140) + person(330, 400, { a, pose: "cheer", mood: "happy" }); },
    night(a, p) { return room("night") + sitAt(250, 260, { a, pose: "type", mood: "worried", armcls: "a-typing" }) + lamp(130, 260, true) + desk(80, 260, 440) + laptop(360, 260, lines(10, 12, 4, 86), "#BFD4FF") + clock(640, 120, 38, true) + `<g class="a-zz"><text x="300" y="120" font-size="26" fill="#fff" font-family="Fredoka,Arial">z</text><text x="322" y="96" font-size="34" fill="#fff" font-family="Fredoka,Arial">z</text></g>`; },
    customers(a, p) { return street(p.time || "day") + stall(560, 330) + npc(470, 400, 1, { pose: "talk", mood: "happy", armcls: "a-wave" }) + npc(680, 400, 3, { pose: "stand", mood: "flat", flip: true }) + person(250, 400, { a, pose: "hold", mood: "happy" }) + bubble(390, 120, 140, 70, lines(410, 140, 3, 96), "a-pop d1") + bubble(620, 90, 120, 64, `<text x="680" y="132" text-anchor="middle" font-size="30" fill="${C.ink}">?</text>`, "a-pop d3"); },
    launch(a, p) { return hills(p.time || "dawn") + `<g transform="translate(560,330)">${rocket("a-launch")}</g>` + person(300, 400, { a, pose: "cheer", mood: "happy" }) + `<g class="a-pop d2"><rect x="80" y="70" width="170" height="70" rx="14" fill="#fff"/><circle cx="114" cy="105" r="16" fill="${C.mint}"/><text x="150" y="116" font-size="30" font-weight="700" fill="${C.ink}" font-family="Fredoka,Arial" class="a-count">+12</text></g>`; },
    money(a, p) { const out = p.down !== false; return room(p.time || "night") + desk(80, 270, 340) + `<g transform="translate(250,250)"><ellipse cx="0" cy="-30" rx="70" ry="50" fill="#FF9FB4"/><circle cx="40" cy="-46" r="6" fill="${C.ink}"/><rect x="-18" y="-84" width="36" height="8" rx="4" fill="${C.ink}"/><rect x="-50" y="10" width="16" height="18" fill="#FF9FB4"/><rect x="34" y="10" width="16" height="18" fill="#FF9FB4"/></g>` + (out ? [0, 1, 2, 3].map((i) => coin(250 + i * 30 - 45, 170, 1, "a-coin-out", i * .35)).join("") : [0, 1, 2, 3].map((i) => coin(250 + i * 30 - 45, 120, 1, "a-coin-in", i * .35)).join("")) + person(560, 330, { a, pose: out ? "worry" : "cheer", mood: out ? "worried" : "happy" }); },
    pitch(a, p) { return room(p.time || "day", { nowin: true }) + board(120, 70, 300, 190, chart(300, 190, p.down ? false : true)) + person(500, 330, { a, pose: "point", mood: "happy", flip: true }) + npc(640, 400, 0, { s: .9, mood: "flat" }) + npc(730, 400, 2, { s: .9, mood: "happy" }); },
    campus(a, p) { return hills(p.time || "day") + building(470, 330, 300, 170) + `<path d="M0,410 Q300,380 800,400" stroke="#F3E3C3" stroke-width="40" fill="none"/>` + person(220, 410, { a, walk: true, mood: "happy", cls: "a-walkbob" }) + `<rect x="196" y="270" width="16" height="42" rx="6" fill="${C.plum}"/>`; },
    graduation(a, p) { return hills(p.time || "day") + building(560, 330, 260, 150) + confetti() + person(300, 410, { a, pose: "cheer", mood: "happy" }) + `<g transform="translate(300,250)">${cap(0, 0, "a-toss")}</g>`; },
    fly(a, p) { const t = p.time || "dusk"; return sky(t, 450) + `<path d="M0,380 Q200,340 400,370 T800,350 V450H0Z" fill="${t === "night" ? "#26306B" : "#6E64C2"}" opacity=".6"/><path d="M120,330 Q400,80 680,300" stroke="#fff" stroke-width="4" stroke-dasharray="4 14" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="120" cy="330" r="12" fill="${C.sun}"/><circle cx="680" cy="300" r="12" fill="${C.mint}"/>${person(400, 446, { a, pose: "wave", mood: "happy", s: .62, armcls: "a-wave" })}${p.from ? `<g class="a-pop"><rect x="60" y="350" width="120" height="36" rx="12" fill="#fff"/><text x="120" y="374" text-anchor="middle" font-size="18" font-weight="700" fill="${C.ink}" font-family="Fredoka,Arial">${esc(p.from)}</text></g>` : ""}${p.to ? `<g class="a-pop d2"><rect x="620" y="320" width="120" height="36" rx="12" fill="#fff"/><text x="680" y="344" text-anchor="middle" font-size="18" font-weight="700" fill="${C.ink}" font-family="Fredoka,Arial">${esc(p.to)}</text></g>` : ""}<g class="a-plane">${plane()}</g>`; },
    home(a, p) { const t = p.time || "dusk"; return hills(t) + `<g transform="translate(560,330)"><rect x="-80" y="-90" width="160" height="90" fill="#fff"/><path d="M-100,-86 L0,-150 L100,-86Z" fill="${C.coral}"/><rect x="-20" y="-50" width="40" height="50" fill="${C.wood}"/><rect x="-62" y="-70" width="30" height="26" fill="#FFE48A"/><rect x="32" y="-70" width="30" height="26" fill="#FFE48A"/></g>` + person(300, 400, { a, pose: "wave", mood: "happy", armcls: "a-wave" }) + `<g class="a-pop d1">${heart(380, 210, 1.3, "a-beat")}</g>`; },
    celebrate(a, p) { return hills(p.time || "day") + confetti() + person(400, 400, { a, pose: "cheer", mood: "happy" }) + wi(560, 330, .9); },
    mentor(a, p) { return street(p.time || "day", { move: true }) + npc(460, 400, 0, { walk: true, mood: "happy", cls: "a-walkbob" }) + person(340, 400, { a, walk: true, mood: "flat", cls: "a-walkbob" }) + bubble(420, 150, 140, 70, lines(440, 170, 3, 96), "a-pop d1"); },
  };
  // Every template, with defaults, is what the AI may pick for a custom case.
  const NAMES = Object.keys(T);

  function scene(name, a, p, label) {
    const f = T[name] || T.crossroads;
    REACT = (p && p.react) || null;
    try { return svg(f(a, p || {}), label); } catch (e) { return svg(T.crossroads(a, {}), label); } finally { REACT = null; }
  }
  function portrait(a, mood) { return `<svg viewBox="-60 -230 120 140" class="portrait">${person(0, 0, { a, mood: mood || "happy", noshadow: true, cls: "" })}</svg>`; }
  function head(a) { return `<svg viewBox="-34 -200 68 68" class="head">${person(0, 0, { a, mood: "happy", noshadow: true, cls: "", s: 1 })}</svg>`; }
  function wiIcon(mood) { return `<svg viewBox="-50 -86 100 104" class="wi-icon">${wi(0, 0, 1, mood)}</svg>`; }

  // stat icons (indicator kinds)
  const ICON = {
    rise: `<path d="M4 17l6-6 4 4 7-8" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 7h6v6" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    coin: `<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2.6" fill="none"/><path d="M12 7.5v9M14.6 9.3c-.6-.8-1.6-1.2-2.6-1.2-1.4 0-2.5.8-2.5 1.9 0 2.6 5.2 1.4 5.2 4 0 1.1-1.1 1.9-2.6 1.9-1.1 0-2.1-.5-2.7-1.3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    check: `<rect x="4" y="3.5" width="16" height="18" rx="3" stroke="currentColor" stroke-width="2.6" fill="none"/><path d="M8.5 12.5l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    heart: `<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round"/>`,
    door: `<path d="M6 21V4h9l3 2v15" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M3 21h18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="13" cy="13" r="1.4" fill="currentColor"/>`,
    target: `<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2.6" fill="none"/><circle cx="12" cy="12" r="3.5" stroke="currentColor" stroke-width="2.6" fill="none"/>`,
    star: `<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.8z" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linejoin="round"/>`,
    book: `<path d="M4 5.5C7 4 9.5 4 12 6c2.5-2 5-2 8-.5V19c-3-1.5-5.5-1.5-8 .5-2.5-2-5-2-8-.5z" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linejoin="round"/><path d="M12 6v13" stroke="currentColor" stroke-width="2.2"/>`,
    users: `<circle cx="9" cy="9" r="3.5" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="17" cy="8" r="2.6" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M17 13.5c2.4 0 4 1.7 4 4" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    bolt: `<path d="M13 3L5 14h6l-1 7 8-11h-6z" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linejoin="round"/>`,
  };
  const KIND = {
    career_momentum: "rise", financial_resilience: "coin", preparedness: "check", personal_fit: "heart", flexibility: "door",
    runway: "coin", validation: "users", focus: "target", wellbeing: "heart",
    funding_readiness: "coin", academic_progress: "book", experience: "star",
  };
  const COLOR = { rise: C.blue, coin: "#E0A100", check: C.mint, heart: C.coral, door: C.plum, target: "#14B8C4", star: "#FFB020", book: C.plum, users: C.blue, bolt: C.sun };
  function icon(kind, size) { return `<svg class="ico" viewBox="0 0 24 24" width="${size || 22}" height="${size || 22}" aria-hidden="true">${ICON[kind] || ICON.star}</svg>`; }
  function kindOf(ind) { return (ind && (ind.icon && ICON[ind.icon] ? ind.icon : KIND[ind.id])) || "star"; }

  window.WhatIfArt = { scene, portrait, head, wiIcon, wi, person, icon, kindOf, COLOR, AVATARS, NAMES, C, av };
})();
