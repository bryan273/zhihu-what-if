/* WHAT IF? v7.2 — Elevated 3D Narrative Game Engine (Three.js WebGL)
 * Mature stylized architectural art direction (Monument Valley / Firewatch / Journey inspired):
 *  - Gradient sky dome, warm sun disc, distant layered mountain silhouettes & soft cloud bands
 *  - Sculpted floating islands with tapered stone undersides, glowing stepped bridges, rich zone landmarks
 *  - Articulated indie-game traveler protagonist (flared coat, scarf, satchel, head contour, walking gait)
 *  - Elevated camera framing keeping protagonist + island cleanly ABOVE the bottom glass choice HUD */
(function () {
  "use strict";

  const MOOD_PRESETS = {
    dawn:  { top: 0x3B82F6, mid: 0xFDBA74, bot: 0xFEF3C7, fog: 0xFDE6C9, hemiSky: 0xFFF4E6, hemiGnd: 0x94A3B8, sun: 0xF59E0B, sunInt: 1.55, amb: 0.72, sunPos: [18, 16, -24] },
    day:   { top: 0x1D4ED8, mid: 0x93C5FD, bot: 0xEFF6FF, fog: 0xDBEAFE, hemiSky: 0xFFFFFF, hemiGnd: 0x94A3B8, sun: 0xFFFBEB, sunInt: 1.50, amb: 0.78, sunPos: [16, 26, -18] },
    dusk:  { top: 0x312E81, mid: 0xC084FC, bot: 0xFDBA74, fog: 0xE9D5FF, hemiSky: 0xFDE68A, hemiGnd: 0x475569, sun: 0xFB923C, sunInt: 1.40, amb: 0.65, sunPos: [-18, 12, -22] },
    night: { top: 0x0B1120, mid: 0x1E3A8A, bot: 0x334155, fog: 0x172554, hemiSky: 0x60A5FA, hemiGnd: 0x0F172A, sun: 0x93C5FD, sunInt: 0.95, amb: 0.55, sunPos: [-14, 18, -20] },
    storm: { top: 0x334155, mid: 0x64748B, bot: 0xCBD5E1, fog: 0x94A3B8, hemiSky: 0xE2E8F0, hemiGnd: 0x334155, sun: 0xCBD5E1, sunInt: 0.95, amb: 0.60, sunPos: [10, 20, -16] },
  };

  const ZONE_POS = {
    home_desk:        [0, 0, 0],
    transit_bridge:   [11, 0.5, -5],
    office_tower:     [21, 1.0, -1],
    cafe_table:       [12, 0.3, 8],
    campus_quad:      [22, 1.1, 10],
    airport_gate:     [32, 1.4, 3],
    night_apartment:  [2, 0.7, 12],
    horizon_overlook: [35, 2.5, -7],
  };

  function available() {
    if (!window.THREE) return false;
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }

  function makeMat(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.58, metalness: 0.08 }, opts || {}));
  }

  /** Build vertical gradient Sky Dome so every mood looks cinematic instead of flat */
  function createSkyDome(mood) {
    const c = document.createElement("canvas");
    c.width = 16; c.height = 256;
    const ctx = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c);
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
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(125, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    dome.userData.paint = paint;
    return dome;
  }

  /** Build distant stylized mountain ridges & floating soft clouds for depth */
  function createHorizonBackdrop() {
    const g = new THREE.Group();
    const mMat1 = makeMat(0x94A3B8, { roughness: 0.9, transparent: true, opacity: 0.42 });
    const mMat2 = makeMat(0x64748B, { roughness: 0.9, transparent: true, opacity: 0.28 });
    const peaks = [
      [-28, -5, -42, 16, 18], [-8, -5, -48, 22, 24], [18, -5, -46, 19, 21],
      [44, -5, -42, 24, 26], [64, -5, -32, 18, 20], [-36, -5, -18, 14, 15],
    ];
    peaks.forEach(([x, y, z, r, h], i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), i % 2 ? mMat1 : mMat2);
      cone.position.set(x, y + h * 0.4, z);
      cone.rotation.y = i * 0.7;
      g.add(cone);
    });

    // Soft floating stylized clouds
    const cMat = makeMat(0xFFFFFF, { roughness: 0.85, transparent: true, opacity: 0.72 });
    const clouds = [[-10, 11, -22], [14, 13, -26], [34, 12, -20], [5, 10, 22], [28, 14, 18]];
    clouds.forEach(([x, y, z]) => {
      const cl = new THREE.Group();
      cl.position.set(x, y, z);
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), cMat); p1.scale.set(1.8, 0.55, 0.9);
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), cMat); p2.position.set(1.4, 0.25, 0.1); p2.scale.set(1.3, 0.5, 0.85);
      const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), cMat); p3.position.set(-1.3, 0.15, -0.1); p3.scale.set(1.2, 0.45, 0.8);
      cl.add(p1, p2, p3);
      g.add(cl);
    });
    return g;
  }

  /** Refined indie-game 3D protagonist (flared traveler coat, scarf tail, satchel, head contour) */
  function createProtagonist() {
    const root = new THREE.Group();
    const coatMat = makeMat(0x1E3A8A, { roughness: 0.48 });
    const trimMat = makeMat(0x3B82F6, { roughness: 0.45 });
    const scarfMat = makeMat(0xF59E0B, { roughness: 0.45, emissive: 0xF59E0B, emissiveIntensity: 0.16 });
    const skinMat = makeMat(0xF8FAFC, { roughness: 0.42 });
    const hairMat = makeMat(0x0F172A, { roughness: 0.6 });
    const limbMat = makeMat(0x1E293B, { roughness: 0.65 });
    const bagMat = makeMat(0xB45309, { roughness: 0.65 });

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.10, 0.08, 0.80, 10);
    const legL = new THREE.Group(); legL.position.set(-0.14, 0.80, 0);
    const mLegL = new THREE.Mesh(legGeo, limbMat); mLegL.position.y = -0.40; mLegL.castShadow = true; legL.add(mLegL);
    const legR = new THREE.Group(); legR.position.set(0.14, 0.80, 0);
    const mLegR = new THREE.Mesh(legGeo, limbMat); mLegR.position.y = -0.40; mLegR.castShadow = true; legR.add(mLegR);
    root.add(legL, legR);

    // Body group
    const body = new THREE.Group(); body.position.y = 0.80;
    // Flared architectural traveler coat
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.40, 1.08, 16), coatMat);
    coat.position.y = 0.50; coat.castShadow = true; body.add(coat);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.035, 8, 20), trimMat);
    hem.rotation.x = Math.PI / 2; hem.position.y = -0.02; body.add(hem);

    // Traveler satchel / backpack on back
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.18), bagMat);
    pack.position.set(0, 0.68, -0.28); pack.castShadow = true; body.add(pack);

    // Scarf + swaying scarf tail
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.068, 10, 18), scarfMat);
    scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.05; body.add(scarf);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.05), scarfMat);
    tail.position.set(0.12, 0.86, -0.25); tail.rotation.x = 0.28; body.add(tail);

    // Head + stylized hair cap
    const head = new THREE.Group(); head.position.y = 1.34;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), skinMat); skull.castShadow = true; head.add(skull);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.222, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.02, -0.03); hair.rotation.x = -0.22; head.add(hair);
    body.add(head);

    // Arms
    const armGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.72, 10);
    const armL = new THREE.Group(); armL.position.set(-0.31, 0.96, 0);
    const mArmL = new THREE.Mesh(armGeo, coatMat); mArmL.position.y = -0.34; mArmL.castShadow = true; armL.add(mArmL);
    const armR = new THREE.Group(); armR.position.set(0.31, 0.96, 0);
    const mArmR = new THREE.Mesh(armGeo, coatMat); mArmR.position.y = -0.34; mArmR.castShadow = true; armR.add(mArmR);
    body.add(armL, armR);

    // Ground glow aura ring
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.50, 28), new THREE.MeshBasicMaterial({ color: 0x2563EB, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
    root.add(ring, body);

    root.userData = { legL, legR, armL, armR, body, head, tail, ring };
    return root;
  }

  function animateProtagonist(char, t, walking, action) {
    const u = char.userData;
    if (walking) {
      const w = Math.sin(t * 10.5);
      u.legL.rotation.x = w * 0.62;
      u.legR.rotation.x = -w * 0.62;
      u.armL.rotation.x = -w * 0.5;
      u.armR.rotation.x = w * 0.5;
      u.body.position.y = 0.80 + Math.abs(Math.cos(t * 10.5)) * 0.08;
      u.body.rotation.x = 0.10;
      u.tail.rotation.x = 0.55 + Math.sin(t * 10.5) * 0.18;
    } else {
      const b = Math.sin(t * 2.2);
      u.legL.rotation.x *= 0.84;
      u.legR.rotation.x *= 0.84;
      u.body.position.y = 0.80 + b * 0.025;
      u.tail.rotation.x = 0.24 + Math.sin(t * 2.6) * 0.08;
      if (action === "work_laptop" || action === "read_contract") {
        u.armL.rotation.x += (-0.75 - u.armL.rotation.x) * 0.1;
        u.armR.rotation.x += (-0.75 - u.armR.rotation.x) * 0.1;
        u.body.rotation.x += (0.12 - u.body.rotation.x) * 0.1;
      } else if (action === "talk_table") {
        u.armR.rotation.x += ((-0.45 + Math.sin(t * 3.4) * 0.2) - u.armR.rotation.x) * 0.12;
        u.armL.rotation.x += (-0.15 - u.armL.rotation.x) * 0.12;
        u.body.rotation.x += (0.04 - u.body.rotation.x) * 0.1;
      } else if (action === "headwind") {
        u.body.rotation.x += (0.18 - u.body.rotation.x) * 0.1;
        u.armL.rotation.x += (-0.3 - u.armL.rotation.x) * 0.1;
        u.armR.rotation.x += (-0.2 - u.armR.rotation.x) * 0.1;
      } else {
        u.armL.rotation.x += (b * 0.06 - u.armL.rotation.x) * 0.1;
        u.armR.rotation.x += (-b * 0.06 - u.armR.rotation.x) * 0.1;
        u.body.rotation.x += (0 - u.body.rotation.x) * 0.1;
      }
    }
  }

  /** Sculpted floating architectural island with tapered underside + landmark props */
  function buildZone(name, pos) {
    const g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);

    const stoneMat = makeMat(0xF8FAFC, { roughness: 0.55 });
    const underMat = makeMat(0x94A3B8, { roughness: 0.72 });
    const trimMat = makeMat(0xCBD5E1, { roughness: 0.55 });
    const accentBlue = makeMat(0x2563EB, { roughness: 0.35, emissive: 0x2563EB, emissiveIntensity: 0.22 });
    const accentGold = makeMat(0xF59E0B, { roughness: 0.38, emissive: 0xF59E0B, emissiveIntensity: 0.26 });
    const accentGreen = makeMat(0x10B981, { roughness: 0.5, emissive: 0x10B981, emissiveIntensity: 0.12 });
    const darkMat = makeMat(0x1E293B, { roughness: 0.48 });
    const woodMat = makeMat(0xD97706, { roughness: 0.72 });

    // Sculpted floating island deck + tapered rock/stone underside
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.5, 0.55, 8), stoneMat);
    deck.position.y = -0.28; deck.receiveShadow = true; deck.castShadow = true; g.add(deck);
    const under = new THREE.Mesh(new THREE.ConeGeometry(3.45, 2.8, 8), underMat);
    under.rotation.x = Math.PI; under.position.y = -1.95; g.add(under);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.88, 3.88, 0.12, 8), trimMat);
    rim.position.y = -0.02; rim.receiveShadow = true; g.add(rim);

    // Subtle cypress accent tree helper
    const addTree = (x, z, scale) => {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.11 * scale, 0.5 * scale, 6), woodMat);
      tr.position.set(x, 0.25 * scale, z); g.add(tr);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.48 * scale, 1.45 * scale, 7), accentGreen);
      top.position.set(x, 1.15 * scale, z); top.castShadow = true; g.add(top);
    };

    if (name === "home_desk") {
      const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.04, 16), makeMat(0xDBEAFE));
      rug.position.set(0, 0.02, -0.7); g.add(rug);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.05), woodMat);
      desk.position.set(0, 0.85, -1.4); desk.castShadow = true; g.add(desk);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.68, 0.06), accentBlue);
      screen.position.set(-0.1, 1.28, -1.55); screen.rotation.x = -0.14; g.add(screen);
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 12), accentGold);
      lamp.position.set(0.85, 1.42, -1.35); g.add(lamp);
      addTree(-2.3, -1.5, 0.9);
    } else if (name === "transit_bridge") {
      for (const x of [-2.3, 2.3]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), accentBlue);
        p.position.set(x, 1.6, -1.4); p.castShadow = true; g.add(p);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), accentGold);
        cap.position.set(x, 3.3, -1.4); g.add(cap);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.26, 0.34), accentBlue);
      beam.position.set(0, 3.05, -1.4); beam.castShadow = true; g.add(beam);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.12), accentGold);
      rail.position.set(0, 2.65, -1.4); g.add(rail);
    } else if (name === "office_tower") {
      const specs = [[-1.5, 2.7, trimMat], [0, 4.0, accentBlue], [1.5, 3.1, darkMat]];
      specs.forEach(([x, h, mat]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.05, h, 1.05), mat);
        b.position.set(x, h / 2, -1.7); b.castShadow = true; g.add(b);
      });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 1.08), accentGold);
      strip.position.set(0, 3.6, -1.7); g.add(strip);
      addTree(2.4, -0.5, 0.85);
    } else if (name === "cafe_table") {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 18), woodMat);
      top.position.set(0, 0.84, -1.2); top.castShadow = true; g.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.84, 10), darkMat);
      leg.position.set(0, 0.42, -1.2); g.add(leg);
      const awning = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.55, 8), makeMat(0xF59E0B, { roughness: 0.6 }));
      awning.position.set(0, 2.75, -1.2); awning.castShadow = true; g.add(awning);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), darkMat);
      pole.position.set(0, 1.3, -1.2); g.add(pole);
      addTree(-2.2, -1.0, 0.95); addTree(2.2, -1.2, 0.8);
    } else if (name === "campus_quad") {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), stoneMat);
      dome.position.set(0, 1.85, -1.7); dome.castShadow = true; g.add(dome);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), accentGold);
      finial.position.set(0, 3.18, -1.7); g.add(finial);
      for (const x of [-1.25, 0, 1.25]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.85, 10), trimMat);
        col.position.set(x, 0.92, -1.5); col.castShadow = true; g.add(col);
      }
      addTree(2.2, -0.8, 1.05); addTree(-2.2, -1.0, 0.9);
    } else if (name === "airport_gate") {
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.35, 0.2), darkMat);
      board.position.set(0, 2.05, -1.6); board.castShadow = true; g.add(board);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.26, 0.22), accentGold);
      strip.position.set(0, 2.32, -1.58); g.add(strip);
      const strip2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.22), accentBlue);
      strip2.position.set(-0.35, 1.85, -1.58); g.add(strip2);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.82, 0.34), accentBlue);
      bag.position.set(1.4, 0.41, -0.6); bag.castShadow = true; g.add(bag);
    } else if (name === "night_apartment") {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.4, 0.24), darkMat);
      wall.position.set(0, 1.2, -1.7); wall.castShadow = true; g.add(wall);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 0.28), accentGold);
      win.position.set(0, 1.32, -1.68); g.add(win);
      addTree(-2.3, -1.2, 0.85);
    } else {
      // horizon_overlook
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 12, 32), accentGold);
      ring.position.set(0, 1.85, -1.6); g.add(ring);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), accentBlue);
      crystal.position.set(0, 1.85, -1.6); crystal.castShadow = true; g.add(crystal);
      g.userData.crystal = crystal;
      addTree(-2.4, -0.9, 0.9); addTree(2.4, -0.9, 0.9);
    }
    return g;
  }

  function buildBridge(a, b) {
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const dist = va.distanceTo(vb);
    const grp = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.16, Math.max(0.5, dist - 5.6)),
      makeMat(0xF8FAFC, { roughness: 0.4, emissive: 0x2563EB, emissiveIntensity: 0.12 })
    );
    deck.receiveShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, Math.max(0.5, dist - 5.8)),
      makeMat(0x3B82F6, { emissive: 0x3B82F6, emissiveIntensity: 0.35 })
    );
    grp.add(deck, stripe);
    grp.position.copy(va).add(vb).multiplyScalar(0.5);
    grp.position.y -= 0.06;
    grp.lookAt(vb);
    return grp;
  }

  function createParticles(count, spread) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = Math.random() * 10 + 0.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xF59E0B, size: 0.16, transparent: true, opacity: 0.55 }));
  }

  /** Mount Full-Bleed 3D Crossroads Lobby on Home Page (#/) */
  function mountHero(el) {
    if (!el || !available()) return null;
    const scene = new THREE.Scene();
    const m = MOOD_PRESETS.dawn;
    scene.fog = new THREE.FogExp2(m.fog, 0.015);

    const w = el.clientWidth || 1200, h = el.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
    camera.position.set(0.6, 6.4, 14.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const dome = createSkyDome(m);
    const backdrop = createHorizonBackdrop();
    const hemi = new THREE.HemisphereLight(m.hemiSky, m.hemiGnd, 0.88);
    const sun = new THREE.DirectionalLight(m.sun, 1.48);
    sun.position.set(16, 20, 14); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(dome, backdrop, hemi, sun);

    const center = buildZone("horizon_overlook", [3.6, 0, 0]);
    const islA = buildZone("airport_gate", [-2.2, 0.7, -8.5]);
    const islB = buildZone("office_tower", [5.4, 1.1, -9.4]);
    const islC = buildZone("campus_quad", [12.0, 0.6, -5.8]);
    scene.add(center, islA, islB, islC);
    scene.add(buildBridge([3.6, 0, 0], [-2.2, 0.7, -8.5]));
    scene.add(buildBridge([3.6, 0, 0], [5.4, 1.1, -9.4]));
    scene.add(buildBridge([3.6, 0, 0], [12.0, 0.6, -5.8]));

    const protagonist = createProtagonist();
    protagonist.position.set(3.6, 0, 0.8);
    protagonist.rotation.y = Math.PI;
    scene.add(protagonist);

    const pts = createParticles(80, 30);
    scene.add(pts);

    let mx = 0, my = 0, targetYaw = Math.PI, raf = 0, disposed = false;
    const onMove = (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onResize = () => {
      if (disposed || !el) return;
      const nw = el.clientWidth || 1200, nh = el.clientHeight || 480;
      camera.aspect = nw / nh; camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      animateProtagonist(protagonist, t, false, "look_horizon");
      if (center.userData.crystal) center.userData.crystal.rotation.y = t * 0.8;
      protagonist.rotation.y += (targetYaw - protagonist.rotation.y) * 0.08;
      pts.rotation.y = t * 0.03;
      const cx = 1.4 + mx * 1.9 + Math.sin(t * 0.25) * 0.45;
      const cy = 6.0 - my * 0.75;
      camera.position.x += (cx - camera.position.x) * 0.05;
      camera.position.y += (cy - camera.position.y) * 0.05;
      camera.lookAt(3.6, 1.1, -3.8);
      renderer.render(scene, camera);
    };
    tick();

    return {
      lookAtPath(idx) {
        const yaws = [Math.PI + 0.55, Math.PI, Math.PI - 0.65];
        targetYaw = yaws[idx] !== undefined ? yaws[idx] : Math.PI;
      },
      dispose() {
        disposed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("resize", onResize);
        renderer.dispose();
      },
    };
  }

  /** Mount Full-Screen 3D Narrative Play World (#/play) */
  function mountPlay(el, initialZone, initialAction, initialMood) {
    if (!el || !available()) return null;
    const scene = new THREE.Scene();
    const m0 = MOOD_PRESETS[initialMood] || MOOD_PRESETS.dawn;
    scene.fog = new THREE.FogExp2(m0.fog, 0.015);

    const w = el.clientWidth || 1280, h = el.clientHeight || 720;
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const dome = createSkyDome(m0);
    const backdrop = createHorizonBackdrop();
    const hemi = new THREE.HemisphereLight(m0.hemiSky, m0.hemiGnd, m0.amb);
    const sun = new THREE.DirectionalLight(m0.sun, m0.sunInt);
    sun.position.set(m0.sunPos[0], m0.sunPos[1], m0.sunPos[2]);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    const rim = new THREE.PointLight(0x2563EB, 0.75, 20);
    scene.add(dome, backdrop, hemi, sun, rim);

    const zoneObjs = {};
    for (const [zName, pos] of Object.entries(ZONE_POS)) {
      zoneObjs[zName] = buildZone(zName, pos);
      scene.add(zoneObjs[zName]);
    }
    const links = [
      ["home_desk", "transit_bridge"], ["home_desk", "night_apartment"], ["home_desk", "cafe_table"],
      ["transit_bridge", "office_tower"], ["transit_bridge", "cafe_table"],
      ["cafe_table", "campus_quad"], ["office_tower", "airport_gate"],
      ["campus_quad", "airport_gate"], ["airport_gate", "horizon_overlook"], ["office_tower", "horizon_overlook"],
    ];
    for (const [a, b] of links) scene.add(buildBridge(ZONE_POS[a], ZONE_POS[b]));

    const protagonist = createProtagonist();
    const startP = ZONE_POS[initialZone] || ZONE_POS.home_desk;
    protagonist.position.set(startP[0], startP[1], startP[2] + 0.65);
    scene.add(protagonist);

    const pts = createParticles(90, 52);
    scene.add(pts);

    let curAction = initialAction || "look_horizon";
    let targetPos = new THREE.Vector3(startP[0], startP[1], startP[2] + 0.65);
    let targetMood = m0;
    let rimTargetColor = new THREE.Color(0x2563EB);
    let hoverBiasX = 0;
    let raf = 0, disposed = false;

    // Elevated framing: places protagonist + island cleanly in the upper-center ABOVE the bottom glass choice HUD!
    camera.position.set(targetPos.x + 2.4, targetPos.y + 5.4, targetPos.z + 10.6);

    const onResize = () => {
      if (disposed || !el) return;
      const nw = el.clientWidth || 1280, nh = el.clientHeight || 720;
      camera.aspect = nw / nh; camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const tmpFog = new THREE.Color();
    const tick = () => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      const diff = new THREE.Vector3().subVectors(targetPos, protagonist.position);
      const dist = diff.length();
      const walking = dist > 0.12;
      if (walking) {
        const speed = Math.min(dist, Math.max(5.5, dist * 1.65) * dt);
        diff.normalize();
        protagonist.position.addScaledVector(diff, speed);
        const yaw = Math.atan2(diff.x, diff.z);
        protagonist.rotation.y += (yaw - protagonist.rotation.y) * 0.16;
      } else {
        const idleYaw = hoverBiasX * 0.5;
        protagonist.rotation.y += (idleYaw - protagonist.rotation.y) * 0.08;
      }
      animateProtagonist(protagonist, t, walking, curAction);

      if (zoneObjs.horizon_overlook && zoneObjs.horizon_overlook.userData.crystal) {
        zoneObjs.horizon_overlook.userData.crystal.rotation.y = t * 0.9;
      }

      tmpFog.setHex(targetMood.fog);
      scene.fog.color.lerp(tmpFog, 0.05);
      rim.color.lerp(rimTargetColor, 0.09);
      rim.position.set(protagonist.position.x, protagonist.position.y + 2.5, protagonist.position.z + 1.6);
      dome.position.copy(protagonist.position);
      pts.position.set(protagonist.position.x, 0, protagonist.position.z);
      pts.rotation.y = t * 0.025;

      // Look slightly BELOW the protagonist's feet so the full character + island stay cleanly above the bottom overlay!
      const camGoal = new THREE.Vector3(
        protagonist.position.x + 2.0 + hoverBiasX * 1.2 + Math.sin(t * 0.28) * 0.35,
        protagonist.position.y + 5.2,
        protagonist.position.z + 10.4
      );
      camera.position.lerp(camGoal, 0.065);
      camera.lookAt(protagonist.position.x, protagonist.position.y - 0.65, protagonist.position.z - 0.8);
      renderer.render(scene, camera);
    };
    tick();

    return {
      walkTo(zone, action, mood) {
        const p = ZONE_POS[zone] || ZONE_POS.transit_bridge;
        targetPos.set(p[0], p[1], p[2] + 0.65);
        curAction = action || "look_horizon";
        if (mood && MOOD_PRESETS[mood]) {
          targetMood = MOOD_PRESETS[mood];
          dome.userData.paint(targetMood);
        }
      },
      preview(react, idx) {
        hoverBiasX = idx === 0 ? -1 : idx === 2 ? 1 : 0;
        if (react === "up" || react === "high") rimTargetColor.setHex(0x10B981);
        else if (react === "down" || react === "low") rimTargetColor.setHex(0xEF4444);
        else if (react === "mix" || react === "moderate") rimTargetColor.setHex(0xF59E0B);
        else rimTargetColor.setHex(0x2563EB);
      },
      dispose() {
        disposed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        renderer.dispose();
      },
    };
  }

  window.WhatIfWorld3D = { available, mountHero, mountPlay, ZONES: Object.keys(ZONE_POS) };
})();
