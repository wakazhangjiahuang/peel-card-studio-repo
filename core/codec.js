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
    if (cfg.customImage) {
      throw new Error('这张卡含自定义图片，请导出 JSON 后使用卡片短链。');
    }
    // Compact keys keep the share URL small.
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
      bs: cfg.bookSubtitle || '',
      ...(cfg.showCta === false ? { c: false } : {})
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
        bookSubtitle: typeof p.bs === 'string' ? p.bs : DEFAULT_CARD.bookSubtitle,
        showCta: p.c !== false
      });
    } catch (e) {
      return Object.assign({}, DEFAULT_CARD);
    }
  }

  const isCardId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id);

  function cardConfig(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('卡片 JSON 应为一个配置对象。');
    }
    if (data.mode !== undefined && !['peel', 'book'].includes(data.mode)) {
      throw new Error('卡片形态应为撕纸或翻书。');
    }
    for (const [key, expected] of Object.entries(DEFAULT_CARD)) {
      if (Object.hasOwn(data, key) && typeof data[key] !== typeof expected) {
        throw new Error(`卡片字段 ${key} 的类型不正确。`);
      }
    }
    return { ...DEFAULT_CARD, ...data };
  }

  async function loadCard(id) {
    if (!isCardId(id)) throw new Error('卡片短名应为 1–64 位英文字母、数字、短横线或下划线。');
    const response = await fetch(`./cards/${id}.json`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`未找到卡片 ${id}。`);
    return cardConfig(await response.json());
  }

  async function resolveCardConfig() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const d = params.get('d');
    if (isCardId(id)) {
      try {
        return { source: 'id', id, config: await loadCard(id) };
      } catch (e) {
        console.warn('[PeelCodec] Failed to fetch card JSON:', e);
      }
    }
    if (d) return { source: 'inline', id: null, config: decodeInline(d) };
    try {
      return { source: 'default', id: 'default', config: await loadCard('default') };
    } catch {
      return { source: 'fallback', id: null, config: { ...DEFAULT_CARD } };
    }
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
    isCardId,
    cardConfig,
    loadCard,
    encodeInline,
    decodeInline,
    resolveCardConfig,
    getPublicBaseUrl
  };
})(window);
