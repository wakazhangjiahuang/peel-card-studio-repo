(function (global) {
  'use strict';

  function getCatalog() { return global.PeelCatalog; }
  function findById(list, id, fallbackIdx = 0) {
    return list.find(x => x.id === id) || list[fallbackIdx];
  }

  // =========================================================================
  // 1. Foley Web Audio Synthesizer (paper rip, page flip, wax crack, zip)
  // =========================================================================
  class FoleyAudio {
    constructor() {
      this.ctx = null; this.noise = null; this.enabled = true; this.lastAt = 0;
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const len = Math.floor(this.ctx.sampleRate * 0.6);
        this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > 0.65 ? 1 : 0.35);
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }
    playRip(speed = 1, freqBase = 1750) {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const now = this.ctx.currentTime;
      if (now - this.lastAt < 0.042) return;
      this.lastAt = now;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = freqBase + Math.random() * 1400; bp.Q.value = 1.5;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.min(0.28, 0.08 + speed * 0.12), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      src.connect(bp); bp.connect(gain); gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 0.35, 0.09);
    }
    playFlip() {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(600, now);
      bp.frequency.exponentialRampToValueAtTime(1650, now + 0.16);
      bp.Q.value = 0.85;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(bp); bp.connect(gain); gain.connect(this.ctx.destination);
      src.start(now, 0.05, 0.24);
    }
    playSnap() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.11);
    }
  }

  // =========================================================================
  // 2. Procedural 300gsm Paper Grain & Texture Cache
  // =========================================================================
  const paperTileCache = {};
  function getPaperTile(paperKey) {
    if (paperTileCache[paperKey]) return paperTileCache[paperKey];
    const p = findById(getCatalog().papers, paperKey);
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2000; i++) {
      const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1;
      ctx.fillStyle = (i % 3 === 0) ? p.warm : p.fiber;
      ctx.fillRect(rx * 256, ry * 256, (i % 5 === 0) ? 2.2 : 1.2, (i % 7 === 0) ? 2.0 : 1.1);
    }
    if (paperKey === 'linen') {
      ctx.strokeStyle = 'rgba(90,90,85,0.04)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 256; i += 6) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
      }
    }
    paperTileCache[paperKey] = c;
    return c;
  }

  function fillPaper(ctx, w, h, paperKey) {
    const pat = ctx.createPattern(getPaperTile(paperKey), 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.14, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(255,255,255,0.08)');
    vig.addColorStop(1, 'rgba(55,42,28,0.10)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const v = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  // =========================================================================
  // 3. Procedural Motif Silhouette & Outer Accents (supports all 100 motifs)
  // =========================================================================
  function traceMotifSilhouette(ctx, shape) {
    ctx.beginPath();
    switch (shape) {
      case 'pear':
        ctx.moveTo(0, -126);
        ctx.bezierCurveTo(46, -122, 52, -46, 86, 12);
        ctx.bezierCurveTo(118, 74, 86, 140, 0, 140);
        ctx.bezierCurveTo(-86, 140, -118, 74, -86, 12);
        ctx.bezierCurveTo(-52, -46, -46, -122, 0, -126);
        break;
      case 'dragonfruit':
        ctx.moveTo(0, -135);
        ctx.bezierCurveTo(102, -116, 110, 102, 0, 142);
        ctx.bezierCurveTo(-110, 102, -102, -116, 0, -135);
        break;
      case 'apple':
        ctx.moveTo(0, -96);
        ctx.bezierCurveTo(80, -134, 134, -34, 100, 70);
        ctx.bezierCurveTo(76, 134, 24, 134, 0, 116);
        ctx.bezierCurveTo(-24, 134, -76, 134, -100, 70);
        ctx.bezierCurveTo(-134, -34, -80, -134, 0, -96);
        break;
      case 'peach':
        ctx.moveTo(0, -116);
        ctx.bezierCurveTo(96, -118, 124, 20, 0, 136);
        ctx.bezierCurveTo(-124, 20, -96, -118, 0, -116);
        break;
      case 'berry':
        ctx.moveTo(0, -112);
        ctx.bezierCurveTo(98, -112, 104, 18, 0, 138);
        ctx.bezierCurveTo(-104, 18, -98, -112, 0, -112);
        break;
      case 'lemon':
        ctx.moveTo(0, -134);
        ctx.bezierCurveTo(92, -102, 92, 102, 0, 134);
        ctx.bezierCurveTo(-92, 102, -92, -102, 0, -134);
        break;
      case 'roundfruit':
        ctx.arc(0, 6, 112, 0, Math.PI * 2);
        break;
      case 'cherry':
        ctx.arc(-48, 42, 62, 0, Math.PI * 2);
        ctx.moveTo(110, 42);
        ctx.arc(48, 42, 62, 0, Math.PI * 2);
        break;
      case 'cake':
        ctx.roundRect(-102, -62, 204, 182, 22);
        break;
      case 'cupcake':
        ctx.moveTo(-98, -12);
        ctx.bezierCurveTo(-106, -96, 106, -96, 98, -12);
        ctx.lineTo(74, 116); ctx.lineTo(-74, 116); ctx.closePath();
        break;
      case 'balloon':
        ctx.moveTo(0, -142);
        ctx.bezierCurveTo(106, -142, 112, 34, 0, 112);
        ctx.bezierCurveTo(-112, 34, -106, -142, 0, -142);
        break;
      case 'candle':
        ctx.roundRect(-58, -86, 116, 214, 18);
        break;
      case 'crown':
        ctx.moveTo(-108, 92); ctx.lineTo(-118, -62); ctx.lineTo(-48, -4);
        ctx.lineTo(0, -104); ctx.lineTo(48, -4); ctx.lineTo(118, -62);
        ctx.lineTo(108, 92); ctx.closePath();
        break;
      case 'donut':
        ctx.arc(0, 4, 116, 0, Math.PI * 2);
        break;
      case 'giftbox':
        ctx.roundRect(-108, -96, 216, 212, 18);
        break;
      case 'persimmon':
        ctx.ellipse(0, 16, 118, 98, 0, 0, Math.PI * 2);
        break;
      case 'lantern':
        ctx.ellipse(0, 4, 106, 124, 0, 0, Math.PI * 2);
        break;
      case 'envelope_m':
        ctx.roundRect(-114, -84, 228, 174, 14);
        break;
      case 'diamond':
        ctx.moveTo(0, -138); ctx.lineTo(122, 0); ctx.lineTo(0, 138); ctx.lineTo(-122, 0); ctx.closePath();
        break;
      case 'flower':
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * 56, py = Math.sin(a) * 56;
          ctx.moveTo(px + 62, py);
          ctx.arc(px, py, 62, 0, Math.PI * 2);
        }
        break;
      case 'leaf_badge':
        ctx.moveTo(0, -138);
        ctx.bezierCurveTo(116, -72, 116, 86, 0, 138);
        ctx.bezierCurveTo(-116, 86, -116, -72, 0, -138);
        break;
      case 'fan':
        ctx.moveTo(0, 118);
        ctx.arc(0, 118, 220, -Math.PI * 0.84, -Math.PI * 0.16);
        ctx.closePath();
        break;
      case 'wreath':
        ctx.arc(0, 4, 116, 0, Math.PI * 2);
        break;
      case 'bottle':
        ctx.moveTo(-24, -152); ctx.lineTo(24, -152); ctx.lineTo(28, -74);
        ctx.quadraticCurveTo(78, -32, 78, 128);
        ctx.quadraticCurveTo(78, 146, 56, 146); ctx.lineTo(-56, 146);
        ctx.quadraticCurveTo(-78, 146, -78, 128); ctx.quadraticCurveTo(-78, -32, -28, -74);
        ctx.closePath();
        break;
      case 'heart':
        ctx.moveTo(0, -68);
        ctx.bezierCurveTo(64, -148, 152, -46, 0, 132);
        ctx.bezierCurveTo(-152, -46, -64, -148, 0, -68);
        break;
      case 'ribbon_m':
        ctx.roundRect(-114, -78, 228, 156, 26);
        break;
      case 'crest':
        ctx.moveTo(-98, -118); ctx.lineTo(98, -118); ctx.lineTo(98, 20);
        ctx.bezierCurveTo(98, 96, 0, 140, 0, 140);
        ctx.bezierCurveTo(0, 140, -98, 96, -98, 20); ctx.closePath();
        break;
      case 'glass':
        ctx.moveTo(-96, -118); ctx.lineTo(96, -118); ctx.lineTo(72, 122); ctx.lineTo(-72, 122); ctx.closePath();
        break;
      case 'gem':
        ctx.moveTo(-64, -118); ctx.lineTo(64, -118); ctx.lineTo(118, -34);
        ctx.lineTo(0, 134); ctx.lineTo(-118, -34); ctx.closePath();
        break;
      case 'star':
        for (let i = 0; i < 8; i++) {
          const r = (i % 2 === 0) ? 132 : 54;
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        break;
      case 'ticket':
        ctx.roundRect(-116, -86, 232, 172, 16);
        break;
      case 'pizza':
        ctx.moveTo(0, -136); ctx.lineTo(114, 114);
        ctx.quadraticCurveTo(0, 142, -114, 114); ctx.closePath();
        break;
      case 'tulip':
        ctx.moveTo(-88, -108); ctx.lineTo(-34, -42); ctx.lineTo(0, -124);
        ctx.lineTo(34, -42); ctx.lineTo(88, -108);
        ctx.bezierCurveTo(106, 56, 62, 124, 0, 128);
        ctx.bezierCurveTo(-62, 124, -106, 56, -88, -108);
        break;
      case 'moon':
        ctx.arc(0, 4, 116, 0, Math.PI * 2);
        break;
      case 'bear':
        ctx.arc(-68, -88, 38, 0, Math.PI * 2);
        ctx.moveTo(106, -88); ctx.arc(68, -88, 38, 0, Math.PI * 2);
        ctx.moveTo(108, 18); ctx.arc(0, 18, 108, 0, Math.PI * 2);
        break;
      case 'bunny':
        ctx.ellipse(-44, -102, 24, 72, -0.14, 0, Math.PI * 2);
        ctx.moveTo(68, -102); ctx.ellipse(44, -102, 24, 72, 0.14, 0, Math.PI * 2);
        ctx.moveTo(104, 34); ctx.arc(0, 34, 104, 0, Math.PI * 2);
        break;
      case 'cloud':
        ctx.arc(-56, 26, 58, 0, Math.PI * 2);
        ctx.moveTo(114, 26); ctx.arc(56, 26, 58, 0, Math.PI * 2);
        ctx.moveTo(68, -28); ctx.arc(0, -28, 68, 0, Math.PI * 2);
        break;
      case 'tree':
        ctx.moveTo(0, -142); ctx.lineTo(116, 116); ctx.lineTo(-116, 116); ctx.closePath();
        break;
      default:
        ctx.arc(0, 4, 114, 0, Math.PI * 2);
    }
  }

  // Outer accents that stay intact on the background layer (stems, leaves, strings)
  function drawMotifOuterAccents(ctx, motif, cw, ch) {
    const cx = cw * 0.5, cy = ch * 0.52, s = cw / 360;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.shadowColor = 'rgba(42, 28, 16, 0.20)';
    ctx.shadowBlur = 14; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 7;

    if (motif.shape === 'pear' || motif.shape === 'apple' || motif.shape === 'peach' || motif.shape === 'roundfruit') {
      // Stem
      ctx.fillStyle = '#754120';
      ctx.beginPath();
      ctx.moveTo(-5, -124); ctx.lineTo(14, -168); ctx.lineTo(26, -161); ctx.lineTo(8, -118);
      ctx.closePath(); ctx.fill();
      // Leaves
      ctx.fillStyle = motif.leaf;
      ctx.beginPath();
      ctx.moveTo(-4, -122); ctx.quadraticCurveTo(-68, -130, -96, -88); ctx.quadraticCurveTo(-48, -94, -4, -122);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-2, -124); ctx.quadraticCurveTo(-66, -164, -112, -134); ctx.quadraticCurveTo(-58, -112, -2, -124);
      ctx.fill();
    } else if (motif.shape === 'dragonfruit') {
      ctx.fillStyle = '#7c4322';
      ctx.beginPath();
      ctx.moveTo(-6, -158); ctx.lineTo(14, -184); ctx.lineTo(26, -175); ctx.lineTo(8, -148);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = motif.leaf;
      [
        [-16, -110, -48, -168, 2, -142],
        [14, -110, 48, -156, 22, -112],
        [-74, -22, -120, -68, -82, 16],
        [74, -22, 120, -68, 82, 16],
        [-76, 48, -118, 24, -74, 92],
        [76, 48, 118, 24, 74, 92]
      ].forEach(([x1, y1, cx1, cy1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx1, cy1, x2, y2); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      });
    } else if (motif.shape === 'persimmon' || motif.shape === 'berry') {
      ctx.fillStyle = motif.leaf;
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.rotate((i * Math.PI) / 2 + 0.4);
        ctx.beginPath(); ctx.ellipse(0, -104, 24, 38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (motif.shape === 'balloon') {
      ctx.strokeStyle = 'rgba(110,95,80,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 112); ctx.quadraticCurveTo(18, 152, -8, 188); ctx.stroke();
    } else if (motif.shape === 'cake' || motif.shape === 'candle') {
      ctx.fillStyle = '#f2d06b';
      ctx.fillRect(-7, -142, 14, 52);
      ctx.fillStyle = '#ff8c24';
      ctx.beginPath(); ctx.ellipse(0, -156, 9, 16, 0, 0, Math.PI * 2); ctx.fill();
    } else if (motif.shape === 'cherry') {
      ctx.strokeStyle = '#5c7c32'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-48, -14); ctx.quadraticCurveTo(-18, -118, 8, -138);
      ctx.moveTo(48, -14); ctx.quadraticCurveTo(32, -106, 8, -138); ctx.stroke();
      ctx.fillStyle = motif.leaf;
      ctx.beginPath(); ctx.ellipse(42, -124, 32, 14, 0.3, 0, Math.PI * 2); ctx.fill();
    } else if (motif.shape === 'lantern') {
      ctx.fillStyle = '#f2c94c';
      ctx.fillRect(-38, -136, 76, 16); ctx.fillRect(-32, 120, 64, 16);
      ctx.strokeStyle = '#d62828'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 136); ctx.lineTo(0, 178); ctx.stroke();
    }
    ctx.restore();
  }

  // Paint the peelable motif body (with alpha=0 outside silhouette)
  function drawPeelableMotifBody(ctx, motif, cw, ch) {
    const cx = cw * 0.5, cy = ch * 0.52, s = cw / 360;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    traceMotifSilhouette(ctx, motif.shape);
    const grad = ctx.createRadialGradient(-28, -32, 14, 0, 18, 165);
    grad.addColorStop(0, motif.pal[0]);
    grad.addColorStop(0.68, motif.pal[1]);
    grad.addColorStop(1, motif.pal[2]);
    ctx.fillStyle = grad;
    ctx.fill();

    // Clip decorative details & 300gsm paper grain strictly inside silhouette
    ctx.save();
    ctx.clip();

    if (motif.shape === 'giftbox') {
      ctx.fillStyle = motif.leaf;
      ctx.fillRect(-16, -120, 32, 240);
      ctx.fillRect(-120, -16, 240, 32);
    } else if (motif.shape === 'cake') {
      ctx.fillStyle = motif.pal[1];
      ctx.beginPath();
      ctx.moveTo(-110, -64); ctx.lineTo(110, -64); ctx.lineTo(110, 4);
      ctx.bezierCurveTo(78, 36, 52, -12, 26, 20);
      ctx.bezierCurveTo(0, 42, -26, -8, -54, 22);
      ctx.bezierCurveTo(-80, 42, -96, 4, -110, 12);
      ctx.closePath(); ctx.fill();
    } else if (motif.shape === 'envelope_m') {
      ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-114, -84); ctx.lineTo(0, 16); ctx.lineTo(114, -84); ctx.stroke();
      ctx.fillStyle = motif.leaf;
      ctx.beginPath(); ctx.arc(0, 16, 22, 0, Math.PI * 2); ctx.fill();
    } else if (motif.shape === 'ticket') {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.strokeRect(-98, -68, 196, 136); ctx.setLineDash([]);
    }

    // Subtle paper specular highlight + organic cotton grain
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(-36, -38, 16, 40, 0.35, 0, Math.PI * 2); ctx.fill();

    ctx.globalAlpha = 0.22;
    ctx.fillStyle = ctx.createPattern(getPaperTile('cotton'), 'repeat');
    ctx.fillRect(-200, -220, 400, 440);
    ctx.restore();
    ctx.restore();
  }

  // =========================================================================
  // 4. 100 Image Styles Real-Time Canvas Pipeline
  // =========================================================================
  function drawStyledCustomImage(ctx, img, styleId, tolerance, cw, ch) {
    const st = findById(getCatalog().imageStyles, styleId);
    const fx = st.fx || {};
    const maxW = cw * 0.74, maxH = ch * 0.56;
    const ratio = Math.min(maxW / img.width, maxH / img.height);
    const w = Math.max(40, Math.round(img.width * ratio));
    const h = Math.max(40, Math.round(img.height * ratio));

    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });

    // CSS filter pass
    const filters = [];
    if (fx.gray) filters.push(`grayscale(${Math.round(fx.gray * 100)}%)`);
    if (fx.sepia) filters.push(`sepia(${Math.round(fx.sepia * 100)}%)`);
    if (fx.contrast) filters.push(`contrast(${Math.round(fx.contrast * 100)}%)`);
    if (fx.saturate) filters.push(`saturate(${Math.round(fx.saturate * 100)}%)`);
    if (fx.brightness) filters.push(`brightness(${Math.round(fx.brightness * 100)}%)`);
    if (filters.length) tctx.filter = filters.join(' ');

    if (fx.pixel) {
      const pw = Math.max(8, Math.floor(w / fx.pixel));
      const ph = Math.max(8, Math.floor(h / fx.pixel));
      const sm = document.createElement('canvas'); sm.width = pw; sm.height = ph;
      sm.getContext('2d').drawImage(img, 0, 0, pw, ph);
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(sm, 0, 0, w, h);
    } else {
      tctx.drawImage(img, 0, 0, w, h);
    }
    tctx.filter = 'none';

    // Pixel operations: white-bg cutout, duotone, halftone
    if (fx.cutout || fx.duotone || fx.halftone) {
      const idata = tctx.getImageData(0, 0, w, h);
      const d = idata.data;
      const thresh = 255 - tolerance * 2.2;
      const c1 = fx.duotone ? hexToRgb(fx.duotone[0]) : null;
      const c2 = fx.duotone ? hexToRgb(fx.duotone[1]) : null;
      for (let i = 0; i < d.length; i += 4) {
        if (fx.cutout && tolerance > 0 && d[i] > thresh && d[i + 1] > thresh && d[i + 2] > thresh) {
          d[i + 3] = 0;
          continue;
        }
        if (c1 && c2) {
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          d[i]     = c1[0] + (c2[0] - c1[0]) * lum;
          d[i + 1] = c1[1] + (c2[1] - c1[1]) * lum;
          d[i + 2] = c1[2] + (c2[2] - c1[2]) * lum;
        }
      }
      tctx.putImageData(idata, 0, 0);

      if (fx.halftone) {
        const dotStep = 6;
        tctx.save();
        tctx.globalCompositeOperation = 'multiply';
        tctx.fillStyle = 'rgba(30,25,20,0.22)';
        for (let y = 0; y < h; y += dotStep) {
          for (let x = 0; x < w; x += dotStep) {
            tctx.beginPath(); tctx.arc(x, y, 1.5, 0, Math.PI * 2); tctx.fill();
          }
        }
        tctx.restore();
      }
    }

    if (fx.tint) {
      tctx.save(); tctx.globalCompositeOperation = 'source-atop';
      tctx.fillStyle = fx.tint; tctx.fillRect(0, 0, w, h); tctx.restore();
    }
    if (fx.warmth) {
      tctx.save(); tctx.globalCompositeOperation = 'source-atop';
      tctx.fillStyle = `rgba(255,195,120,${fx.warmth})`; tctx.fillRect(0, 0, w, h); tctx.restore();
    }
    if (fx.vignette) {
      tctx.save(); tctx.globalCompositeOperation = 'source-atop';
      const vg = tctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(15,10,5,${fx.vignette})`);
      tctx.fillStyle = vg; tctx.fillRect(0, 0, w, h); tctx.restore();
    }
    if (fx.grain) {
      tctx.save(); tctx.globalCompositeOperation = 'source-atop'; tctx.globalAlpha = fx.grain;
      tctx.fillStyle = tctx.createPattern(getPaperTile('cotton'), 'repeat');
      tctx.fillRect(0, 0, w, h); tctx.restore();
    }

    // Overlays
    if (fx.overlay) {
      tctx.save(); tctx.globalCompositeOperation = 'source-atop';
      if (fx.overlay === 'sheen' || fx.overlay === 'holo') {
        const g = tctx.createLinearGradient(0, 0, w, h);
        if (fx.overlay === 'holo') {
          g.addColorStop(0, 'rgba(255,100,200,0.22)'); g.addColorStop(0.5, 'rgba(100,240,255,0.22)'); g.addColorStop(1, 'rgba(255,230,100,0.22)');
        } else {
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.34)'); g.addColorStop(0.58, 'rgba(255,255,255,0)');
        }
        tctx.fillStyle = g; tctx.fillRect(0, 0, w, h);
      } else if (fx.overlay === 'scanline') {
        tctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let y = 0; y < h; y += 4) tctx.fillRect(0, y, w, 1.5);
      } else if (fx.overlay === 'grid' || fx.overlay === 'linen' || fx.overlay === 'canvas') {
        tctx.strokeStyle = fx.overlay === 'grid' ? 'rgba(90,140,210,0.22)' : 'rgba(60,55,50,0.12)';
        const step = fx.overlay === 'grid' ? 18 : 6;
        for (let x = 0; x < w; x += step) { tctx.beginPath(); tctx.moveTo(x, 0); tctx.lineTo(x, h); tctx.stroke(); }
        for (let y = 0; y < h; y += step) { tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(w, y); tctx.stroke(); }
      } else if (fx.overlay === 'crease') {
        tctx.strokeStyle = 'rgba(255,255,255,0.45)'; tctx.lineWidth = 2;
        tctx.beginPath(); tctx.moveTo(w / 2, 0); tctx.lineTo(w / 2, h); tctx.moveTo(0, h / 2); tctx.lineTo(w, h / 2); tctx.stroke();
      } else if (fx.overlay === 'lightleak') {
        const lg = tctx.createLinearGradient(0, 0, w * 0.45, 0);
        lg.addColorStop(0, 'rgba(255,80,40,0.45)'); lg.addColorStop(1, 'rgba(255,80,40,0)');
        tctx.fillStyle = lg; tctx.fillRect(0, 0, w, h);
      } else if (fx.overlay === 'frost') {
        tctx.fillStyle = 'rgba(240,248,255,0.26)'; tctx.fillRect(0, 0, w, h);
      } else if (fx.overlay === 'quilt' || fx.overlay === 'hatch') {
        tctx.strokeStyle = 'rgba(50,40,30,0.16)';
        for (let i = -h; i < w + h; i += 14) {
          tctx.beginPath(); tctx.moveTo(i, 0); tctx.lineTo(i + h, h); tctx.stroke();
        }
      }
      tctx.restore();
    }

    // Place onto main canvas with Frame & Tilt
    const cx = cw * 0.5, cy = ch * 0.52;
    ctx.save();
    ctx.translate(cx, cy);
    if (fx.tilt) ctx.rotate(fx.tilt);

    const dx = -w / 2, dy = -h / 2;
    const frame = fx.frame || '';
    if (frame === 'polaroid') {
      ctx.fillStyle = '#fcfbf7'; ctx.fillRect(dx - 16, dy - 16, w + 32, h + 64);
    } else if (frame === 'memo') {
      ctx.fillStyle = '#fff5b8'; ctx.fillRect(dx - 18, dy - 22, w + 36, h + 44);
    } else if (frame === 'gallery' || frame === 'bookplate' || frame === 'double') {
      if (frame === 'double') { ctx.fillStyle = '#e5dfd2'; ctx.fillRect(dx - 8, dy - 8, w + 24, h + 24); }
      ctx.fillStyle = '#fcfaf5'; ctx.fillRect(dx - 18, dy - 18, w + 36, h + 36);
    } else if (frame === 'cinema' || frame === 'filmstrip') {
      ctx.fillStyle = '#181818'; ctx.fillRect(dx - 12, dy - 26, w + 24, h + 52);
      if (frame === 'filmstrip') {
        ctx.fillStyle = '#f5f1e8';
        for (let x = dx; x < dx + w; x += 22) {
          ctx.fillRect(x, dy - 19, 12, 10); ctx.fillRect(x, dy + h + 9, 12, 10);
        }
      }
    } else if (frame === 'stamp' || frame === 'deckle' || frame === 'lace') {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(dx - 14, dy - 14, w + 28, h + 28);
      ctx.strokeStyle = frame === 'lace' ? '#f2d0da' : '#ddd6c8'; ctx.lineWidth = 3; ctx.setLineDash([4, 4]);
      ctx.strokeRect(dx - 14, dy - 14, w + 28, h + 28); ctx.setLineDash([]);
    }

    const r = fx.round ? Math.min(fx.round, Math.min(w, h) / 2) : 0;
    ctx.save();
    if (r > 0) { ctx.beginPath(); ctx.roundRect(dx, dy, w, h, r); ctx.clip(); }
    ctx.drawImage(tmp, dx, dy, w, h);
    ctx.restore();

    if (frame === 'comic') {
      ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.strokeRect(dx, dy, w, h);
    } else if (frame === 'gold') {
      ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 4; ctx.strokeRect(dx - 6, dy - 6, w + 12, h + 12);
    } else if (frame === 'neon') {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14;
      ctx.strokeRect(dx - 4, dy - 4, w + 8, h + 8);
    } else if (frame === 'stitch') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]);
      ctx.strokeRect(dx + 8, dy + 8, w - 16, h - 16); ctx.setLineDash([]);
    } else if (frame === 'washi') {
      ctx.fillStyle = 'rgba(232, 150, 140, 0.65)';
      ctx.save(); ctx.translate(0, dy - 4); ctx.rotate(-0.08);
      ctx.fillRect(-46, -12, 92, 24); ctx.restore();
    } else if (frame === 'enamel') {
      ctx.strokeStyle = '#1d3f72'; ctx.lineWidth = 5; ctx.strokeRect(dx - 5, dy - 5, w + 10, h + 10);
    } else if (frame === 'thin' || frame === 'glass') {
      ctx.strokeStyle = frame === 'glass' ? 'rgba(255,255,255,0.75)' : 'rgba(40,35,30,0.5)';
      ctx.lineWidth = 2; ctx.strokeRect(dx - 4, dy - 4, w + 8, h + 8);
    }
    ctx.restore();
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }

  // =========================================================================
  // 5. Free-Positioned & Curved Text Renderer (12 Font Styles)
  // =========================================================================
  function getFontSpec(fontId) {
    return findById(getCatalog().fonts, fontId);
  }

  function drawStyledTextBlock(ctx, text, x, y, opts) {
    if (!text) return { x, y, w: 80, h: 30 };
    const f = getFontSpec(opts.font);
    const size = Math.max(12, Math.min(56, Number(opts.size) || 28));
    ctx.save();
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate((opts.rot * Math.PI) / 180);
    ctx.font = `${f.style} ${f.weight} ${size}px ${f.stack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = String(text).split('\n').slice(0, 8);
    const lh = size * 1.36;
    let maxW = 0;

    if (opts.curve && Math.abs(opts.curve) > 0.05 && lines.length === 1) {
      // Curved arc text (for freely movable ribbon!)
      const chars = Array.from(lines[0]);
      const radius = Math.max(70, 220 / Math.abs(opts.curve));
      const sign = opts.curve > 0 ? 1 : -1;
      const step = (size * 0.72) / radius;
      const totalArc = step * (chars.length - 1);
      maxW = Math.max(60, chars.length * size * 0.65);
      chars.forEach((ch, idx) => {
        const ang = -totalArc / 2 + idx * step;
        ctx.save();
        ctx.translate(Math.sin(ang) * radius, (1 - Math.cos(ang)) * radius * sign);
        ctx.rotate(ang * sign);
        if (f.stroke) {
          ctx.lineWidth = Math.max(2, size * 0.12);
          ctx.strokeStyle = '#ffffff';
          ctx.strokeText(ch, 0, 0);
        }
        ctx.fillStyle = opts.color || '#23201d';
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
      ctx.restore();
      return { x: x - maxW / 2, y: y - size, w: maxW, h: size * 2.2 };
    }

    const startY = -((lines.length - 1) * lh) / 2;
    lines.forEach((line, i) => {
      const ly = startY + i * lh;
      maxW = Math.max(maxW, ctx.measureText(line).width);
      if (f.stroke) {
        ctx.lineWidth = Math.max(2.5, size * 0.12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineJoin = 'round';
        ctx.strokeText(line, 0, ly, opts.maxWidth || 320);
      }
      ctx.fillStyle = opts.color || '#23201d';
      ctx.fillText(line, 0, ly, opts.maxWidth || 320);
    });
    ctx.restore();
    const totalH = Math.max(size, lines.length * lh);
    return { x: x - maxW / 2 - 8, y: y - totalH / 2 - 6, w: maxW + 16, h: totalH + 12 };
  }

  // =========================================================================
  // 6. Main Tactile Engine (10 Modes + Silhouette Peel + 3D Flip + Drag Text)
  // =========================================================================
  class PeelEngine {
    constructor(containerEl, opts = {}) {
      this.container = containerEl;
      this.onProgress = opts.onProgress || (() => {});
      this.onLayoutChange = opts.onLayoutChange || (() => {});
      this.audio = new FoleyAudio();
      this.config = Object.assign({}, global.PeelCodec.DEFAULT_CARD);

      // Build 3D double-sided flipper DOM
      this.container.style.perspective = '1400px';
      this.flipper = document.createElement('div');
      this.flipper.style.cssText = 'position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform 0.65s cubic-bezier(.22,.85,.32,1);';

      this.frontFace = document.createElement('div');
      this.frontFace.style.cssText = 'position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;';

      this.backFace = document.createElement('div');
      this.backFace.style.cssText = 'position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(180deg);overflow:hidden;';

      this.bgCanvas = document.createElement('canvas');
      this.innerCanvas = document.createElement('canvas');
      this.peelCanvas = document.createElement('canvas');
      this.flapCanvas = document.createElement('canvas');
      this.uiCanvas = document.createElement('canvas');
      this.backCanvas = document.createElement('canvas');
      this.intactCoverCanvas = document.createElement('canvas');

      [this.bgCanvas, this.innerCanvas, this.peelCanvas, this.flapCanvas, this.uiCanvas].forEach(c => {
        c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
        this.frontFace.appendChild(c);
      });
      this.flapCanvas.style.pointerEvents = 'none';
      this.uiCanvas.style.pointerEvents = 'none';
      this.peelCanvas.style.touchAction = 'none';
      this.peelCanvas.style.cursor = 'grab';

      this.backCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
      this.backFace.appendChild(this.backCanvas);

      this.flipper.appendChild(this.frontFace);
      this.flipper.appendChild(this.backFace);
      this.container.appendChild(this.flipper);

      this.bgCtx = this.bgCanvas.getContext('2d');
      this.innerCtx = this.innerCanvas.getContext('2d');
      this.peelCtx = this.peelCanvas.getContext('2d', { willReadFrequently: true });
      this.flapCtx = this.flapCanvas.getContext('2d');
      this.uiCtx = this.uiCanvas.getContext('2d');
      this.backCtx = this.backCanvas.getContext('2d');
      this.intactCtx = this.intactCoverCanvas.getContext('2d');

      this.cw = 360; this.ch = 640;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.customImgObj = null;
      this.isFlipped = false;
      this.editLayoutMode = false;
      this.dragTarget = null;
      this.hitBoxes = {};

      // Mode interaction state
      this.progress = 0; // 0..1
      this.revealed = false;
      this.flaps = [];
      this.isDown = false;
      this.lastPt = null;
      this.startPt = null;
      this.tearTicks = 0;
      this.waxCracked = false;
      this.rafId = null;
      this.revealTimer = null;

      this._bindEvents();
      this.resize();
    }

    setConfig(cfg) {
      const prevImg = this.config.customImage;
      this.config = Object.assign({}, global.PeelCodec.DEFAULT_CARD, cfg);
      if (this.config.customImage && this.config.customImage !== prevImg) {
        this.customImgObj = null;
        const img = new Image();
        img.onload = () => {
          if (this.config.customImage !== cfg.customImage) return;
          this.customImgObj = img;
          this.reset();
        };
        img.src = this.config.customImage;
      }
      if (!this.config.customImage) this.customImgObj = null;
      this.reset();
    }

    setSound(on) { this.audio.enabled = !!on; }

    setEditLayoutMode(on) {
      this.editLayoutMode = !!on;
      this.peelCanvas.style.cursor = on ? 'move' : 'grab';
      this.backCanvas.style.cursor = on ? 'move' : 'default';
      this._drawLayoutOverlay();
    }

    flip(forceState) {
      this.audio.unlock();
      this.audio.playFlip();
      this.isFlipped = (typeof forceState === 'boolean') ? forceState : !this.isFlipped;
      this.flipper.style.transform = this.isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)';
      this._drawLayoutOverlay();
      return this.isFlipped;
    }

    resize() {
      const rect = this.container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.cw = rect.width; this.ch = rect.height;
      [this.bgCanvas, this.innerCanvas, this.peelCanvas, this.flapCanvas, this.uiCanvas, this.backCanvas, this.intactCoverCanvas].forEach(c => {
        c.width = Math.round(this.cw * this.dpr);
        c.height = Math.round(this.ch * this.dpr);
      });
      this.reset();
    }

    getMotif() {
      return findById(getCatalog().motifs, this.config.theme);
    }

    reset() {
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      clearInterval(this.revealTimer);
      this.revealTimer = null;
      this.progress = 0;
      this.revealed = false;
      this.flaps = [];
      this.tearTicks = 0;
      this.waxCracked = false;

      this.flapCtx.clearRect(0, 0, this.flapCanvas.width, this.flapCanvas.height);
      this._renderBackgroundLayer();
      this._renderInnerLayer();
      this._renderBackFace();
      this._renderForegroundMode(0);
      this._renderIntactSnapshot();
      this._drawLayoutOverlay();
      this.onProgress(0, false);
    }

    // Layer 0: Intact cotton paper + outside motif accents + soft silhouette shadow + free ribbon
    _renderBackgroundLayer() {
      const { bgCtx: ctx, cw, ch, dpr, config } = this;
      const motif = this.getMotif();
      ctx.save();
      ctx.scale(dpr, dpr);
      fillPaper(ctx, cw, ch, config.paper);

      if (config.mode === 'peel' || config.mode === 'scratch') {
        if (!this.customImgObj) {
          drawMotifOuterAccents(ctx, motif, cw, ch);
          // Soft silhouette cast shadow
          ctx.save();
          ctx.translate(cw * 0.5, ch * 0.52);
          ctx.scale(cw / 360, cw / 360);
          ctx.shadowColor = 'rgba(42, 28, 16, 0.24)';
          ctx.shadowBlur = 18; ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 9;
          ctx.fillStyle = '#faf8f4';
          traceMotifSilhouette(ctx, motif.shape);
          ctx.fill();
          ctx.restore();
        }
        // Free-positioned ribbon text on cover
        if (config.ribbon) {
          this.hitBoxes.ribbon = drawStyledTextBlock(ctx, config.ribbon, cw * config.ribbonX, ch * config.ribbonY, {
            font: config.ribbonFont || config.font,
            size: config.ribbonSize,
            color: config.ribbonColor || motif.accent,
            rot: config.ribbonRot,
            curve: config.ribbonCurve,
            maxWidth: cw * 0.85
          });
        }
      }
      ctx.restore();
    }

    // Layer 1: Inner blessing layer (clipped strictly to motif silhouette in peel/scratch!)
    _renderInnerLayer() {
      const { innerCtx: ctx, cw, ch, dpr, config } = this;
      const motif = this.getMotif();
      ctx.clearRect(0, 0, this.innerCanvas.width, this.innerCanvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

      const isSilhouetteMode = (config.mode === 'peel' || config.mode === 'scratch') && !this.customImgObj;
      if (isSilhouetteMode) {
        ctx.save();
        ctx.translate(cw * 0.5, ch * 0.52);
        ctx.scale(cw / 360, cw / 360);
        traceMotifSilhouette(ctx, motif.shape);
        ctx.restore();
        ctx.clip();
        // Clean bright cotton inside the torn silhouette (matching 图3!)
        fillPaper(ctx, cw, ch, 'cotton');
      } else {
        fillPaper(ctx, cw, ch, config.paper);
        if (config.mode === 'book') {
          ctx.strokeStyle = 'rgba(110,95,78,0.22)'; ctx.lineWidth = 1;
          ctx.strokeRect(24, 28, cw - 48, ch - 56);
          const sp = ctx.createLinearGradient(0, 0, 34, 0);
          sp.addColorStop(0, 'rgba(30,22,14,0.22)'); sp.addColorStop(1, 'rgba(30,22,14,0)');
          ctx.fillStyle = sp; ctx.fillRect(0, 0, 34, ch);
        }
      }

      // Primary message (free-positioned)
      this.hitBoxes.msg = drawStyledTextBlock(ctx, config.msg, cw * config.msgX, ch * config.msgY, {
        font: config.font,
        size: config.msgSize,
        color: config.inkColor,
        rot: config.msgRot,
        maxWidth: cw * 0.78
      });

      // Signature (drawn on bgCanvas if silhouette mode so it's not clipped out)
      if (!isSilhouetteMode && config.signature) {
        this.hitBoxes.signature = drawStyledTextBlock(ctx, `✦ ${config.signature} ✦`, cw * config.sigX, ch * config.sigY, {
          font: config.font, size: 13, color: 'rgba(70,62,54,0.58)'
        });
      }
      ctx.restore();

      if (isSilhouetteMode && config.signature) {
        this.bgCtx.save(); this.bgCtx.scale(dpr, dpr);
        this.hitBoxes.signature = drawStyledTextBlock(this.bgCtx, `✦ ${config.signature} ✦`, cw * config.sigX, ch * config.sigY, {
          font: config.font, size: 13, color: 'rgba(70,62,54,0.52)'
        });
        this.bgCtx.restore();
      }
    }

    // Back Face (图4 starry cotton paper + editable second blessing msg2)
    _renderBackFace() {
      const { backCtx: ctx, cw, ch, dpr, config } = this;
      ctx.clearRect(0, 0, this.backCanvas.width, this.backCanvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);
      fillPaper(ctx, cw, ch, config.paper);

      if (config.backStars !== false) {
        const stars = [
          [0.18, 0.14, 10], [0.82, 0.16, 8], [0.50, 0.22, 9],
          [0.26, 0.36, 15], [0.74, 0.36, 16], [0.12, 0.46, 7], [0.88, 0.50, 8],
          [0.30, 0.62, 12], [0.70, 0.63, 12], [0.20, 0.80, 11], [0.50, 0.77, 8], [0.80, 0.82, 10]
        ];
        ctx.save();
        ctx.shadowColor = 'rgba(180, 140, 20, 0.26)';
        ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
        stars.forEach(([rx, ry, r], idx) => {
          const sx = cw * rx, sy = ch * ry;
          ctx.fillStyle = idx % 3 === 0 ? '#f7d038' : '#f2c224';
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const rad = (i % 2 === 0) ? r : r * 0.28;
            const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const px = sx + Math.cos(ang) * rad, py = sy + Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
        });
        ctx.restore();
      }

      // Second blessing message
      this.hitBoxes.msg2 = drawStyledTextBlock(ctx, config.msg2, cw * config.msg2X, ch * config.msg2Y, {
        font: config.font,
        size: config.msg2Size || 28,
        color: config.paper === 'night' ? '#f5efe6' : config.inkColor,
        maxWidth: cw * 0.80
      });

      ctx.restore();
    }

    // Layer 2: Foreground interactive surface for all 10 Modes
    _renderForegroundMode(t = 0) {
      const { peelCtx: ctx, cw, ch, dpr, config } = this;
      const motif = this.getMotif();
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, this.peelCanvas.width, this.peelCanvas.height);

      if (config.mode === 'peel') {
        ctx.save(); ctx.scale(dpr, dpr);
        if (this.customImgObj) {
          drawStyledCustomImage(ctx, this.customImgObj, config.imageStyle, config.bgTolerance, cw, ch);
        } else {
          drawPeelableMotifBody(ctx, motif, cw, ch);
        }
        ctx.restore();
        return;
      }

      if (config.mode === 'scratch') {
        ctx.save(); ctx.scale(dpr, dpr);
        if (!this.customImgObj) {
          ctx.save(); ctx.translate(cw * 0.5, ch * 0.52); ctx.scale(cw / 360, cw / 360);
          traceMotifSilhouette(ctx, motif.shape); ctx.restore(); ctx.clip();
        }
        const g = ctx.createLinearGradient(0, 0, cw, ch);
        g.addColorStop(0, '#e5d4a1'); g.addColorStop(0.35, '#c9ab5c');
        g.addColorStop(0.65, '#f2e4b8'); g.addColorStop(1, '#a88734');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        // Brushed metallic lines
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        for (let y = 0; y < ch; y += 3) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y + 6); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(90,68,22,0.75)';
        ctx.font = '600 15px -apple-system, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('✦ 手指刮开涂层 ✦', cw * 0.5, ch * 0.52);
        ctx.restore();
        return;
      }

      if (config.mode === 'frost') {
        ctx.save(); ctx.scale(dpr, dpr);
        const g = ctx.createRadialGradient(cw * 0.5, ch * 0.5, 20, cw * 0.5, ch * 0.5, ch * 0.7);
        g.addColorStop(0, 'rgba(232,242,250,0.93)');
        g.addColorStop(1, 'rgba(195,216,232,0.97)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        // Water droplets
        for (let i = 0; i < 65; i++) {
          const rx = ((Math.sin(i * 19.1) * 43758.5) % 1 + 1) % 1 * cw;
          const ry = ((Math.sin(i * 71.3) * 43758.5) % 1 + 1) % 1 * ch;
          const r = 2 + (i % 5);
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(65,92,115,0.72)';
        ctx.font = '600 16px -apple-system, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('❄ 轻擦玻璃上的雾气 ❄', cw * 0.5, ch * 0.5);
        ctx.restore();
        return;
      }

      // Parametric animated modes (t in 0..1)
      ctx.save(); ctx.scale(dpr, dpr);

      if (config.mode === 'book') {
        if (t < 0.995) {
          const scaleX = Math.max(0.001, Math.cos(t * Math.PI * 0.5));
          const drawW = cw * scaleX;
          const sh = ctx.createLinearGradient(drawW, 0, drawW + 46, 0);
          sh.addColorStop(0, `rgba(22,16,10,${0.34 * (1 - t * 0.5)})`); sh.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sh; ctx.fillRect(drawW, 0, 50, ch);
          ctx.save(); ctx.scale(scaleX, 1);
          ctx.fillStyle = motif.pal[2]; ctx.fillRect(0, 0, cw, ch);
          ctx.globalAlpha = 0.22; ctx.fillStyle = ctx.createPattern(getPaperTile('linen'), 'repeat'); ctx.fillRect(0, 0, cw, ch);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = 'rgba(236,206,142,0.58)'; ctx.lineWidth = 1.5; ctx.strokeRect(28, 34, cw - 52, ch - 68);
          ctx.save(); ctx.translate(cw * 0.5, ch * 0.40); ctx.scale(0.62, 0.62); ctx.translate(-cw * 0.5, -ch * 0.52);
          if (this.customImgObj) drawStyledCustomImage(ctx, this.customImgObj, config.imageStyle, config.bgTolerance, cw, ch);
          else drawPeelableMotifBody(ctx, motif, cw, ch);
          ctx.restore();
          ctx.fillStyle = '#f3dfb0'; ctx.textAlign = 'center';
          ctx.font = '600 24px Georgia, "Songti SC", serif';
          ctx.fillText(config.bookTitle || 'A Little Gift', cw * 0.52, ch * 0.72, cw * 0.72);
          ctx.fillStyle = 'rgba(243,223,176,0.75)'; ctx.font = 'italic 14px Georgia, serif';
          ctx.fillText(config.bookSubtitle || '← 向左滑动或点击翻开', cw * 0.52, ch * 0.77, cw * 0.74);
          ctx.restore();
        }
      } else if (config.mode === 'envelope') {
        if (t < 0.995) {
          const slideY = t * ch * 0.92;
          ctx.save(); ctx.translate(0, slideY);
          fillPaper(ctx, cw, ch, 'kraft');
          // Envelope pocket triangles
          ctx.fillStyle = 'rgba(130,96,60,0.16)';
          ctx.beginPath(); ctx.moveTo(0, ch); ctx.lineTo(cw * 0.5, ch * 0.48); ctx.lineTo(cw, ch); ctx.closePath(); ctx.fill();
          // Top flap opening
          const flapH = ch * 0.48 * Math.cos(Math.min(1, t * 1.8) * Math.PI * 0.5);
          ctx.fillStyle = '#d4bc99';
          ctx.shadowColor = 'rgba(40,25,10,0.22)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cw, 0); ctx.lineTo(cw * 0.5, flapH); ctx.closePath(); ctx.fill();
          ctx.shadowBlur = 0;
          // Crimson Wax Seal
          if (!this.waxCracked && t < 0.15) {
            ctx.fillStyle = '#a82420';
            ctx.shadowColor = 'rgba(60,10,10,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
            ctx.beginPath(); ctx.arc(cw * 0.5, flapH, 34, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(255,215,180,0.5)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(cw * 0.5, flapH, 25, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fce3c8'; ctx.font = 'bold 14px serif'; ctx.textAlign = 'center';
            ctx.fillText('拆封', cw * 0.5, flapH + 5);
          }
          ctx.restore();
        }
      } else if (config.mode === 'unfold') {
        if (t < 0.995) {
          const open = t;
          const panels = [
            [0, 0, cw / 2, ch / 2, -open * cw * 0.55, -open * ch * 0.55],
            [cw / 2, 0, cw / 2, ch / 2, open * cw * 0.55, -open * ch * 0.55],
            [0, ch / 2, cw / 2, ch / 2, -open * cw * 0.55, open * ch * 0.55],
            [cw / 2, ch / 2, cw / 2, ch / 2, open * cw * 0.55, open * ch * 0.55]
          ];
          panels.forEach(([x, y, w, h, ox, oy]) => {
            ctx.save(); ctx.translate(ox, oy);
            ctx.shadowColor = 'rgba(40,30,20,0.22)'; ctx.shadowBlur = 14;
            ctx.fillStyle = motif.pal[0]; ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
            ctx.restore();
          });
          if (t < 0.15) {
            ctx.fillStyle = '#fff'; ctx.font = '600 16px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('✦ 点击或滑动展开折纸 ✦', cw * 0.5, ch * 0.5);
          }
        }
      } else if (config.mode === 'ribbon') {
        if (t < 0.995) {
          const lidY = -t * ch * 1.05;
          ctx.save(); ctx.translate(0, lidY);
          ctx.fillStyle = motif.pal[1]; ctx.fillRect(0, 0, cw, ch);
          ctx.globalAlpha = 0.2; ctx.fillStyle = ctx.createPattern(getPaperTile('linen'), 'repeat'); ctx.fillRect(0, 0, cw, ch);
          ctx.globalAlpha = 1;
          // Crossed silk ribbons
          ctx.fillStyle = motif.leaf;
          ctx.fillRect(cw * 0.5 - 22, 0, 44, ch);
          ctx.fillRect(0, ch * 0.48 - 22, cw, 44);
          // Center bow
          ctx.shadowColor = 'rgba(30,20,10,0.28)'; ctx.shadowBlur = 14;
          ctx.beginPath(); ctx.ellipse(cw * 0.5 - 38, ch * 0.48, 36, 20, -0.35, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cw * 0.5 + 38, ch * 0.48, 36, 20, 0.35, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cw * 0.5, ch * 0.48, 18, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '600 14px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('↓ 下拉解开丝带', cw * 0.5, ch * 0.60);
          ctx.restore();
        }
      } else if (config.mode === 'polaroid') {
        const darkAlpha = Math.max(0, 1 - t);
        if (darkAlpha > 0.01) {
          ctx.fillStyle = `rgba(22, 26, 28, ${darkAlpha * 0.96})`;
          ctx.fillRect(24, 34, cw - 48, ch - 140);
          ctx.strokeStyle = '#fcfbf7'; ctx.lineWidth = 26;
          ctx.strokeRect(13, 23, cw - 26, ch - 84);
          ctx.fillStyle = '#fcfbf7'; ctx.fillRect(0, ch - 110, cw, 110);
          if (darkAlpha > 0.45) {
            ctx.fillStyle = `rgba(255,255,255,${darkAlpha * 0.8})`;
            ctx.font = '600 15px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('✦ 摩擦相纸逐渐显影 ✦', cw * 0.5, ch * 0.45);
          }
        }
      } else if (config.mode === 'curtain') {
        if (t < 0.995) {
          const halfW = (cw * 0.5) * (1 - t);
          const drawCurtainSide = (x0, w) => {
            const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
            g.addColorStop(0, motif.pal[2]); g.addColorStop(0.5, motif.pal[1]); g.addColorStop(1, motif.pal[2]);
            ctx.fillStyle = g; ctx.fillRect(x0, 0, w, ch);
            ctx.fillStyle = 'rgba(0,0,0,0.16)';
            for (let x = x0 + 14; x < x0 + w; x += 26) ctx.fillRect(x, 0, 8, ch);
          };
          drawCurtainSide(0, halfW);
          drawCurtainSide(cw - halfW, halfW);
          if (t < 0.12) {
            ctx.fillStyle = '#fce3a8'; ctx.font = '600 15px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('← 拉开幕布揭晓 →', cw * 0.5, ch * 0.5);
          }
        }
      } else if (config.mode === 'zipper') {
        if (t < 0.995) {
          const splitY = t * ch;
          const gap = t * cw * 0.42;
          ctx.fillStyle = motif.pal[1];
          // Left half
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cw * 0.5 - gap, 0);
          ctx.lineTo(cw * 0.5, splitY); ctx.lineTo(cw * 0.5, ch); ctx.lineTo(0, ch); ctx.closePath(); ctx.fill();
          // Right half
          ctx.beginPath(); ctx.moveTo(cw, 0); ctx.lineTo(cw * 0.5 + gap, 0);
          ctx.lineTo(cw * 0.5, splitY); ctx.lineTo(cw * 0.5, ch); ctx.lineTo(cw, ch); ctx.closePath(); ctx.fill();
          // Metallic zipper teeth
          ctx.fillStyle = '#e5e7eb';
          for (let y = splitY; y < ch; y += 12) ctx.fillRect(cw * 0.5 - 5, y, 10, 6);
          // Pull handle
          ctx.fillStyle = '#f3d26c'; ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 8;
          ctx.beginPath(); ctx.roundRect(cw * 0.5 - 14, Math.min(ch - 48, splitY + 6), 28, 42, 8); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      ctx.restore();
    }

    // Intact cover snapshot (BG + intact FG) for QR poster generation
    _renderIntactSnapshot() {
      const ctx = this.intactCtx;
      ctx.clearRect(0, 0, this.intactCoverCanvas.width, this.intactCoverCanvas.height);
      ctx.drawImage(this.bgCanvas, 0, 0);
      ctx.drawImage(this.peelCanvas, 0, 0);
    }

    getIntactCoverCanvas() {
      return this.intactCoverCanvas;
    }

    // Dashed drag handles when editLayoutMode is ON
    _drawLayoutOverlay() {
      const ctx = this.uiCtx;
      ctx.clearRect(0, 0, this.uiCanvas.width, this.uiCanvas.height);
      if (!this.editLayoutMode || this.isFlipped) return;
      ctx.save(); ctx.scale(this.dpr, this.dpr);
      ctx.strokeStyle = 'rgba(24, 118, 242, 0.85)';
      ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ['ribbon', 'msg', 'signature'].forEach(key => {
        const b = this.hitBoxes[key];
        if (!b) return;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(24, 118, 242, 0.9)';
        ctx.font = '10px sans-serif';
        ctx.fillText(key === 'ribbon' ? '标语(可拖)' : key === 'msg' ? '主祝福(可拖)' : '落款(可拖)', b.x + 2, b.y - 4);
      });
      ctx.restore();
    }

    // =========================================================================
    // 7. Silhouette-Masked Realistic Tearing (with real motif-colored flaps!)
    // =========================================================================
    _traceJagged(ctx, x, y, r) {
      const n = 18;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const jr = r * (0.76 + Math.random() * 0.44);
        const px = x + Math.cos(a) * jr, py = y + Math.sin(a) * jr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    _tearOrScratchAt(x, y, radius, angle) {
      const px = Math.max(0, Math.min(this.peelCanvas.width - 1, Math.round(x * this.dpr)));
      const py = Math.max(0, Math.min(this.peelCanvas.height - 1, Math.round(y * this.dpr)));
      const sample = this.peelCtx.getImageData(px, py, 1, 1).data;
      // Only tear/scratch if touching actual opaque motif/coating pixels!
      if (sample[3] < 20) return false;

      const ctx = this.peelCtx;
      ctx.save(); ctx.scale(this.dpr, this.dpr);

      if (this.config.mode === 'peel') {
        // Jagged white cotton fiber rim strictly inside silhouette
        ctx.globalCompositeOperation = 'source-atop';
        this._traceJagged(ctx, x, y, radius + 5);
        ctx.fillStyle = 'rgba(255, 252, 245, 0.96)';
        ctx.shadowColor = 'rgba(55, 28, 18, 0.34)'; ctx.shadowBlur = 7;
        ctx.fill();

        // Erase center of motif only
        ctx.globalCompositeOperation = 'destination-out';
        ctx.shadowBlur = 0;
        this._traceJagged(ctx, x, y, radius);
        ctx.fill();
        ctx.restore();

        // Spawn realistic motif-colored curled paper flap (like 图3!)
        if (Math.random() < 0.32 && this.flaps.length < 56) {
          const outerCol = `rgb(${sample[0]},${sample[1]},${sample[2]})`;
          const darkCol = `rgb(${Math.max(0, sample[0] - 42)},${Math.max(0, sample[1] - 42)},${Math.max(0, sample[2] - 42)})`;
          this.flaps.push({
            x: x + Math.cos(angle + Math.PI / 2) * (radius * 0.85),
            y: y + Math.sin(angle + Math.PI / 2) * (radius * 0.85),
            ang: angle + (Math.random() - 0.5) * 1.1,
            len: 14 + Math.random() * 18,
            w: 9 + Math.random() * 10,
            outerCol, darkCol
          });
          this._drawFlaps();
        }
      } else {
        // Scratch or Frost wipe
        ctx.globalCompositeOperation = 'destination-out';
        if (this.config.mode === 'frost') {
          const g = ctx.createRadialGradient(x, y, 2, x, y, radius * 1.35);
          g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, y, radius * 1.35, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      return true;
    }

    _drawFlaps() {
      const ctx = this.flapCtx;
      ctx.clearRect(0, 0, this.flapCanvas.width, this.flapCanvas.height);
      ctx.save(); ctx.scale(this.dpr, this.dpr);
      for (const f of this.flaps) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.ang);
        ctx.shadowColor = 'rgba(40,25,15,0.28)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
        const g = ctx.createLinearGradient(0, 0, f.len, 0);
        g.addColorStop(0, f.darkCol);
        g.addColorStop(0.55, f.outerCol);
        g.addColorStop(1, '#fbf7ee');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -f.w * 0.5);
        ctx.quadraticCurveTo(f.len * 0.65, -f.w * 0.72, f.len, -f.w * 0.12);
        ctx.quadraticCurveTo(f.len * 0.72, f.w * 0.68, 0, f.w * 0.5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _checkPixelProgress() {
      const sx = Math.floor(this.peelCanvas.width * 0.22);
      const sy = Math.floor(this.peelCanvas.height * 0.28);
      const sw = Math.floor(this.peelCanvas.width * 0.56);
      const sh = Math.floor(this.peelCanvas.height * 0.44);
      if (sw <= 0 || sh <= 0) return;
      const data = this.peelCtx.getImageData(sx, sy, sw, sh).data;
      let cleared = 0;
      const total = data.length / 16;
      for (let i = 3; i < data.length; i += 16) if (data[i] < 40) cleared++;
      this.progress = cleared / total;
      if (this.progress > 0.52) this.revealed = true;
      this.onProgress(this.progress, this.revealed);
    }

    _animateProgressTo(target) {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const step = () => {
        const diff = target - this.progress;
        if (Math.abs(diff) < 0.01) {
          this.progress = target;
          this._renderForegroundMode(this.progress);
          this.revealed = this.progress >= 0.85;
          this.onProgress(this.progress, this.revealed);
          this.rafId = null;
          return;
        }
        this.progress += diff * 0.14;
        this._renderForegroundMode(this.progress);
        this.rafId = requestAnimationFrame(step);
      };
      this.rafId = requestAnimationFrame(step);
    }

    autoReveal() {
      this.audio.unlock();
      const m = this.config.mode;
      if (m === 'peel' || m === 'scratch' || m === 'frost') {
        if (this.revealTimer !== null || this.revealed && this.progress === 1) return;
        const pts = [
          [0.50, 0.44], [0.40, 0.50], [0.60, 0.48], [0.46, 0.58],
          [0.56, 0.60], [0.42, 0.38], [0.58, 0.38], [0.50, 0.52],
          [0.44, 0.64], [0.56, 0.64]
        ];
        let i = 0;
        this.revealTimer = setInterval(() => {
          if (i >= pts.length) {
            clearInterval(this.revealTimer);
            this.revealTimer = null;
            this.peelCtx.clearRect(0, 0, this.peelCanvas.width, this.peelCanvas.height);
            this.progress = 1;
            this.revealed = true;
            this.onProgress(1, true);
            return;
          }
          const [rx, ry] = pts[i++];
          this._tearOrScratchAt(this.cw * rx, this.ch * ry, 36, Math.random() * Math.PI * 2);
          this.audio.playRip(1.1, m === 'scratch' ? 2800 : 1750);
        }, 65);
      } else {
        this.waxCracked = true;
        this.audio.playFlip();
        this._animateProgressTo(this.progress > 0.5 ? 0 : 1);
      }
    }

    // =========================================================================
    // 8. Pointer Events (Interactive Modes + Direct Text Dragging)
    // =========================================================================
    _pt(e, el) {
      const rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    _hitTestText(p, keys) {
      for (const k of keys) {
        const b = this.hitBoxes[k];
        if (b && p.x >= b.x - 10 && p.x <= b.x + b.w + 10 && p.y >= b.y - 10 && p.y <= b.y + b.h + 10) return k;
      }
      return null;
    }

    _bindEvents() {
      this.peelCanvas.addEventListener('pointerdown', (e) => {
        this.audio.unlock();
        this.isDown = true;
        this.peelCanvas.setPointerCapture(e.pointerId);
        const p = this._pt(e, this.peelCanvas);
        this.startPt = p; this.lastPt = p;

        if (this.editLayoutMode) {
          this.dragTarget = this._hitTestText(p, ['ribbon', 'msg', 'signature']);
          return;
        }

        const m = this.config.mode;
        if (m === 'peel' || m === 'scratch' || m === 'frost') {
          if (this._tearOrScratchAt(p.x, p.y, 24, 0)) {
            this.audio.playRip(0.8, m === 'scratch' ? 2800 : 1750);
          }
        } else if (m === 'envelope' && !this.waxCracked) {
          this.waxCracked = true;
          this.audio.playSnap();
          this._renderForegroundMode(0.16);
        }
      });

      this.peelCanvas.addEventListener('pointermove', (e) => {
        if (!this.isDown) return;
        const curr = this._pt(e, this.peelCanvas);

        if (this.editLayoutMode && this.dragTarget) {
          const nx = Math.max(0.08, Math.min(0.92, curr.x / this.cw));
          const ny = Math.max(0.06, Math.min(0.94, curr.y / this.ch));
          const patch = {};
          if (this.dragTarget === 'ribbon') { this.config.ribbonX = nx; this.config.ribbonY = ny; patch.ribbonX = nx; patch.ribbonY = ny; }
          if (this.dragTarget === 'msg') { this.config.msgX = nx; this.config.msgY = ny; patch.msgX = nx; patch.msgY = ny; }
          if (this.dragTarget === 'signature') { this.config.sigX = nx; this.config.sigY = ny; patch.sigX = nx; patch.sigY = ny; }
          this._renderBackgroundLayer();
          this._renderInnerLayer();
          this._renderIntactSnapshot();
          this._drawLayoutOverlay();
          this.onLayoutChange(patch);
          return;
        }

        const m = this.config.mode;
        if (m === 'peel' || m === 'scratch' || m === 'frost') {
          const dx = curr.x - this.lastPt.x, dy = curr.y - this.lastPt.y;
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const steps = Math.max(1, Math.ceil(dist / 9));
          let hit = false;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            if (this._tearOrScratchAt(this.lastPt.x + dx * t, this.lastPt.y + dy * t, 22 + Math.random() * 6, ang)) hit = true;
          }
          if (hit) this.audio.playRip(Math.min(1.5, dist / 16), m === 'scratch' ? 2800 : 1750);
          this.tearTicks++;
          if (this.tearTicks % 10 === 0) this._checkPixelProgress();
        } else if (m === 'polaroid') {
          const dist = Math.hypot(curr.x - this.lastPt.x, curr.y - this.lastPt.y);
          this.progress = Math.min(1, this.progress + dist / (this.cw * 3.2));
          this._renderForegroundMode(this.progress);
          if (this.progress > 0.85) { this.revealed = true; this.onProgress(this.progress, true); }
        } else {
          let ratio = 0;
          if (m === 'book') ratio = (this.startPt.x - curr.x) / (this.cw * 0.65);
          else if (m === 'envelope') ratio = (this.startPt.y - curr.y) / (this.ch * 0.55);
          else if (m === 'ribbon' || m === 'zipper') ratio = (curr.y - this.startPt.y) / (this.ch * 0.55);
          else if (m === 'curtain' || m === 'unfold') ratio = Math.hypot(curr.x - this.startPt.x, curr.y - this.startPt.y) / (this.cw * 0.45);
          this.progress = Math.max(0, Math.min(1, ratio));
          if (m === 'zipper') this.audio.playRip(0.6, 3200);
          this._renderForegroundMode(this.progress);
        }
        this.lastPt = curr;
      });

      const endFront = (e) => {
        if (!this.isDown) return;
        this.isDown = false;
        if (this.editLayoutMode) { this.dragTarget = null; return; }
        const m = this.config.mode;
        if (m === 'peel' || m === 'scratch' || m === 'frost') {
          this._checkPixelProgress();
        } else if (m === 'polaroid') {
          const moved = Math.hypot(this._pt(e, this.peelCanvas).x - this.startPt.x, this._pt(e, this.peelCanvas).y - this.startPt.y);
          if (moved < 10) this._animateProgressTo(1);
        } else {
          const curr = this._pt(e, this.peelCanvas);
          const moved = Math.hypot(curr.x - this.startPt.x, curr.y - this.startPt.y);
          this.audio.playFlip();
          if (moved < 10) this._animateProgressTo(this.progress > 0.5 ? 0 : 1);
          else this._animateProgressTo(this.progress > 0.25 ? 1 : 0);
        }
        this.lastPt = null;
      };
      this.peelCanvas.addEventListener('pointerup', endFront);
      this.peelCanvas.addEventListener('pointercancel', endFront);

      // Back face text drag support
      let backDown = false;
      this.backCanvas.addEventListener('pointerdown', (e) => {
        if (!this.editLayoutMode) return;
        backDown = true;
        this.backCanvas.setPointerCapture(e.pointerId);
      });
      this.backCanvas.addEventListener('pointermove', (e) => {
        if (!backDown || !this.editLayoutMode) return;
        const p = this._pt(e, this.backCanvas);
        const nx = Math.max(0.1, Math.min(0.9, p.x / this.cw));
        const ny = Math.max(0.1, Math.min(0.9, p.y / this.ch));
        this.config.msg2X = nx; this.config.msg2Y = ny;
        this._renderBackFace();
        this.onLayoutChange({ msg2X: nx, msg2Y: ny });
      });
      this.backCanvas.addEventListener('pointerup', () => { backDown = false; });
    }
  }

  global.PeelEngine = PeelEngine;
})(window);
