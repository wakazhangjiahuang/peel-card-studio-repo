(function (global) {
  'use strict';

  // ISO/IEC 18004 Level M tables (Version 1..10, Byte mode, up to 213 UTF-8 bytes)
  const VER_M = {
    1:  [26,  10, 1, 16, 0, 0,  []],
    2:  [44,  16, 1, 28, 0, 0,  [6, 18]],
    3:  [70,  26, 1, 44, 0, 0,  [6, 22]],
    4:  [100, 18, 2, 32, 0, 0,  [6, 26]],
    5:  [134, 24, 2, 43, 0, 0,  [6, 30]],
    6:  [172, 16, 4, 27, 0, 0,  [6, 34]],
    7:  [196, 18, 4, 31, 0, 0,  [6, 22, 38]],
    8:  [242, 22, 2, 38, 2, 39, [6, 24, 42]],
    9:  [292, 22, 3, 36, 2, 37, [6, 26, 46]],
    10: [346, 26, 4, 43, 1, 44, [6, 28, 50]]
  };

  // Precomputed GF(256) exp/log tables (primitive poly 0x11d)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const nxt = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        nxt[j] ^= poly[j];
        nxt[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = nxt;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const rem = data.slice().concat(new Array(ecLen).fill(0));
    for (let i = 0; i < data.length; i++) {
      const coef = rem[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          rem[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return rem.slice(data.length);
  }

  // Format info for Level M (00) + Mask 0..7 (precomputed BCH + XOR 0x5412)
  const FORMAT_M = [0x5412, 0x5125, 0x5E7C, 0x5B4B, 0x45F9, 0x40CE, 0x4F97, 0x4AA0];

  function maskFn(id, r, c) {
    switch (id) {
      case 0: return ((r + c) & 1) === 0;
      case 1: return (r & 1) === 0;
      case 2: return (c % 3) === 0;
      case 3: return ((r + c) % 3) === 0;
      case 4: return (((r >> 1) + Math.floor(c / 3)) & 1) === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return ((((r * c) % 2) + ((r * c) % 3)) & 1) === 0;
      default: return ((((r + c) % 2) + ((r * c) % 3)) & 1) === 0;
    }
  }

  function penaltyScore(mat) {
    const n = mat.length;
    let score = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) score += 3;
      }
    }
    return score;
  }

  function encodeMatrix(text) {
    const raw = Array.from(new TextEncoder().encode(text));
    let ver = 0;
    for (let v = 1; v <= 10; v++) {
      const [, , nb1, dc1, nb2, dc2] = VER_M[v];
      const cap = nb1 * dc1 + nb2 * dc2;
      const ccBits = v <= 9 ? 8 : 16;
      if (Math.ceil((4 + ccBits + raw.length * 8) / 8) <= cap) {
        ver = v;
        break;
      }
    }
    if (!ver) {
      throw new Error('链接过长，超出二维码容量（建议使用 ?id= 静态短链模式）');
    }

    const [, ecLen, nb1, dc1, nb2, dc2, align] = VER_M[ver];
    const cap = nb1 * dc1 + nb2 * dc2;
    const ccBits = ver <= 9 ? 8 : 16;

    const bits = [];
    const pushBits = (val, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    pushBits(0b0100, 4);
    pushBits(raw.length, ccBits);
    for (const b of raw) pushBits(b, 8);
    pushBits(0, Math.min(4, cap * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
      dataCw.push(val);
    }
    const pads = [0xEC, 0x11];
    let pi = 0;
    while (dataCw.length < cap) dataCw.push(pads[pi++ & 1]);

    const blocks = [];
    const ecs = [];
    let idx = 0;
    for (let i = 0; i < nb1; i++) {
      const b = dataCw.slice(idx, idx + dc1); idx += dc1;
      blocks.push(b); ecs.push(rsEncode(b, ecLen));
    }
    for (let i = 0; i < nb2; i++) {
      const b = dataCw.slice(idx, idx + dc2); idx += dc2;
      blocks.push(b); ecs.push(rsEncode(b, ecLen));
    }

    const interleaved = [];
    const maxDc = Math.max(dc1, dc2);
    for (let i = 0; i < maxDc; i++) {
      for (const b of blocks) if (i < b.length) interleaved.push(b[i]);
    }
    for (let i = 0; i < ecLen; i++) {
      for (const e of ecs) interleaved.push(e[i]);
    }

    const size = 17 + 4 * ver;
    const baseMat = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        baseMat[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r, cc = c0 + c;
          if (rr >= 0 && rr < size && cc >= 0 && cc < size) {
            const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
            const dark = inside && (
              r === 0 || r === 6 || c === 0 || c === 6 ||
              (r >= 2 && r <= 4 && c >= 2 && c <= 4)
            );
            setFunc(rr, cc, dark);
          }
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, (i & 1) === 0);
      setFunc(i, 6, (i & 1) === 0);
    }

    for (const r of align) {
      for (const c of align) {
        if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 8) || (r >= size - 8 && c <= 8)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    for (let i = 0; i < 9; i++) {
      if (i !== 6) { setFunc(8, i, 0); setFunc(i, 8, 0); }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, 0);
      setFunc(size - 1 - i, 8, 0);
    }
    setFunc(size - 8, 8, 1);

    if (ver >= 7) {
      let rem = ver << 12;
      for (let i = 17; i >= 12; i--) {
        if (rem & (1 << i)) rem ^= 0x1F25 << (i - 12);
      }
      const vBits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    const bitStream = [];
    for (const cw of interleaved) {
      for (let i = 7; i >= 0; i--) bitStream.push((cw >> i) & 1);
    }

    let bestMat = null;
    let bestScore = Infinity;

    for (let maskId = 0; maskId < 8; maskId++) {
      const mat = baseMat.map(row => new Uint8Array(row));
      let bi = 0;
      let up = true;
      for (let c = size - 1; c > 0; c -= 2) {
        if (c === 6) c--;
        for (let i = 0; i < size; i++) {
          const r = up ? (size - 1 - i) : i;
          for (let dc = 0; dc >= -1; dc--) {
            const cc = c + dc;
            if (!isFunc[r][cc]) {
              let bit = bi < bitStream.length ? bitStream[bi] : 0;
              bi++;
              if (maskFn(maskId, r, cc)) bit ^= 1;
              mat[r][cc] = bit;
            }
          }
        }
        up = !up;
      }

      const fmt = FORMAT_M[maskId];
      for (let i = 0; i < 6; i++) mat[8][i] = (fmt >> (14 - i)) & 1;
      mat[8][7] = (fmt >> 8) & 1;
      mat[8][8] = (fmt >> 7) & 1;
      mat[7][8] = (fmt >> 6) & 1;
      for (let i = 0; i < 6; i++) mat[5 - i][8] = (fmt >> (5 - i)) & 1;
      for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = (fmt >> i) & 1;
      for (let i = 0; i < 7; i++) mat[size - 1 - i][8] = (fmt >> (14 - i)) & 1;

      const sc = penaltyScore(mat);
      if (sc < bestScore) {
        bestScore = sc;
        bestMat = mat;
      }
    }
    return bestMat;
  }

  function drawToCanvas(canvas, text, opts = {}) {
    const mat = encodeMatrix(text);
    const n = mat.length;
    const quiet = opts.quiet ?? 3;
    const sizePx = opts.size ?? 240;
    const dark = opts.dark ?? '#1e1c1a';
    const light = opts.light ?? '#ffffff';

    canvas.width = sizePx;
    canvas.height = sizePx;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, sizePx, sizePx);

    const cell = sizePx / (n + quiet * 2);
    ctx.fillStyle = dark;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) {
          const x = Math.floor((c + quiet) * cell);
          const y = Math.floor((r + quiet) * cell);
          const w = Math.ceil((c + quiet + 1) * cell) - x;
          const h = Math.ceil((r + quiet + 1) * cell) - y;
          ctx.fillRect(x, y, w, h);
        }
      }
    }
    return canvas;
  }

  global.PeelQR = { encodeMatrix, drawToCanvas };
})(window);
