(function (global) {
  'use strict';

  const DEFAULT_CARD = {
    mode: 'peel',          // 'peel' | 'book'
    theme: 'dragonfruit',  // dragonfruit | pear | apple | cake | champagne | persimmon | wedding
    paper: 'cotton',       // cotton | kraft | linen | blush
    ribbon: 'Sweet Wishes',
    msg: 'You are\npure\nmagic',
    signature: 'peeled with love',
    font: 'hand',          // hand | serif | song | clean
    fontSize: 34,
    inkColor: '#23201d',
    bookTitle: 'A Little Gift',
    bookSubtitle: 'For Someone Special',
    customImage: '',       // Optional DataURL (for ?id= JSON cards)
    imageStyle: 'diecut',  // diecut | print | polaroid
    bgTolerance: 28,
    showCta: true
  };

  function encodeInline(cfg) {
    // Strip heavy customImage for URL safety; compact keys to keep QR clean
    const payload = {
      mo: cfg.mode || 'peel',
      t: cfg.theme || 'dragonfruit',
      p: cfg.paper || 'cotton',
      r: cfg.ribbon || '',
      m: cfg.msg || '',
      s: cfg.signature || '',
      f: cfg.font || 'hand',
      fs: Number(cfg.fontSize) || 34,
      ic: cfg.inkColor || '#23201d',
      bt: cfg.bookTitle || '',
      bs: cfg.bookSubtitle || ''
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeInline(param) {
    try {
      const b64 = param.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      const p = JSON.parse(new TextDecoder().decode(bytes));
      return Object.assign({}, DEFAULT_CARD, {
        mode: p.mo === 'book' ? 'book' : 'peel',
        theme: p.t || DEFAULT_CARD.theme,
        paper: p.p || DEFAULT_CARD.paper,
        ribbon: typeof p.r === 'string' ? p.r : DEFAULT_CARD.ribbon,
        msg: typeof p.m === 'string' ? p.m : DEFAULT_CARD.msg,
        signature: typeof p.s === 'string' ? p.s : DEFAULT_CARD.signature,
        font: p.f || DEFAULT_CARD.font,
        fontSize: Number(p.fs) || DEFAULT_CARD.fontSize,
        inkColor: p.ic || DEFAULT_CARD.inkColor,
        bookTitle: typeof p.bt === 'string' ? p.bt : DEFAULT_CARD.bookTitle,
        bookSubtitle: typeof p.bs === 'string' ? p.bs : DEFAULT_CARD.bookSubtitle
      });
    } catch (e) {
      return Object.assign({}, DEFAULT_CARD);
    }
  }

  async function resolveCardConfig() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const d = params.get('d');

    if (id && /^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
      try {
        const res = await fetch(`./cards/${id}.json?v=${Date.now()}`);
        if (res.ok) {
          const data = await res.json();
          return { source: 'id', id, config: Object.assign({}, DEFAULT_CARD, data) };
        }
      } catch (e) {
        console.warn('[PeelCodec] Failed to fetch card JSON:', e);
      }
    }

    if (d) {
      return { source: 'inline', id: null, config: decodeInline(d) };
    }

    try {
      const res = await fetch('./cards/default.json');
      if (res.ok) {
        const data = await res.json();
        return { source: 'default', id: 'default', config: Object.assign({}, DEFAULT_CARD, data) };
      }
    } catch (e) {
      // file:// fallback
    }
    return { source: 'fallback', id: null, config: Object.assign({}, DEFAULT_CARD) };
  }

  function getPublicBaseUrl() {
    const loc = window.location;
    if (loc.protocol === 'http:' || loc.protocol === 'https:') {
      const dir = loc.pathname.replace(/[^/]*$/, '');
      return loc.origin + dir;
    }
    return 'https://your-username.github.io/peel-card-studio/';
  }

  global.PeelCodec = {
    DEFAULT_CARD,
    encodeInline,
    decodeInline,
    resolveCardConfig,
    getPublicBaseUrl
  };
})(window);
