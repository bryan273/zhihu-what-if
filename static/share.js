/* WHAT IF? v11 Watermarked Share Card PNG Generator & Zhihu Share Composer (zero external deps) */
(function () {
  "use strict";

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const raw = String(text || "").trim();
    if (!raw) return [];
    const hasSpace = /\s/.test(raw);
    const units = hasSpace ? raw.split(/\s+/) : [...raw];
    const lines = [];
    let cur = "";
    for (const u of units) {
      const next = cur ? (hasSpace ? cur + " " + u : cur + u) : u;
      if (ctx.measureText(next).width <= maxWidth) {
        cur = next;
      } else {
        if (cur) lines.push(cur);
        cur = u;
        if (maxLines && lines.length >= maxLines - 1) break;
      }
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines.length = maxLines;
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…";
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
    ctx.strokeStyle = "#e2e8f0";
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
        ctx.fillStyle = (edge || inner) ? "#0f172a" : "#ffffff";
        ctx.fillRect(x + (c0 + c) * cell, y + (r0 + r) * cell, cell + 0.4, cell + 0.4);
      }
    };
    const inFinder = (r, c) =>
      (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);

    ctx.fillStyle = "#0f172a";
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
    const W = 1200, H = 1600;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Soft warm studio backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#f8fafc");
    bg.addColorStop(0.5, "#eff6ff");
    bg.addColorStop(1, "#fef3c7");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative geometric glows
    ctx.fillStyle = "rgba(37, 99, 235, 0.08)";
    ctx.beginPath(); ctx.arc(1050, 180, 260, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(245, 158, 11, 0.10)";
    ctx.beginPath(); ctx.arc(140, 1420, 280, 0, Math.PI * 2); ctx.fill();

    // Main elevated card
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.10)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 64, 64, W - 128, H - 128, 36);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    roundRect(ctx, 64, 64, W - 128, H - 128, 36);
    ctx.stroke();

    const fontStack = '"Be Vietnam Pro", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    let y = 132;

    // Header brand badge
    ctx.fillStyle = "#2563eb";
    roundRect(ctx, 116, y - 34, 52, 52, 14);
    ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(130, y + 2); ctx.lineTo(154, y - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(130, y + 2); ctx.lineTo(156, y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(130, y + 2); ctx.lineTo(152, y + 10); ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.font = "800 32px " + fontStack;
    ctx.fillText("WHAT IF?", 184, y + 2);

    // Outcome badge pill on right
    const badge = String(opts.badge || "SIMULATION OUTCOME").toUpperCase().slice(0, 28);
    ctx.font = "700 20px " + fontStack;
    const bw = ctx.measureText(badge).width + 40;
    ctx.fillStyle = "#eff6ff";
    roundRect(ctx, W - 116 - bw, y - 28, bw, 44, 22);
    ctx.fill();
    ctx.fillStyle = "#1d4ed8";
    ctx.fillText(badge, W - 116 - bw + 20, y + 1);

    y += 74;
    // Scenario title + road subtitle
    ctx.fillStyle = "#2563eb";
    ctx.font = "700 24px " + fontStack;
    const scLines = wrapLines(ctx, opts.caseTitle || "Life Decision Simulation", W - 232, 2);
    for (const ln of scLines) { ctx.fillText(ln, 116, y); y += 34; }
    if (opts.roadTitle) {
      ctx.fillStyle = "#64748b";
      ctx.font = "600 22px " + fontStack;
      ctx.fillText("Path: " + String(opts.roadTitle).slice(0, 60), 116, y + 4);
      y += 42;
    }

    // Divider
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(116, y); ctx.lineTo(W - 116, y); ctx.stroke();
    y += 58;

    // Fate Headline
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 48px " + fontStack;
    const headLines = wrapLines(ctx, opts.headline || opts.endTitle || "Every choice carries a quiet price.", W - 232, 3);
    for (const ln of headLines) { ctx.fillText(ln, 116, y); y += 62; }
    y += 14;

    // Core insight callout box
    const insight = String(opts.insight || opts.summary || "").trim();
    if (insight) {
      ctx.font = "600 26px " + fontStack;
      const iLines = wrapLines(ctx, insight, W - 292, 4);
      const boxH = iLines.length * 38 + 44;
      ctx.fillStyle = "#eff6ff";
      roundRect(ctx, 116, y, W - 232, boxH, 20);
      ctx.fill();
      ctx.fillStyle = "#2563eb";
      roundRect(ctx, 116, y, 8, boxH, 4);
      ctx.fill();
      ctx.fillStyle = "#1e3a8a";
      let iy = y + 44;
      for (const ln of iLines) { ctx.fillText(ln, 148, iy); iy += 38; }
      y += boxH + 34;
    }

    // Gained vs Sacrificed compact ledger
    const gained = (opts.gained || []).slice(0, 2);
    const lost = (opts.sacrificed || []).slice(0, 2);
    if (gained.length || lost.length) {
      const colW = (W - 256) / 2;
      const boxH = 196;
      // Gained
      ctx.fillStyle = "#f0fdf4";
      roundRect(ctx, 116, y, colW, boxH, 18); ctx.fill();
      ctx.strokeStyle = "#bbf7d0"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#15803d"; ctx.font = "800 18px " + fontStack;
      ctx.fillText("GAINED", 140, y + 36);
      ctx.fillStyle = "#14532d"; ctx.font = "500 21px " + fontStack;
      let gy = y + 72;
      for (const g of gained) {
        const gl = wrapLines(ctx, "+ " + (g.item || g), colW - 44, 2);
        for (const ln of gl) { ctx.fillText(ln, 140, gy); gy += 28; }
        gy += 6;
      }

      // Sacrificed
      const rx = 116 + colW + 24;
      ctx.fillStyle = "#fef2f2";
      roundRect(ctx, rx, y, colW, boxH, 18); ctx.fill();
      ctx.strokeStyle = "#fecaca"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#b91c1c"; ctx.font = "800 18px " + fontStack;
      ctx.fillText("SACRIFICED", rx + 24, y + 36);
      ctx.fillStyle = "#7f1d1d"; ctx.font = "500 21px " + fontStack;
      let ly = y + 72;
      for (const l of lost) {
        const ll = wrapLines(ctx, "- " + (l.item || l), colW - 44, 2);
        for (const ln of ll) { ctx.fillText(ln, rx + 24, ly); ly += 28; }
        ly += 6;
      }
      y += boxH + 34;
    }

    // 5-Metric Final State Bars
    const metrics = (opts.metrics || []).slice(0, 5);
    if (metrics.length) {
      ctx.fillStyle = "#475569";
      ctx.font = "800 19px " + fontStack;
      ctx.fillText("FINAL STATE SNAPSHOT", 116, y + 10);
      y += 32;
      const barW = W - 232;
      for (const m of metrics) {
        const v = Math.max(0, Math.min(100, Number(m.value || 0)));
        ctx.fillStyle = "#0f172a"; ctx.font = "600 21px " + fontStack;
        ctx.fillText(String(m.label || m.id).slice(0, 32), 116, y + 22);
        ctx.fillStyle = "#2563eb"; ctx.font = "800 21px " + fontStack;
        const vs = String(Math.round(v));
        ctx.fillText(vs, W - 116 - ctx.measureText(vs).width, y + 22);
        ctx.fillStyle = "#e2e8f0";
        roundRect(ctx, 116, y + 32, barW, 12, 6); ctx.fill();
        ctx.fillStyle = v >= 65 ? "#10b981" : v >= 40 ? "#2563eb" : "#f59e0b";
        roundRect(ctx, 116, y + 32, Math.max(12, barW * (v / 100)), 12, 6); ctx.fill();
        y += 58;
      }
    }

    // Watermark Footer Bar
    const fy = H - 236;
    ctx.fillStyle = "#0f172a";
    roundRect(ctx, 116, fy, W - 232, 134, 22);
    ctx.fill();

    const shareUrl = opts.shareUrl || "https://getunfoldia.com/whatif/";
    drawQrBadge(ctx, W - 116 - 116, fy + 21, 92, shareUrl);

    ctx.fillStyle = "#93c5fd";
    ctx.font = "700 18px " + fontStack;
    ctx.fillText("POWERED BY UNFOLDIA STUDIO", 148, fy + 44);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 26px " + fontStack;
    ctx.fillText("Try this decision yourself on WHAT IF?", 148, fy + 80);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 20px " + fontStack;
    ctx.fillText(shareUrl.replace(/^https?:\/\//, "").slice(0, 52), 148, fy + 112);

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
    const url = opts.shareUrl || "https://getunfoldia.com/whatif/";
    const lang = opts.lang || "zh";
    const title = opts.caseTitle || "";
    const head = opts.headline || opts.endTitle || "";
    const insight = opts.insight || opts.summary || "";
    if (mode === "ask") {
      if (lang === "zh") {
        return `【真实抉择求助】${title}\n\n我的纠结背景：${opts.question || title}\n我在 WHAT IF? 概率决策模拟器里演练了不同路线，想听听知乎上有亲身经历的过来人怎么看？\n\n👉 点击体验同一个抉择场景（支持自定义推演）：${url}\n\n#WhatIf决策模拟器 #人生选择 #知乎AI黑客松 #UnfoldiaStudio`;
      }
      if (lang === "vi") {
        return `[Hỏi ý kiến cộng đồng Zhihu] ${title}\n\nTình huống của mình: ${opts.question || title}\nMình vừa chạy mô phỏng đa nhánh trên WHAT IF? và muốn nghe thêm góc nhìn từ người đã trải qua thực tế.\n\n👉 Thử tự mô phỏng tình huống này tại: ${url}\n\n#WhatIf决策模拟器 #UnfoldiaStudio`;
      }
      return `[Asking Real People on Zhihu] ${title}\n\nMy dilemma: ${opts.question || title}\nI rehearsed multiple branching futures in WHAT IF? and would love real-world perspectives from people who lived through this.\n\n👉 Play this exact scenario yourself: ${url}\n\n#WhatIf决策模拟器 #UnfoldiaStudio`;
    }
    if (lang === "zh") {
      return `刚在 WHAT IF? 演练完《${title}》\n\n我选的路径：${opts.roadTitle || "自定义推演"}\n最终结局定格：「${head}」\n核心洞察：${insight}\n\n不做算命，只演练选择背后的连锁代价与概率分支。你也来试试你的版本：\n👉 ${url}\n\n#WhatIf决策模拟器 #知乎AI黑客松 #UnfoldiaStudio`;
    }
    if (lang === "vi") {
      return `Mình vừa hoàn thành mô phỏng "${title}" trên WHAT IF?\n\nHướng đã chọn: ${opts.roadTitle || "Custom"}\nKết cục: "${head}"\nGóc nhìn cốt lõi: ${insight}\n\nThử tự diễn tập lựa chọn của bạn tại:\n👉 ${url}\n\n#WhatIf决策模拟器 #UnfoldiaStudio`;
    }
    return `I just rehearsed "${title}" on WHAT IF?\n\nPath taken: ${opts.roadTitle || "Custom"}\nOutcome: "${head}"\nCore insight: ${insight}\n\nTry your own version and compare futures:\n👉 ${url}\n\n#WhatIf决策模拟器 #UnfoldiaStudio`;
  }

  window.WhatIfShare = { renderCard, downloadPng, copyPng, buildZhihuPost };
})();
