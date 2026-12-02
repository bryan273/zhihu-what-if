/* Procedural 16:9 scene art. One navy/cyan family, no external images, no model calls.
 * render({env,time,props,caption}) -> SVG string. Deterministic: same input, same picture. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WhatIfScenes = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const SKY = {
    dawn: ["#1b2a52", "#6a79b8", "#f0b48a"], day: ["#27508f", "#4d86c6", "#a9d3ee"],
    dusk: ["#141b3d", "#5b4a8c", "#e59a7d"], night: ["#070d22", "#101a3c", "#1c2c58"],
  };
  const INK = { dawn: "#10193a", day: "#142447", dusk: "#0c1230", night: "#050a1c" };
  const LIT = "#ffd98a"; // window light
  const CY = "#38d3e8";

  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const rnd = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  function sky(time) {
    const [a, b, c] = SKY[time] || SKY.day;
    const stars = time === "night" || time === "dawn" ? "star" : "";
    return `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
<rect width="640" height="360" fill="url(#sk)"/>${stars ? starsSvg(time) : ""}${time === "day" ? '<circle cx="520" cy="70" r="26" fill="#fff6d8" opacity=".85"/>' : ""}${time === "dusk" ? '<circle cx="480" cy="250" r="34" fill="#ffb98a" opacity=".55"/>' : ""}${time === "dawn" ? '<circle cx="160" cy="262" r="30" fill="#ffd9a8" opacity=".6"/>' : ""}`;
  }
  function starsSvg(time) {
    const r = rnd(42), n = time === "night" ? 46 : 16; let s = "";
    for (let i = 0; i < n; i++) s += `<circle cx="${(r() * 640) | 0}" cy="${(r() * 170) | 0}" r="${(r() * 1.3 + 0.4).toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`;
    return s;
  }
  function buildings(ink, n, seed, y0, hmin, hmax, lit) {
    const r = rnd(seed); let x = -10, s = "";
    while (x < 650) {
      const w = 40 + r() * 50, h = hmin + r() * (hmax - hmin);
      s += `<rect x="${x | 0}" y="${(y0 - h) | 0}" width="${w | 0}" height="${h | 0}" fill="${ink}"/>`;
      if (lit) for (let wy = y0 - h + 10; wy < y0 - 14; wy += 16) for (let wx = x + 7; wx < x + w - 8; wx += 14)
        if (r() < 0.38) s += `<rect x="${wx | 0}" y="${wy | 0}" width="6" height="8" fill="${LIT}" opacity=".8"/>`;
      x += w + 3 + r() * 6;
    }
    return s;
  }
  const ground = (ink, y) => `<rect x="0" y="${y}" width="640" height="${360 - y}" fill="${ink}"/>`;

  const ENV = {
    city(t) { const ink = INK[t]; return buildings(shade(ink, 1.5), 0, 3, 250, 60, 150, t !== "day") + buildings(ink, 0, 9, 290, 40, 120, t !== "day") + ground(ink, 285); },
    street(t) { const ink = INK[t]; return buildings(shade(ink, 1.4), 0, 5, 270, 70, 150, t !== "day") + ground(ink, 270) + `<path d="M0 360 L260 270 L380 270 L640 360Z" fill="${shade(ink, 1.7)}"/><path d="M320 360 L320 270" stroke="${CY}" stroke-width="2" stroke-dasharray="10 12" opacity=".5"/>`; },
    airport(t) { const ink = INK[t]; return `<rect x="0" y="210" width="640" height="150" fill="${shade(ink, 1.5)}"/><rect x="0" y="260" width="640" height="100" fill="${ink}"/>` + [60, 170, 280, 390, 500].map((x) => `<rect x="${x}" y="120" width="86" height="140" fill="${shade(ink, 2.2)}" opacity=".55"/>`).join("") + `<path d="M0 262 H640" stroke="${CY}" stroke-width="2" opacity=".5"/>`; },
    office(t) { const ink = INK[t]; return `<rect width="640" height="360" fill="${shade(ink, 1.2)}" opacity=".5"/>` + [40, 190, 340, 490].map((x) => `<rect x="${x}" y="50" width="110" height="170" fill="url(#sk)" stroke="${shade(ink, 2)}" stroke-width="5"/>`).join("") + ground(ink, 262) + `<rect x="0" y="258" width="640" height="6" fill="${shade(ink, 2.4)}"/>`; },
    home(t) { const ink = INK[t]; return `<rect width="640" height="360" fill="${shade(ink, 1.3)}" opacity=".55"/><rect x="420" y="60" width="150" height="130" fill="url(#sk)" stroke="${shade(ink, 2.2)}" stroke-width="6"/><path d="M495 60 V190 M420 125 H570" stroke="${shade(ink, 2.2)}" stroke-width="4"/>` + ground(ink, 270) + (t === "night" ? `<circle cx="150" cy="215" r="70" fill="${LIT}" opacity=".12"/>` : ""); },
    cafe(t) { const ink = INK[t]; return `<rect width="640" height="360" fill="${shade(ink, 1.25)}" opacity=".5"/><rect x="60" y="60" width="300" height="170" fill="url(#sk)" stroke="${shade(ink, 2.2)}" stroke-width="6"/><path d="M60 145 H360" stroke="${shade(ink, 2.2)}" stroke-width="3"/>` + buildings(ink, 0, 8, 228, 30, 70, false).replace(/<rect/g, '<rect clip-path="url(#cf)"') + ground(ink, 270); },
    campus(t) { const ink = INK[t]; return `<rect x="150" y="150" width="340" height="120" fill="${shade(ink, 1.6)}"/><path d="M130 150 L320 80 L510 150Z" fill="${shade(ink, 1.9)}"/>` + [190, 250, 310, 370, 430].map((x) => `<rect x="${x}" y="170" width="20" height="100" fill="${shade(ink, 2.4)}"/>`).join("") + `<rect x="300" y="205" width="40" height="65" fill="${t === "night" || t === "dusk" ? LIT : "#0a1330"}" opacity=".85"/>` + ground(ink, 268) + `<ellipse cx="90" cy="262" rx="46" ry="30" fill="#0f4b50"/><ellipse cx="560" cy="262" rx="52" ry="34" fill="#0f4b50"/>`; },
  };
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v + 10).toString(16).padStart(2, "0")).join("");
  }

  // props: simple foreground icons, 56px boxes, drawn at (x,y) baseline
  const P = {
    laptop: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0 L10 -34 H58 L68 0Z" fill="#162447" stroke="${CY}" stroke-width="2"/><rect x="-6" y="0" width="80" height="6" rx="3" fill="#0b1330"/><path d="M18 -22 H50 M18 -14 H40" stroke="${CY}" stroke-width="2" opacity=".7"/></g>`,
    suitcase: (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="-46" width="50" height="46" rx="6" fill="#0f6a78" stroke="#38d3e8" stroke-width="2"/><path d="M16 -46 v-8 h18 v8" fill="none" stroke="#38d3e8" stroke-width="3"/><path d="M12 -34 V-8 M38 -34 V-8" stroke="#0a3f49" stroke-width="3"/></g>`,
    plane: (x, y) => `<g transform="translate(${x} ${y - 120}) rotate(-14)"><path d="M0 0 L70 -8 L92 -34 L100 -32 L88 -2 L108 0 L112 8 L84 8 L70 26 L62 24 L70 6 L18 10 Z" fill="#e8f3ff" opacity=".95"/></g>`,
    chart: (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="-60" width="84" height="60" rx="4" fill="#0f1a3a" stroke="${CY}" stroke-width="2"/><path d="M10 -12 L28 -28 L44 -20 L72 -48" fill="none" stroke="${CY}" stroke-width="3"/><circle cx="72" cy="-48" r="3.5" fill="#ffd98a"/></g>`,
    calendar: (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="-56" width="60" height="56" rx="5" fill="#eaf3ff"/><rect x="0" y="-56" width="60" height="14" rx="5" fill="#2b6fd6"/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${7 + c * 13}" y="${-36 + r * 11}" width="8" height="6" fill="${r === 1 && c === 2 ? "#e0556b" : "#9bb3d6"}"/>`).join("")).join("")}</g>`,
    map: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 -50 L22 -56 L44 -48 L66 -56 V-8 L44 0 L22 -8 L0 0Z" fill="#12335e" stroke="${CY}" stroke-width="2"/><path d="M22 -56 V-8 M44 -48 V0" stroke="${CY}" stroke-width="1.5" opacity=".6"/><circle cx="48" cy="-30" r="5" fill="#ffd98a"/></g>`,
    clock: (x, y) => `<g transform="translate(${x} ${y})"><circle cx="26" cy="-30" r="26" fill="#eaf3ff"/><path d="M26 -30 V-48 M26 -30 L38 -24" stroke="#142447" stroke-width="3" stroke-linecap="round"/></g>`,
    letter: (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="-40" width="68" height="40" rx="3" fill="#eaf3ff"/><path d="M0 -40 L34 -16 L68 -40" fill="none" stroke="#9bb3d6" stroke-width="2"/></g>`,
    handshake: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 -26 L22 -40 L40 -30 L58 -40 L80 -26 L58 -6 L40 -14 L22 -6Z" fill="#2b6fd6" stroke="#9fd0ff" stroke-width="2"/></g>`,
    chat: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 -50 h58 a6 6 0 0 1 6 6 v24 a6 6 0 0 1 -6 6 h-30 l-14 12 v-12 h-14 a6 6 0 0 1 -6 -6 v-24 a6 6 0 0 1 6 -6z" fill="#eaf3ff"/><path d="M12 -38 h38 M12 -28 h24" stroke="#5b79b0" stroke-width="3" stroke-linecap="round"/></g>`,
    coins: (x, y) => `<g transform="translate(${x} ${y})">${[0, 1, 2].map((i) => `<ellipse cx="${20 + i * 3}" cy="${-8 - i * 9}" rx="20" ry="7" fill="#f2b94c" stroke="#a87a1c" stroke-width="2"/>`).join("")}<ellipse cx="54" cy="-8" rx="16" ry="6" fill="#f2b94c" stroke="#a87a1c" stroke-width="2"/></g>`,
    book: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 -8 L32 -22 L64 -8 V-34 L32 -48 L0 -34Z" fill="#e8f3ff" stroke="#9bb3d6" stroke-width="2"/><path d="M32 -22 V-48" stroke="#9bb3d6" stroke-width="2"/></g>`,
    door: (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="-88" width="54" height="88" rx="3" fill="#0a1330" stroke="#5b79b0" stroke-width="3"/><path d="M54 -88 L82 -80 V-8 L54 0Z" fill="#162447" stroke="#5b79b0" stroke-width="2"/><circle cx="44" cy="-44" r="3" fill="#ffd98a"/></g>`,
    person: (x, y) => `<g transform="translate(${x} ${y})"><circle cx="16" cy="-72" r="12" fill="#e8c9a8"/><path d="M0 0 L5 -58 H27 L32 0Z" fill="#2b6fd6"/><path d="M5 -58 q11 -8 22 0" fill="#142447"/></g>`,
    two_people: (x, y) => P.person(x, y) + P.person(x + 54, y).replace("#2b6fd6", "#0f9aaa"),
    alert: (x, y) => `<g transform="translate(${x} ${y})"><path d="M30 -56 L58 -6 H2Z" fill="#e8a23a" stroke="#fff3d1" stroke-width="2"/><path d="M30 -40 V-22" stroke="#142447" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="-14" r="2.6" fill="#142447"/></g>`,
    rocket: (x, y) => `<g transform="translate(${x} ${y})"><path d="M30 -70 C48 -52 48 -28 40 -14 H20 C12 -28 12 -52 30 -70Z" fill="#eaf3ff"/><circle cx="30" cy="-44" r="6" fill="${CY}"/><path d="M20 -14 L8 -4 L22 -8Z M40 -14 L52 -4 L38 -8Z" fill="#e0556b"/><path d="M24 -10 Q30 8 36 -10" fill="#ffb347"/></g>`,
    box: (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="-36" width="60" height="36" fill="#b98a58"/><path d="M0 -36 H60 M30 -36 V0" stroke="#7d5a33" stroke-width="3"/></g>`,
  };

  function render(scene) {
    const s = scene || {}; const env = ENV[s.env] ? s.env : "city"; const time = SKY[s.time] ? s.time : "day";
    const props = (s.props || []).filter((p) => P[p]);
    const seed = hash(env + time + props.join(","));
    const r = rnd(seed);
    let fg = ""; const baseY = env === "street" ? 330 : env === "airport" ? 335 : 318;
    props.forEach((p, i) => { fg += P[p](150 + i * 130 + ((r() * 14) | 0), baseY - (i % 2) * 6); });
    const alt = (s.caption || (env + " scene at " + time)).replace(/"/g, "&quot;");
    return `<svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}" preserveAspectRatio="xMidYMid slice"><title>${alt}</title><defs><clipPath id="cf"><rect x="60" y="60" width="300" height="170"/></clipPath></defs>${sky(time)}${ENV[env](time)}${fg}<rect width="640" height="360" fill="none" stroke="rgba(255,255,255,.06)"/></svg>`.replace(/id="sk"/g, `id="sk_${time}"`).replace(/url\(#sk\)/g, `url(#sk_${time})`);
  }
  return { render, envs: Object.keys(ENV), times: Object.keys(SKY), props: Object.keys(P) };
});
