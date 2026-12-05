(function (global) {
  'use strict';

  const DEFAULT_CARD = {
    mode: 'peel',
    theme: 'pear',
    paper: 'cotton',
    ribbon: 'Merry Christmas',
    ribbonX: 0.72,
    ribbonY: 0.28,
    ribbonRot: 36,
    ribbonCurve: 0.45,
    ribbonSize: 17,
    ribbonColor: '#c94c24',
    ribbonFont: 'hand',
    msg: 'we make\nthe perfect\npear',
    msgX: 0.50,
    msgY: 0.52,
    msgRot: 0,
    msgSize: 30,
    inkColor: '#23201d',
    font: 'hand',
    signature: 'peeled with love',
    sigX: 0.50,
    sigY: 0.89,
    msg2: '愿你岁岁常欢愉\n年年皆胜意 ✦',
    msg2X: 0.50,
    msg2Y: 0.50,
    msg2Size: 28,
    backStars: true,
    bookTitle: 'A Little Gift',
    bookSubtitle: 'For Someone Special',
    customImage: '',
    imageStyle: 'paper_diecut',
    bgTolerance: 28,
    showCta: true
  };

  // Compact key map for minimal QR payload
  const KEY_MAP = {
    mode:'mo', theme:'t', paper:'p',
    ribbon:'r', ribbonX:'rx', ribbonY:'ry', ribbonRot:'rr', ribbonCurve:'rc', ribbonSize:'rs', ribbonColor:'rk', ribbonFont:'rf',
    msg:'m', msgX:'mx', msgY:'my', msgRot:'mr', msgSize:'ms', inkColor:'ic', font:'f',
    signature:'s', sigX:'sx', sigY:'sy',
    msg2:'m2', msg2X:'x2', msg2Y:'y2', msg2Size:'s2', backStars:'bs',
    bookTitle:'bt', bookSubtitle:'bu',
    imageStyle:'is', bgTolerance:'tol', showCta:'ct'
  };
  const REV_MAP = Object.fromEntries(Object.entries(KEY_MAP).map(([k, v]) => [v, k]));
  const LEGACY_THEMES = { cake: 'cake_berry', wedding: 'ring_gold' };
  const LEGACY_FONTS = { serif: 'retro', song: 'calligraphy', clean: 'minimal' };
  const LEGACY_STYLES = { diecut: 'paper_diecut', print: 'paper_cotton', polaroid: 'film_polaroid' };

  const isCardId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id);

  function cardConfig(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('卡片 JSON 应为一个配置对象。');
    }
    const config = { ...DEFAULT_CARD };
    for (const [key, fallback] of Object.entries(DEFAULT_CARD)) {
      if (!Object.hasOwn(data, key)) continue;
      if (typeof data[key] !== typeof fallback || (typeof fallback === 'number' && !Number.isFinite(data[key]))) {
        throw new Error(`卡片字段 ${key} 的类型不正确。`);
      }
      config[key] = data[key];
    }
    if (Object.hasOwn(LEGACY_THEMES, config.theme)) config.theme = LEGACY_THEMES[config.theme];
    if (Object.hasOwn(LEGACY_FONTS, config.font)) config.font = LEGACY_FONTS[config.font];
    if (Object.hasOwn(LEGACY_STYLES, config.imageStyle)) config.imageStyle = LEGACY_STYLES[config.imageStyle];
    if (Object.hasOwn(data, 'fontSize')) {
      if (!Object.hasOwn(data, 'msgSize') && Number.isFinite(data.fontSize)) config.msgSize = data.fontSize;
      if (!Object.hasOwn(data, 'msg2')) config.msg2 = '';
      if (!Object.hasOwn(data, 'backStars')) config.backStars = false;
    }
    if (!Object.hasOwn(data, 'ribbonFont')) config.ribbonFont = config.font;
    if (!global.PeelCatalog.modes.some(mode => mode.id === config.mode)) throw new Error('无法识别卡片形态。');
    return config;
  }

  async function loadCardData(id) {
    if (!isCardId(id)) throw new Error('卡片短名应为 1–64 位英文字母、数字、短横线或下划线。');
    const response = await fetch(`./cards/${id}.json`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`未找到卡片 ${id}。`);
    return response.json();
  }

  function encodeInline(cfg) {
    if (cfg.customImage) throw new Error('这张卡含自定义图片，请导出 JSON 后使用仓库短链。');
    const delta = {};
    for (const [fullKey, shortKey] of Object.entries(KEY_MAP)) {
      const val = cfg[fullKey];
      const def = DEFAULT_CARD[fullKey];
      if (val !== undefined && (val !== def || (fullKey === 'ribbonFont' && val !== cfg.font))) {
        delta[shortKey] = val;
      }
    }
    const json = JSON.stringify(delta);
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
      const delta = JSON.parse(new TextDecoder().decode(bytes));
      const out = {};
      const legacy = Object.hasOwn(delta, 'fs');
      for (const [shortKey, val] of Object.entries(delta)) {
        if (legacy && shortKey === 'fs') out.fontSize = val;
        else if (legacy && shortKey === 'bs') out.bookSubtitle = val;
        else if (legacy && shortKey === 'c') out.showCta = val;
        else if (Object.hasOwn(REV_MAP, shortKey)) out[REV_MAP[shortKey]] = val;
      }
      return cardConfig(out);
    } catch (e) {
      return Object.assign({}, DEFAULT_CARD);
    }
  }

  async function resolveCardConfig() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const d = params.get('d');

    if (isCardId(id)) {
      try {
        return { source: 'id', id, config: cardConfig(await loadCardData(id)) };
      } catch (e) {
        console.warn('[PeelCodec] fetch id failed:', e);
      }
    }
    if (d) {
      return { source: 'inline', id: null, config: decodeInline(d) };
    }
    try {
      return { source: 'default', id: 'default', config: cardConfig(await loadCardData('default')) };
    } catch (e) {}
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
    isCardId,
    cardConfig,
    loadCardData,
    encodeInline,
    decodeInline,
    resolveCardConfig,
    getPublicBaseUrl
  };
})(window);
