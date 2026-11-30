/* motion-kit runtime — deterministic motion graphics from a short spec.
   Every frame is a pure function of time t: MK.build(spec, root).seek(t). */
(function (G) {
  'use strict';

  // ---------- easing (Penner + Material 3 curves) ----------
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x; if (Math.abs(e) < 1e-6) return sy(t); const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 40; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-6) break; if (x > v) lo = t; else hi = t; t = (lo + hi) / 2; }
      return sy(t);
    };
  }
  const EASE = {
    linear: t => t,
    in: t => t * t * t,
    out: t => 1 - Math.pow(1 - t, 3),
    inout: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    out5: t => 1 - Math.pow(1 - t, 5),
    expo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
    back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    elastic: t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1,
    std: bezier(.2, 0, 0, 1),        // Material 3 standard
    emph: bezier(.05, .7, .1, 1),    // Material 3 emphasized decelerate (enter)
    accel: bezier(.3, 0, .8, .15),   // Material 3 emphasized accelerate (exit)
    smooth: bezier(.65, 0, .35, 1),  // in-out for transitions / drawing
  };
  const easeOf = (n, fb) => typeof n === 'function' ? n : Array.isArray(n) ? bezier(...n) : (EASE[n] || EASE[fb] || EASE.std);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ---------- design tokens ----------
  const FONTS = {
    sans: '"Pretendard","Pretendard Variable","Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif',
    serif: '"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo","Apple Myungjo",Georgia,serif',
    mono: '"JetBrains Mono","D2Coding","SF Mono",ui-monospace,monospace',
    paper: '"Gowun Batang","Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR",serif',
    hand: '"Nanum Pen","Nanum Pen Script","Gaegu",cursive',
  };
  const THEMES = {
    midnight: { bg: { color: '#0b1020', orbs: ['#4338ca', '#7e22ce', '#0369a1'], grain: true }, fg: '#f4f6ff', muted: '#9aa3c8', accent: '#8ea2ff', accent2: '#f472b6' },
    clean: { bg: { color: '#f6f5f1' }, fg: '#141414', muted: '#6b6b6b', accent: '#2457e6', accent2: '#f26b1d' },
    neon: { bg: { color: '#06060a', grid: true, vignette: true }, fg: '#ffffff', muted: '#8b8b9e', accent: '#3dff9a', accent2: '#ff3dd1' },
    warm: { bg: { grad: ['#fff3e3', '#ffd9c2'], angle: 160, grain: true }, fg: '#2a1b12', muted: '#7a5c4a', accent: '#e0512b', accent2: '#2b7a68' },
    mono: { bg: { color: '#0a0a0a', grain: true }, fg: '#fafafa', muted: '#8a8a8a', accent: '#fafafa', accent2: '#bdbdbd', font: 'serif' },
    ocean: { bg: { grad: ['#03253f', '#0b4f6c', '#0a7b83'], angle: 150, move: true }, fg: '#ffffff', muted: '#a6c8d8', accent: '#5ef2d6', accent2: '#ffd166' },
    sunset: { bg: { grad: ['#2b1055', '#a2306a', '#e8794a'], angle: 165, move: true, grain: true }, fg: '#ffffff', muted: '#ffd3e2', accent: '#ffe066', accent2: '#ffffff' },
    corporate: { bg: { color: '#0a2540', orbs: ['#1d4ed8', '#0891b2'] }, fg: '#ffffff', muted: '#a9bcd6', accent: '#00d4ff', accent2: '#7cf2c0' },
  };
  // sizes are px at a 1080px short side; scale with canvas
  const STYLES = {
    h1: { size: 104, weight: 800, lh: 1.12, ls: -0.025 },
    h2: { size: 72, weight: 700, lh: 1.2, ls: -0.02 },
    h3: { size: 52, weight: 700, lh: 1.25, ls: -0.01 },
    big: { size: 210, weight: 800, lh: 1, ls: -0.04 },
    sub: { size: 44, weight: 500, lh: 1.45, color: 'muted' },
    body: { size: 40, weight: 400, lh: 1.55 },
    label: { size: 30, weight: 700, lh: 1.2, ls: 0.14, upper: true, color: 'accent' },
    caption: { size: 30, weight: 500, lh: 1.4, color: 'muted' },
    tag: { size: 30, weight: 700, lh: 1, ls: 0.02, pill: true },
    quote: { size: 60, weight: 600, lh: 1.3, font: 'serif' },
    strip: { size: 46, weight: 700, lh: 1.45, strip: true, font: 'paper' },
  };
  // motion presets: enter dur, exit dur, stagger, travel distance, easing, transition dur
  const MOTION = {
    snappy: { dur: .7, out: .35, stagger: .1, dist: 70, ease: 'emph', outEase: 'accel', tr: .6 },
    calm: { dur: 1.0, out: .5, stagger: .18, dist: 45, ease: 'std', outEase: 'accel', tr: .9 },
    bouncy: { dur: .75, out: .35, stagger: .08, dist: 90, ease: 'back', outEase: 'accel', tr: .55 },
    fast: { dur: .45, out: .25, stagger: .06, dist: 60, ease: 'emph', outEase: 'accel', tr: .4 },
  };
  const SIZES = { reel: [1080, 1920], story: [1080, 1920], shorts: [1080, 1920], vertical: [1080, 1920], youtube: [1920, 1080], hd: [1920, 1080], landscape: [1920, 1080], square: [1080, 1080], feed: [1080, 1350], portrait: [1080, 1350], '4k': [3840, 2160] };
  const TYPES = ['row', 'col', 'card', 'list', 'bars', 'chart', 'ring', 'progress', 'num', 'img', 'shape', 'rule', 'gap', 'html', 'stage', 'text'];

  function parseSize(s) {
    if (!s) return SIZES.reel;
    if (Array.isArray(s)) return s.map(Number);
    if (SIZES[s]) return SIZES[s];
    const m = String(s).match(/(\d+)\s*[x×,]\s*(\d+)/); return m ? [+m[1], +m[2]] : SIZES.reel;
  }
  function hexRgb(c) {
    if (!c || c[0] !== '#') return null;
    let h = c.slice(1); if (h.length === 3) h = h.split('').map(x => x + x).join('');
    const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgba = (c, a) => { const r = hexRgb(c); return r ? `rgba(${r[0]},${r[1]},${r[2]},${a})` : c; };
  function lum(c) { const r = hexRgb(c); if (!r) return .5; const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r[0]) + .7152 * f(r[1]) + .0722 * f(r[2]); }
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) Object.assign(e.style, css); return e; };
  const NUM_RE = /^([^\d\n-]*?)(-?\d[\d,]*(?:\.\d+)?)([^\n]*)$/;

  // text "**hl**" → tokens
  function tokens(s) {
    const out = []; String(s).split(/(\*\*[^*]+\*\*)/).forEach(p => { if (!p) return; if (/^\*\*[^*]+\*\*$/.test(p)) out.push({ s: p.slice(2, -2), hl: true }); else out.push({ s: p, hl: false }); });
    return out;
  }
  const plainText = s => String(s).replace(/\*\*/g, '');
  function textHTML(s) { return tokens(s).map(t => { const h = esc(t.s).replace(/\n/g, '<br>'); return t.hl ? `<span class="hl">${h}</span>` : h; }).join(''); }
  // split into word / char units, keeping words unbreakable (Korean keep-all)
  function splitHTML(s, mode) {
    let html = '';
    tokens(s).forEach(t => {
      const lines = t.s.split('\n');
      lines.forEach((line, li) => {
        if (li) html += '<br>';
        line.split(/( +)/).forEach(w => {
          if (!w) return;
          if (/^ +$/.test(w)) { html += w; return; }
          const cls = t.hl ? ' hl' : '';
          if (mode === 'words') html += `<span class="w u${cls}">${esc(w)}</span>`;
          else html += `<span class="w${cls}">` + Array.from(w).map(c => `<span class="ch u">${esc(c)}</span>`).join('') + '</span>';
        });
      });
    });
    return html;
  }

  // ---------- enter / exit poses ----------
  // p = eased progress, r = raw progress, d = travel px. returns partial pose
  const ENTER = {
    none: () => ({}),
    fade: (p, r) => ({ o: r }),
    rise: (p, r, d) => ({ o: EASE.out(clamp(r * 1.8)), ty: (1 - p) * d }),
    drop: (p, r, d) => ({ o: EASE.out(clamp(r * 1.8)), ty: -(1 - p) * d }),
    left: (p, r, d) => ({ o: EASE.out(clamp(r * 1.8)), tx: -(1 - p) * d * 1.4 }),
    right: (p, r, d) => ({ o: EASE.out(clamp(r * 1.8)), tx: (1 - p) * d * 1.4 }),
    pop: (p, r) => ({ o: clamp(r * 3), s: .4 + .6 * EASE.back(r) }),
    scale: (p, r) => ({ o: clamp(r * 2), s: .7 + .3 * p }),
    zoom: (p, r) => ({ o: clamp(r * 2), s: 1.25 - .25 * p }),
    blur: (p, r, d, U) => ({ o: clamp(r * 1.6), b: (1 - p) * 26 * U, s: 1.04 - .04 * p }),
    mask: p => ({ typ: (1 - p) * 115 }),
    wipe: p => ({ clip: `inset(-10% ${(1 - p) * 100}% -10% -2%)` }),
    grow: (p, r) => ({ sx: p, o: clamp(r * 4) }),
    flip: (p, r) => ({ o: clamp(r * 2), rx: (1 - p) * 85 }),
  };
  const EXIT = {
    none: () => ({}),
    fade: q => ({ o: 1 - q }),
    sink: (q, d) => ({ o: 1 - q, ty: q * d * .6 }),
    up: (q, d) => ({ o: 1 - q, ty: -q * d * .6 }),
    left: (q, d) => ({ o: 1 - q, tx: -q * d }),
    right: (q, d) => ({ o: 1 - q, tx: q * d }),
    scale: q => ({ o: 1 - q, s: 1 - .3 * q }),
    zoom: q => ({ o: 1 - q, s: 1 + .2 * q }),
    blur: (q, d, U) => ({ o: 1 - q, b: q * 26 * U }),
    mask: q => ({ typ: -q * 115 }),
    wipe: q => ({ clip: `inset(-10% -2% -10% ${q * 100}%)` }),
    grow: q => ({ sx: 1 - q }),
  };
  // aliases so near-miss names still work
  const ALIAS = { up: 'rise', down: 'drop', slide: 'left', reveal: 'mask', in: 'fade', out: 'fade', down_out: 'sink', shrink: 'scale', pop_out: 'scale' };
  const enterKey = k => ENTER[k] ? k : (ENTER[ALIAS[k]] ? ALIAS[k] : 'rise');
  const exitKey = k => EXIT[k] ? k : (k === 'rise' ? 'up' : k === 'drop' ? 'sink' : 'fade');

  function pose(n, st) {
    const tf = [];
    if (st.tx || st.ty) tf.push(`translate(${(st.tx || 0).toFixed(2)}px,${(st.ty || 0).toFixed(2)}px)`);
    if (st.typ) tf.push(`translateY(${st.typ.toFixed(2)}%)`);
    if (st.rx) tf.push(`perspective(900px) rotateX(${st.rx.toFixed(2)}deg)`);
    if (st.rot) tf.push(`rotate(${st.rot.toFixed(2)}deg)`);
    if (st.s !== 1) tf.push(`scale(${st.s.toFixed(4)})`);
    if (st.sx !== 1) tf.push(`scaleX(${st.sx.toFixed(4)})`);
    const s = n.style;
    s.transform = tf.join(' ');
    s.opacity = st.o >= .999 ? '' : Math.max(0, st.o).toFixed(3);
    s.filter = st.b > .05 ? `blur(${st.b.toFixed(2)}px)` : '';
    s.clipPath = st.clip || '';
  }
  const ident = () => ({ o: 1, tx: 0, ty: 0, typ: 0, s: 1, sx: 1, b: 0, clip: '', rx: 0, rot: 0 });
  function merge(st, p) { if (!p) return st; if (p.o != null) st.o *= p.o; if (p.tx) st.tx += p.tx; if (p.ty) st.ty += p.ty; if (p.typ) st.typ += p.typ; if (p.s != null) st.s *= p.s; if (p.sx != null) st.sx *= p.sx; if (p.b) st.b += p.b; if (p.clip) st.clip = p.clip; if (p.rx) st.rx += p.rx; return st; }

  // ---------- background ----------
  function normBg(b, th) {
    if (b == null) return null;
    if (typeof b === 'string') {
      if (/\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(b) || /^(data:image|file:|https?:)/.test(b)) return { img: b, dim: .45 };
      if (b.includes(',')) return { grad: b.split(',').map(x => x.trim()) };
      return { color: th[b] || b };
    }
    const o = Object.assign({}, b);
    if (o.grad && typeof o.grad === 'string') o.grad = o.grad.split(',').map(x => x.trim());
    if (o.color) o.color = th[o.color] || o.color;
    return o;
  }
  function makeBg(b, ctx) {
    const { W, H, U, th } = ctx;
    const root = el('div', 'L bg');
    const upd = [];
    const base = b.color || (b.grad ? b.grad[0] : '#000');
    if (b.grad) {
      const g = el('div', 'L', { background: `linear-gradient(${b.angle != null ? b.angle : 160}deg, ${b.grad.join(',')})` });
      if (b.move) { g.style.backgroundSize = '220% 220%'; upd.push(t => { g.style.backgroundPosition = `${50 + 45 * Math.sin(t * .35)}% ${50 + 45 * Math.cos(t * .27)}%`; }); }
      root.appendChild(g);
    } else root.style.background = base;
    if (b.img) {
      const im = el('div', 'L', { backgroundImage: `url("${b.img}")`, backgroundSize: 'cover', backgroundPosition: 'center' });
      root.appendChild(im);
      upd.push((t, lt, dur) => { im.style.transform = `scale(${(1.02 + .1 * clamp((lt || 0) / (dur || 8))).toFixed(4)})`; });
      root.appendChild(el('div', 'L', { background: `rgba(0,0,0,${b.dim != null ? b.dim : .45})` }));
    }
    if (b.orbs) {
      const cols = Array.isArray(b.orbs) ? b.orbs : [th.accent, th.accent2];
      const sz = Math.max(W, H) * .95;
      cols.forEach((c, i) => {
        const o = el('div', '', { position: 'absolute', width: sz + 'px', height: sz + 'px', left: 0, top: 0, borderRadius: '50%', background: `radial-gradient(circle, ${rgba(c, .55)} 0%, ${rgba(c, 0)} 62%)` });
        root.appendChild(o);
        const ax = (i * .37 + .15) % 1, ay = (i * .61 + .2) % 1;
        upd.push(t => { const x = W * (.1 + .8 * ax) + Math.sin(t * .22 + i * 2.1) * W * .18 - sz / 2; const y = H * (.1 + .8 * ay) + Math.cos(t * .19 + i * 1.3) * H * .14 - sz / 2; o.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; });
      });
    }
    if (b.grid) {
      const s = 90 * U, c = rgba(th.fg, .07);
      const g = el('div', 'L', { backgroundImage: `linear-gradient(${c} 1px,transparent 1px),linear-gradient(90deg,${c} 1px,transparent 1px)`, backgroundSize: `${s}px ${s}px` });
      root.appendChild(g); upd.push(t => { g.style.backgroundPosition = `0 ${(t * 12 * U).toFixed(1)}px`; });
    }
    if (b.vignette) root.appendChild(el('div', 'L', { background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%)' }));
    if (b.grain) {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='1'/></svg>`;
      const g = el('div', '', { position: 'absolute', left: '-220px', top: '-220px', right: '-220px', bottom: '-220px', backgroundImage: `url("data:image/svg+xml;utf8,${svg}")`, opacity: lum(base) > .5 ? .05 : .07, mixBlendMode: 'overlay' });
      root.appendChild(g);
      upd.push(t => { const f = Math.floor(t * 24); g.style.transform = `translate(${(f * 73) % 220}px,${(f * 131) % 220}px)`; });
    }
    return { el: root, base, upd: (t, lt, dur) => upd.forEach(f => f(t, lt, dur)) };
  }

  // ---------- build ----------
  function build(spec, rootEl, opt) {
    opt = opt || {};
    spec = spec || {};
    const [W, H] = parseSize(spec.size);
    const fps = +spec.fps || 30;
    const U = Math.min(W, H) / 1080;
    let thIn = spec.theme || 'midnight';
    let th = typeof thIn === 'string' ? Object.assign({}, THEMES[thIn] || THEMES.midnight) : Object.assign({}, THEMES[thIn.base] || THEMES.midnight, thIn);
    ['fg', 'muted', 'accent', 'accent2'].forEach(k => { if (spec[k]) th[k] = spec[k]; });
    const M = Object.assign({}, MOTION[spec.motion] || MOTION.snappy);
    if (spec.ease) M.ease = spec.ease; if (spec.stagger != null) M.stagger = +spec.stagger; if (spec.dur != null) M.dur = +spec.dur;
    let fontStack = FONTS[spec.font || th.font || 'sans'] || (`"${spec.font}",` + FONTS.sans);
    const col = c => c == null ? null : (th[c] || c);
    const ctx = { W, H, U, th, M, col };

    rootEl.innerHTML = '';
    const R = el('div', '', { position: 'relative', width: W + 'px', height: H + 'px', overflow: 'hidden', color: th.fg, fontFamily: fontStack });
    R.id = 'mk';
    const css = el('style');
    css.textContent = `#mk *{box-sizing:border-box}#mk .L{position:absolute;left:0;top:0;width:100%;height:100%}
#mk .c{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
#mk .o{position:relative;flex:0 0 auto;max-width:100%}#mk .i{transform-origin:50% 50%}
#mk .t{word-break:keep-all;overflow-wrap:break-word;text-wrap:balance;font-variant-numeric:tabular-nums}
#mk .w{display:inline-block;white-space:nowrap}#mk .ch{display:inline-block;white-space:pre}
#mk .hl{color:var(--hl)}#mk .mk .hl{color:inherit;background-image:linear-gradient(var(--mkc),var(--mkc));background-repeat:no-repeat;background-position:0 88%;background-size:var(--m,0%) 40%}
#mk .msk{overflow:hidden;padding:.12em .04em;margin:-.12em -.04em}` + (spec.css || '') + (spec.fontFile ? `@font-face{font-family:MKF;src:url("${spec.fontFile}")}` : '');
    if (spec.fontFile) { fontStack = 'MKF,' + fontStack; R.style.fontFamily = fontStack; }
    R.appendChild(css);
    rootEl.appendChild(R);

    const SUBS = Array.isArray(spec.subs) ? spec.subs.map(c => ({ a: +c.a, b: +c.b, text: String(c.text) })) : [];
    const gbSpec = normBg(spec.bg != null ? spec.bg : th.bg, th) || { color: '#000' };
    const gbg = makeBg(gbSpec, ctx);
    R.appendChild(gbg.el);

    const scenesIn = (spec.scenes || []).map(s => Array.isArray(s) ? { items: s } : (typeof s === 'string' ? { items: [s] } : s))
      .map(s => s.stage ? Object.assign({}, s, { items: [{ stage: s.stage }].concat(s.items || []) }) : s);
    const parseTr = (v, k) => {
      if (v == null) v = k === 0 ? 'none' : (spec.tr != null ? spec.tr : 'fade');
      if (typeof v === 'object') return { type: v.type || 'fade', d: v.d != null ? +v.d : M.tr };
      const [type, d] = String(v).split(':'); return { type: type || 'fade', d: type === 'cut' || type === 'none' ? 0 : (d ? +d : M.tr) };
    };
    const trs = scenesIn.map((s, k) => parseTr(s.tr, k));
    const scenes = [];
    const allNodes = [];

    scenesIn.forEach((sc, k) => {
      const nextTr = trs[k + 1];
      const isLast = k === scenesIn.length - 1;
      const defOut = sc.out != null ? sc.out : spec.out != null ? spec.out :
        (isLast ? (spec.end === 'hold' ? 'none' : 'fade') : (nextTr.type === 'cut' || nextTr.type === 'none') ? 'fade' : 'none');
      const layer = el('div', 'L scene');
      let sbg = null;
      if (sc.bg != null) { sbg = makeBg(normBg(sc.bg, th), ctx); layer.appendChild(sbg.el); }
      const pad = (sc.pad != null ? sc.pad : spec.pad != null ? spec.pad : 8) / 100;
      const align = sc.align || spec.align || 'center';
      const content = el('div', 'c', {
        padding: `${H * pad}px ${W * pad}px`, gap: (sc.gap != null ? sc.gap : 26) * U + 'px',
        alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
        textAlign: align, flexDirection: sc.layout === 'row' ? 'row' : 'column',
        justifyContent: { top: 'flex-start', bottom: 'flex-end' }[sc.y] || 'center',
      });
      layer.appendChild(content);
      R.appendChild(layer);
      const S = { k, el: layer, content, bg: sbg, tr: trs[k], nextTr, nodes: [], sc, bgBase: sbg ? sbg.base : gbg.base, align };
      const sceneDef = { in: sc.in || spec.in, out: defOut, style: sc.style };
      (sc.items || []).forEach(it => mkItem(it, content, layer, S, sceneDef, ctx));
      scenes.push(S);
    });

    // ----- item factory -----
    function normItem(it) {
      if (it == null) return null;
      if (typeof it === 'string' || typeof it === 'number') return { type: 'text', text: String(it) };
      const o = Object.assign({}, it);
      if (!o.type) {
        for (const s in STYLES) if (o[s] != null && o.text == null) { o.text = String(o[s]); o.style = o.style || s; break; }
        for (const t of TYPES) if (o[t] != null) { o.type = t; break; }
        if (!o.type) o.type = 'text';
        if (o.type === 'text' && o.text == null) o.text = '';
      }
      return o;
    }

    function mkItem(raw, parent, layer, S, def, ctx, inherited) {
      const it = normItem(raw); if (!it) return;
      const st0 = Object.assign({}, inherited || {});
      const node = { it, S, kind: it.type, slot: true, extra: 0, units: null, upd: null, check: true, text: '' };
      const outer = el('div', 'o'), inner = el('div', 'i');
      outer.appendChild(inner); node.outer = outer; node.inner = inner;
      if (it.at != null) {
        const a = Array.isArray(it.at) ? it.at : String(it.at).split(/[ ,]+/);
        const px = v => typeof v === 'number' ? v + '%' : (/%|px$/.test(v) ? v : v + '%');
        Object.assign(outer.style, { position: 'absolute', left: px(a[0]), top: px(a[1] != null ? a[1] : 50), transform: 'translate(-50%,-50%)' });
        layer.appendChild(outer);
      } else parent.appendChild(outer);
      if (it.w != null) outer.style.maxWidth = (W * it.w / 100) + 'px';
      if (it.z != null) outer.style.zIndex = it.z;
      if (it.layer) node.check = false;

      const styleName = it.style || st0.style || def.style || ({ num: 'big', list: 'body', text: 'h2' }[it.type]) || 'h2';
      const ST = Object.assign({}, STYLES[styleName] || STYLES.h2);
      const fs = (typeof it.size === 'string' && it.size.endsWith('px')) ? parseFloat(it.size) : ST.size * U * (it.size != null ? +it.size : 1);
      const color = col(it.color) || col(ST.color) || th.fg;
      node.color = color;
      const textCss = () => ({
        fontSize: fs + 'px', fontWeight: it.weight || ST.weight, lineHeight: it.lh || ST.lh,
        letterSpacing: (it.ls != null ? it.ls : ST.ls || 0) + 'em', color,
        fontFamily: it.font ? (FONTS[it.font] || `"${it.font}",` + fontStack) : (ST.font ? FONTS[ST.font] : ''),
        textTransform: ST.upper ? 'uppercase' : '', fontStyle: it.italic ? 'italic' : '',
      });
      inner.style.setProperty('--hl', col(it.hl) || th.accent);
      inner.style.setProperty('--mkc', rgba(col(it.hl) || th.accent, .45));

      const isText = it.type === 'text' || it.type === 'num';
      const inSpec = String(it.in || (it.type === 'rule' ? 'grow' : it.type === 'shape' ? 'pop' : (['bars', 'chart', 'ring', 'progress'].includes(it.type) ? 'fade' : def.in || 'rise')));
      let [inK, inSub] = inSpec.split(':');
      const split = isText && ['chars', 'words', 'type'].includes(inK) ? inK : null;
      node.inK = split ? 'none' : enterKey(inK);
      node.split = split; node.unitK = split ? enterKey(inSub || (split === 'type' ? 'none' : 'rise')) : null;
      node.outK = exitKey(String(it.out || def.out || 'none'));
      if (it.out === 'none' || (!it.out && (def.out === 'none'))) node.outK = 'none';
      node.inDur = it.dur != null ? +it.dur : (node.inK === 'pop' ? M.dur * .85 : M.dur);
      node.outDur = it.outDur != null ? +it.outDur : M.out;
      node.ease = easeOf(it.ease, M.ease); node.outEase = easeOf(it.outEase, M.outEase);
      node.dist = (it.dist != null ? it.dist : M.dist) * U;
      node.loop = it.loop || null; node.mark = !!it.mark;
      if (node.inK === 'mask' || node.outK === 'mask') outer.classList.add('msk');

      const fmt = (v, dec, comma) => comma ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);

      switch (it.type) {
        case 'text': case 'num': {
          Object.assign(inner.style, textCss()); inner.classList.add('t');
          let txt = it.text != null ? String(it.text) : String(it.num != null ? it.num : '');
          if (it.type === 'num' && typeof it.num === 'object') { const o = it.num; txt = `${o.pre || ''}${o.to}${o.suf || ''}`; }
          txt = txt.replace(/\\n/g, '\n');
          node.text = plainText(txt);
          if (ST.strip || it.strip) {
            const sbg = col(it.bg) || '#fbf6ec';
            Object.assign(inner.style, { display: 'inline-block', background: sbg, color: col(it.color) || '#3a2a22', padding: '.3em .95em .35em', borderRadius: '2px', boxShadow: `0 ${5 * U}px 0 rgba(90,60,30,.16),0 ${12 * U}px ${22 * U}px rgba(40,20,5,.30)`, rotate: (it.tilt != null ? +it.tilt : 0) + 'deg' });
            node.color = inner.style.color; node.pillBg = sbg;
          }
          if (ST.pill || it.pill) {
            const pbg = col(it.bg) || th.accent;
            Object.assign(inner.style, { display: 'inline-block', background: pbg, color: col(it.color) || (lum(pbg) > .45 ? '#111' : '#fff'), padding: '.45em 1em', borderRadius: '999px' });
            node.color = inner.style.color; node.pillBg = pbg;
          }
          const m = (it.count !== false) && (it.type === 'num' || styleName === 'big' || it.count) && !split ? plainText(txt).match(NUM_RE) : null;
          if (m) {
            const pre = m[1], ns = m[2], suf = m[3];
            const to = parseFloat(ns.replace(/,/g, '')), dec = (ns.split('.')[1] || '').length, comma = ns.includes(',') || (it.comma && Math.abs(to) >= 1000);
            const from = it.from != null ? +it.from : 0;
            const cd = it.cd != null ? +it.cd : clamp(1.1 + ns.length * .08, 1.2, 2.2);
            inner.innerHTML = (it._prefix || '') + `${esc(pre)}<span class="cnt">${fmt(to, dec, comma)}</span>${esc(suf)}`;
            const span = inner.querySelector('.cnt');
            node.extra = Math.max(0, cd - node.inDur);
            node.afterAttach = () => { inner.style.minWidth = inner.getBoundingClientRect().width / 1 + 'px'; };
            node.upd = lt => { const r = clamp((lt - node.start) / cd); span.textContent = fmt(from + (to - from) * EASE.expo(r), dec, comma); };
          } else if (split) {
            inner.innerHTML = (it._prefix || '') + splitHTML(txt, split === 'words' ? 'words' : 'chars');
            node.units = Array.from(inner.querySelectorAll('.u'));
            node.cs = it.cs != null ? +it.cs : ({ chars: .035, words: .08, type: .055 })[split];
            node.unitDur = split === 'type' ? 0 : (it.dur != null ? +it.dur : M.dur * .8);
            node.extra = (node.units.length - 1) * node.cs + node.unitDur - node.inDur;
          } else inner.innerHTML = (it._prefix || '') + textHTML(txt);
          if (node.mark) { inner.classList.add('mk'); node.extra += .6; }
          break;
        }
        case 'list': {
          node.slot = false; node.check = false;
          outer.removeChild(inner);
          Object.assign(outer.style, { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', gap: (it.gap != null ? it.gap : 22) * U + 'px' });
          const bcol = col(it.bullet === false ? 'fg' : (it.bcolor || 'accent'));
          (it.list || []).forEach((x, i) => {
            const b = it.ordered ? String(i + 1).padStart(2, '0') : (it.bullet || '•');
            const child = normItem(x);
            child._prefix = `<span style="color:${bcol};margin-right:.55em;font-weight:800">${esc(b)}</span>`;
            if (it.in && !child.in) child.in = it.in; if (it.size && !child.size) child.size = it.size; if (it.out && !child.out) child.out = it.out;
            mkItem(child, outer, layer, S, def, ctx, { style: it.style || 'body' });
          });
          node.isContainer = true;
          break;
        }
        case 'row': case 'col': case 'card': {
          const isRow = it.type === 'row';
          node.isContainer = true; node.check = false;
          Object.assign(inner.style, { display: 'flex', flexDirection: isRow ? 'row' : 'column', alignItems: it.valign || (isRow ? 'center' : (it.align === 'left' ? 'flex-start' : 'center')), justifyContent: 'center', gap: (it.gap != null ? it.gap : (isRow ? 64 : 22)) * U + 'px', textAlign: it.align || 'center' });
          if (it.type === 'card') {
            const light = lum(S.bgBase) > .5;
            Object.assign(inner.style, { background: col(it.bg) || (light ? 'rgba(255,255,255,.75)' : rgba(th.fg, .07)), border: `1px solid ${light ? 'rgba(0,0,0,.08)' : rgba(th.fg, .14)}`, borderRadius: 36 * U + 'px', padding: `${56 * U}px ${64 * U}px`, boxShadow: light ? '0 20px 60px rgba(0,0,0,.08)' : '0 30px 80px rgba(0,0,0,.25)' });
            if (!it.in) node.inK = 'rise';
          } else if (!it.in) { node.slot = false; node.inK = 'none'; }
          const kids = it[it.type] || it.items || [];
          // schedule container before its children
          S.nodes.push(node); allNodes.push(node); node._pushed = true;
          kids.forEach(x => {
            const c = normItem(x); if (it.out && !c.out) c.out = it.out;
            mkItem(c, inner, layer, S, def, ctx, inherited);
          });
          break;
        }
        case 'img': {
          const im = el('img', '', { display: 'block', width: (it.w != null ? W * it.w / 100 : W * .6) + 'px', height: it.h != null ? (H * it.h / 100) + 'px' : 'auto', objectFit: it.fit || 'cover', borderRadius: (it.r != null ? it.r : 24) * U + 'px', boxShadow: it.shadow === false ? '' : '0 24px 70px rgba(0,0,0,.28)' });
          im.src = it.img; inner.appendChild(im); outer.style.maxWidth = '';
          node.imgEl = im; node.check = false;
          if (it.kb) node.upd = (lt) => { const r = clamp(lt / S.dur); const s = it.kb === 'out' ? 1.12 - .12 * r : 1 + .12 * r; im.style.transform = `scale(${s.toFixed(4)})`; };
          if (it.kb) inner.style.overflow = 'hidden', inner.style.borderRadius = im.style.borderRadius;
          break;
        }
        case 'shape': {
          const sh = it.shape === true ? 'circle' : it.shape;
          const sz = (it.size != null ? +it.size : 220) * U;
          const c = col(it.color) || th.accent;
          const w = it.w != null ? W * it.w / 100 : sz, h = it.h != null ? H * it.h / 100 : (sh === 'pill' ? sz * .4 : sz);
          Object.assign(inner.style, { width: w + 'px', height: h + 'px', borderRadius: sh === 'rect' ? (it.r != null ? it.r : 24) * U + 'px' : '999px' });
          if (sh === 'ring') inner.style.border = `${(it.stroke || 10) * U}px solid ${c}`; else inner.style.background = c;
          if (it.op != null) inner.style.opacity = it.op;
          node.check = false; outer.style.maxWidth = '';
          break;
        }
        case 'rule': {
          Object.assign(inner.style, { width: W * (it.rule === true ? 18 : +it.rule) / 100 + 'px', height: (it.h != null ? it.h : 6) * U + 'px', borderRadius: 99 + 'px', background: col(it.color) || th.accent, transformOrigin: S.align === 'left' ? '0 50%' : '50% 50%' });
          node.check = false;
          break;
        }
        case 'html': {
          inner.innerHTML = String(it.html); node.check = false; outer.style.maxWidth = '';
          break;
        }
        case 'stage': {
          // full-frame paper diorama (engine/paper.js), redrawn every frame from scene-local time
          const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
          svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
          Object.assign(svg.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' });
          layer.insertBefore(svg, S.content);
          outer.remove(); node.slot = false; node.inK = 'none'; node.outK = 'none'; node.check = false; node.isStage = true;
          const stg = it.stage || {}, sid = 's' + S.k + '_' + Math.random().toString(36).slice(2, 6);
          if (S.sc.dur == null && S.sc.cue == null && S.sc.at == null && G.MKP) S.stageMin = G.MKP.maxTime(stg) + 1.2;
          node.upd = lt => { if (!G.MKP) return; svg.innerHTML = G.MKP.draw(stg, Math.max(0, lt), { W, H, U, dur: S.dur, id: sid }); };
          break;
        }
        case 'gap': {
          outer.style.height = H * (+it.gap) / 100 + 'px'; node.slot = false; node.inK = 'none'; node.outK = 'none'; node.check = false;
          break;
        }
        case 'bars': {
          const data = it.bars.map(Number), n = data.length, max = Math.max(...data) || 1, horiz = !!it.horiz;
          const bw = W * (it.w != null ? it.w : 80) / 100, bh = it.h != null ? H * it.h / 100 : Math.min(W, H) * (horiz ? .07 * n + .05 : .46);
          const hi = it.hi != null ? +it.hi : null, unit = it.unit || '';
          const dec = Math.max(...data.map(v => (String(v).split('.')[1] || '').length));
          const vsz = 38 * U, lsz = 30 * U;
          Object.assign(inner.style, { width: bw + 'px', height: bh + 'px', display: 'flex', flexDirection: horiz ? 'column' : 'row', alignItems: horiz ? 'stretch' : 'flex-end', justifyContent: horiz ? 'center' : 'space-between', gap: (horiz ? 22 : 28) * U + 'px' });
          outer.style.maxWidth = '';
          const parts = [];
          data.forEach((v, j) => {
            const c = hi == null ? (col(it.color) || th.accent) : (j === hi ? (col(it.color) || th.accent) : rgba(th.fg, .22));
            const lab = (it.labels || [])[j];
            if (!horiz) {
              const cell = el('div', '', { flex: '1 1 0', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' });
              const val = el('div', '', { fontSize: vsz + 'px', fontWeight: 700, marginBottom: 12 * U + 'px', fontVariantNumeric: 'tabular-nums', color: j === hi || hi == null ? th.fg : th.muted });
              const plot = bh - vsz * 1.3 - 12 * U - (it.labels ? lsz * 1.4 + 14 * U : 0);
              const bar = el('div', '', { width: '100%', maxWidth: 150 * U + 'px', height: Math.max(2, plot * v / max) + 'px', background: c, borderRadius: `${14 * U}px ${14 * U}px ${4 * U}px ${4 * U}px`, transformOrigin: '50% 100%' });
              cell.appendChild(val); cell.appendChild(bar);
              let lb = null; if (it.labels) { lb = el('div', '', { fontSize: lsz + 'px', color: th.muted, marginTop: 14 * U + 'px', fontWeight: 600, whiteSpace: 'nowrap' }); lb.textContent = lab != null ? lab : ''; cell.appendChild(lb); }
              inner.appendChild(cell); parts.push({ v, val, bar, lb });
            } else {
              const row = el('div', '', { display: 'flex', alignItems: 'center', gap: 20 * U + 'px' });
              let lb = null; if (it.labels) { lb = el('div', '', { width: '22%', fontSize: lsz * 1.1 + 'px', color: th.muted, fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }); lb.textContent = lab != null ? lab : ''; row.appendChild(lb); }
              const track = el('div', '', { flex: '1 1 auto', display: 'flex', alignItems: 'center', gap: 16 * U + 'px' });
              const bar = el('div', '', { width: (v / max * 78) + '%', height: 44 * U + 'px', background: c, borderRadius: 10 * U + 'px', transformOrigin: '0 50%' });
              const val = el('div', '', { fontSize: vsz + 'px', fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' });
              track.appendChild(bar); track.appendChild(val); row.appendChild(track);
              inner.appendChild(row); parts.push({ v, val, bar, lb });
            }
          });
          const bd = .9, bs = it.cs != null ? +it.cs : .09;
          node.extra = (n - 1) * bs + bd - node.inDur + .1;
          node.upd = lt => parts.forEach((p, j) => {
            const r = clamp((lt - node.start - .1 - j * bs) / bd), e = EASE.emph(r);
            p.bar.style.transform = horiz ? `scaleX(${e.toFixed(4)})` : `scaleY(${e.toFixed(4)})`;
            p.val.textContent = fmt(p.v * e, dec, p.v >= 1000) + unit; p.val.style.opacity = clamp(r * 2.5).toFixed(3);
            if (p.lb) p.lb.style.opacity = clamp(r * 3).toFixed(3);
          });
          node.text = data.join(' ');
          break;
        }
        case 'chart': {
          const data = it.chart.map(Number), n = data.length;
          const bw = W * (it.w != null ? it.w : 80) / 100, bh = it.h != null ? H * it.h / 100 : Math.min(W, H) * .5;
          const pad = 40 * U, lab = it.labels ? 50 * U : 0, top = 70 * U;
          let lo = it.min != null ? +it.min : Math.min(...data), hi = it.max != null ? +it.max : Math.max(...data);
          if (it.min == null) lo = lo - (hi - lo) * .15; if (hi === lo) hi = lo + 1;
          const pts = data.map((v, j) => [pad + j * (bw - 2 * pad) / Math.max(1, n - 1), top + (1 - (v - lo) / (hi - lo)) * (bh - top - pad - lab)]);
          let d = `M${pts[0][0]},${pts[0][1]}`;
          for (let j = 1; j < n; j++) { const p0 = pts[j - 2] || pts[j - 1], p1 = pts[j - 1], p2 = pts[j], p3 = pts[j + 1] || p2; const sm = it.smooth === false ? 0 : 1 / 6; d += ` C${p1[0] + (p2[0] - p0[0]) * sm},${p1[1] + (p2[1] - p0[1]) * sm} ${p2[0] - (p3[0] - p1[0]) * sm},${p2[1] - (p3[1] - p1[1]) * sm} ${p2[0]},${p2[1]}`; }
          const baseY = bh - pad - lab, c = col(it.color) || th.accent, gid = 'g' + Math.random().toString(36).slice(2, 7);
          const area = `${d} L${pts[n - 1][0]},${baseY} L${pts[0][0]},${baseY} Z`;
          const unit = it.unit || '';
          const NS = 'http://www.w3.org/2000/svg';
          inner.innerHTML = `<svg xmlns="${NS}" width="${bw}" height="${bh}" viewBox="0 0 ${bw} ${bh}" style="display:block;overflow:visible">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".38"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient><clipPath id="${gid}c"><rect x="0" y="0" width="0" height="${bh}"/></clipPath></defs>
<line x1="${pad}" y1="${baseY}" x2="${bw - pad}" y2="${baseY}" stroke="${rgba(th.fg, .18)}" stroke-width="${2 * U}"/>
<path d="${area}" fill="url(#${gid})" clip-path="url(#${gid}c)"/>
<path class="ln" d="${d}" fill="none" stroke="${c}" stroke-width="${8 * U}" stroke-linecap="round" stroke-linejoin="round"/>
${pts.map(p => `<circle class="dt" cx="${p[0]}" cy="${p[1]}" r="${10 * U}" fill="${S.bgBase}" stroke="${c}" stroke-width="${5 * U}" style="transform-origin:${p[0]}px ${p[1]}px;transform:scale(0)"/>`).join('')}
${it.labels ? it.labels.map((l, j) => `<text class="lb" x="${pts[j][0]}" y="${bh - pad + 8 * U}" text-anchor="middle" font-size="${30 * U}" fill="${th.muted}" font-weight="600" opacity="0">${esc(l)}</text>`).join('') : ''}
<text class="vl" x="${pts[n - 1][0]}" y="${pts[n - 1][1] - 30 * U}" text-anchor="middle" font-size="${44 * U}" font-weight="800" fill="${th.fg}" opacity="0">${esc(fmt(data[n - 1], (String(data[n - 1]).split('.')[1] || '').length, data[n - 1] >= 1000) + unit)}</text></svg>`;
          outer.style.maxWidth = '';
          const D = it.cd != null ? +it.cd : 1.6;
          node.afterAttach = () => {
            const ln = inner.querySelector('.ln'), L = ln.getTotalLength();
            ln.style.strokeDasharray = L; node._L = L; node._ln = ln;
            node._clip = inner.querySelector('clipPath rect'); node._dots = inner.querySelectorAll('.dt'); node._lbs = inner.querySelectorAll('.lb'); node._vl = inner.querySelector('.vl');
          };
          node.extra = D + .4 - node.inDur;
          node.upd = lt => {
            const r = clamp((lt - node.start) / D), p = EASE.smooth(r);
            node._ln.style.strokeDashoffset = node._L * (1 - p);
            node._clip.setAttribute('width', (pad + p * (bw - 2 * pad)) + '');
            node._dots.forEach((dt, j) => { const f = n > 1 ? j / (n - 1) : 1; const rr = clamp((p - f) * 6 + (p >= 1 ? 1 : 0)); dt.style.transform = `scale(${EASE.back(clamp(rr)).toFixed(3)})`; });
            node._lbs.forEach((l, j) => l.setAttribute('opacity', clamp(r * 3 - j * .15).toFixed(3)));
            node._vl.setAttribute('opacity', clamp((lt - node.start - D) / .4).toFixed(3));
          };
          node.text = data.join(' ');
          break;
        }
        case 'ring': {
          const v = clamp(+it.ring / 100, 0, 1), sz = (it.size != null ? +it.size : 380) * U, sw = (it.stroke || 26) * U, rr = (sz - sw) / 2, C = 2 * Math.PI * rr, c = col(it.color) || th.accent;
          inner.innerHTML = `<div style="position:relative;width:${sz}px;height:${sz}px"><svg width="${sz}" height="${sz}" style="transform:rotate(-90deg);display:block"><circle cx="${sz / 2}" cy="${sz / 2}" r="${rr}" fill="none" stroke="${rgba(th.fg, .12)}" stroke-width="${sw}"/><circle class="rg" cx="${sz / 2}" cy="${sz / 2}" r="${rr}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><div class="rv" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:${sz * .26}px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.03em"></div></div>`;
          const rg = inner.querySelector('.rg'), rv = inner.querySelector('.rv'), D = it.cd != null ? +it.cd : 1.5, dec = (String(it.ring).split('.')[1] || '').length;
          node.extra = D - node.inDur + .1;
          node.upd = lt => { const p = EASE.std(clamp((lt - node.start - .1) / D)); rg.setAttribute('stroke-dashoffset', (C * (1 - v * p)).toFixed(2)); rv.textContent = (v * 100 * p).toFixed(dec) + (it.unit != null ? it.unit : '%'); };
          outer.style.maxWidth = ''; node.text = String(it.ring);
          break;
        }
        case 'progress': {
          const v = clamp(+it.progress / 100), bw = W * (it.w != null ? it.w : 70) / 100, h = (it.h || 28) * U, c = col(it.color) || th.accent;
          Object.assign(inner.style, { display: 'flex', alignItems: 'center', gap: 28 * U + 'px' });
          inner.innerHTML = `<div style="position:relative;width:${bw}px;height:${h}px;border-radius:999px;background:${rgba(th.fg, .12)};overflow:hidden"><div class="pf" style="position:absolute;left:0;top:0;bottom:0;width:${v * 100}%;background:${c};border-radius:999px;transform-origin:0 50%;transform:scaleX(0)"></div></div><div class="pv" style="font-size:${48 * U}px;font-weight:800;min-width:3.2em;text-align:left;font-variant-numeric:tabular-nums"></div>`;
          const pf = inner.querySelector('.pf'), pv = inner.querySelector('.pv'), D = it.cd != null ? +it.cd : 1.4;
          node.extra = D - node.inDur + .1;
          node.upd = lt => { const p = EASE.std(clamp((lt - node.start - .1) / D)); pf.style.transform = `scaleX(${p.toFixed(4)})`; pv.textContent = Math.round(v * 100 * p) + (it.unit != null ? it.unit : '%'); };
          outer.style.maxWidth = ''; node.text = String(it.progress);
          break;
        }
      }
      if (!node._pushed && !(it.type === 'list')) { S.nodes.push(node); allNodes.push(node); }
      if (it.type === 'list') { node.slot = false; }
    }

    // ----- subtitle track (spec.subs, filled from an .srt by the CLI) -----
    let subEl = null, subIn = null, subCur = -1;
    if (SUBS.length) {
      const sst = Object.assign({}, STYLES[spec.subStyle || 'strip'] || STYLES.strip);
      subEl = el('div', '', { position: 'absolute', left: 0, right: 0, bottom: (spec.subY != null ? +spec.subY : 5) * H / 100 + 'px', display: 'flex', justifyContent: 'center', zIndex: 50, pointerEvents: 'none' });
      subIn = el('div', 't', { fontSize: sst.size * U * (spec.subSize || 1) + 'px', fontWeight: sst.weight, lineHeight: sst.lh, fontFamily: FONTS[sst.font] || fontStack, textAlign: 'center', maxWidth: W * .86 + 'px' });
      if (sst.strip) Object.assign(subIn.style, { display: 'inline-block', background: '#fbf6ec', color: '#3a2a22', padding: '.3em .95em .35em', borderRadius: '2px', boxShadow: `0 ${5 * U}px 0 rgba(90,60,30,.16),0 ${12 * U}px ${22 * U}px rgba(40,20,5,.30)` });
      else Object.assign(subIn.style, { color: th.fg, textShadow: '0 2px 12px rgba(0,0,0,.5)' });
      subEl.appendChild(subIn); R.appendChild(subEl);
    }
    function seekSubs(t) {
      if (!subEl) return;
      const hold = spec.subHold === false ? 0 : 1.2;
      const i = SUBS.findIndex((c, j) => { const nx = SUBS[j + 1]; const end = nx && nx.a - c.b < hold ? nx.a : c.b + (hold ? .35 : 0); return t >= c.a && t < end; });
      const scn = scenes.find(S => t >= S.start && t < S.start + S.dur);
      if (i < 0 || (scn && scn.sc.subs === false)) { subEl.style.display = 'none'; return; }
      subEl.style.display = 'flex';
      const c = SUBS[i];
      if (i !== subCur) { subIn.innerHTML = textHTML(c.text); subCur = i; }
      const k = clamp((t - c.a) / .25), s = .6 + .4 * EASE.back(k), nx = SUBS[i + 1], end = nx && nx.a - c.b < hold ? nx.a : c.b + (hold ? .35 : 0), o = 1 - clamp((t - (end - .2)) / .2);
      subIn.style.transform = `rotate(${[-1.2, .8, -.6, 1][i % 4]}deg) scale(${s.toFixed(3)})`; subIn.style.opacity = o.toFixed(3);
    }

    // ----- attach-time measurement + scheduling -----
    allNodes.forEach(n => n.afterAttach && n.afterAttach());
    scenes.forEach(S => {
      const sc = S.sc;
      const stg = sc.stagger != null ? +sc.stagger : M.stagger;
      const spatial = ['slide', 'push', 'up', 'down', 'wipe', 'circle'].includes(S.tr.type);
      const base = (S.tr.type === 'none' || S.tr.type === 'cut' ? .2 : S.tr.d * (spatial ? .1 : .4)) + (sc.delay || 0);
      let idx = 0;
      S.nodes.forEach(n => {
        if (n.it.t != null) n.start = +n.it.t;
        else if (n.slot) n.start = base + idx * stg;
        else n.start = base + idx * stg;
        n.start += (n.it.delay || 0);
        if (n.slot) idx++;
        n.enterEnd = n.start + n.inDur + n.extra;
        if (!n.slot && n.inK === 'none' && !n.units) n.enterEnd = n.start;
      });
      const lastIn = S.nodes.reduce((m, n) => Math.max(m, n.enterEnd), 0);
      const chars = S.nodes.reduce((m, n) => m + (n.text ? n.text.replace(/\s/g, '').length : 0), 0);
      const hasData = S.nodes.some(n => ['bars', 'chart', 'ring', 'progress'].includes(n.kind));
      S.hold = clamp(.9 + chars * .045 + (hasData ? .8 : 0), 1.3, 6);
      const outs = S.nodes.filter(n => n.outK !== 'none');
      const outLen = outs.length ? M.out + (outs.length - 1) * .04 + .05 : 0;
      S.dur = sc.dur != null ? +sc.dur : +(lastIn + S.hold + outLen + (S.nextTr ? S.nextTr.d * .3 : 0)).toFixed(2);
      if (S.stageMin && sc.dur == null) S.dur = Math.max(S.dur, +S.stageMin.toFixed(2));
      S.lastIn = lastIn; S.chars = chars; S.outs = outs;
      finalize(S);
    });
    function finalize(S) {
      S.outs.forEach((n, i) => { n.outStart = S.dur - .05 - n.outDur - (S.outs.length - 1 - i) * .04; });
      S.firstOut = S.outs.length ? Math.min(...S.outs.map(n => n.outStart)) : S.dur;
    }
    // absolute scene starts: `at: 12.4` or `cue: 5` (start of subtitle cue 5) pin a scene to the soundtrack
    const absOf = sc => sc.at != null ? +sc.at : (sc.cue != null && SUBS[+sc.cue - 1] ? SUBS[+sc.cue - 1].a : null);
    let acc = 0;
    scenes.forEach((S, k) => {
      if (k > 0) acc -= S.tr.d;
      const a = k > 0 ? absOf(S.sc) : null;
      if (a != null) { const prev = scenes[k - 1]; prev.dur = Math.max(.3, +(a - prev.start + S.tr.d).toFixed(3)); finalize(prev); acc = a; }
      S.start = acc; acc += S.dur;
    });
    if (spec.duration != null && scenes.length) { const last = scenes[scenes.length - 1]; last.dur = Math.max(.3, +spec.duration - last.start); finalize(last); acc = +spec.duration; }
    const duration = +(spec.duration || acc).toFixed(3);

    // ----- per-frame -----
    function applyTr(elm, type, p, isIn) {
      const s = elm.style; let tf = '', o = '', cl = '', fl = '';
      const e = p;
      switch (type) {
        case 'fade': o = isIn ? e : 1 - e; break;
        case 'slide': case 'push': tf = `translateX(${(isIn ? (1 - e) : -e) * W}px)`; break;
        case 'up': tf = `translateY(${(isIn ? (1 - e) : -e) * H}px)`; break;
        case 'down': tf = `translateY(${(isIn ? -(1 - e) : e) * H}px)`; break;
        case 'zoom': tf = `scale(${isIn ? .9 + .1 * e : 1 + .15 * e})`; o = isIn ? e : 1 - e; break;
        case 'blur': fl = `blur(${((isIn ? 1 - e : e) * 30 * U).toFixed(2)}px)`; o = isIn ? e : 1 - e; break;
        case 'wipe': cl = isIn ? `inset(0 ${(1 - e) * 100}% 0 0)` : `inset(0 0 0 ${e * 100}%)`; break;
        case 'circle': if (isIn) cl = `circle(${(e * 75).toFixed(2)}% at 50% 50%)`; else o = 1 - clamp(e * 1.5); break;
        default: o = isIn ? e : 1 - e;
      }
      if (tf) s.transform = (s.transform ? s.transform + ' ' : '') + tf;
      if (o !== '') s.opacity = String((s.opacity === '' ? 1 : +s.opacity) * o);
      if (cl) s.clipPath = cl; if (fl) s.filter = fl;
    }

    function applyNode(n, lt) {
      const st = ident();
      if (n.inK !== 'none') {
        const r = clamp((lt - n.start) / n.inDur);
        if (r < 1) merge(st, ENTER[n.inK](n.ease(r), r, n.dist, U));
      }
      if (n.units) {
        const k = n.split;
        n.units.forEach((u, i) => {
          const s0 = n.start + i * n.cs;
          if (k === 'type') { const vis = lt >= s0; u.style.visibility = vis ? '' : 'hidden'; u.style.boxShadow = ''; return; }
          const r = clamp((lt - s0) / n.unitDur), us = ident();
          if (r < 1) merge(us, ENTER[n.unitK](n.ease(r), r, n.dist * .55, U));
          pose(u, us);
        });
        if (k === 'type') { // caret on the last visible char
          const typed = n.units.filter((u, i) => lt >= n.start + i * n.cs);
          const done = n.start + n.units.length * n.cs;
          const blink = lt < done ? 1 : (Math.floor((lt - done) * 2) % 2 === 0 && lt < done + 1.6 ? 1 : 0);
          const last = typed[typed.length - 1];
          if (last && blink) last.style.boxShadow = `${(0.08).toFixed(2)}em 0 0 0 ${n.color}`;
        }
      }
      if (n.outK !== 'none' && n.outStart != null && lt > n.outStart) {
        const r = clamp((lt - n.outStart) / n.outDur);
        merge(st, EXIT[n.outK](n.outEase(r), n.dist, U));
      }
      if (n.loop && lt > n.enterEnd) {
        const ph = lt - n.enterEnd;
        if (n.loop === 'float') st.ty += -Math.sin(ph * 2 * Math.PI / 3.2) * 12 * U;
        else if (n.loop === 'pulse') st.s *= 1 + .035 * Math.sin(ph * 2 * Math.PI / 1.6);
        else if (n.loop === 'spin') st.rot = ph * 40;
        else if (n.loop === 'sway') st.rot = Math.sin(ph * 2 * Math.PI / 4) * 3;
      }
      if (n.mark) n.inner.style.setProperty('--m', (EASE.smooth(clamp((lt - (n.enterEnd - .6)) / .6)) * 100).toFixed(1) + '%');
      if (n.upd) n.upd(lt);
      pose(n.inner, st);
    }

    function seek(t) {
      t = Math.max(0, Math.min(t, duration - 1e-4));
      gbg.upd(t, t, duration);
      scenes.forEach((S, k) => {
        const lt = t - S.start, s = S.el.style;
        const next = scenes[k + 1];
        const vis = lt >= 0 && (lt < S.dur || k === scenes.length - 1);
        if (!vis) { if (s.display !== 'none') s.display = 'none'; return; }
        s.display = ''; s.transform = ''; s.opacity = ''; s.clipPath = ''; s.filter = '';
        if (S.tr.d > 0 && lt < S.tr.d && S.tr.type !== 'none' && S.tr.type !== 'cut') applyTr(S.el, S.tr.type, EASE.smooth(lt / S.tr.d), true);
        if (next && next.tr.d > 0 && t >= next.start) applyTr(S.el, next.tr.type, EASE.smooth(clamp((t - next.start) / next.tr.d)), false);
        if (S.bg) S.bg.upd(t, lt, S.dur);
        S.nodes.forEach(n => applyNode(n, lt));
      });
      seekSubs(t);
    }

    // ----- automatic layout / timing checks (run instead of eyeballing frames) -----
    function label(n) { const s = (n.text || n.kind).replace(/\s+/g, ' ').trim(); return `S${n.S.k + 1} "${s.length > 14 ? s.slice(0, 14) + '…' : s}"`; }
    function check() {
      const errors = [], warns = [];
      const rb = R.getBoundingClientRect(), sx = rb.width / W;
      scenes.forEach(S => {
        const ts = S.start + Math.max(0, Math.min(S.lastIn + .05, S.firstOut - .02, S.dur - .02));
        seek(ts);
        const boxes = [];
        S.nodes.forEach(n => {
          if (n.imgEl && !(n.imgEl.complete && n.imgEl.naturalWidth)) errors.push(`${label(n)} image failed to load`);
          if (!n.check || n.isContainer) return;
          const r = n.inner.getBoundingClientRect();
          const b = { l: (r.left - rb.left) / sx, t: (r.top - rb.top) / sx, r: (r.right - rb.left) / sx, b: (r.bottom - rb.top) / sx, n };
          if (b.r - b.l < 1) return;
          const over = Math.max(-b.l, b.r - W, -b.t, b.b - H);
          if (over > 1) errors.push(`${label(n)} off-canvas by ${Math.round(over)}px`);
          else {
            const mx = W * .04, my = H * .04, edge = Math.max(mx - b.l, b.r - (W - mx), my - b.t, b.b - (H - my));
            if (edge > 1) warns.push(`${label(n)} inside 4% edge margin`);
          }
          if ((n.kind === 'text' || n.kind === 'num') && parseFloat(n.inner.style.fontSize) < 28 * U) warns.push(`${label(n)} text below 28px may be unreadable on phones`);
          if (n.inner.scrollWidth > n.inner.clientWidth + 2 && n.kind === 'text') errors.push(`${label(n)} text overflows its box`);
          if (n.kind === 'text' || n.kind === 'num') {
            const bgc = n.pillBg || S.bgBase; const cr = contrast(n.color, bgc);
            if (hexRgb(n.color) && hexRgb(bgc) && cr < 3) warns.push(`${label(n)} low contrast ${cr.toFixed(1)}:1`);
          }
          boxes.push(b);
        });
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], c = boxes[j];
          const iw = Math.min(a.r, c.r) - Math.max(a.l, c.l), ih = Math.min(a.b, c.b) - Math.max(a.t, c.t);
          if (iw > 2 && ih > 2) { const ar = Math.min((a.r - a.l) * (a.b - a.t), (c.r - c.l) * (c.b - c.t)); if (iw * ih > ar * .03) warns.push(`${label(a.n)} overlaps ${label(c.n)}`); }
        }
        const hold = S.firstOut - S.lastIn, need = .5 + S.chars * .03;
        if (S.sc.dur != null && hold < need) warns.push(`S${S.k + 1} text on screen ${hold.toFixed(1)}s, needs ~${need.toFixed(1)}s to read`);
        if (S.sc.dur != null && S.lastIn > S.dur) warns.push(`S${S.k + 1} animations end after scene (${S.lastIn.toFixed(1)}s > ${S.dur}s)`);
      });
      return { errors, warns };
    }

    const timeline = scenes.map(S => ({ start: +S.start.toFixed(2), dur: S.dur, steady: +(S.start + Math.min(S.lastIn + .05, S.firstOut - .02, S.dur - .02)).toFixed(2), tr: S.tr.type }));
    seek(0);
    return { W, H, fps, duration, seek, check, timeline, ready: document.fonts ? document.fonts.ready : Promise.resolve() };
  }

  G.MK = { build, THEMES, STYLES, MOTION, EASE, SIZES };
})(typeof window !== 'undefined' ? window : globalThis);
