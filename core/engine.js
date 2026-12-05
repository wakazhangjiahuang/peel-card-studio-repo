(function (global) {
  'use strict';

  const PAPERS = {
    cotton: { label: '300gsm 冷压棉纸', base: '#f5f1e8', fiber: 'rgba(128,112,92,0.055)', warm: 'rgba(255,252,245,0.6)' },
    kraft:  { label: '手工牛皮卡纸',    base: '#dec9ab', fiber: 'rgba(92,68,42,0.085)',   warm: 'rgba(248,236,216,0.35)' },
    linen:  { label: '亚麻肌理特种纸',  base: '#eceae3', fiber: 'rgba(80,85,82,0.055)',   warm: 'rgba(255,255,255,0.5)' },
    blush:  { label: '樱粉棉绒艺术纸',  base: '#f6e7e6', fiber: 'rgba(155,105,105,0.055)', warm: 'rgba(255,248,248,0.55)' }
  };

  const THEMES = {
    dragonfruit: { label: '火龙果 · 贺卡',   posterTitle: '送你一颗新鲜火龙果',   accent: '#d94826', coverBg: '#a61c52' },
    pear:        { label: '黄金梨 · 贺卡',   posterTitle: '送你一颗手绘黄金梨',   accent: '#c94c24', coverBg: '#b8941c' },
    apple:       { label: '红苹果 · 平安',   posterTitle: '送你一颗平安红苹果',   accent: '#b53227', coverBg: '#99221d' },
    cake:        { label: '草莓蛋糕 · 生日', posterTitle: '送你一份生日小蛋糕',   accent: '#c84b6a', coverBg: '#b54a68' },
    champagne:   { label: '鎏金香槟 · 派对', posterTitle: '举杯同庆 · 派对邀请',  accent: '#9a7325', coverBg: '#27303d' },
    persimmon:   { label: '好柿子 · 新年',   posterTitle: '万事如意 · 好柿发生',  accent: '#c73a1e', coverBg: '#9e2618' },
    wedding:     { label: '橄榄枝 · 婚礼',   posterTitle: '诚挚邀请 · 婚礼请柬',  accent: '#4f6b47', coverBg: '#3e523a' }
  };

  const FONTS = {
    hand:  '"Bradley Hand", "Segoe Print", "Comic Sans MS", "Kaiti SC", "STKaiti", cursive',
    serif: 'Georgia, "Songti SC", "STSong", "Noto Serif SC", serif',
    song:  '"Songti SC", "STSong", "SimSun", Georgia, serif',
    clean: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif'
  };

  // Web Audio Foley Synthesizer (paper rip + book page turn)
  class FoleyAudio {
    constructor() {
      this.ctx = null;
      this.noise = null;
      this.enabled = true;
      this.lastAt = 0;
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const len = Math.floor(this.ctx.sampleRate * 0.6);
        this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * (Math.random() > 0.65 ? 1 : 0.35);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }
    playRip(speed = 1) {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const now = this.ctx.currentTime;
      if (now - this.lastAt < 0.042) return;
      this.lastAt = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1750 + Math.random() * 1450;
      bp.Q.value = 1.5;

      const gain = this.ctx.createGain();
      const vol = Math.min(0.28, 0.09 + speed * 0.12);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      src.connect(bp); bp.connect(gain); gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 0.35, 0.09);
    }
    playPageFlip() {
      if (!this.enabled || !this.ctx || !this.noise) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(650, now);
      lp.frequency.exponentialRampToValueAtTime(1600, now + 0.16);
      lp.Q.value = 0.9;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      src.connect(lp); lp.connect(gain); gain.connect(this.ctx.destination);
      src.start(now, 0.05, 0.24);
    }
  }

  // Procedural 300gsm paper texture tile (cached)
  const paperTileCache = {};
  function getPaperTile(paperKey) {
    if (paperTileCache[paperKey]) return paperTileCache[paperKey];
    const p = PAPERS[paperKey] || PAPERS.cotton;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 256, 256);

    // Organic cotton fibers & cold-press dimples
    for (let i = 0; i < 1900; i++) {
      const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1;
      const x = rx * 256, y = ry * 256;
      ctx.fillStyle = (i % 3 === 0) ? p.warm : p.fiber;
      ctx.fillRect(x, y, (i % 5 === 0) ? 2.2 : 1.2, (i % 7 === 0) ? 2.0 : 1.1);
    }
    if (paperKey === 'linen') {
      ctx.strokeStyle = 'rgba(90,90,85,0.035)';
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
    const tile = getPaperTile(paperKey);
    const pat = ctx.createPattern(tile, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    // Subtle studio vignette for tactile depth
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(255,255,255,0.08)');
    vig.addColorStop(1, 'rgba(55,42,28,0.09)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Draw curved ribbon text along top-right arc
  function drawCurvedRibbon(ctx, text, cx, cy, radius, startAngle, color) {
    if (!text) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = 'italic 600 17px "Bradley Hand", "Kaiti SC", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = Array.from(text);
    const step = Math.min(0.11, 1.05 / Math.max(chars.length, 1));
    chars.forEach((ch, idx) => {
      const ang = startAngle + idx * step;
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }

  // Realistic layered paper-cut motifs (with paper grain overlay + bevel shadow)
  function drawPaperMotif(ctx, themeKey, cw, ch) {
    const cx = cw * 0.5;
    const cy = ch * 0.52;
    const s = cw / 360;
    const theme = THEMES[themeKey] || THEMES.dragonfruit;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Helper to stamp subtle paper grain inside any filled shape
    const applyGrain = (alpha = 0.16) => {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = alpha;
      const tile = getPaperTile('cotton');
      ctx.fillStyle = ctx.createPattern(tile, 'repeat');
      ctx.fillRect(-200, -240, 400, 480);
      ctx.restore();
    };

    ctx.shadowColor = 'rgba(42, 28, 16, 0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 9;

    if (themeKey === 'dragonfruit') {
      // Stem
      ctx.fillStyle = '#7c4322';
      ctx.beginPath();
      ctx.moveTo(-6, -158); ctx.lineTo(14, -184); ctx.lineTo(26, -175); ctx.lineTo(8, -148);
      ctx.closePath(); ctx.fill();

      // Outer green scales
      const leafGrad = ctx.createLinearGradient(-90, -140, 90, 120);
      leafGrad.addColorStop(0, '#b9df59');
      leafGrad.addColorStop(1, '#79a82b');
      ctx.fillStyle = leafGrad;
      [
        [-16, -110, -48, -165, 2, -142],
        [14, -110, 48, -156, 22, -112],
        [-74, -22, -118, -68, -82, 16],
        [74, -22, 118, -68, 82, 16],
        [-76, 48, -116, 24, -74, 92],
        [76, 48, 116, 24, 74, 92]
      ].forEach(([x1, y1, cx1, cy1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx1, cy1, x2, y2); ctx.lineTo(0, 0);
        ctx.closePath(); ctx.fill();
      });

      // Body
      const bodyGrad = ctx.createRadialGradient(-30, -42, 18, 0, 8, 160);
      bodyGrad.addColorStop(0, '#ff4d94');
      bodyGrad.addColorStop(0.65, '#e82370');
      bodyGrad.addColorStop(1, '#b81252');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, -135);
      ctx.bezierCurveTo(102, -116, 110, 102, 0, 142);
      ctx.bezierCurveTo(-110, 102, -102, -116, 0, -135);
      ctx.fill();

      // Top center leaf
      ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#a4d446';
      ctx.beginPath();
      ctx.moveTo(-14, -116); ctx.quadraticCurveTo(-24, -162, -2, -184); ctx.quadraticCurveTo(10, -144, 16, -114);
      ctx.closePath(); ctx.fill();
    } else if (themeKey === 'pear') {
      // Stem
      ctx.fillStyle = '#754120';
      ctx.beginPath();
      ctx.moveTo(-5, -130); ctx.lineTo(14, -168); ctx.lineTo(25, -161); ctx.lineTo(7, -124);
      ctx.closePath(); ctx.fill();

      // Layered leaves
      ctx.fillStyle = '#92c456';
      ctx.beginPath();
      ctx.moveTo(-4, -126); ctx.quadraticCurveTo(-68, -132, -96, -90); ctx.quadraticCurveTo(-48, -96, -4, -126);
      ctx.fill();
      ctx.fillStyle = '#7eb842';
      ctx.beginPath();
      ctx.moveTo(-2, -128); ctx.quadraticCurveTo(-66, -164, -112, -136); ctx.quadraticCurveTo(-58, -114, -2, -128);
      ctx.fill();

      // Pear body
      const grad = ctx.createRadialGradient(-28, -22, 16, 0, 26, 155);
      grad.addColorStop(0, '#fae052');
      grad.addColorStop(0.68, '#e3be22');
      grad.addColorStop(1, '#c49d12');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -128);
      ctx.bezierCurveTo(46, -124, 52, -46, 86, 12);
      ctx.bezierCurveTo(118, 74, 86, 140, 0, 140);
      ctx.bezierCurveTo(-86, 140, -118, 74, -86, 12);
      ctx.bezierCurveTo(-52, -46, -46, -124, 0, -128);
      ctx.fill();
    } else if (themeKey === 'apple') {
      ctx.fillStyle = '#6f3e1f';
      ctx.fillRect(-5, -142, 10, 44);
      ctx.fillStyle = '#7db542';
      ctx.beginPath();
      ctx.ellipse(32, -126, 30, 13, -0.35, 0, Math.PI * 2); ctx.fill();
      const grad = ctx.createRadialGradient(-32, -38, 16, 0, 12, 142);
      grad.addColorStop(0, '#f25c54');
      grad.addColorStop(0.7, '#d12c24');
      grad.addColorStop(1, '#9e1913');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.bezierCurveTo(80, -134, 134, -34, 100, 70);
      ctx.bezierCurveTo(76, 134, 24, 134, 0, 116);
      ctx.bezierCurveTo(-24, 134, -76, 134, -100, 70);
      ctx.bezierCurveTo(-134, -34, -80, -134, 0, -96);
      ctx.fill();
    } else if (themeKey === 'cake') {
      // Candle
      ctx.fillStyle = '#f2d06b';
      ctx.fillRect(-7, -152, 14, 52);
      ctx.fillStyle = '#ff8c24';
      ctx.beginPath(); ctx.ellipse(0, -166, 9, 16, 0, 0, Math.PI * 2); ctx.fill();
      // Cake body
      ctx.fillStyle = '#f7e5cf';
      ctx.beginPath(); ctx.roundRect(-94, -50, 188, 165, 18); ctx.fill();
      // Cream drip
      ctx.fillStyle = '#e86a88';
      ctx.beginPath();
      ctx.moveTo(-98, -56); ctx.lineTo(98, -56); ctx.lineTo(98, 2);
      ctx.bezierCurveTo(72, 34, 52, -12, 30, 18);
      ctx.bezierCurveTo(8, 42, -18, -8, -42, 22);
      ctx.bezierCurveTo(-68, 44, -82, 4, -98, 12);
      ctx.closePath(); ctx.fill();
      // Strawberry
      ctx.fillStyle = '#d62839';
      ctx.beginPath(); ctx.ellipse(0, -76, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
    } else if (themeKey === 'champagne') {
      ctx.fillStyle = '#25332b';
      ctx.beginPath();
      ctx.moveTo(-20, -155); ctx.lineTo(20, -155); ctx.lineTo(24, -76);
      ctx.quadraticCurveTo(64, -36, 64, 128);
      ctx.quadraticCurveTo(64, 146, 44, 146);
      ctx.lineTo(-44, 146);
      ctx.quadraticCurveTo(-64, 146, -64, 128);
      ctx.quadraticCurveTo(-64, -36, -24, -76);
      ctx.closePath(); ctx.fill();
      // Gold foil neck & label
      ctx.fillStyle = '#d8b45a';
      ctx.fillRect(-20, -155, 40, 56);
      ctx.beginPath(); ctx.roundRect(-42, -12, 84, 96, 8); ctx.fill();
    } else if (themeKey === 'persimmon') {
      ctx.fillStyle = '#5a7334';
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.rotate((i * Math.PI) / 2 + 0.4);
        ctx.beginPath(); ctx.ellipse(0, -104, 24, 38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(-28, -28, 16, 0, 12, 138);
      grad.addColorStop(0, '#ff8533');
      grad.addColorStop(0.68, '#e34c19');
      grad.addColorStop(1, '#b32d0b');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(0, 16, 114, 98, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // wedding olive & wax seal
      ctx.strokeStyle = '#5b784e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 102, 0.3, Math.PI * 2 - 0.3);
      ctx.stroke();
      ctx.fillStyle = '#739463';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.save();
        ctx.translate(Math.cos(a) * 102, Math.sin(a) * 102);
        ctx.rotate(a + 0.9);
        ctx.beginPath(); ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#b3392e';
      ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle matte highlight + paper grain
    ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.ellipse(-34, -36, 16, 38, 0.35, 0, Math.PI * 2); ctx.fill();
    applyGrain(0.18);

    ctx.restore();

    // Ribbon curved text
    drawCurvedRibbon(ctx, '', 0, 0, 0, 0, theme.accent);
  }

  // Draw custom uploaded image with selected paper craft style
  function drawCustomImage(ctx, img, style, tolerance, cw, ch) {
    const tmp = document.createElement('canvas');
    const maxW = cw * 0.78;
    const maxH = ch * 0.62;
    const ratio = Math.min(maxW / img.width, maxH / img.height);
    const w = Math.round(img.width * ratio);
    const h = Math.round(img.height * ratio);
    tmp.width = w; tmp.height = h;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(img, 0, 0, w, h);

    if (style === 'diecut' && tolerance > 0) {
      const idata = tctx.getImageData(0, 0, w, h);
      const d = idata.data;
      const thresh = 255 - tolerance * 2.2;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > thresh && d[i + 1] > thresh && d[i + 2] > thresh) d[i + 3] = 0;
      }
      tctx.putImageData(idata, 0, 0);
    }

    const dx = (cw - w) / 2;
    const dy = (ch - h) / 2 + 10;

    ctx.save();
    if (style === 'polaroid') {
      ctx.shadowColor = 'rgba(30,22,14,0.22)';
      ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#fcfbf8';
      ctx.fillRect(dx - 16, dy - 16, w + 32, h + 64);
      ctx.shadowBlur = 0;
      ctx.drawImage(tmp, dx, dy, w, h);
    } else if (style === 'diecut') {
      // Die-cut white paper backing + soft drop shadow
      ctx.shadowColor = 'rgba(35,24,14,0.26)';
      ctx.shadowBlur = 18; ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 8;
      ctx.drawImage(tmp, dx, dy, w, h);
    } else {
      // Direct cotton print
      ctx.save();
      ctx.beginPath(); ctx.roundRect(dx, dy, w, h, 14); ctx.clip();
      ctx.drawImage(tmp, dx, dy, w, h);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = ctx.createPattern(getPaperTile('cotton'), 'repeat');
      ctx.fillRect(dx, dy, w, h);
      ctx.restore();
    }
    ctx.restore();
  }

  class PeelEngine {
    constructor(containerEl, opts = {}) {
      this.container = containerEl;
      this.onProgress = opts.onProgress || (() => {});
      this.audio = new FoleyAudio();
      this.config = Object.assign({}, global.PeelCodec.DEFAULT_CARD);

      this.baseCanvas = document.createElement('canvas');
      this.peelCanvas = document.createElement('canvas');
      this.flapCanvas = document.createElement('canvas');
      this.intactCanvas = document.createElement('canvas');

      [this.baseCanvas, this.peelCanvas, this.flapCanvas].forEach(c => {
        c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
        this.container.appendChild(c);
      });
      this.flapCanvas.style.pointerEvents = 'none';
      this.peelCanvas.style.touchAction = 'none';
      this.peelCanvas.style.cursor = 'grab';

      this.baseCtx = this.baseCanvas.getContext('2d');
      this.peelCtx = this.peelCanvas.getContext('2d', { willReadFrequently: true });
      this.flapCtx = this.flapCanvas.getContext('2d');
      this.intactCtx = this.intactCanvas.getContext('2d');

      this.cw = 360; this.ch = 640;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.customImgObj = null;
      this.flaps = [];
      this.isDown = false;
      this.lastPt = null;
      this.tearTicks = 0;
      this.revealed = false;
      this.bookOpen = 0;       // 0..1 for book mode
      this.bookTarget = 0;
      this.rafId = null;

      this._bindEvents();
      this.resize();
    }

    setConfig(cfg) {
      const prevImg = this.config.customImage;
      this.config = Object.assign({}, global.PeelCodec.DEFAULT_CARD, cfg);
      if (this.config.customImage !== prevImg) {
        this.customImgObj = null;
        const src = this.config.customImage;
        if (src) {
          const img = new Image();
          img.onload = () => {
            if (this.config.customImage !== src) return;
            this.customImgObj = img;
            this.reset();
          };
          img.src = src;
        }
      }
      this.reset();
    }

    setSound(on) { this.audio.enabled = !!on; }

    resize() {
      const rect = this.container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.cw = rect.width;
      this.ch = rect.height;
      [this.baseCanvas, this.peelCanvas, this.flapCanvas, this.intactCanvas].forEach(c => {
        c.width = Math.round(this.cw * this.dpr);
        c.height = Math.round(this.ch * this.dpr);
      });
      this.reset();
    }

    reset() {
      this.flaps = [];
      this.revealed = false;
      this.bookOpen = 0;
      this.bookTarget = 0;
      this.tearTicks = 0;
      this.flapCtx.clearRect(0, 0, this.flapCanvas.width, this.flapCanvas.height);

      this._drawInnerMessage(this.baseCtx);
      this._drawCoverSurface(this.intactCtx);

      if (this.config.mode === 'book') {
        this._renderBookFrame();
      } else {
        this.peelCtx.globalCompositeOperation = 'source-over';
        this.peelCtx.clearRect(0, 0, this.peelCanvas.width, this.peelCanvas.height);
        this.peelCtx.drawImage(this.intactCanvas, 0, 0);
      }
      this.onProgress(0, false);
    }

    _drawInnerMessage(ctx) {
      const { cw, ch, dpr, config } = this;
      ctx.save();
      ctx.scale(dpr, dpr);
      fillPaper(ctx, cw, ch, config.paper);

      // Subtle inner frame for book mode
      if (config.mode === 'book') {
        ctx.strokeStyle = 'rgba(110,95,78,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(24, 28, cw - 48, ch - 56);
        // Spine shadow on left
        const sp = ctx.createLinearGradient(0, 0, 34, 0);
        sp.addColorStop(0, 'rgba(30,22,14,0.22)');
        sp.addColorStop(1, 'rgba(30,22,14,0)');
        ctx.fillStyle = sp;
        ctx.fillRect(0, 0, 34, ch);
      }

      const fontStack = FONTS[config.font] || FONTS.hand;
      const lines = (config.msg || '').split('\n').slice(0, 8);
      const fs = Math.max(16, Math.min(54, Number(config.fontSize) || 34));
      ctx.fillStyle = config.inkColor || '#23201d';
      ctx.font = `600 ${fs}px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lh = fs * 1.42;
      const startY = ch * 0.49 - ((lines.length - 1) * lh) / 2;
      lines.forEach((line, i) => {
        ctx.save();
        ctx.translate(cw * 0.5, startY + i * lh);
        if (config.font === 'hand') ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.02);
        ctx.fillText(line, 0, 0, cw * 0.82);
        ctx.restore();
      });

      if (config.signature) {
        ctx.fillStyle = 'rgba(70,62,54,0.52)';
        ctx.font = `italic 13px ${fontStack}`;
        ctx.fillText(`✦  ${config.signature}  ✦`, cw * 0.5, ch - 44);
      }
      ctx.restore();
    }

    _drawCoverSurface(ctx) {
      const { cw, ch, dpr, config } = this;
      const theme = THEMES[config.theme] || THEMES.dragonfruit;
      ctx.save();
      ctx.scale(dpr, dpr);

      if (config.mode === 'book') {
        // Hardcover linen/cotton book cover
        ctx.fillStyle = theme.coverBg;
        ctx.fillRect(0, 0, cw, ch);
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = ctx.createPattern(getPaperTile('linen'), 'repeat');
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();

        // Book spine crease
        const spine = ctx.createLinearGradient(0, 0, 26, 0);
        spine.addColorStop(0, 'rgba(0,0,0,0.32)');
        spine.addColorStop(0.55, 'rgba(255,255,255,0.14)');
        spine.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spine;
        ctx.fillRect(0, 0, 26, ch);

        // Embossed gold border frame
        ctx.strokeStyle = 'rgba(236, 206, 142, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(30, 36, cw - 54, ch - 72);

        // Center motif (smaller) or custom image
        ctx.save();
        ctx.translate(cw * 0.5, ch * 0.42);
        ctx.scale(0.66, 0.66);
        ctx.translate(-cw * 0.5, -ch * 0.52);
        if (this.customImgObj) {
          drawCustomImage(ctx, this.customImgObj, config.imageStyle, config.bgTolerance, cw, ch);
        } else {
          drawPaperMotif(ctx, config.theme, cw, ch);
        }
        ctx.restore();

        // Foil title
        ctx.fillStyle = '#f3dfb0';
        ctx.textAlign = 'center';
        ctx.font = '600 24px Georgia, "Songti SC", serif';
        ctx.fillText(config.bookTitle || 'A Little Gift', cw * 0.52, ch * 0.72, cw * 0.72);
        ctx.fillStyle = 'rgba(243,223,176,0.75)';
        ctx.font = 'italic 14px Georgia, "Songti SC", serif';
        ctx.fillText(config.bookSubtitle || '向左滑动或轻触翻开封面 →', cw * 0.52, ch * 0.77, cw * 0.74);
      } else {
        // Peel Card cover
        fillPaper(ctx, cw, ch, config.paper);
        if (this.customImgObj) {
          drawCustomImage(ctx, this.customImgObj, config.imageStyle, config.bgTolerance, cw, ch);
        } else {
          drawPaperMotif(ctx, config.theme, cw, ch);
        }
        if (config.ribbon) {
          drawCurvedRibbon(ctx, config.ribbon, cw * 0.5, ch * 0.5, cw * 0.41, -1.02, theme.accent);
        }
      }
      ctx.restore();
    }

    _renderBookFrame() {
      const { cw, ch, dpr } = this;
      const t = Math.max(0, Math.min(1, this.bookOpen));
      this.peelCtx.globalCompositeOperation = 'source-over';
      this.peelCtx.clearRect(0, 0, this.peelCanvas.width, this.peelCanvas.height);

      if (t >= 0.995) return;

      this.peelCtx.save();
      this.peelCtx.scale(dpr, dpr);

      // Perspective page-turn width compression anchored at left spine
      const scaleX = Math.max(0.001, Math.cos(t * Math.PI * 0.5));
      const drawW = cw * scaleX;

      // Cast shadow onto inner page
      const sh = this.peelCtx.createLinearGradient(drawW, 0, drawW + 46 * (1 - t * 0.4), 0);
      sh.addColorStop(0, `rgba(22,16,10,${0.34 * (1 - t * 0.5)})`);
      sh.addColorStop(1, 'rgba(22,16,10,0)');
      this.peelCtx.fillStyle = sh;
      this.peelCtx.fillRect(drawW, 0, 50, ch);

      // Draw compressed front cover
      this.peelCtx.drawImage(this.intactCanvas, 0, 0, this.intactCanvas.width, this.intactCanvas.height, 0, 0, drawW, ch);

      // Specular crease sheen while turning
      const sheen = this.peelCtx.createLinearGradient(drawW - 36, 0, drawW, 0);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.7, `rgba(255,255,255,${0.22 * Math.sin(t * Math.PI)})`);
      sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
      this.peelCtx.fillStyle = sheen;
      this.peelCtx.fillRect(Math.max(0, drawW - 36), 0, Math.min(36, drawW), ch);

      this.peelCtx.restore();
    }

    _animateBookTo(target) {
      this.bookTarget = target;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const step = () => {
        const diff = this.bookTarget - this.bookOpen;
        if (Math.abs(diff) < 0.008) {
          this.bookOpen = this.bookTarget;
          this._renderBookFrame();
          const done = this.bookOpen >= 0.9;
          this.revealed = done;
          this.onProgress(this.bookOpen, done);
          this.rafId = null;
          return;
        }
        this.bookOpen += diff * 0.16;
        this._renderBookFrame();
        this.rafId = requestAnimationFrame(step);
      };
      this.rafId = requestAnimationFrame(step);
    }

    _traceJagged(ctx, x, y, r) {
      const n = 18;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const jr = r * (0.76 + Math.random() * 0.44);
        const px = x + Math.cos(a) * jr;
        const py = y + Math.sin(a) * jr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    _tearAt(x, y, radius, angle) {
      const ctx = this.peelCtx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // 1) White torn cotton fiber edge + inner drop shadow
      ctx.globalCompositeOperation = 'source-atop';
      this._traceJagged(ctx, x, y, radius + 6);
      ctx.fillStyle = 'rgba(252, 249, 242, 0.96)';
      ctx.shadowColor = 'rgba(55, 28, 18, 0.32)';
      ctx.shadowBlur = 7;
      ctx.fill();

      // 2) Punch hole through cover to reveal inner message
      ctx.globalCompositeOperation = 'destination-out';
      ctx.shadowBlur = 0;
      this._traceJagged(ctx, x, y, radius);
      ctx.fill();
      ctx.restore();

      // 3) Spawn subtle curled paper flap along tear rim
      if (Math.random() < 0.28 && this.flaps.length < 48) {
        this.flaps.push({
          x: x + Math.cos(angle + Math.PI / 2) * (radius * 0.85),
          y: y + Math.sin(angle + Math.PI / 2) * (radius * 0.85),
          ang: angle + (Math.random() - 0.5) * 0.9,
          len: 12 + Math.random() * 14,
          w: 7 + Math.random() * 8
        });
        this._drawFlaps();
      }
    }

    _drawFlaps() {
      const ctx = this.flapCtx;
      ctx.clearRect(0, 0, this.flapCanvas.width, this.flapCanvas.height);
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      for (const f of this.flaps) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.ang);
        ctx.shadowColor = 'rgba(40,25,15,0.22)';
        ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
        const g = ctx.createLinearGradient(0, 0, f.len, 0);
        g.addColorStop(0, '#efeae0');
        g.addColorStop(0.55, '#fbf9f4');
        g.addColorStop(1, '#dfd7c8');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -f.w * 0.5);
        ctx.quadraticCurveTo(f.len * 0.7, -f.w * 0.65, f.len, 0);
        ctx.quadraticCurveTo(f.len * 0.6, f.w * 0.65, 0, f.w * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _checkPeelRatio() {
      const sx = Math.floor(this.peelCanvas.width * 0.18);
      const sy = Math.floor(this.peelCanvas.height * 0.26);
      const sw = Math.floor(this.peelCanvas.width * 0.64);
      const sh = Math.floor(this.peelCanvas.height * 0.48);
      if (sw <= 0 || sh <= 0) return;
      const data = this.peelCtx.getImageData(sx, sy, sw, sh).data;
      let cleared = 0;
      const total = data.length / 16;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] < 40) cleared++;
      }
      const ratio = cleared / total;
      if (ratio > 0.55) this.revealed = true;
      this.onProgress(ratio, this.revealed);
    }

    autoReveal() {
      this.audio.unlock();
      if (this.config.mode === 'book') {
        this.audio.playPageFlip();
        this._animateBookTo(this.bookOpen > 0.5 ? 0 : 1);
        return;
      }
      const pts = [
        [0.5, 0.42], [0.36, 0.48], [0.64, 0.46], [0.46, 0.56],
        [0.58, 0.58], [0.34, 0.36], [0.66, 0.36], [0.50, 0.30],
        [0.40, 0.66], [0.60, 0.66], [0.50, 0.50]
      ];
      let i = 0;
      const timer = setInterval(() => {
        if (i >= pts.length) {
          clearInterval(timer);
          this._checkPeelRatio();
          return;
        }
        const [rx, ry] = pts[i++];
        this._tearAt(this.cw * rx, this.ch * ry, 42, Math.random() * Math.PI * 2);
        this.audio.playRip(1.2);
      }, 65);
    }

    getIntactCoverCanvas() {
      return this.intactCanvas;
    }

    _pt(e) {
      const rect = this.peelCanvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    _bindEvents() {
      let startPt = null;
      this.peelCanvas.addEventListener('pointerdown', (e) => {
        this.audio.unlock();
        this.isDown = true;
        this.peelCanvas.setPointerCapture(e.pointerId);
        const p = this._pt(e);
        startPt = p;
        this.lastPt = p;
        if (this.config.mode === 'peel') {
          this._tearAt(p.x, p.y, 26, 0);
          this.audio.playRip(0.8);
        }
      });

      this.peelCanvas.addEventListener('pointermove', (e) => {
        if (!this.isDown) return;
        const curr = this._pt(e);
        if (this.config.mode === 'book') {
          const dx = startPt.x - curr.x;
          this.bookOpen = Math.max(0, Math.min(1, dx / (this.cw * 0.65)));
          this._renderBookFrame();
        } else {
          const dx = curr.x - this.lastPt.x;
          const dy = curr.y - this.lastPt.y;
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const steps = Math.max(1, Math.ceil(dist / 10));
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            this._tearAt(this.lastPt.x + dx * t, this.lastPt.y + dy * t, 24 + Math.random() * 8, ang);
          }
          this.audio.playRip(Math.min(1.5, dist / 16));
          this.tearTicks++;
          if (this.tearTicks % 10 === 0) this._checkPeelRatio();
        }
        this.lastPt = curr;
      });

      const end = (e) => {
        if (!this.isDown) return;
        this.isDown = false;
        if (this.config.mode === 'book') {
          const curr = this._pt(e);
          const moved = Math.hypot(curr.x - startPt.x, curr.y - startPt.y);
          this.audio.playPageFlip();
          if (moved < 10) {
            this._animateBookTo(this.bookOpen > 0.5 ? 0 : 1);
          } else {
            this._animateBookTo(this.bookOpen > 0.28 ? 1 : 0);
          }
        } else {
          this._checkPeelRatio();
        }
        this.lastPt = null;
      };
      this.peelCanvas.addEventListener('pointerup', end);
      this.peelCanvas.addEventListener('pointercancel', end);
    }
  }

  global.PeelEngine = PeelEngine;
  global.PeelMeta = { PAPERS, THEMES, FONTS };
})(window);
