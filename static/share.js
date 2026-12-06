/* WHAT IF v13 Watermarked Share Card PNG Generator & Zhihu Share Composer (zero external deps) */
(function () {
  "use strict";

  const SHARE_I18N = {
    en: {
      slogan: "Every Choice Has a Price.",
      path: "Path",
      gain: "WHAT YOU GAIN",
      pay: "WHAT YOU PAY (EST.)",
      unexp: "THE UNEXPECTED PRICE",
      remains: "WHAT REMAINS",
      snap: "FINAL STATE SNAPSHOT",
      cta: "Explore this choice on WHAT IF",
      powered: "Powered by Unfoldia Studio",
      estShort: "est.",
    },
    zh: {
      slogan: "每一次选择，都有它的代价。",
      path: "所选路径",
      gain: "获得回报",
      pay: "付出代价（估算）",
      unexp: "意料之外的代价",
      remains: "依然保留",
      snap: "终点筹码快照",
      cta: "来 WHAT IF 体验你的版本",
      powered: "Unfoldia Studio 出品",
      estShort: "估算",
    },
    vi: {
      slogan: "Mỗi lựa chọn đều có cái giá của nó.",
      path: "Hướng đi",
      gain: "NHẬN ĐƯỢC",
      pay: "TRẢ GIÁ (ƯỚC TÍNH)",
      unexp: "CÁI GIÁ NGOÀI DỰ TÍNH",
      remains: "CÒN LẠI",
      snap: "TRẠNG THÁI CUỐI",
      cta: "Tự trải nghiệm trên WHAT IF",
      powered: "Phát triển bởi Unfoldia Studio",
      estShort: "ước tính",
    },
    id: {
      slogan: "Setiap Pilihan Ada Harganya.",
      path: "Jalur",
      gain: "APA YANG ANDA RAIH",
      pay: "APA YANG ANDA BAYAR (PERK.)",
      unexp: "HARGA TAK TERDUGA",
      remains: "APA YANG TERSISA",
      snap: "POTRET KONDISI AKHIR",
      cta: "Jelajahi pilihan ini di WHAT IF",
      powered: "Didukung oleh Unfoldia Studio",
      estShort: "perk.",
    },
    ja: {
      slogan: "すべての選択に代償がある。",
      path: "ルート",
      gain: "得たもの",
      pay: "支払う代償（推定）",
      unexp: "予想外の代償",
      remains: "残るもの",
      snap: "最終状態スナップショット",
      cta: "WHAT IF でこの選択を体験",
      powered: "Powered by Unfoldia Studio",
      estShort: "推定",
    },
    ko: {
      slogan: "모든 선택에는 대가가 따른다.",
      path: "경로",
      gain: "얻은 것",
      pay: "지불한 대가 (추정)",
      unexp: "예상 밖의 대가",
      remains: "남는 것",
      snap: "최종 상태 스냅샷",
      cta: "WHAT IF 에서 이 선택 체험하기",
      powered: "Powered by Unfoldia Studio",
      estShort: "추정",
    },
    es: {
      slogan: "Cada elección tiene un precio.",
      path: "Ruta",
      gain: "LO QUE GANAS",
      pay: "LO QUE PAGAS (EST.)",
      unexp: "EL PRECIO INESPERADO",
      remains: "LO QUE PERMANECE",
      snap: "ESTADO FINAL",
      cta: "Explora esta elección en WHAT IF",
      powered: "Impulsado por Unfoldia Studio",
      estShort: "est.",
    },
    fr: {
      slogan: "Chaque choix a un prix.",
      path: "Voie",
      gain: "CE QUE VOUS GAGNEZ",
      pay: "CE QUE VOUS PAYEZ (EST.)",
      unexp: "LE PRIX INATTENDU",
      remains: "CE QUI RESTE",
      snap: "INSTANTANÉ FINAL",
      cta: "Explorez ce choix sur WHAT IF",
      powered: "Propulsé par Unfoldia Studio",
      estShort: "est.",
    },
    de: {
      slogan: "Jede Entscheidung hat ihren Preis.",
      path: "Pfad",
      gain: "WAS DU GEWINNST",
      pay: "WAS DU ZAHLST (GESCH.)",
      unexp: "DER UNERWARTETE PREIS",
      remains: "WAS BLEIBT",
      snap: "ENDSTAND-MOMENTAUFNAHME",
      cta: "Erkunde diese Wahl auf WHAT IF",
      powered: "Bereitgestellt von Unfoldia Studio",
      estShort: "gesch.",
    },
  };

  function cleanShareStr(v) {
    return String(v == null ? "" : v)
      .replace(/\s*\u2014\s*/g, ", ")
      .replace(/\s*\u2013\s*/g, " - ")
      .replace(/\b([a-z]+_[a-z0-9_]+)\b/g, (m) => m.replace(/_/g, " "))
      .replace(/\s+/g, " ")
      .trim();
  }

  function compactShareEst(est, estShort) {
    let s = cleanShareStr(est);
    if (!s) return "";
    s = s
      .replace(/\s*\((?:estimated|simulated|推演估算|估算|ước tính)\)\s*/gi, " ")
      .replace(/\s*（(?:推演估算|估算)）\s*/g, " ")
      .replace(/^(?:est\.?|estimated|估算|ước tính)\s*[:：]?\s*/i, "")
      .replace(/\s*[（(]([^()（）]+)[)）]\s*$/g, ", $1")
      .replace(/\s+/g, " ")
      .trim();
    if (!s) return "";
    s = s
      .replace(/Moderate commitment across timeline/i, "Moderate commitment")
      .replace(/Mức tiêu hao vừa trong khung thời gian/i, "Mức tiêu hao vừa");
    if (s.length > 30) {
      const cut = s.slice(0, 29);
      const sp = cut.lastIndexOf(" ");
      s = (sp > 14 ? cut.slice(0, sp) : cut).replace(/[,:;.\s-]+$/, "") + "...";
    }
    return `(${estShort}: ${s})`;
  }

  function normalizeListItems(raw, isPay, estShort) {
    if (!raw) return [];
    const out = [];
    if (Array.isArray(raw)) {
      for (const x of raw) {
        if (typeof x === "string") {
          const text = cleanShareStr(x);
          if (text) out.push({ text, estTag: isPay ? `(${estShort})` : "" });
        } else if (x && typeof x === "object") {
          const text = cleanShareStr(x.label || x.name || x.item || x.title || "");
          if (!text) continue;
          const estTag = isPay
            ? (compactShareEst(x.est || x.estimate || x.estimateText || x.severityLabel || "", estShort) || `(${estShort})`)
            : "";
          out.push({ text, estTag });
        }
      }
      return out;
    }
    if (typeof raw === "object") {
      for (const k of ["immediate", "longTerm", "hidden"]) {
        if (raw[k]) {
          const text = cleanShareStr(raw[k]);
          if (text) out.push({ text, estTag: isPay ? `(${estShort})` : "" });
        }
      }
      return out;
    }
    return out;
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const raw = String(text || "").trim();
    if (!raw) return [];
    const hasSpace = /\s/.test(raw);
    const units = hasSpace ? raw.split(/\s+/) : [...raw];
    const lines = [];
    let cur = "";
    let overflowed = false;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const next = cur ? (hasSpace ? cur + " " + u : cur + u) : u;
      if (ctx.measureText(next).width <= maxWidth) {
        cur = next;
      } else if (!cur) {
        let fit = u;
        while (fit.length > 1 && ctx.measureText(fit + "...").width > maxWidth) {
          fit = fit.slice(0, -1);
        }
        if (maxLines && lines.length >= maxLines - 1) {
          lines.push(fit + (fit.length < u.length || i < units.length - 1 ? "..." : ""));
          cur = "";
          overflowed = false;
          break;
        }
        lines.push(fit);
        cur = "";
      } else {
        lines.push(cur);
        if (maxLines && lines.length >= maxLines) {
          overflowed = true;
          cur = "";
          break;
        }
        cur = u;
      }
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines.length = maxLines;
      overflowed = true;
    }
    if (overflowed && lines.length) {
      let last = lines[lines.length - 1].replace(/[,\s;:]+$/, "");
      while (last.length > 1 && ctx.measureText(last + "...").width > maxWidth) {
        last = last.slice(0, -1).replace(/[,\s;:]+$/, "");
      }
      lines[lines.length - 1] = last + "...";
    }
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Deterministic stylized visual QR badge (finder patterns + URL hash matrix) */
  function drawQrBadge(ctx, x, y, size, url) {
    const n = 21;
    const cell = size / n;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, x - 8, y - 8, size + 16, size + 16, 14);
    ctx.fill();
    ctx.strokeStyle = "#e8dfd5";
    ctx.lineWidth = 2;
    ctx.stroke();

    let h = 2166136261 >>> 0;
    for (let i = 0; i < url.length; i++) { h ^= url.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    const bit = (r, c) => {
      h ^= (r * 31 + c * 17 + 7);
      h = Math.imul(h, 16777619) >>> 0;
      return (h >>> 12) & 1;
    };

    const drawFinder = (r0, c0) => {
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
        const edge = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        ctx.fillStyle = (edge || inner) ? "#231E29" : "#ffffff";
        ctx.fillRect(x + (c0 + c) * cell, y + (r0 + r) * cell, cell + 0.4, cell + 0.4);
      }
    };
    const inFinder = (r, c) =>
      (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);

    ctx.fillStyle = "#231E29";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (inFinder(r, c)) continue;
        if (r === 6 || c === 6) {
          if ((r + c) % 2 === 0) ctx.fillRect(x + c * cell, y + r * cell, cell + 0.4, cell + 0.4);
          continue;
        }
        if (bit(r, c)) ctx.fillRect(x + c * cell, y + r * cell, cell + 0.4, cell + 0.4);
      }
    }
    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);
  }

  function renderCard(opts) {
    opts = opts || {};
    const W = 1200, H = 1600;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    const lang = opts.lang || "en";
    const baseL = SHARE_I18N[lang] || SHARE_I18N.en;
    const L = Object.assign({}, baseL, opts.labels || {});
    const slogan = cleanShareStr(opts.slogan || L.slogan || baseL.slogan);

    // v15 Multicolor Ombre backdrop (Cloud Ivory -> Sunroom -> Soft Lavender Wash)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#FAF7F1");
    bg.addColorStop(0.55, "#F3E9DC");
    bg.addColorStop(1, "#EDE4EA");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(124, 131, 216, 0.14)";
    ctx.beginPath(); ctx.arc(1050, 180, 260, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(232, 167, 143, 0.16)";
    ctx.beginPath(); ctx.arc(140, 1420, 280, 0, Math.PI * 2); ctx.fill();

    // Main elevated receipt paper (#FAF7F1)
    ctx.save();
    ctx.shadowColor = "rgba(35, 30, 41, 0.14)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#FAF7F1";
    roundRect(ctx, 64, 64, W - 128, H - 128, 36);
    ctx.fill();
    ctx.restore();

    // 5-Stop Signature Ombre top bar (#7C83D8 -> #A58BC4 -> #D9A6B8 -> #E8A78F -> #E8C69B)
    const ombre = ctx.createLinearGradient(100, 0, W - 100, 0);
    ombre.addColorStop(0, "#7C83D8");
    ombre.addColorStop(0.26, "#A58BC4");
    ombre.addColorStop(0.54, "#D9A6B8");
    ombre.addColorStop(0.78, "#E8A78F");
    ombre.addColorStop(1, "#E8C69B");
    ctx.fillStyle = ombre;
    roundRect(ctx, 100, 64, W - 200, 12, 6);
    ctx.fill();

    ctx.strokeStyle = "#E4DAD0";
    ctx.lineWidth = 2;
    roundRect(ctx, 64, 64, W - 128, H - 128, 36);
    ctx.stroke();

    const fontStack = '"Inter", "Be Vietnam Pro", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    const displayStack = '"Space Grotesk", "Be Vietnam Pro", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    const monoStack = '"IBM Plex Mono", ui-monospace, Consolas, "PingFang SC", "Microsoft YaHei", monospace';
    const fy = H - 236;
    let y = 136;

    // Header brand badge ("WHAT IF" + "Every Choice Has a Price.") - Deep Ink + Linen/Ombre isometric fork
    ctx.fillStyle = "#231E29";
    roundRect(ctx, 116, y - 34, 54, 54, 14);
    ctx.fill();
    ctx.strokeStyle = "#FAF7F1"; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(143, y - 22); ctx.lineTo(128, y - 7); ctx.lineTo(143, y + 8); ctx.stroke();
    ctx.strokeStyle = "#E8A78F";
    ctx.beginPath(); ctx.moveTo(143, y - 22); ctx.lineTo(158, y - 7); ctx.lineTo(143, y + 8); ctx.stroke();

    ctx.fillStyle = "#231E29";
    ctx.font = "700 30px " + displayStack;
    ctx.fillText("WHAT IF", 184, y - 4);
    ctx.fillStyle = "#6C6375";
    ctx.font = "600 18px " + fontStack;
    ctx.fillText(slogan.slice(0, 56), 184, y + 22);

    // Outcome badge pill on right
    const badge = cleanShareStr(opts.badge || "THE PRICE OF CHOICE").toUpperCase().slice(0, 26);
    ctx.font = "600 17px " + monoStack;
    const bw = ctx.measureText(badge).width + 36;
    ctx.fillStyle = "#231E29";
    roundRect(ctx, W - 116 - bw, y - 28, bw, 42, 8);
    ctx.fill();
    ctx.fillStyle = "#FAF7F1";
    ctx.fillText(badge, W - 116 - bw + 18, y);

    y += 66;
    // Scenario title + road subtitle
    ctx.fillStyle = "#7D5472";
    ctx.font = "700 24px " + fontStack;
    const scLines = wrapLines(ctx, cleanShareStr(opts.caseTitle || "WHAT IF"), W - 232, 2);
    for (const ln of scLines) { ctx.fillText(ln, 116, y); y += 32; }
    if (opts.roadTitle) {
      ctx.fillStyle = "#6C6375";
      ctx.font = "600 21px " + fontStack;
      ctx.fillText(`${L.path}: ${cleanShareStr(opts.roadTitle).slice(0, 56)}`, 116, y + 2);
      y += 34;
    }

    // Divider
    ctx.strokeStyle = "#E4DAD0"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(116, y); ctx.lineTo(W - 116, y); ctx.stroke();
    y += 48;

    // Fate Headline
    ctx.fillStyle = "#231E29";
    ctx.font = "700 42px " + displayStack;
    const headLines = wrapLines(ctx, cleanShareStr(opts.headline || opts.endTitle || slogan), W - 232, 2);
    for (const ln of headLines) { ctx.fillText(ln, 116, y); y += 54; }
    y += 8;

    // Core insight callout box (keep compact so receipt + snapshot fit cleanly above fy)
    const pr = opts.priceReceipt && typeof opts.priceReceipt === "object" ? opts.priceReceipt : null;
    const insight = cleanShareStr(opts.insight || opts.summary || (pr && pr.totalSummary) || "");
    if (insight) {
      ctx.font = "600 23px " + fontStack;
      const iLines = wrapLines(ctx, insight, W - 292, 3);
      const boxH = iLines.length * 32 + 34;
      ctx.fillStyle = "#F3E9DC";
      roundRect(ctx, 116, y, W - 232, boxH, 18);
      ctx.fill();
      ctx.fillStyle = "#7C83D8";
      roundRect(ctx, 116, y, 8, boxH, 4);
      ctx.fill();
      ctx.fillStyle = "#231E29";
      let iy = y + 36;
      for (const ln of iLines) { ctx.fillText(ln, 146, iy); iy += 32; }
      y += boxH + 22;
    }

    // Price Receipt Gain vs Pay 2-column block
    const rawGain = (pr && Array.isArray(pr.gain) && pr.gain.length) ? pr.gain : opts.gained;
    const rawPay = (pr && Array.isArray(pr.pay) && pr.pay.length) ? pr.pay : opts.sacrificed;
    const gained = normalizeListItems(rawGain, false, L.estShort).slice(0, 2);
    const lost = normalizeListItems(rawPay, true, L.estShort).slice(0, 2);

    if (gained.length || lost.length) {
      const colW = (W - 256) / 2;
      const boxH = 240;
      const lineMaxW = colW - 44;
      ctx.fillStyle = "#edf3f0";
      roundRect(ctx, 116, y, colW, boxH, 18); ctx.fill();
      ctx.strokeStyle = "#c9dcd2"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#3f7d62"; ctx.font = "600 17px " + monoStack;
      ctx.fillText(String(L.gain).toUpperCase(), 140, y + 34);
      ctx.fillStyle = "#2f5e4a"; ctx.font = "500 20px " + fontStack;
      let gy = y + 68;
      for (const g of gained) {
        const gl = wrapLines(ctx, "+ " + g.text, lineMaxW, 3);
        for (const ln of gl) { ctx.fillText(ln, 140, gy); gy += 25; }
        gy += 8;
      }

      const rx = 116 + colW + 24;
      ctx.fillStyle = "#fbede7";
      roundRect(ctx, rx, y, colW, boxH, 18); ctx.fill();
      ctx.strokeStyle = "#f1c9bd"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#b5523c"; ctx.font = "600 17px " + monoStack;
      ctx.fillText(String(L.pay).toUpperCase(), rx + 24, y + 34);
      let ly = y + 68;
      for (const l of lost) {
        ctx.fillStyle = "#7a3626"; ctx.font = "500 20px " + fontStack;
        const combined = l.estTag ? (`- ${l.text} ${l.estTag}`) : (`- ${l.text}`);
        const unclipped = wrapLines(ctx, combined, lineMaxW, 0);
        if (unclipped.length <= 2) {
          for (const ln of unclipped) { ctx.fillText(ln, rx + 24, ly); ly += 25; }
        } else {
          const ll = wrapLines(ctx, "- " + l.text, lineMaxW, 2);
          for (const ln of ll) { ctx.fillText(ln, rx + 24, ly); ly += 25; }
          if (l.estTag) {
            ctx.fillStyle = "#b5523c"; ctx.font = "700 17px " + fontStack;
            const el = wrapLines(ctx, "  " + l.estTag, lineMaxW, 1);
            for (const eln of el) { ctx.fillText(eln, rx + 24, ly); ly += 22; }
          }
        }
        ly += 8;
      }
      y += boxH + 20;
    }

    // Unexpected Price / What Remains banner
    const unexpText = cleanShareStr(opts.unexpectedPrice || (pr && pr.unexpectedPrice && pr.unexpectedPrice.description) || "");
    const rawRem = opts.remainsSummary
      || (pr && Array.isArray(pr.remains) && pr.remains[0] && ((pr.remains[0].id === "rm_buf" && pr.remains[0].detail) ? pr.remains[0].detail : (pr.remains[0].label || pr.remains[0].detail)))
      || "";
    const remText = cleanShareStr(rawRem)
      .replace(/:\s*(\d+\/100)\b/g, " ($1)")
      .replace(/:\s+/g, " - ");
    if ((unexpText || remText) && y + 120 < fy) {
      const bannerLines = [];
      if (unexpText) {
        ctx.font = "600 19px " + fontStack;
        const ul = wrapLines(ctx, `${L.unexp}: ${unexpText}`, W - 280, 2);
        for (const l of ul) bannerLines.push({ text: l, color: "#7D5472" });
      }
      if (remText) {
        ctx.font = "600 19px " + fontStack;
        const rl = wrapLines(ctx, `${L.remains}: ${remText}`, W - 280, 1);
        for (const l of rl) bannerLines.push({ text: l, color: "#494C8E" });
      }
      if (bannerLines.length) {
        const bH = bannerLines.length * 28 + 30;
        if (y + bH + 18 < fy) {
          ctx.fillStyle = "#F3E9DC";
          roundRect(ctx, 116, y, W - 232, bH, 16); ctx.fill();
          ctx.strokeStyle = "#D9A6B8"; ctx.lineWidth = 2; ctx.stroke();
          ctx.font = "600 19px " + fontStack;
          let by = y + 32;
          for (const bl of bannerLines) {
            ctx.fillStyle = bl.color;
            ctx.fillText(bl.text, 140, by);
            by += 28;
          }
          y += bH + 18;
        }
      }
    }

    // Compact Final State Snapshot Bars (strictly bounded above fy)
    const metrics = (opts.metrics || []).slice(0, 5);
    const maxBars = Math.max(0, Math.floor((fy - y - 48) / 48));
    if (metrics.length && maxBars > 0) {
      ctx.fillStyle = "#4A4352";
      ctx.font = "600 17px " + monoStack;
      ctx.fillText(String(L.snap).toUpperCase(), 116, y + 10);
      y += 28;
      const barW = W - 232;
      for (const m of metrics.slice(0, maxBars)) {
        const v = Math.max(0, Math.min(100, Number(m.value || 0)));
        ctx.fillStyle = "#231E29"; ctx.font = "600 19px " + fontStack;
        ctx.fillText(cleanShareStr(m.label || m.id).slice(0, 34), 116, y + 18);
        ctx.fillStyle = "#494C8E"; ctx.font = "600 19px " + monoStack;
        const vs = String(Math.round(v));
        ctx.fillText(vs, W - 116 - ctx.measureText(vs).width, y + 18);
        ctx.fillStyle = "#E4DAD0";
        roundRect(ctx, 116, y + 26, barW, 10, 5); ctx.fill();
        ctx.fillStyle = v >= 65 ? "#7C83D8" : v >= 40 ? "#A58BC4" : "#E8A78F";
        roundRect(ctx, 116, y + 26, Math.max(10, barW * (v / 100)), 10, 5); ctx.fill();
        y += 48;
      }
    }

    // Watermark Footer Bar
    ctx.fillStyle = "#231E29";
    roundRect(ctx, 116, fy, W - 232, 134, 22);
    ctx.fill();

    const shareUrl = opts.shareUrl || "https://getunfoldia.com/whatif/";
    drawQrBadge(ctx, W - 116 - 116, fy + 21, 92, shareUrl);

    ctx.fillStyle = "#E8C69B";
    ctx.font = "600 16px " + monoStack;
    ctx.fillText(String(L.powered), 148, fy + 42);
    ctx.fillStyle = "#FAF7F1";
    ctx.font = "700 25px " + displayStack;
    ctx.fillText(cleanShareStr(L.cta), 148, fy + 78);
    ctx.fillStyle = "#D9A6B8";
    ctx.font = "500 19px " + fontStack;
    ctx.fillText(shareUrl.replace(/^https?:\/\//, "").slice(0, 52), 148, fy + 110);

    return { canvas, dataUrl: canvas.toDataURL("image/png") };
  }

  function downloadPng(opts, filename) {
    const { dataUrl } = renderCard(opts);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename || "whatif-decision-card.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return dataUrl;
  }

  async function copyPng(opts) {
    const { canvas } = renderCard(opts);
    if (!navigator.clipboard || !window.ClipboardItem) return false;
    return new Promise((resolve) => {
      canvas.toBlob(async (blob) => {
        if (!blob) return resolve(false);
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          resolve(true);
        } catch { resolve(false); }
      }, "image/png");
    });
  }

  function buildZhihuPost(opts, mode) {
    opts = opts || {};
    const url = opts.shareUrl || "https://getunfoldia.com/whatif/";
    const lang = opts.lang || "zh";
    const title = cleanShareStr(opts.caseTitle || "");
    const head = cleanShareStr(opts.headline || opts.endTitle || "");
    const insight = cleanShareStr(opts.insight || opts.summary || "");
    const unexp = cleanShareStr(opts.unexpectedPrice || (opts.priceReceipt && opts.priceReceipt.unexpectedPrice && opts.priceReceipt.unexpectedPrice.description) || "");
    if (mode === "ask") {
      if (lang === "zh") {
        return cleanShareStr(`【真实抉择求助】${title}\n\n我的纠结背景：${opts.question || title}\n我在 WHAT IF 互动抉择游戏里体验了不同路线，想听听知乎上有亲身经历的过来人怎么看？\n\n👉 点击体验同一个抉择场景（支持自定义分支）：${url}\n\n#WhatIf如果人生 #人生选择 #UnfoldiaStudio`);
      }
      if (lang === "vi") {
        return cleanShareStr(`[Hỏi ý kiến cộng đồng Zhihu] ${title}\n\nTình huống của mình: ${opts.question || title}\nMình vừa trải nghiệm các nhánh tương lai trên WHAT IF và muốn nghe thêm góc nhìn từ người đã trải qua thực tế.\n\n👉 Thử tự trải nghiệm tình huống này tại: ${url}\n\n#WhatIfNếuNhư #UnfoldiaStudio`);
      }
      const askTpl = {
        id: `[Bertanya pada Pengalaman Nyata di Zhihu] ${title}\n\nDilema saya: ${opts.question || title}\nSaya baru mencoba beberapa masa depan bercabang di WHAT IF dan ingin mendengar sudut pandang nyata dari orang-orang yang pernah mengalaminya.\n\n👉 Mainkan skenario yang sama: ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
        ja: `[Zhihu で実体験者に聞く] ${title}\n\n自分のジレンマ：${opts.question || title}\nWHAT IF で複数の分岐を体験しました。実際に経験した方のリアルな視点を伺いたいです。\n\n👉 同じシナリオを自分で体験する：${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
        ko: `[Zhihu 실제 경험자에게 묻기] ${title}\n\n나의 고민: ${opts.question || title}\nWHAT IF 에서 여러 분기를 체험해 보았고, 실제로 겪어 본 분들의 현실적인 시각을 듣고 싶습니다.\n\n👉 같은 시나리오 직접 플레이하기: ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
        es: `[Pregunta a personas reales en Zhihu] ${title}\n\nMi dilema: ${opts.question || title}\nExploré varios futuros ramificados en WHAT IF y me gustaría escuchar perspectivas reales de quienes lo vivieron.\n\n👉 Juega este mismo escenario: ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
        fr: `[Demander à des personnes réelles sur Zhihu] ${title}\n\nMon dilemme : ${opts.question || title}\nJ'ai exploré plusieurs futurs ramifiés sur WHAT IF et j'aimerais recueillir des retours vécus.\n\n👉 Jouez ce même scénario : ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
        de: `[Echte Erfahrungen auf Zhihu fragen] ${title}\n\nMein Dilemma: ${opts.question || title}\nIch habe verschiedene Zukünfte in WHAT IF durchgespielt und möchte reale Perspektiven von Menschen hören, die das erlebt haben.\n\n👉 Dasselbe Szenario selbst spielen: ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
      };
      if (askTpl[lang]) return cleanShareStr(askTpl[lang]);
      return cleanShareStr(`[Asking Real People on Zhihu] ${title}\n\nMy dilemma: ${opts.question || title}\nI explored multiple branching futures in WHAT IF and would love real-world perspectives from people who lived through this.\n\n👉 Play this exact scenario yourself: ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`);
    }
    if (lang === "zh") {
      return cleanShareStr(`刚在 WHAT IF 体验完《${title}》\n\n我选的路径：${opts.roadTitle || "自定义分支"}\n最终结局定格：「${head}」\n${unexp ? `意料之外的代价：${unexp}\n` : ""}核心洞察：${insight}\n\n每一次选择，都有它的代价。你也来试试你的版本：\n👉 ${url}\n\n#WhatIf如果人生 #UnfoldiaStudio`);
    }
    if (lang === "vi") {
      return cleanShareStr(`Mình vừa hoàn thành trải nghiệm "${title}" trên WHAT IF\n\nHướng đã chọn: ${opts.roadTitle || "Nhánh riêng"}\nKết cục: "${head}"\n${unexp ? `Cái giá ngoài dự tính: ${unexp}\n` : ""}Góc nhìn cốt lõi: ${insight}\n\nMỗi lựa chọn đều có cái giá của nó. Thử tự khám phá lựa chọn của bạn tại:\n👉 ${url}\n\n#WhatIfNếuNhư #UnfoldiaStudio`);
    }
    const resTpl = {
      id: `Saya baru saja menjelajahi "${title}" di WHAT IF\n\nJalur dipilih: ${opts.roadTitle || "Khusus"}\nHasil: "${head}"\n${unexp ? `Harga tak terduga: ${unexp}\n` : ""}Wawasan inti: ${insight}\n\nSetiap Pilihan Ada Harganya. Coba versi Anda dan bandingkan masa depan:\n👉 ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
      ja: `WHAT IF で「${title}」を体験しました\n\n選んだルート：${opts.roadTitle || "カスタム"}\n結末：「${head}」\n${unexp ? `予想外の代償：${unexp}\n` : ""}核心の洞察：${insight}\n\nすべての選択に代償がある。あなたの選択も試してみてください：\n👉 ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
      ko: `WHAT IF 에서 "${title}" 시나리오를 체험했습니다\n\n선택한 경로: ${opts.roadTitle || "맞춤 경로"}\n결과: "${head}"\n${unexp ? `예상 밖의 대가: ${unexp}\n` : ""}핵심 통찰: ${insight}\n\n모든 선택에는 대가가 따른다. 나만의 선택을 시험해 보세요:\n👉 ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
      es: `Acabo de explorar "${title}" en WHAT IF\n\nRuta elegida: ${opts.roadTitle || "Personalizada"}\nDesenlace: "${head}"\n${unexp ? `Precio inesperado: ${unexp}\n` : ""}Conclusión clave: ${insight}\n\nCada elección tiene un precio. Prueba tu propia versión y compara futuros:\n👉 ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
      fr: `Je viens d'explorer « ${title} » sur WHAT IF\n\nVoie choisie : ${opts.roadTitle || "Personnalisée"}\nIssue : « ${head} »\n${unexp ? `Prix inattendu : ${unexp}\n` : ""}Enseignement clé : ${insight}\n\nChaque choix a un prix. Testez votre propre version et comparez les futurs :\n👉 ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
      de: `Ich habe gerade „${title}“ in WHAT IF durchgespielt\n\nGewählter Pfad: ${opts.roadTitle || "Eigener Pfad"}\nErgebnis: „${head}“\n${unexp ? `Unerwarteter Preis: ${unexp}\n` : ""}Zentrale Einsicht: ${insight}\n\nJede Entscheidung hat ihren Preis. Teste deine eigene Version und vergleiche Zukünfte:\n👉 ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`,
    };
    if (resTpl[lang]) return cleanShareStr(resTpl[lang]);
    return cleanShareStr(`I just explored "${title}" on WHAT IF\n\nPath taken: ${opts.roadTitle || "Custom"}\nOutcome: "${head}"\n${unexp ? `Unexpected price: ${unexp}\n` : ""}Core insight: ${insight}\n\nEvery Choice Has a Price. Try your own version and compare futures:\n👉 ${url}\n\n#WhatIfEveryChoice #UnfoldiaStudio`);
  }

  window.WhatIfShare = { renderCard, downloadPng, copyPng, buildZhihuPost, _wrapLines: wrapLines, _compactShareEst: compactShareEst };
})();
