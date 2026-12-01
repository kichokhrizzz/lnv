/* Generador de pases fan-made · La Nueva Violencia
 * Todo se dibuja en <canvas>; nada se sube a ningún servidor.
 */
(() => {
  "use strict";

  const CFG = window.LNV_CONFIG;
  const $ = (id) => document.getElementById(id);

  // ── Medidas ────────────────────────────────────────────────
  const STORY = { w: 1080, h: 1920 };
  const CARD = { w: 780, h: 1230 };
  const PHOTO = { x: 40, y: 400, w: 380, h: 480 };
  const PAL = CFG.palette;
  const PAPER = PAL.paper;
  const INK = PAL.ink;
  const MUTED = PAL.muted;
  const ACCENT = PAL.accent;
  const HIGHLIGHT = PAL.highlight;
  const FONT_D = "Anton, Impact, 'Arial Narrow', sans-serif";
  const FONT_M = "'Space Mono', ui-monospace, monospace";

  // ── Estado ─────────────────────────────────────────────────
  const state = {
    name: "",
    level: CFG.levels[0],
    song: CFG.songs[0],
    concerts: 1,
    member: randomMember(),
    stamp: pick(CFG.stamps),
    filter: "copy",
    zoom: 1,
    offX: 0,
    offY: 0,
    img: null,
    entry: new Date().toTimeString().slice(0, 5),
    date: (() => {
      const d = new Date();
      const p2 = (n) => String(n).padStart(2, "0");
      return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
    })(),
  };

  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  const cardCanvas = makeCanvas(CARD.w, CARD.h);
  const noise = makeNoise(256);

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--bg", INK);
  rootStyle.setProperty("--fg", PAPER);
  rootStyle.setProperty("--dim", MUTED);
  rootStyle.setProperty("--accent", ACCENT);
  rootStyle.setProperty("--hl", HIGHLIGHT);

  // ── Utilidades ─────────────────────────────────────────────
  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randomMember() {
    return String(Math.floor(Math.random() * 1e6)).padStart(6, "0");
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    // mulberry32
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeNoise(size) {
    const c = makeCanvas(size, size);
    const g = c.getContext("2d");
    const d = g.createImageData(size, size);
    const r = rng(1312);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = r() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = r() * 40;
    }
    g.putImageData(d, 0, 0);
    return c;
  }

  function grain(g, w, h, alpha = 1) {
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = g.createPattern(noise, "repeat");
    g.fillRect(0, 0, w, h);
    g.restore();
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // Parte el texto en líneas; la última se recorta con "…" si no cabe.
  function wrap(g, text, maxW, maxLines) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (g.measureText(t).width <= maxW || !cur) cur = t;
      else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      let last = lines[maxLines - 1];
      while (last.length > 1 && g.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + "…";
    }
    return lines;
  }

  // Ajusta el tamaño de fuente para que el texto quepa en maxLines.
  function fitText(g, text, font, maxW, maxLines, from, to) {
    for (let size = from; size >= to; size -= 2) {
      g.font = font(size);
      const lines = wrap(g, text, maxW, 99);
      if (lines.length <= maxLines && lines.every((l) => g.measureText(l).width <= maxW)) {
        return { size, lines };
      }
    }
    g.font = font(to);
    return { size: to, lines: wrap(g, text, maxW, maxLines) };
  }

  // ── Foto con filtro ────────────────────────────────────────
  function drawPhoto(g) {
    const { x, y, w, h } = PHOTO;
    g.save();
    g.fillStyle = PAPER;
    g.fillRect(x, y, w, h);
    g.globalAlpha = 0.35;
    g.fillStyle = MUTED;
    g.fillRect(x, y, w, h);
    g.globalAlpha = 1;

    if (!state.img) {
      g.fillStyle = INK;
      g.font = `40px ${FONT_D}`;
      g.textAlign = "center";
      g.fillText("TU FOTO", x + w / 2, y + h / 2 - 20);
      g.restore();
      drawMugshotOverlay(g);
      strokeFrame(g);
      return;
    }

    const pc = makeCanvas(w, h);
    const p = pc.getContext("2d");
    const img = state.img;
    const base = Math.max(w / img.width, h / img.height) * state.zoom;
    const dw = img.width * base;
    const dh = img.height * base;
    clampOffsets(dw, dh);
    p.drawImage(img, (w - dw) / 2 + state.offX, (h - dh) / 2 + state.offY, dw, dh);

    if (state.filter !== "none") applyFilter(p, w, h, state.filter);

    g.drawImage(pc, x, y);
    g.restore();
    drawMugshotOverlay(g);
    strokeFrame(g);
  }

  function clampOffsets(dw, dh) {
    const mx = Math.max(0, (dw - PHOTO.w) / 2);
    const my = Math.max(0, (dh - PHOTO.h) / 2);
    state.offX = Math.min(mx, Math.max(-mx, state.offX));
    state.offY = Math.min(my, Math.max(-my, state.offY));
  }

  function strokeFrame(g) {
    g.save();
    g.lineWidth = 4;
    g.strokeStyle = INK;
    g.strokeRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
    g.restore();
  }

  function hexRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const DUO = [hexRgb(INK), hexRgb(PAPER)];

  function applyFilter(p, w, h, mode) {
    const d = p.getImageData(0, 0, w, h);
    const px = d.data;
    const r = rng(hash(state.member));
    const cx = w / 2;
    const cy = h / 2;
    const maxD = Math.hypot(cx, cy);

    for (let i = 0; i < px.length; i += 4) {
      const idx = i / 4;
      const xx = idx % w;
      const yy = (idx / w) | 0;
      let l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];

      if (mode === "copy") {
        // Fotocopia: contraste fuerte, posterizado y grano sucio.
        l = (l - 128) * 2.1 + 140;
        l += (r() - 0.5) * 60;
        l = Math.round(l / 48) * 48;
        if (r() < 0.002) l = 20; // motas de tóner
        const t = Math.max(0, Math.min(255, l)) / 255;
        // Duotono con la paleta: tinta → papel
        px[i] = DUO[0][0] + (DUO[1][0] - DUO[0][0]) * t;
        px[i + 1] = DUO[0][1] + (DUO[1][1] - DUO[0][1]) * t;
        px[i + 2] = DUO[0][2] + (DUO[1][2] - DUO[0][2]) * t;
      } else {
        // Flash 5 a.m.: blanco quemado al centro, viñeta y grano.
        const dist = Math.hypot(xx - cx, yy - cy) / maxD;
        const boost = 1.35 - dist * 0.9;
        for (let c = 0; c < 3; c++) {
          let v = (px[i + c] - 128) * 1.45 + 128;
          v = v * boost + (r() - 0.5) * 34;
          px[i + c] = Math.max(0, Math.min(255, v));
        }
        px[i + 2] *= 0.9; // un poco cálido
      }
    }
    p.putImageData(d, 0, 0);

    if (mode === "copy") {
      // Rayas horizontales de máquina.
      p.save();
      p.globalAlpha = 0.18;
      p.fillStyle = INK;
      for (let k = 0; k < 4; k++) p.fillRect(0, r() * h, w, 1 + r() * 3);
      p.restore();
    }
  }

  // ── Código de barras y QR ──────────────────────────────────
  function drawBarcode(g, x, y, w, h) {
    const r = rng(hash(state.member + state.name));
    g.save();
    g.fillStyle = INK;
    let cx = x;
    while (cx < x + w) {
      const bw = 2 + Math.floor(r() * 4) * 2;
      if (r() > 0.4) g.fillRect(cx, y, Math.min(bw, x + w - cx), h);
      cx += bw + 2;
    }
    g.font = `22px ${FONT_M}`;
    g.fillText(`LNV-${state.member}-${String(hash(state.name || "x") % 1e4).padStart(4, "0")}`, x, y + h + 30);
    g.restore();
  }

  function qrUrl() {
    return CFG.qrUrl || location.href.split("#")[0].split("?")[0];
  }

  function drawQR(g, x, y, size) {
    if (typeof qrcode !== "function") return;
    const qr = qrcode(0, "M");
    qr.addData(qrUrl());
    qr.make();
    const n = qr.getModuleCount();
    const cell = Math.floor(size / n);
    const off = Math.floor((size - cell * n) / 2);
    g.save();
    g.fillStyle = PAPER;
    g.fillRect(x, y, size, size);
    g.fillStyle = INK;
    for (let rr = 0; rr < n; rr++) {
      for (let cc = 0; cc < n; cc++) {
        if (qr.isDark(rr, cc)) g.fillRect(x + off + cc * cell, y + off + rr * cell, cell, cell);
      }
    }
    g.restore();
  }

  // ── Sello ──────────────────────────────────────────────────
  function drawStamp(g, cx, cy) {
    const s = makeCanvas(520, 200);
    const p = s.getContext("2d");
    const text = state.stamp;
    p.strokeStyle = ACCENT;
    p.fillStyle = ACCENT;
    p.lineWidth = 8;
    roundRect(p, 10, 10, 500, 180, 18);
    p.stroke();
    p.lineWidth = 3;
    roundRect(p, 26, 26, 468, 148, 10);
    p.stroke();
    p.textAlign = "center";
    p.textBaseline = "middle";
    const f = fitText(p, text, (sz) => `${sz}px ${FONT_D}`, 430, 2, 64, 30);
    p.font = `${f.size}px ${FONT_D}`;
    const lh = f.size * 1.05;
    f.lines.forEach((l, i) => p.fillText(l, 260, 100 + (i - (f.lines.length - 1) / 2) * lh));

    // Desgaste de tinta.
    p.globalCompositeOperation = "destination-out";
    const r = rng(hash(state.member + "stamp"));
    for (let k = 0; k < 900; k++) {
      p.globalAlpha = 0.3 + r() * 0.7;
      p.fillRect(r() * 520, r() * 200, 1 + r() * 4, 1 + r() * 3);
    }

    g.save();
    g.translate(cx, cy);
    g.rotate(-0.22);
    g.scale(0.62, 0.62);
    g.globalAlpha = 0.9;
    g.drawImage(s, -260, -100);
    g.restore();
  }

  // ── Credencial ─────────────────────────────────────────────
  function drawCard() {
    const g = cardCanvas.getContext("2d");
    const { w, h } = CARD;
    g.clearRect(0, 0, w, h);

    // Papel
    g.save();
    roundRect(g, 0, 0, w, h, 28);
    g.clip();
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 1);

    // Banda superior
    g.fillStyle = INK;
    g.fillRect(0, 90, w, 290);
    g.fillStyle = HIGHLIGHT;
    g.font = `bold 24px ${FONT_M}`;
    g.fillText(`FICHA DE INGRESO · INTERNO N° ${state.member}`, 40, 138, w - 80);
    g.fillStyle = PAPER;
    g.font = `120px ${FONT_D}`;
    g.fillText("LA NUEVA", 36, 262, w - 72);
    g.fillText("VIOLENCIA", 36, 365, w - 72);

    // Reincidencias: conciertos de la gira
    drawConcerts(g, 556, 168, 184, 196);

    // Foto de fichaje
    drawPhoto(g);

    // Campos a la derecha de la foto
    const fx = 456;
    const fw = w - fx - 48;
    label(g, "NOMBRE / ALIAS", fx, 430);
    g.fillStyle = INK;
    const name = (state.name || "TU NOMBRE").toUpperCase();
    const nf = fitText(g, name, (sz) => `${sz}px ${FONT_D}`, fw, 2, 64, 34);
    g.font = `${nf.size}px ${FONT_D}`;
    nf.lines.forEach((l, i) => g.fillText(l, fx, 430 + 18 + nf.size + i * nf.size * 1.02));

    label(g, "NIVEL DE ACCESO", fx, 630);
    g.fillStyle = INK;
    const lf = fitText(g, state.level, (sz) => `bold ${sz}px ${FONT_M}`, fw, 2, 28, 18);
    g.font = `bold ${lf.size}px ${FONT_M}`;
    lf.lines.forEach((l, i) => g.fillText(l, fx, 630 + 14 + lf.size + i * lf.size * 1.25));

    label(g, "INGRESO", fx, 745);
    label(g, "SALIDA", fx + 170, 745);
    g.fillStyle = INK;
    g.font = `44px ${FONT_D}`;
    g.fillText(state.entry, fx, 800);
    g.font = `18px ${FONT_M}`;
    g.fillText(state.date, fx, 826);
    g.fillStyle = ACCENT;
    g.font = `44px ${FONT_D}`;
    g.fillText("——", fx + 170, 800);

    // Cargo: la canción en loop
    label(g, "CARGO: ESCUCHAR EN LOOP", 40, 930);
    g.fillStyle = INK;
    const song = state.song.toUpperCase();
    const sf = fitText(g, song, (sz) => `${sz}px ${FONT_D}`, 400, 1, 80, 34);
    g.font = `${sf.size}px ${FONT_D}`;
    g.fillText(sf.lines[0], 40, 950 + sf.size);

    // Línea divisoria perforada
    g.save();
    g.setLineDash([10, 10]);
    g.lineWidth = 3;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(0, 1060);
    g.lineTo(w, 1060);
    g.stroke();
    g.restore();

    // Código de barras, huella y QR
    drawBarcode(g, 40, 1090, 330, 70);
    drawFingerprint(g, 410, 1078, 140);
    drawQR(g, w - 40 - 130, 1080, 130);

    // Sello
    drawStamp(g, 600, 900);

    // Texto vertical lateral
    g.save();
    g.translate(w - 14, 880);
    g.rotate(-Math.PI / 2);
    g.fillStyle = MUTED;
    g.font = `16px ${FONT_M}`;
    g.fillText("FAN-MADE · FICCIÓN · NO OFICIAL", 0, 0);
    g.restore();

    g.restore(); // clip

    // Ranura del clip (agujero real, transparente)
    g.save();
    g.globalCompositeOperation = "destination-out";
    roundRect(g, w / 2 - 70, 34, 140, 26, 13);
    g.fill();
    g.restore();
  }

  function drawConcerts(g, x, y, w, h) {
    const n = state.concerts;
    g.save();
    g.strokeStyle = MUTED;
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
    g.textAlign = "center";
    g.fillStyle = HIGHLIGHT;
    g.font = `bold 17px ${FONT_M}`;
    g.fillText("REINCIDENCIAS", x + w / 2, y + 30);
    g.fillStyle = n === 0 ? MUTED : PAPER;
    g.font = `110px ${FONT_D}`;
    g.fillText(String(n), x + w / 2, y + 146, w - 20);
    g.fillStyle = MUTED;
    g.font = `14px ${FONT_M}`;
    const sub = n === 0 ? "PRIMER INGRESO" : n === 1 ? "CONCIERTO DE LA GIRA" : "CONCIERTOS DE LA GIRA";
    g.fillText(sub, x + w / 2, y + 178, w - 16);
    g.restore();
  }

  // Regla de estatura y placa de fichaje sobre la foto
  function drawMugshotOverlay(g) {
    const { x, y, w, h } = PHOTO;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.lineCap = "butt";
    for (let k = 0, cm = 200; y + 30 + k * 20 < y + h - 4; k++, cm -= 5) {
      const ty = y + 30 + k * 20;
      const len = k % 2 === 0 ? 30 : 14;
      for (const [x0, x1] of [[x, x + len], [x + w - len, x + w]]) {
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(x0, ty); g.lineTo(x1, ty); g.stroke();
        g.strokeStyle = PAPER;
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(x0, ty); g.lineTo(x1, ty); g.stroke();
      }
      if (k % 2 === 0) {
        g.font = `bold 16px ${FONT_M}`;
        g.lineWidth = 4;
        g.strokeStyle = INK;
        g.fillStyle = PAPER;
        g.strokeText(String(cm), x + 36, ty + 6);
        g.fillText(String(cm), x + 36, ty + 6);
      }
    }

    // Placa con número de interno
    const pw = 250, ph = 96;
    const px = x + (w - pw) / 2, py = y + h - ph - 16;
    g.fillStyle = INK;
    g.fillRect(px, py, pw, ph);
    g.strokeStyle = MUTED;
    g.lineWidth = 2;
    g.strokeRect(px + 5, py + 5, pw - 10, ph - 10);
    g.textAlign = "center";
    g.fillStyle = HIGHLIGHT;
    g.font = `bold 15px ${FONT_M}`;
    g.fillText("LA NUEVA VIOLENCIA", px + pw / 2, py + 26);
    g.fillStyle = PAPER;
    g.font = `36px ${FONT_D}`;
    g.fillText(state.member, px + pw / 2, py + 63);
    g.fillStyle = MUTED;
    g.font = `13px ${FONT_M}`;
    g.fillText(state.date, px + pw / 2, py + 84);
    g.restore();
  }

  // Huella digital dibujada (no es de nadie)
  function drawFingerprint(g, x, y, size) {
    const r = rng(hash(state.member + "huella"));
    const c = makeCanvas(size, size);
    const p = c.getContext("2d");
    const cx = size / 2 + (r() - 0.5) * 6;
    const cy = size / 2 + 4;
    p.save();
    p.beginPath();
    p.ellipse(cx, cy, size * 0.32, size * 0.42, 0, 0, Math.PI * 2);
    p.clip();
    p.strokeStyle = INK;
    p.lineWidth = 2.2;
    for (let i = 0; i < 16; i++) {
      const rx = 4 + i * 3.4;
      const ry = rx * 1.35;
      let a = r() * Math.PI * 2;
      const end = a + Math.PI * 2;
      while (a < end) {
        const seg = 0.6 + r() * 1.6;
        p.beginPath();
        p.ellipse(cx, cy + i * 0.6, rx, ry, 0.08, a, Math.min(end, a + seg));
        p.stroke();
        a += seg + 0.12 + r() * 0.25;
      }
    }
    p.restore();
    // Tinta irregular
    p.globalCompositeOperation = "destination-out";
    for (let k = 0; k < 500; k++) {
      p.globalAlpha = r();
      p.fillRect(r() * size, r() * size, 1 + r() * 3, 1 + r() * 3);
    }
    g.save();
    g.strokeStyle = MUTED;
    g.lineWidth = 2;
    g.strokeRect(x, y, size, size);
    g.globalAlpha = 0.85;
    g.drawImage(c, x, y);
    g.globalAlpha = 1;
    g.fillStyle = MUTED;
    g.font = `12px ${FONT_M}`;
    g.fillText("PULGAR DER.", x + 6, y + 16);
    g.restore();
  }

  function label(g, text, x, y) {
    g.save();
    g.fillStyle = MUTED;
    g.font = `18px ${FONT_M}`;
    g.fillText(text, x, y);
    g.restore();
  }

  // ── Historia completa ──────────────────────────────────────
  const CARD_POS = { x: (STORY.w - CARD.w) / 2, y: 340, rot: -0.03 };

  function drawStory() {
    drawCard();
    const g = ctx;
    const { w, h } = STORY;

    g.fillStyle = INK;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 1.4);

    // "SE BUSCA" de fondo
    g.save();
    g.fillStyle = MUTED;
    g.globalAlpha = 0.13;
    g.font = `230px ${FONT_D}`;
    g.textAlign = "center";
    for (let i = 0; i < 9; i++) g.fillText("SE BUSCA", w / 2 + (i % 2 ? 120 : -120), 250 + i * 230);
    g.restore();

    // Posición real de la ranura tras rotar la credencial
    const ccx = CARD_POS.x + CARD.w / 2;
    const ccy = CARD_POS.y + CARD.h / 2;
    const ly = 47 - CARD.h / 2;
    const slotX = ccx - ly * Math.sin(CARD_POS.rot);
    const slotY = ccy + ly * Math.cos(CARD_POS.rot);

    // Cinta del lanyard
    drawStrap(g, slotX, slotY);

    // Credencial con sombra y leve inclinación
    g.save();
    g.translate(CARD_POS.x + CARD.w / 2, CARD_POS.y + CARD.h / 2);
    g.rotate(CARD_POS.rot);
    g.shadowColor = "rgba(0,0,0,.65)";
    g.shadowBlur = 50;
    g.shadowOffsetY = 24;
    g.drawImage(cardCanvas, -CARD.w / 2, -CARD.h / 2);
    g.restore();

    // Clip metálico
    g.save();
    g.fillStyle = MUTED;
    roundRect(g, slotX - 36, slotY - 56, 72, 70, 10);
    g.fill();
    g.fillStyle = INK;
    roundRect(g, slotX - 20, slotY - 42, 40, 30, 6);
    g.fill();
    g.restore();

    // Pie
    g.save();
    g.fillStyle = HIGHLIGHT;
    g.font = `bold 30px ${FONT_M}`;
    g.textAlign = "center";
    const url = qrUrl().replace(/^https?:\/\//, "").replace(/\/$/, "");
    g.fillText(CFG.footer + url, w / 2, h - 120, w - 120);
    g.fillStyle = MUTED;
    g.font = `22px ${FONT_M}`;
    g.fillText("fan-made · ficción · sin relación oficial con Dillom", w / 2, h - 76);
    g.restore();
  }

  function drawStrap(g, cx, bottom) {
    const sw = 96;
    g.save();
    g.fillStyle = ACCENT;
    g.fillRect(cx - sw / 2, -10, sw, bottom + 10);
    g.strokeStyle = HIGHLIGHT;
    g.lineWidth = 4;
    g.strokeRect(cx - sw / 2 + 8, -10, sw - 16, bottom + 10);
    g.translate(cx, 0);
    g.rotate(Math.PI / 2);
    g.fillStyle = INK;
    g.font = `34px ${FONT_D}`;
    let x = 10;
    const t = "LA NUEVA VIOLENCIA  ✕  ";
    const tw = g.measureText(t).width;
    while (x < bottom) {
      g.fillText(t, x, 12);
      x += tw;
    }
    g.restore();
  }

  // Solo enteros entre 0 y el máximo configurado ("3.7" → 3, "-2" → 0).
  function toConcerts(raw) {
    const str = String(raw).trim();
    const n = Number(str);
    if (!str || !Number.isFinite(n) || n < 0) return 0;
    return Math.min(CFG.maxConcerts, Math.floor(n));
  }
  window.LNV_toConcerts = toConcerts; // para las pruebas

  // ── Render agrupado ────────────────────────────────────────
  let queued = false;
  function render() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      drawStory();
    });
  }

  // ── Descargas ──────────────────────────────────────────────
  function fileName(suffix) {
    const slug = (state.name || "fan")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return `ficha-lnv-${slug || "fan"}${suffix}.png`;
  }

  function cardExport() {
    const pad = 40;
    const c = makeCanvas(CARD.w + pad * 2, CARD.h + pad * 2);
    c.getContext("2d").drawImage(cardCanvas, pad, pad);
    return c;
  }

  function toBlob(c) {
    return new Promise((res) => c.toBlob(res, "image/png"));
  }

  async function download(c, name) {
    drawStory();
    const blob = await toBlob(c === "card" ? cardExport() : canvas);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ── Formulario ─────────────────────────────────────────────
  function initForm() {
    const levelSel = $("level");
    CFG.levels.forEach((l) => levelSel.add(new Option(l, l)));
    const songSel = $("song");
    CFG.songs.forEach((s, i) => songSel.add(new Option(`${String(i + 1).padStart(2, "0")}. ${s}`, s)));
    const concerts = $("concerts");
    concerts.max = CFG.maxConcerts;
    $("member").value = state.member;


    $("name").addEventListener("input", (e) => { state.name = e.target.value.trim(); render(); });
    songSel.addEventListener("change", (e) => { state.song = e.target.value; render(); });
    concerts.addEventListener("input", () => { state.concerts = toConcerts(concerts.value); render(); });
    concerts.addEventListener("change", () => { concerts.value = state.concerts; });
    levelSel.addEventListener("change", (e) => { state.level = e.target.value; render(); });
    $("filter").addEventListener("change", (e) => { state.filter = e.target.value; render(); });
    $("zoom").addEventListener("input", (e) => { state.zoom = +e.target.value; render(); });

    $("reroll").addEventListener("click", () => {
      state.member = randomMember();
      let s;
      do s = pick(CFG.stamps); while (CFG.stamps.length > 1 && s === state.stamp);
      state.stamp = s;
      $("member").value = state.member;
      render();
    });

    $("photo").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        state.img = img;
        state.zoom = 1;
        state.offX = state.offY = 0;
        $("zoom").value = 1;
        $("photoLabel").textContent = file.name;
        render();
      };
      img.src = url;
    });

    $("dlStory").addEventListener("click", () => download(canvas, fileName("")));
    $("dlCard").addEventListener("click", () => download("card", fileName("-credencial")));

    // Compartir (móvil)
    const shareBtn = $("share");
    if (navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })) {
      shareBtn.hidden = false;
      shareBtn.addEventListener("click", async () => {
        drawStory();
        const blob = await toBlob(canvas);
        const file = new File([blob], fileName(""), { type: "image/png" });
        try {
          await navigator.share({ files: [file], title: "Mi ficha · La Nueva Violencia" });
        } catch (_) { /* cancelado */ }
      });
    }
  }

  // ── Arrastrar la foto ──────────────────────────────────────
  function initDrag() {
    let drag = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (!state.img) return;
      drag = { x: e.clientX, y: e.clientY, ox: state.offX, oy: state.offY };
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("dragging");
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const k = STORY.w / canvas.clientWidth;
      state.offX = drag.ox + (e.clientX - drag.x) * k;
      state.offY = drag.oy + (e.clientY - drag.y) * k;
      render();
    });
    const end = () => { drag = null; canvas.classList.remove("dragging"); };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  }

  // ── Arranque ───────────────────────────────────────────────
  initForm();
  initDrag();
  drawStory();
  Promise.all([
    document.fonts.load(`100px Anton`),
    document.fonts.load(`20px "Space Mono"`),
    document.fonts.load(`bold 20px "Space Mono"`),
  ]).catch(() => {}).then(render);
  document.fonts.ready.then(render);
})();
