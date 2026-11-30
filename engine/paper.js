/* motion-kit paper module — paper cut-out dioramas (sets, characters, props) driven by time.
   Used by the `stage:` item. Everything is drawn in a virtual space whose short side is 1080,
   so specs work at any canvas size. Frame = pure function of scene-local time. */
(function (G) {
  'use strict';
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const P = (t, a, b) => b === a ? (t >= b ? 1 : 0) : cl((t - a) / (b - a));
  const L = (a, b, x) => a + (b - a) * x;
  const eo = x => 1 - Math.pow(1 - x, 3), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const bk = x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const hsh = n => { const h = Math.sin(n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); };
  let TQ = 0; const J = (seed, a) => (hsh(seed * 13.7 + Math.floor(TQ * 12) * 1.37) - .5) * 2 * a;
  const T = (x, y, r = 0, s = 1) => `translate(${+x.toFixed(2)} ${+y.toFixed(2)}) rotate(${+(+r).toFixed(2)}) scale(${+(+s).toFixed(4)})`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function mix(a, b, x) {
    const h = c => { c = String(c).replace('#', ''); if (c.length === 3) c = c.split('').map(v => v + v).join(''); return parseInt(c, 16); };
    const pa = h(a), pb = h(b); x = cl(x);
    const r = Math.round(L(pa >> 16, pb >> 16, x)), g = Math.round(L(pa >> 8 & 255, pb >> 8 & 255, x)), bl = Math.round(L(pa & 255, pb & 255, x));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  const FONT_HAND = `"Nanum Pen","Nanum Pen Script","Gaegu","Comic Sans MS",cursive`;
  const FONT_SERIF = `"Gowun Batang","Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR",serif`;

  // ---------- palette ----------
  const C = { cream: '#f4e9d4', kraft: '#d8b98a', terra: '#d4744a', mustard: '#e7b04a', sage: '#93b08a', sage2: '#6f9473', teal: '#4c8a8c', navy: '#2e3b55', navy2: '#3a4968', pink: '#eba49c', skin: '#f3c9a3', skin2: '#e5b08a', hair: '#3a2a22', white: '#fbf6ec', brown: '#8a5a3b', red: '#c8432f', steel: '#8b97a8', blue: '#6f9fc9', glass: '#d9eef0' };
  const H = { wood: '#7a4b2e', wall: '#efe6d2', roof: '#474c59', roof2: '#5d6372', stone: '#a9a39a', yard: '#dcc7a3', lat: '#f6eedd' };
  const SKY = { night: '#1c2442', predawn: '#3e4a7e', dawn: '#f2c7a2', pink: '#e5a99c', morning: '#cfe3df', day: '#c3dde2', noon: '#bfe0e8', golden: '#f6d39a', sunset: '#f0935a', dusk: '#6b5b8e', paper: '#efe2c8', kraft: '#c9a57a', warm: '#ecd5ad' };
  const col = c => c == null ? null : (SKY[c] || C[c] || H[c] || c);
  const leafC = ['#d9643a', '#e7a23a', '#c84a2f', '#e8c04a'];

  // ---------- characters ----------
  function face(o) {
    const { eyes = 'open', mouth = 'smile', brow = false } = o; let e, b, m;
    if (eyes === 'closed') e = `<path d="M-28 0 Q-20 6 -12 0 M12 0 Q20 6 28 0" stroke="${C.hair}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    else if (eyes === 'pain') e = `<path d="M-28 -6 L-14 0 L-28 6 M28 -6 L14 0 L28 6" stroke="${C.hair}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (eyes === 'happy') e = `<path d="M-28 3 Q-20 -8 -12 3 M12 3 Q20 -8 28 3" stroke="${C.hair}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    else e = `<circle cx="-20" cy="0" r="6.5" fill="${C.hair}"/><circle cx="20" cy="0" r="6.5" fill="${C.hair}"/><circle cx="-18" cy="-2" r="2" fill="#fff"/><circle cx="22" cy="-2" r="2" fill="#fff"/>`;
    b = brow ? `<path d="M-32 -24 L-12 -15 M32 -24 L12 -15" stroke="${C.hair}" stroke-width="4.5" stroke-linecap="round"/>` : `<path d="M-30 -19 Q-20 -25 -10 -20 M10 -20 Q20 -25 30 -19" stroke="${C.hair}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    if (mouth === 'big') m = `<path d="M-18 20 Q0 46 18 20 Z" fill="#7a3b2a"/>`;
    else if (mouth === 'pain') m = `<path d="M-16 30 Q-8 22 0 30 Q8 38 16 30" stroke="#7a3b2a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    else if (mouth === 'open') m = `<ellipse cx="0" cy="28" rx="10" ry="9" fill="#7a3b2a"/>`;
    else if (mouth === 'flat') m = `<path d="M-12 28 H12" stroke="#7a3b2a" stroke-width="4" stroke-linecap="round"/>`;
    else m = `<path d="M-15 22 Q0 36 15 22" stroke="#7a3b2a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return b + e + `<circle cx="-34" cy="18" r="9" fill="${C.pink}" opacity=".75"/><circle cx="34" cy="18" r="9" fill="${C.pink}" opacity=".75"/>` + m;
  }
  function head(o = {}) {
    const hc = o.hairC || C.hair, st = o.hair || 0;
    const back = st === 1 ? `<rect x="-66" y="-30" width="132" height="110" rx="40" fill="${hc}"/>` : st === 2 ? `<circle cx="0" cy="-74" r="26" fill="${hc}"/>` : '';
    const glasses = o.glasses ? `<circle cx="-20" cy="0" r="15" fill="none" stroke="${C.hair}" stroke-width="3.5"/><circle cx="20" cy="0" r="15" fill="none" stroke="${C.hair}" stroke-width="3.5"/><path d="M-5 0 H5" stroke="${C.hair}" stroke-width="3.5"/>` : '';
    return back + `<circle cx="-58" cy="6" r="12" fill="${C.skin2}"/><circle cx="58" cy="6" r="12" fill="${C.skin2}"/><circle r="58" fill="${C.skin}"/>` +
      `<path d="M-62 4 C-70 -62 -30 -80 2 -78 C40 -78 70 -58 62 4 C56 -22 44 -34 20 -38 C-4 -30 -34 -30 -50 -18 C-56 -12 -60 -4 -62 4Z" fill="${hc}"/>` + (o.noFace ? '' : face(o) + glasses);
  }
  function person(o = {}) {
    const { lean = 0, armL = 8, armR = -8, legLift = 0, legLift2 = 0, headTilt = 0, shirt = C.terra, propR = '', propL = '', skirt = null, bow = 0, pants = C.navy } = o;
    const lc = skirt ? '#4b4d5e' : pants, lc2 = skirt ? '#55576a' : mix(pants, '#ffffff', .08);
    const legs = `<g transform="translate(0 ${-legLift2})"><rect x="-36" y="-175" width="32" height="168" rx="12" fill="${lc}"/><ellipse cx="-24" cy="-8" rx="28" ry="12" fill="${C.hair}"/></g><g transform="translate(0 ${-legLift})"><rect x="4" y="-175" width="32" height="168" rx="12" fill="${lc2}"/><ellipse cx="24" cy="-8" rx="28" ry="12" fill="${C.hair}"/></g>`;
    const sk = skirt ? `<path d="M-54 -200 L54 -200 L78 -56 Q0 -44 -78 -56Z" fill="${skirt}"/>` : '';
    const arm = (x, a, prop = '') => `<g transform="translate(${x} -305) rotate(${(+a).toFixed(2)})">${prop ? `<g transform="translate(0 122)">${prop}</g>` : ''}<rect x="-14" y="-8" width="28" height="128" rx="14" fill="${shirt}"/><rect x="-14" y="98" width="28" height="12" fill="${C.white}" opacity=".85"/><circle cx="0" cy="122" r="16" fill="${C.skin}"/></g>`;
    const ho = Object.assign({}, o); if (bow > .45) ho.eyes = 'closed';
    return legs + sk + `<g transform="rotate(${lean.toFixed(2)} 0 -170)"><rect x="-54" y="-330" width="108" height="172" rx="30" fill="${shirt}"/><path d="M-22 -330 L0 -284 L22 -330Z" fill="${C.white}"/><circle cx="0" cy="-262" r="4.5" fill="${C.white}"/><circle cx="0" cy="-232" r="4.5" fill="${C.white}"/><circle cx="0" cy="-202" r="4.5" fill="${C.white}"/><rect x="-14" y="-352" width="28" height="30" fill="${C.skin2}"/><g transform="translate(0 ${(-398 + bow * 60).toFixed(1)}) rotate(${headTilt.toFixed(2)}) scale(${(1 + bow * .04).toFixed(3)})">${head(ho)}</g>${arm(-48, armL, propL)}${arm(48, armR, propR)}</g>`;
  }
  function chairBack(rot = 0) {
    const sp = [0, 45, 90, 135].map(a => `<line x1="-72" y1="0" x2="72" y2="0" transform="rotate(${(a + rot).toFixed(1)})" stroke="${C.steel}" stroke-width="5"/>`).join('');
    return `<path d="M-74 -24 L-74 -340 L-100 -352" stroke="${C.steel}" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(-44 -90)"><circle r="84" fill="none" stroke="${C.navy}" stroke-width="15"/>${sp}<circle r="15" fill="${C.mustard}"/></g>`;
  }
  function chairFront(rot = 0) {
    return `<path d="M-74 -22 L96 -22" stroke="${C.steel}" stroke-width="12" stroke-linecap="round"/><rect x="-62" y="-26" width="140" height="16" rx="6" fill="${C.navy}"/><path d="M-74 -92 L64 -92" stroke="${C.steel}" stroke-width="10" stroke-linecap="round"/><rect x="-46" y="-118" width="98" height="40" rx="14" fill="${C.teal}"/><rect x="-66" y="-262" width="132" height="26" rx="10" fill="${C.teal}"/><g transform="translate(100 -12)"><circle r="17" fill="${C.navy}"/><line x1="-12" y1="0" x2="12" y2="0" transform="rotate(${(rot * 2.4).toFixed(1)})" stroke="${C.steel}" stroke-width="3"/></g>`;
  }

  // ---------- props ----------
  const PR = {};
  PR.car = (o, lt) => {
    const rot = o._rot || 0, trunk = o._trunk || 0, bob = o._moving ? J(7, 3) : 0, body = col(o.color) || C.blue;
    const wheel = x => `<g transform="translate(${x} -46) rotate(${rot.toFixed(1)})"><circle r="50" fill="${C.navy}"/><circle r="26" fill="${C.cream}"/><rect x="-4" y="-26" width="8" height="52" fill="${C.steel}"/><rect x="-26" y="-4" width="52" height="8" fill="${C.steel}"/><circle r="7" fill="${C.navy}"/></g>`;
    const rider = o._rider;
    return `<g transform="translate(0 ${bob.toFixed(1)})"><path d="M-270 -50 L-270 -118 Q-266 -140 -238 -144 L-150 -150 L-98 -228 Q-88 -242 -66 -242 L112 -242 Q134 -242 150 -226 L204 -156 L248 -148 Q272 -142 272 -118 L272 -50 Q272 -36 258 -36 L-256 -36 Q-270 -36 -270 -50Z" fill="${body}"/>
 ${trunk > 0 ? `<path d="M-150 -150 L-238 -144 Q-262 -140 -266 -122 L-150 -126Z" fill="${C.navy}"/>` : ''}
 ${rider ? `<g transform="translate(100 -186) scale(.42)">${head(rider)}</g>` : ''}
 <path d="M-82 -156 L-50 -222 L20 -222 L20 -156Z" fill="${C.glass}"/><path d="M36 -156 L36 -222 L118 -222 Q130 -222 138 -212 L182 -156Z" fill="${C.glass}" opacity="${rider ? .55 : 1}"/>
 <path d="M28 -150 L28 -52" stroke="${mix(body, '#000', .2)}" stroke-width="4"/><rect x="80" y="-122" width="30" height="8" rx="4" fill="${mix(body, '#000', .2)}"/><circle cx="258" cy="-116" r="12" fill="${C.mustard}"/><rect x="-272" y="-112" width="18" height="22" rx="4" fill="${C.red}"/>
 <g transform="rotate(${(-trunk * 75).toFixed(1)} -150 -150)"><path d="M-150 -150 L-238 -144 Q-262 -140 -266 -122 L-150 -126Z" fill="${mix(body, '#000', .1)}"/></g></g>${wheel(-160)}${wheel(165)}`;
  };
  PR.house = (o) => {
    const light = o._on ? 1 : 0, roof = col(o.roof) || C.terra, wall = col(o.wall) || C.kraft;
    return `<rect x="120" y="-470" width="50" height="110" fill="${C.brown}"/><rect x="-240" y="-330" width="480" height="330" fill="${wall}"/><path d="M-290 -318 L0 -520 L290 -318Z" fill="${roof}"/><rect x="-62" y="-210" width="124" height="210" rx="6" fill="${C.brown}"/><circle cx="38" cy="-100" r="8" fill="${C.mustard}"/><rect x="-196" y="-250" width="100" height="90" rx="4" fill="${light ? '#ffd98a' : '#9fb7c0'}"/><path d="M-146 -250 V-160 M-196 -205 H-96" stroke="${C.white}" stroke-width="7"/><rect x="104" y="-250" width="100" height="90" rx="4" fill="${light ? '#ffd98a' : '#9fb7c0'}"/><path d="M154 -250 V-160 M104 -205 H204" stroke="${C.white}" stroke-width="7"/><path d="M84 -250 H100 V-226" stroke="${C.navy}" stroke-width="6" fill="none"/><circle cx="100" cy="-212" r="16" fill="${light ? '#ffe8a0' : '#cdbb93'}"/>`;
  };
  PR.house.glow = (o) => o._on ? { x: 100, y: -212, r: 400 * o._onP } : null;
  PR.cottage = (o) => { // small village house, night
    const c = col(o.color) || '#4a4f6a', on = o._on;
    return `<rect x="-110" y="-200" width="220" height="200" fill="${c}"/><path d="M-140 -192 L0 -300 L140 -192Z" fill="${mix(c, '#22263a', .4)}"/><rect x="-70" y="-150" width="56" height="50" fill="${on ? '#ffd98a' : '#2e3350'}"/><rect x="14" y="-150" width="56" height="50" fill="${on ? '#ffd98a' : '#2e3350'}"/><rect x="-26" y="-80" width="52" height="80" fill="#2e3350"/>`;
  };
  PR.hanok = (o, lt) => {
    const lit = o._on ? o._onP : (o.lit === true ? 1 : +o.lit || 0), sparkle = o.sparkle != null ? P(lt, +o.sparkle, +o.sparkle + 3) : 0; let s = '';
    s += `<rect x="-480" y="-72" width="960" height="72" fill="${H.stone}"/><rect x="-480" y="-72" width="960" height="12" fill="#bdb7ad"/><rect x="-150" y="-36" width="300" height="36" fill="#c2bcb2"/>`;
    s += `<rect x="-410" y="-340" width="820" height="268" fill="${H.wall}"/>`;
    for (let i = 0; i < 4; i++) {
      const x = -410 + i * 205 + 18; s += `<rect x="${x}" y="-312" width="170" height="226" fill="${lit ? mix(H.lat, '#ffe0a0', lit) : H.lat}"/>`;
      for (let k = 1; k < 4; k++) s += `<path d="M${x + k * 42.5} -312 V-86" stroke="#b48a62" stroke-width="3"/>`; for (let k = 1; k < 5; k++) s += `<path d="M${x} ${-312 + k * 45} H${x + 170}" stroke="#b48a62" stroke-width="3"/>`;
    }
    for (let i = 0; i < 5; i++) s += `<rect x="${-422 + i * 205}" y="-352" width="24" height="282" fill="${H.wood}"/>`;
    s += `<rect x="-450" y="-370" width="900" height="26" fill="${H.wood}"/><rect x="-450" y="-394" width="900" height="26" fill="#3f8a7d"/>`;
    for (let i = 0; i < 22; i++) s += `<rect x="${-440 + i * 41}" y="-389" width="16" height="16" fill="${i % 2 ? '#d8503a' : '#e7b04a'}"/>`;
    let tiles = ''; for (let x = -560; x <= 560; x += 36) tiles += `<path d="M${x * .6} -506 L${x} -392" stroke="${H.roof2}" stroke-width="6"/>`;
    s += `<path d="M-620 -384 Q-550 -378 -480 -414 L-340 -508 L340 -508 L480 -414 Q550 -378 620 -384 Q570 -364 480 -366 L-480 -366 Q-570 -364 -620 -384Z" fill="${H.roof}"/>${tiles}<path d="M-380 -548 Q-392 -530 -356 -518 L356 -518 Q392 -530 380 -548 Q360 -530 340 -532 L-340 -532 Q-360 -530 -380 -548Z" fill="#363a45"/>`;
    if (o.lanterns !== false)[-300, -100, 100, 300].forEach((x, i) => { if (lit > 0) s += `<circle cx="${x}" cy="-300" r="${80 * lit}" fill="url(#mkpGlow)"/>`; s += `<path d="M${x} -366 V-334" stroke="#5a4030" stroke-width="3"/><ellipse cx="${x}" cy="-300" rx="26" ry="32" fill="${i % 2 ? '#e7b04a' : '#d8503a'}"/><rect x="${x - 14}" y="-336" width="28" height="8" fill="#5a4030"/><rect x="${x - 14}" y="-272" width="28" height="8" fill="#5a4030"/>`; });
    if (sparkle > 0) for (let i = 0; i < 14; i++) { const a = P(sparkle, i / 18, i / 18 + .25); if (a <= 0) continue; const px = -560 + hsh(i + 50) * 1120, py = -520 + hsh(i + 60) * 480, tw = .6 + .5 * Math.abs(Math.sin(lt * 5 + i)); s += `<g transform="${T(px, py, 0, a * tw * 1.3)}">${twinkle('#fff6d6', 18)}</g>`; }
    return s;
  };
  PR.gate = () => `<rect x="-165" y="-300" width="30" height="300" fill="${H.wood}"/><rect x="135" y="-300" width="30" height="300" fill="${H.wood}"/><rect x="-190" y="-310" width="380" height="26" fill="${H.wood}"/><rect x="-190" y="-332" width="380" height="22" fill="#3f8a7d"/><rect x="-55" y="-286" width="110" height="46" rx="4" fill="#363a45"/><path d="M-280 -342 Q-240 -338 -205 -362 L-130 -412 H130 L205 -362 Q240 -338 280 -342 Q250 -328 205 -330 H-205 Q-250 -328 -280 -342Z" fill="${H.roof}"/>`;
  PR.steps = () => `<path d="M-300 0 L-120 -110 L700 -110 L700 200 L-300 200Z" fill="#b7a58a"/>` + [0, 1, 2, 3, 4].map(i => `<rect x="${-260 + i * 40}" y="${-24 - i * 22}" width="140" height="24" fill="#c9c1b4"/>`).join('');
  PR.pine = () => `<path d="M0 0 Q-14 -90 8 -170 Q22 -230 -4 -290" stroke="#6b4a32" stroke-width="18" fill="none" stroke-linecap="round"/><ellipse cx="-34" cy="-178" rx="84" ry="26" fill="#3f6b55"/><ellipse cx="34" cy="-236" rx="92" ry="28" fill="#4a7a60"/><ellipse cx="-8" cy="-298" rx="72" ry="24" fill="#3f6b55"/>`;
  PR.tree = (o) => { const c = col(o.color) || C.sage; return `<rect x="-10" y="-120" width="20" height="120" fill="${C.brown}"/><circle cy="-150" r="62" fill="${c}"/><circle cx="-40" cy="-118" r="40" fill="${c}"/><circle cx="42" cy="-120" r="42" fill="${c}"/>`; };
  PR.cloud = () => { const w = C.white; return `<ellipse cx="0" cy="0" rx="90" ry="40" fill="${w}"/><ellipse cx="-50" cy="12" rx="60" ry="30" fill="${w}"/><ellipse cx="50" cy="14" rx="64" ry="28" fill="${w}"/><ellipse cx="10" cy="-26" rx="52" ry="34" fill="${w}"/>`; };
  PR.chair = (o) => chairBack(o._rot || 0) + chairFront(o._rot || 0);
  PR.podium = () => `<path d="M-120 -262 L120 -262 L100 0 L-100 0Z" fill="${C.brown}"/><rect x="-142" y="-284" width="284" height="30" rx="8" fill="#6e4329"/><circle cx="0" cy="-150" r="46" fill="${C.mustard}"/><path d="M-20 -150 L-5 -134 L22 -166" stroke="${C.white}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 -284 L62 -352" stroke="${C.navy}" stroke-width="7"/><rect x="52" y="-378" width="22" height="34" rx="11" fill="${C.navy}"/>`;
  PR.doc = (o, lt) => { // document with checkboxes; checks: [t..] times, stamp: t
    const times = [].concat(o.checks || []), rows = o.rows || 5, title = o.title != null ? o.title : '';
    let s = `<rect x="-170" y="-220" width="340" height="440" rx="4" fill="${C.white}"/><rect x="-170" y="-220" width="340" height="74" fill="${col(o.color) || C.mustard}"/>${title ? `<text x="0" y="-170" text-anchor="middle" font-family='${FONT_SERIF}' font-weight="700" font-size="40" fill="${C.hair}">${esc(title)}</text>` : ''}`;
    for (let i = 0; i < rows; i++) {
      const y = -104 + i * 64; s += `<rect x="-142" y="${y - 16}" width="32" height="32" rx="4" fill="none" stroke="${C.navy}" stroke-width="4"/><rect x="-92" y="${y - 6}" width="${120 - i * 8}" height="12" rx="6" fill="#cdbfa8"/><rect x="${70 - i * 4}" y="${y - 6}" width="${70 + i * 4}" height="12" rx="6" fill="#bfae94"/>`;
      const c = times[i] != null ? P(lt, +times[i], +times[i] + .2) : 0; if (c > 0) s += `<g transform="translate(-126 ${y}) scale(${c.toFixed(3)}) translate(126 ${-y})"><path d="M-140 ${y} L-128 ${y + 14} L-104 ${y - 18}" stroke="${C.red}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    }
    if (o.stamp != null) { const st = P(lt, +o.stamp, +o.stamp + .3); if (st > 0) { const s2 = st < 1 ? L(2.6, 1, eo(st)) : 1; s += `<g transform="${T(70, 120, -14, s2)}" opacity="${cl(st * 3)}"><circle r="78" fill="none" stroke="${C.red}" stroke-width="9"/><circle r="64" fill="none" stroke="${C.red}" stroke-width="3"/><text y="18" text-anchor="middle" font-family='${FONT_SERIF}' font-weight="700" font-size="${o.stampText && o.stampText.length > 2 ? 36 : 50}" fill="${C.red}">${esc(o.stampText || '완료')}</text></g>`; } }
    return s;
  };
  PR.pencil = () => `<g transform="rotate(35)"><rect x="-12" y="-150" width="24" height="130" fill="${C.mustard}"/><rect x="-12" y="-168" width="24" height="20" rx="4" fill="${C.pink}"/><path d="M-12 -20 L12 -20 L0 10Z" fill="#f1d3a8"/><path d="M-4 -2 L4 -2 L0 10Z" fill="${C.hair}"/></g>`;
  PR.broom = () => `<rect x="-8" y="-330" width="16" height="250" rx="8" fill="#a0764a"/><path d="M-16 -90 L-80 50 Q0 70 80 50 L16 -90Z" fill="#c9a25e"/><path d="M-6 -80 L-40 52 M6 -80 L40 52 M0 -80 L0 58 M-12 -84 L-64 48 M12 -84 L64 48" stroke="#a8833f" stroke-width="4"/><rect x="-20" y="-96" width="40" height="14" rx="5" fill="#7a4b2e"/>`;
  PR.bag = () => `<rect x="-22" y="-4" width="44" height="40" rx="8" fill="${C.brown}"/><path d="M-12 -4 Q0 -24 12 -4" stroke="${C.brown}" stroke-width="5" fill="none"/>`;
  PR.folder = () => `<g transform="rotate(30)"><rect x="-40" y="-10" width="80" height="100" rx="4" fill="${C.mustard}"/><rect x="-32" y="0" width="64" height="8" fill="${C.white}"/></g>`;
  PR.flower = () => `<path d="M0 0 V-60" stroke="${C.sage2}" stroke-width="6"/><circle cy="-70" r="18" fill="${C.pink}"/><circle cy="-70" r="7" fill="#fff1c6"/>`;
  PR.bouquet = () => `<path d="M-20 60 L0 -10 L20 60Z" fill="${C.kraft}"/>` + [[-26, -30, '#e9a3a0'], [0, -44, C.mustard], [26, -30, '#d8503a'], [-12, -14, '#f3d3d0'], [14, -14, C.pink]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="18" fill="${c}"/><circle cx="${x}" cy="${y}" r="6" fill="#fff1c6"/>`).join('');
  const shoeP = (c = '#fbf6ec') => `<path d="M-42 0 Q-46 -18 -22 -20 Q-2 -14 20 -22 Q44 -24 46 -6 Q46 6 30 6 L-30 6 Q-42 6 -42 0Z" fill="${c}" stroke="#cbbfa9" stroke-width="3"/>`;
  PR.shoes = (o, lt) => { // pairs on a stone step; tidy: t -> pairs straighten one by one
    const n = o.n || 4, t0 = o.tidy != null ? +o.tidy : null; let s = '';
    for (let i = 0; i < n; i++) {
      const a = t0 == null ? 1 : eo(P(lt, t0 + i * .55, t0 + .3 + i * .55)), mess = [[-28, 34, 30], [22, -20, -40], [-35, 12, 20], [18, -30, -30]][i % 4];
      const x = (i - (n - 1) / 2) * 220, c = i % 2 ? '#fbf6ec' : '#e9e4da';
      s += `<g transform="translate(${x} 0)"><g transform="${T(-30 + L(mess[2], 0, a), 0, L(mess[0], 0, a))}">${shoeP(c)}</g><g transform="${T(34, 8, L(mess[1], 0, a))}">${shoeP(c)}</g></g>`;
      if (t0 != null && a >= 1 && lt < t0 + .8 + i * .55) s += `<g transform="${T(x + 20, -58, 0, 1.2)}">${twinkle('#fff8dc', 16)}</g>`;
    }
    return s;
  };
  PR.pot = (o, lt) => { const g = o.bloom != null ? bk(P(lt, +o.bloom, +o.bloom + .8)) : 1; return `<path d="M-40 0 L40 0 L30 -60 L-30 -60Z" fill="#9a6a44"/>` + [0, 1, 2, 3, 4].map(k => `<g transform="translate(${-30 + k * 15} -70) scale(${g.toFixed(3)})"><circle r="16" fill="${['#e9a3a0', '#e7b04a', '#d8503a', '#f3d3d0', '#e7b04a'][k]}"/><circle r="6" fill="#fff1c6"/></g>`).join(''); };
  PR.heart = (o) => { const c = col(o.color) || '#e0603e'; const h = c2 => `<path d="M0 34 C-46 2 -46 -32 -20 -40 C-6 -44 0 -32 0 -26 C0 -32 6 -44 20 -40 C46 -32 46 2 0 34Z" fill="${c2}"/>`; return o.layers === false ? h(c) : h(c) + `<g transform="scale(.7)">${h(mix(c, '#f7c27d', .45))}</g><g transform="scale(.4)">${h('#f7c27d')}</g>`; };
  PR.spark = (o) => `<path d="M0 -30 L8 -9 L30 -10 L12 4 L20 28 L0 14 L-20 28 L-12 4 L-30 -10 L-8 -9Z" fill="${col(o.color) || C.red}"/>`;
  PR.sweat = () => `<path d="M0 -18 Q13 2 0 11 Q-13 2 0 -18Z" fill="#9fd1e6"/>`;
  const twinkle = (c, r = 16) => `<path d="M0 -${r} L${r * .25} -${r * .25} L${r} 0 L${r * .25} ${r * .25} L0 ${r} L-${r * .25} ${r * .25} L-${r} 0 L-${r * .25} -${r * .25}Z" fill="${c}"/>`;
  PR.star = (o) => twinkle(col(o.color) || '#fff4d6', 16);
  PR.sun = (o) => `<circle r="90" fill="${col(o.color) || '#f6c35c'}"/>`;
  PR.moon = (o) => `<circle r="62" fill="#fbefc8"/><circle cx="26" cy="-14" r="54" fill="${o._sky || SKY.night}"/>`;
  PR.bird = (o, lt) => { const f = Math.floor(lt * 8 + (o._i || 0)) % 2; return `<path d="M-22 0 Q-11 ${-12 + f * 10} 0 0 Q11 ${-12 + f * 10} 22 0" stroke="${col(o.color) || C.navy}" stroke-width="5" fill="none" stroke-linecap="round"/>`; };
  PR.clock = (o, lt) => { const sp = o.spin != null ? +o.spin : 1; return `<circle r="160" fill="${C.white}"/><circle r="160" fill="none" stroke="${C.terra}" stroke-width="18"/>${[...Array(12)].map((_, i) => `<rect x="-5" y="-140" width="10" height="${i % 3 ? 14 : 26}" fill="${C.navy}" transform="rotate(${i * 30})"/>`).join('')}<g transform="rotate(${(lt * 240 * sp).toFixed(1)})"><rect x="-8" y="-86" width="16" height="96" rx="8" fill="${C.navy}"/></g><g transform="rotate(${(lt * 1800 * sp).toFixed(1)})"><rect x="-5" y="-126" width="10" height="136" rx="5" fill="${C.terra}"/></g><circle r="13" fill="${C.mustard}"/>`; };
  PR.lantern = (o) => `<path d="M0 -60 V-32" stroke="#5a4030" stroke-width="3"/><ellipse cx="0" cy="0" rx="26" ry="32" fill="${col(o.color) || '#d8503a'}"/><rect x="-14" y="-36" width="28" height="8" fill="#5a4030"/><rect x="-14" y="28" width="28" height="8" fill="#5a4030"/>`;
  PR.bubble = (o) => `<path d="M-70 -40 Q-70 -80 0 -80 Q70 -80 70 -40 Q70 0 0 0 L-20 0 L-40 20 L-34 0 Q-70 0 -70 -40Z" fill="${C.white}"/>` + (o.text ? `<text y="-28" text-anchor="middle" font-family='${FONT_SERIF}' font-weight="700" font-size="30" fill="${C.hair}">${esc(o.text)}</text>` : `<circle cx="-26" cy="-40" r="7" fill="${C.hair}"/><circle cx="0" cy="-40" r="7" fill="${C.hair}"/><circle cx="26" cy="-40" r="7" fill="${C.hair}"/>`);
  PR.zzz = (o, lt) => { let s = ''; for (let i = 0; i < 3; i++) { const k = ((lt * .35) + i / 3) % 1; s += `<text x="${(k * 90 + i * 14).toFixed(1)}" y="${(-k * 200).toFixed(1)}" font-family='${FONT_HAND}' font-size="${(60 + k * 50).toFixed(1)}" fill="#efe8ff" opacity="${((1 - k) * .9).toFixed(3)}">Z</text>`; } return s; };
  PR.puff = (o, lt) => { let s = ''; for (let i = 0; i < 4; i++) { const k = ((lt * 2.2 + i / 4) % 1); s += `<g transform="${T(-k * 260, -k * 30, 0, .5 + k)}" opacity="${(1 - k).toFixed(3)}"><circle r="26" fill="#e9e1d4"/><circle cx="22" cy="-8" r="18" fill="#e9e1d4"/></g>`; } return s; };
  PR.banner = (o, lt) => { // hanging paper sign: text, drops in at t with bounce + swing
    const text = String(o.text || ''), fs = o.fontSize || 130, font = o.font === 'serif' ? FONT_SERIF : FONT_HAND;
    const w = Math.max(360, text.length * fs * .82 + 140), h = fs * 1.5, ac = col(o.color) || C.terra;
    return `<path d="M${-w * .39} -900 L${-w * .39} ${-h / 2 + 10} M${w * .39} -900 L${w * .39} ${-h / 2 + 10}" stroke="${col(o.string) || '#a88a62'}" stroke-width="4"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${C.white}"/><rect x="${-w / 2 + 16}" y="${-h / 2 + 16}" width="${w - 32}" height="${h - 32}" fill="none" stroke="${ac}" stroke-width="4" stroke-dasharray="14 10"/><text y="${fs * .3}" text-anchor="middle" font-family='${font}' font-weight="${o.font === 'serif' ? 700 : 400}" font-size="${fs}" fill="${C.hair}">${esc(text)}</text>`;
  };
  PR.label = (o) => { const text = String(o.text || ''), fs = o.fontSize || 36, w = text.length * fs * .95 + 60; return `<rect x="${-w / 2}" y="${-fs}" width="${w}" height="${fs * 2}" fill="${col(o.color) || C.mustard}"/><text y="${fs * .38}" text-anchor="middle" font-family='${FONT_SERIF}' font-weight="700" font-size="${fs}" fill="${C.hair}">${esc(text)}</text>`; };
  PR.sign = (o) => `<rect x="-200" y="-300" width="400" height="300" fill="${C.cream}"/><path d="M-240 -290 L0 -400 L240 -290Z" fill="${C.teal}"/><rect x="-50" y="-150" width="100" height="150" fill="${C.brown}"/><rect x="-110" y="-250" width="220" height="56" rx="6" fill="${C.mustard}"/><text y="-208" text-anchor="middle" font-family='${FONT_SERIF}' font-weight="700" font-size="36" fill="${C.hair}">${esc(o.text || '')}</text><path d="M160 -300 V-460" stroke="${C.navy}" stroke-width="6"/><path d="M160 -460 L250 -430 L160 -400Z" fill="${C.red}"/>`;
  PR.lamp = (o) => `<rect x="-6" y="-300" width="12" height="300" fill="#3a3e4a"/><rect x="-24" y="-320" width="48" height="26" rx="6" fill="#ffd98a"/>`;
  PR.lamp.glow = (o) => o.glow === false ? null : { x: 0, y: -310, r: 120 };
  PR.polaroid = (o, lt) => {
    const icon = o.icon || 'heart', bg = col(o.bg) || C.cream;
    const ic = { house: `<g transform="translate(0 60) scale(.3)">${PR.house({ _on: 1 })}</g><circle cx="70" cy="-90" r="20" fill="#fbefc8"/>`, walker: `<g transform="translate(0 70) scale(.32)">${person(CHARS.woman({ propR: PR.bag(), legLift: 14 }))}</g>`, hanok: `<g transform="translate(0 50) scale(.18)">${PR.hanok({}, 0)}</g>`, broom: `<g transform="translate(0 40) scale(.5) rotate(-15)">${PR.broom()}</g>`, shoes: `<g transform="translate(-40 30) scale(.9)">${shoeP()}</g><g transform="translate(40 34) scale(.9)">${shoeP()}</g>`, car: `<g transform="translate(0 50) scale(.35)">${PR.car({})}</g>`, doc: `<g transform="translate(0 -20) scale(.4)">${PR.doc({ checks: [0, 0, 0] }, 1)}</g>`, heart: `<g transform="translate(0 -20) scale(1.6)">${PR.heart({})}</g>`, chair: `<g transform="translate(0 70) scale(.45)">${PR.chair({})}</g>`, clock: `<g transform="translate(0 -20) scale(.5)">${PR.clock({ spin: 0 }, 0)}</g>` }[icon] || '';
    return `<rect x="-130" y="-150" width="260" height="300" fill="${C.white}"/><svg x="-110" y="-130" width="220" height="210" viewBox="-110 -130 220 210"><rect x="-110" y="-130" width="220" height="210" fill="${bg}"/>${ic}</svg><rect x="-50" y="-168" width="100" height="34" fill="#f1e2b8" opacity=".85" transform="rotate(-4)"/>${o.text ? `<text y="122" text-anchor="middle" font-family='${FONT_HAND}' font-size="40" fill="${C.hair}">${esc(o.text)}</text>` : ''}`;
  };
  PR.crowd = (o, lt) => { // backs of an audience; clap: t
    const n = o.n || 7, w = o.width || 1650, cp = o.clap != null ? P(lt, +o.clap, +o.clap + .4) : 0;
    const cols = ['#7a8fb3', '#c98c6a', '#8fae8b', '#b78db0', '#d1a24a', '#6e9aa0'], hcs = [C.hair, '#5a4030', '#2a2a2a', '#7a5a40', C.hair, '#4a3a32'];
    let s = ''; for (let i = 0; i < n; i++) {
      const x = -w / 2 + (n > 1 ? i * w / (n - 1) : 0), y = (i % 2) * 20 - cp * 30 + J(40 + i, 2), c = cols[i % 6], hc = hcs[i % 6], st = i % 3, ph = lt * Math.PI * 7 + i;
      const sep = 12 + 24 * (.5 + .5 * Math.sin(ph)); let h = '';
      if (cp > 0) { const yy = -150 - 30 * cp; h = `<path d="M-52 -70 L${-sep} ${yy} M52 -70 L${sep} ${yy}" stroke="${c}" stroke-width="26" stroke-linecap="round"/><circle cx="${-sep}" cy="${yy}" r="17" fill="${C.skin}"/><circle cx="${sep}" cy="${yy}" r="17" fill="${C.skin}"/>`; }
      s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-66" y="-88" width="132" height="130" rx="50" fill="${c}"/><g transform="translate(0 -128) scale(.82)">${st === 1 ? `<rect x="-64" y="-20" width="128" height="100" rx="40" fill="${hc}"/>` : ''}<circle r="60" fill="${hc}"/>${st === 2 ? `<circle cy="-62" r="24" fill="${hc}"/>` : ''}</g>${h}</g>`;
    } return s;
  };
  PR.bunting = (o) => { const w = o.width || 2000; let b = `<path d="M${-w / 2} 0 Q${-w / 4} 100 0 10 Q${w / 4} 100 ${w / 2} 0" stroke="#7a5a3f" stroke-width="4" fill="none"/>`; const n = Math.round(w / 100); for (let i = 0; i < n; i++) { const x = -w / 2 + i * 100 + 20, y = ((i % 10) < 5 ? (i % 5) * 18 : (5 - (i % 5)) * 18); b += `<path d="M${x} ${y + 28} L${x + 66} ${y + 28} L${x + 33} ${y + 100}Z" fill="${[C.terra, C.mustard, C.teal, C.pink][i % 4]}"/>`; } return b; };
  PR.frame = () => `<rect x="-80" y="-60" width="160" height="120" fill="${C.brown}"/><rect x="-66" y="-46" width="132" height="92" fill="${C.mustard}"/><circle cx="-20" cy="-4" r="20" fill="${C.terra}"/><path d="M-66 46 L-10 0 L30 30 L66 4 V46Z" fill="${C.sage2}"/>`;
  PR.window = () => `<rect x="-200" y="-170" width="400" height="340" fill="${C.white}"/><rect x="-180" y="-150" width="360" height="300" fill="#bfdde3"/><circle cx="90" cy="-60" r="40" fill="#f6c35c"/><path d="M-180 150 Q-60 40 60 110 Q130 70 180 100 V150Z" fill="${C.sage}"/><path d="M0 -150 V150 M-180 0 H180" stroke="${C.white}" stroke-width="12"/><path d="M-230 -190 Q-180 0 -220 190 L-170 190 Q-140 0 -170 -190Z" fill="${C.terra}"/><path d="M230 -190 Q180 0 220 190 L170 190 Q140 0 170 -190Z" fill="${C.terra}"/>`;
  PR.glow = (o) => `<circle r="${o.r || 300}" fill="url(#mkpWarm)"/>`;
  PR.rays = (o, lt) => { let r = ''; const c = col(o.color) || '#f7d9a6'; for (let i = 0; i < 18; i++) { const a = (i * 20 + lt * 6) * Math.PI / 180, b2 = a + 10 * Math.PI / 180; r += `<path d="M0 0 L${(Math.cos(a) * 1800).toFixed(0)} ${(Math.sin(a) * 1800).toFixed(0)} L${(Math.cos(b2) * 1800).toFixed(0)} ${(Math.sin(b2) * 1800).toFixed(0)}Z" fill="${c}"/>`; } return r; };
  PR.photo = PR.polaroid;
  const PROP_FLAT = { star: 1, sun: 1, moon: 1, bird: 1, sweat: 1, spark: 1, zzz: 1, puff: 1, glow: 1, rays: 1, cloud: 1 };

  // ---------- character presets & poses ----------
  const HAIR = { short: 0, long: 1, bun: 2 };
  const CHARS = {
    woman: o => Object.assign({ shirt: '#4f7f80', skirt: '#5b5f7a', hair: 2, hairC: '#2e221c' }, o),
    man: o => Object.assign({ shirt: C.terra, pants: C.navy, hair: 0 }, o),
    person: o => Object.assign({ shirt: C.terra, pants: C.navy, hair: 0 }, o),
    elder: o => Object.assign({ shirt: '#8a7d6b', pants: '#4a4a52', hair: 0, hairC: '#b9b4ad', glasses: true }, o),
  };
  const POSE = {
    stand: { armL: 8, armR: -8 }, fold: { armL: -24, armR: 24 }, bow: { armL: -24, armR: 24, bow: .85 }, nod: { armL: -24, armR: 24, bow: .35 },
    wave: { armL: 10, armR: -150, wave: 1 }, cheer: { armL: 150, armR: -150, cheer: 1 }, clap: { armL: -20, armR: 20, clap: 1 },
    raise: { armL: 12, armR: -160 }, point: { armL: 12, armR: -70 }, hold: { armL: 12, armR: -22 }, hip: { armL: 6, armR: 30, lean: 10 },
    reach: { armL: 14, armR: -65, bow: .45, lean: -6, reach: 1 }, walk: { armL: 10, armR: -8, walk: 1 }, gesture: { armL: 12, armR: -40, gest: 1 },
  };
  const FACE = {
    smile: { eyes: 'open', mouth: 'smile' }, happy: { eyes: 'happy', mouth: 'smile' }, big: { eyes: 'happy', mouth: 'big' }, laugh: { eyes: 'happy', mouth: 'big' },
    pain: { eyes: 'pain', mouth: 'pain', brow: true, pain: 1 }, tired: { eyes: 'open', mouth: 'flat', brow: true, sweat: 1 }, calm: { eyes: 'closed', mouth: 'smile' },
    closed: { eyes: 'closed', mouth: 'smile' }, flat: { eyes: 'open', mouth: 'flat' }, surprised: { eyes: 'open', mouth: 'open' }, talk: { eyes: 'open', mouth: 'smile', talk: 1 }, determined: { eyes: 'open', mouth: 'flat', brow: true },
  };
  function keyList(k) { if (!k) return []; return Object.keys(k).map(t => ({ t: +t, v: k[t] })).sort((a, b) => a.t - b.t); }
  function tokens(v) { return String(v).split(/[ ,]+/).filter(Boolean); }
  function charState(a, lt) {
    let pose = a.pose || 'stand', fc = a.face || 'smile', prevPose = pose, since = -9, hold = a.hold;
    keyList(a.keys).forEach(k => { if (lt >= k.t) { tokens(k.v).forEach(w => { if (POSE[w]) { prevPose = pose; pose = w; since = k.t; } else if (FACE[w]) fc = w; else if (w.startsWith('hold:')) hold = w.slice(5); else if (w === 'drop') hold = null; }); } });
    const A = Object.assign({ armL: 8, armR: -8, lean: 0, bow: 0 }, POSE[prevPose]), B = Object.assign({ armL: 8, armR: -8, lean: 0, bow: 0 }, POSE[pose]);
    const x = eo(P(lt, since, since + .35)), st = {};
    ['armL', 'armR', 'lean', 'bow'].forEach(k => st[k] = L(A[k], B[k], x));
    if (B.wave) st.armR += Math.sin(lt * 7) * 22 * x;
    if (B.cheer) { const w = Math.sin(lt * 10) * 14; st.armL += w; st.armR -= w; }
    if (B.clap) { const c = (Math.sin(lt * 20) + 1) / 2 * 12; st.armL -= c; st.armR += c; }
    if (B.gest) st.armR += Math.sin(lt * 3) * 18;
    if (B.reach) st.armR += -Math.abs(Math.sin(lt * 6)) * 18;
    if (pose === 'bow' || pose === 'nod') { const d = P(lt, since, since + .5); st.bow = B.bow * Math.sin(Math.min(1, d) * Math.PI / 2) * (a.keepBow ? 1 : (lt - since > 1.4 ? 1 - P(lt, since + 1.4, since + 1.9) : 1)); }
    const F = FACE[fc] || FACE.smile;
    st.eyes = F.eyes; st.mouth = F.mouth; st.brow = !!F.brow; st.pain = !!F.pain; st.sweat = !!(F.sweat || F.pain);
    if (F.talk) st.mouth = Math.floor(lt * 6) % 2 ? 'open' : 'smile';
    if (st.eyes === 'open' && (lt + (a._i || 0) * .7) % 3.3 < .12) st.eyes = 'closed';
    st.walk = !!B.walk; st.hold = hold; st.pose = pose;
    return st;
  }

  // ---------- path / timing helpers for actors ----------
  function keyed(keys, lt, ease) { // {t: value} -> interpolated (numbers or [x,y])
    const k = keyList(keys); if (!k.length) return null; if (lt <= k[0].t) return { v: k[0].v, moving: false }; const last = k[k.length - 1]; if (lt >= last.t) return { v: last.v, moving: false };
    for (let i = 0; i < k.length - 1; i++) if (lt >= k[i].t && lt < k[i + 1].t) { const x = (ease || eio)(P(lt, k[i].t, k[i + 1].t)), a = k[i].v, b = k[i + 1].v; return { v: Array.isArray(a) ? a.map((v, j) => L(+v, +b[j], x)) : L(+a, +b, x), moving: JSON.stringify(a) !== JSON.stringify(b) }; }
  }
  function lerpCol(v, lt, dur) { if (Array.isArray(v)) { if (v.length === 1) return col(v[0]); const x = cl(lt / Math.max(.01, dur)) * (v.length - 1), i = Math.min(v.length - 2, Math.floor(x)); return mix(col(v[i]), col(v[i + 1]), x - i); } return col(v); }
  function tile(off, w, fn) { let x0 = -(((off % w) + w) % w), s = ''; for (let k = -1; k < 4; k++) s += fn(x0 + k * w); return s; }

  // ---------- sets ----------
  const SETS = {};
  function decor(st, ctx, lt) { // sun / moon / stars / clouds
    const { VW, VH } = ctx; let s = '';
    if (st.stars) { const n = st.stars === true ? 40 : +st.stars; for (let i = 0; i < n; i++) { const tw = .5 + .5 * Math.abs(Math.sin(lt * 2.2 + i * 1.7)), ap = st.starsIn != null ? P(lt, +st.starsIn + hsh(i) * 3, +st.starsIn + .6 + hsh(i) * 3) : 1; if (ap > 0) s += `<g transform="${T(hsh(i + 3) * VW, 30 + hsh(i + 7) * VH * .42, 0, (.5 + hsh(i) * .6) * tw * ap)}">${twinkle('#fff4d6', 10)}</g>`; } }
    const pos = (v, dflt) => { if (v == null || v === false) return null; if (v === true) return dflt; if (Array.isArray(v) && Array.isArray(v[0])) { const k = {}; v.forEach((p, i) => k[(i / (v.length - 1)) * ctx.dur] = p); return keyed(k, lt).v; } if (typeof v === 'object' && !Array.isArray(v)) return keyed(v, lt).v; return v; };
    const sun = pos(st.sun, [80, 20]); if (sun) { const x = sun[0] * VW / 100, y = sun[1] * VH / 100; if (st.sunGlow !== false) s += `<circle cx="${x}" cy="${y}" r="300" fill="url(#mkpWarm)" opacity=".7"/>`; s += `<g transform="${T(x, y)}" filter="url(#mkpFlat)"><circle r="${st.sunR || 85}" fill="${col(st.sunColor) || '#f6c35c'}"/></g>`; }
    const moon = pos(st.moon, [80, 18]); if (moon) s += `<g transform="${T(moon[0] * VW / 100, moon[1] * VH / 100)}" filter="url(#mkpFlat)">${PR.moon({ _sky: ctx.skyC })}</g>`;
    if (st.clouds !== false && !st.stars && st.set !== 'room' && st.set !== 'hall' && st.set !== 'plain' && st.set !== 'board' && st.set !== 'floor') s += tile((ctx.scroll || 0) * .08 + lt * 18, VW, x => `<g transform="${T(x + VW * .16, VH * .18)}" filter="url(#mkpFlat)">${PR.cloud()}</g><g transform="${T(x + VW * .65, VH * .12, 0, .75)}" filter="url(#mkpFlat)">${PR.cloud()}</g>`);
    return s;
  }
  const paperG = (inner, f = 'mkpPaper') => `<g filter="url(#${f})">${inner}</g>`;
  SETS.outdoor = (st, ctx, lt) => { // hills + trees + optional road, parallax scroll
    const { VW, VH } = ctx, sc = ctx.scroll || 0, dark = +st.dark || 0, gy = VH * (st.road === false ? .76 : .78);
    const h1 = col(st.hill) || mix(C.sage, ctx.skyC, .15), h2 = col(st.hill2) || C.sage2; let s = '';
    s += paperG(tile(sc * .3, 1600, x => `<path d="M${x} ${gy - 60} Q${x + 200} ${gy - 260} ${x + 420} ${gy - 120} Q${x + 620} ${gy - 300} ${x + 860} ${gy - 130} Q${x + 1100} ${gy - 260} ${x + 1300} ${gy - 120} Q${x + 1460} ${gy - 220} ${x + 1600} ${gy - 60} V${VH} H${x}Z" fill="${mix(h1, '#2d3b33', dark)}"/>`));
    if (st.trees !== false) s += paperG(tile(sc * .6, 1200, x => `<g transform="${T(x + 180, gy - 20, 0, .9)}">${PR.tree({ color: mix(h2, '#2d3b33', dark) })}</g><g transform="${T(x + 760, gy - 30, 0, .7)}">${PR.tree({ color: mix(h2, '#2d3b33', dark) })}</g>`));
    s += paperG(`<path d="M-50 ${gy - 20} Q${VW * .25} ${gy - 60} ${VW / 2} ${gy - 30} Q${VW * .75} ${gy} ${VW + 50} ${gy - 40} V${VH} H-50Z" fill="${mix(h2, '#3b4a40', .2 + dark)}"/>`);
    if (st.road !== false) s += paperG(`<rect x="-20" y="${gy + 20}" width="${VW + 40}" height="${VH}" fill="${col(st.ground) || '#8d7b6a'}"/>` + tile(sc, 240, x => `<rect x="${x}" y="${gy + 110}" width="120" height="14" rx="7" fill="${C.cream}"/>`));
    return s;
  };
  SETS.road = SETS.outdoor;
  SETS.hanok = (st, ctx, lt) => { // mountains + pines + hanok hall + yard
    const { VW, VH } = ctx, gy = VH * .787; let s = '';
    const dk = (() => { const c = parseInt(ctx.skyC.slice(1), 16); return ((c >> 16) + (c >> 8 & 255) + (c & 255)) / 765 < .35; })(), mm = dk ? .72 : .35;
    s += paperG(`<path d="M-50 ${gy - 130} Q${VW * .1} ${gy - 420} ${VW * .22} ${gy - 270} Q${VW * .33} ${gy - 470} ${VW * .48} ${gy - 290} Q${VW * .6} ${gy - 490} ${VW * .74} ${gy - 280} Q${VW * .86} ${gy - 400} ${VW + 50} ${gy - 210} V${VH} H-50Z" fill="${mix('#9fb3b8', ctx.skyC, mm)}"/>`);
    s += paperG(`<path d="M-50 ${gy - 70} Q${VW * .17} ${gy - 260} ${VW * .32} ${gy - 130} Q${VW * .48} ${gy - 230} ${VW * .64} ${gy - 110} Q${VW * .79} ${gy - 230} ${VW + 50} ${gy - 120} V${VH} H-50Z" fill="${mix('#7f9a92', ctx.skyC, dk ? .6 : .2)}"/>`);
    if (st.pines !== false) s += paperG(`<g transform="${T(VW * .083, gy + 30, 0, 1.15)}">${PR.pine()}</g><g transform="${T(VW * .927, gy + 40, 0, 1)}">${PR.pine()}</g>`);
    const lit = st.litAt != null ? eo(P(lt, +st.litAt, +st.litAt + 1)) : (st.lit === true ? 1 : +st.lit || 0);
    if (st.building !== false) s += paperG(`<g transform="${T(VW * (st.hx != null ? st.hx / 100 : .5), gy, 0, st.hs || 1)}">${PR.hanok({ lit, sparkle: st.sparkle }, lt)}</g>`);
    s += paperG(`<rect x="-20" y="${gy - 4}" width="${VW + 40}" height="${VH}" fill="${col(st.ground) || H.yard}"/>`);
    if (st.swept) { let a = ''; for (let i = 0; i < 40; i++) a += `<path d="M${40 + (i % 20) * VW / 20} ${gy + 55 + Math.floor(i / 20) * 70} q45 -26 90 0" stroke="#c9b28c" stroke-width="5" fill="none" stroke-linecap="round"/>`; s += a; }
    return s;
  };
  SETS.village = (st, ctx, lt) => { // sleeping houses at night
    const { VW, VH } = ctx, gy = VH * .833, on = st.light != null ? +st.light : -1, onT = st.lightAt != null ? +st.lightAt : 0; let s = '';
    s += paperG(`<path d="M-50 ${gy - 140} Q${VW * .25} ${gy - 220} ${VW / 2} ${gy - 160} Q${VW * .75} ${gy - 100} ${VW + 50} ${gy - 180} V${VH} H-50Z" fill="${mix('#2c3352', ctx.skyC, .2)}"/>`);
    const cs = ['#4a4f6a', '#56506e', '#4c5a6e', '#5a4e66', '#4a566a', '#55506a', '#4c566c'], n = Math.ceil(VW / 280);
    for (let i = 0; i < n; i++) { const x = 160 + i * (VW - 160) / (n - 0.6), sc = [.8, 1, .85, 1.05, .9, 1][i % 6], lit = i === on && lt >= onT; if (lit) s += `<circle cx="${x}" cy="${gy - 125 * sc}" r="200" fill="url(#mkpGlow)" opacity=".8"/>`; s += paperG(`<g transform="${T(x, gy, 0, sc)}">${PR.cottage({ color: cs[i % 7], _on: lit })}</g>`); }
    s += paperG(`<rect x="-20" y="${gy}" width="${VW + 40}" height="${VH}" fill="${col(st.ground) || '#262b45'}"/>`);
    return s;
  };
  SETS.hall = (st, ctx, lt) => { // meeting hall with bunting
    const { VW, VH } = ctx, warm = st.warm ? P(lt, 0, 2) : 0, fy = VH * .64; let s = `<rect width="${VW}" height="${VH}" fill="${mix('#ecd5ad', '#f3cf9c', warm)}"/>`;
    for (let i = 0; i < Math.ceil(VW / 170); i++) s += `<rect x="${i * 170}" y="0" width="60" height="${VH}" fill="#e2c79c" opacity=".45"/>`;
    if (warm) s += `<circle cx="${VW / 2}" cy="${VH * .43}" r="${VH * .5}" fill="url(#mkpWarm)" opacity="${.5 + .5 * warm}"/>`;
    s += paperG(`<rect x="-20" y="${fy}" width="${VW + 40}" height="${VH}" fill="${C.kraft}"/><rect x="-20" y="${fy}" width="${VW + 40}" height="22" fill="#b99467"/>`);
    if (st.bunting !== false) s += paperG(`<g transform="translate(${VW / 2} ${VH * .065})">${PR.bunting({ width: VW + 100 })}</g>`);
    return s;
  };
  SETS.room = (st, ctx) => { // home interior
    const { VW, VH } = ctx, fy = VH * .8; let s = `<rect width="${VW}" height="${VH}" fill="${col(st.wall) || '#efdcbc'}"/>`;
    for (let i = 0; i < Math.ceil(VW / 140); i++) s += `<rect x="${i * 140}" width="44" height="${VH}" fill="#e7cfa9" opacity=".6"/>`;
    if (st.window !== false) s += paperG(`<g transform="${T(VW * .745, VH * .35)}">${PR.window()}</g>`);
    if (st.frame !== false) s += paperG(`<g transform="${T(VW * .22, VH * .3, -3)}">${PR.frame()}</g>`);
    s += paperG(`<rect x="-20" y="${fy}" width="${VW + 40}" height="${VH}" fill="${col(st.ground) || '#c79b6c'}"/>`);
    return s;
  };
  SETS.maru = (st, ctx) => { // close-up of a hanok veranda: lattice doors, wooden floor, stone step
    const { VW, VH } = ctx; let s = '';
    s += paperG(`<rect x="-20" y="${VH * .074}" width="${VW + 40}" height="${VH * .39}" fill="${H.wall}"/>` + [0, 1, 2, 3].map(i => { const x = VW * .0625 + i * VW * .234; return `<rect x="${x}" y="${VH * .1}" width="${VW * .1875}" height="${VH * .34}" fill="${H.lat}"/>` + [1, 2, 3].map(k => `<path d="M${x + k * VW * .047} ${VH * .1} V${VH * .44}" stroke="#b48a62" stroke-width="4"/>`).join('') + [1, 2, 3, 4].map(k => `<path d="M${x} ${VH * .1 + k * VH * .068} H${x + VW * .1875}" stroke="#b48a62" stroke-width="4"/>`).join(''); }).join('') + [0, 1, 2, 3, 4].map(i => `<rect x="${VW * .031 + i * VW * .234}" y="${VH * .055}" width="40" height="${VH * .43}" fill="${H.wood}"/>`).join(''));
    s += paperG(`<rect x="-20" y="${VH * .463}" width="${VW + 40}" height="${VH * .083}" fill="#9a6a44"/>` + [...Array(Math.ceil(VW / 82))].map((_, i) => `<path d="M${i * 82} ${VH * .463} V${VH * .546}" stroke="#86593a" stroke-width="4"/>`).join(''));
    s += paperG(`<rect x="-20" y="${VH * .546}" width="${VW + 40}" height="${VH * .11}" fill="#bdb7ad"/><rect x="-20" y="${VH * .648}" width="${VW + 40}" height="${VH}" fill="${H.yard}"/>`);
    return s;
  };
  SETS.yard = (st, ctx) => { // close-up of yard ground under the eaves (for sweeping)
    const { VW, VH } = ctx; let s = `<rect width="${VW}" height="${VH}" fill="${H.yard}"/>`;
    s += paperG(`<rect x="-20" y="-20" width="${VW + 40}" height="${VH * .24}" fill="#bdb7ad"/><rect x="-20" y="${VH * .213}" width="${VW + 40}" height="22" fill="#a9a39a"/>` + [.104, .365, .625, .885].map(x => `<rect x="${VW * x}" y="-20" width="48" height="${VH * .185}" fill="${H.wood}"/><rect x="${VW * x - 20}" y="${VH * .157}" width="88" height="40" fill="#8f897f"/>`).join(''));
    return s;
  };
  SETS.dusk = (st, ctx) => { const { VW, VH } = ctx, gy = VH * .76; return paperG(`<path d="M-40 ${gy} Q${VW * .2} ${gy - 80} ${VW * .47} ${gy - 20} Q${VW * .73} ${gy + 40} ${VW + 40} ${gy - 30} V${VH} H-40Z" fill="#5d5a6e"/>`) + paperG(`<rect x="-20" y="${VH * .833}" width="${VW + 40}" height="${VH}" fill="#4a4558"/>`); };
  SETS.board = (st, ctx) => { const { VW, VH } = ctx; let s = `<rect width="${VW}" height="${VH}" fill="${col(st.color) || '#c9a57a'}"/>`; for (let i = 0; i < 60; i++) s += `<circle cx="${(hsh(i + 200) * VW).toFixed(0)}" cy="${(hsh(i + 300) * VH).toFixed(0)}" r="${(2 + hsh(i) * 3).toFixed(1)}" fill="#a98858" opacity=".5"/>`; return s; };
  SETS.rays = (st, ctx, lt) => { const { VW, VH } = ctx; return `<rect width="${VW}" height="${VH}" fill="${ctx.skyC}"/><g transform="translate(${VW / 2} ${VH * .52})">${PR.rays({ color: col(st.rayColor) || mix(ctx.skyC, '#fff3d6', .35) }, lt)}</g>`; };
  SETS.plain = () => '';
  SETS.floor = (st, ctx) => { const { VW, VH } = ctx; return paperG(`<rect x="-20" y="${VH * .8}" width="${VW + 40}" height="${VH}" fill="${col(st.ground) || C.kraft}"/>`); };

  // ---------- actor rendering ----------
  function anchorOf(a, ctx, lt) {
    let at = a.at || [50, 85], moving = false;
    if (a.move) { const k = keyed(a.move, lt); if (k) { at = k.v; moving = k.moving; } }
    if (a.scroll) at = [at[0] - (ctx.scrollPx || 0) * (+a.scroll) * 100 / ctx.VW, at[1]];
    return { x: at[0] * ctx.VW / 100, y: at[1] * ctx.VH / 100, moving };
  }
  function enterFx(a, lt) { // returns {s, dy, op, rot}
    const t0 = a.t != null ? +a.t : null, r = { s: 1, dy: 0, op: 1, rot: 0 };
    if (t0 != null) {
      if (lt < t0) return null;
      const kind = a.in || 'pop', p = P(lt, t0, t0 + (a.dur || (kind === 'drop' ? .9 : .4)));
      if (kind === 'pop') r.s = L(.4, 1, bk(p)); else if (kind === 'drop') { r.dy = L(-1100, 0, bk(p)); if (p >= 1) r.rot = Math.sin((lt - t0) * 5) * 5 * Math.exp(-1.6 * (lt - t0 - .9)); } else if (kind === 'rise') { r.dy = L(140, 0, eo(p)); r.op = p; } else if (kind === 'fade') r.op = p; else if (kind === 'up') r.dy = L(500, 0, bk(p)); else if (kind === 'grow') r.s = eo(p);
    }
    if (a.until != null) { const q = P(lt, +a.until, +a.until + .35); if (q >= 1) return null; r.op *= 1 - q; }
    if (a.loop === 'pulse') r.s *= 1 + .05 * Math.sin(lt * 7);
    else if (a.loop === 'bob') r.dy += Math.sin(lt * 4) * 6;
    else if (a.loop === 'float') r.dy += -Math.sin(lt * 2) * 12;
    else if (a.loop === 'sway') r.rot += Math.sin(lt * 1.6) * 3;
    else if (a.loop === 'spin') r.rot += lt * 40;
    else if (a.loop === 'jitter') r.rot += J(a._i + 31, 2);
    return r;
  }
  function drawChar(a, lt, ctx, pos, fx) {
    const base = (CHARS[a.char] || CHARS.person)(Object.assign({}, a.wear || {}));
    if (a.wear && a.wear.hair != null && typeof a.wear.hair === 'string') base.hair = HAIR[a.wear.hair] || 0;
    if (a.wear && a.wear.hairColor) base.hairC = col(a.wear.hairColor);
    ['shirt', 'skirt', 'pants'].forEach(k => { if (base[k]) base[k] = col(base[k]); });
    if (a.wear && a.wear.pants) base.skirt = null;
    const st = charState(a, lt); const o = Object.assign({}, base, st);
    const walking = (pos.moving || st.walk) && !a.chair, step = Math.floor(lt * 6 + (a._i || 0)) % 2;
    if (walking) { o.legLift = step ? 14 : 0; o.legLift2 = step ? 0 : 14; o.armL += step ? 8 : -8; }
    if (st.pain) { o.lean = (o.lean || 0) + J(a._i + 2, 1.2); o.headTilt = -4 + J(a._i + 3, 1); }
    if (st.hold && PR[st.hold]) o.propR = st.hold === 'broom' ? `<g transform="rotate(-20) scale(.45)">${PR.broom()}</g>` : PR[st.hold]({}, lt);
    let s = '';
    const rot = (a.chair && pos.moving) ? lt * 120 : 0;
    if (a.chair) s += chairBack(rot) + `<g transform="translate(0 -18)">${person(o)}</g>` + chairFront(rot); else s += person(o);
    if (st.pain) { const sp = .8 + .35 * Math.abs(Math.sin(lt * 7)); s += `<g transform="${T(100, -200, J(a._i + 4, 10), sp)}">${PR.spark({})}</g><g transform="${T(145, -250, J(a._i + 6, 10), sp * .6)}">${PR.spark({ color: C.mustard })}</g>`; }
    if (st.sweat) { const k = (lt * .6 + (a._i || 0) * .3) % 1; s += `<g transform="${T(-45, -450 + k * 60, 0, 1.2)}" opacity="${(1 - k * .6).toFixed(2)}">${PR.sweat()}</g>`; }
    return s;
  }
  function drawProp(a, lt, ctx, pos) {
    const fn = PR[a.prop]; if (!fn) return '';
    const o = Object.assign({}, a, { _i: a._i, _sky: ctx.skyC });
    if (a.on != null) { o._on = a.on === true || lt >= +a.on; o._onP = a.on === true ? 1 : eo(P(lt, +a.on, +a.on + 1)); }
    if (a.prop === 'car' || a.prop === 'chair') { o._moving = pos.moving || !!ctx.scroll; o._rot = (pos.x + (ctx.scrollPx || 0)) * .9; if (a.trunk) { const k = keyed(a.trunk, lt); o._trunk = k ? cl(+k.v) : 0; } if (a.rider) { const rt = typeof a.rider === 'object' ? a.rider : {}; const show = rt.t == null || lt >= +rt.t; if (show) o._rider = (CHARS[rt.char || 'person'] || CHARS.person)({ mouth: 'flat' }); } }
    let s = '';
    if (fn.glow) { const g = fn.glow(o); if (g) s += `<circle cx="${g.x}" cy="${g.y}" r="${g.r}" fill="url(#mkpGlow)"/>`; }
    return s + fn(o, lt);
  }
  // special effects that span the frame
  function drawFx(a, lt, ctx) {
    const { VW, VH } = ctx;
    if (a.fx === 'confetti') { const t0 = +a.t || 0; let s = ''; for (let i = 0; i < (a.n || 80); i++) { const ct = lt - t0 - hsh(i) * .6; if (ct < 0) continue; const y = -40 + ct * (260 + hsh(i + 5) * 260), x = hsh(i + 9) * VW + Math.sin(ct * 3 + i) * 30; if (y > VH + 40) continue; s += `<rect x="-12" y="-7" width="24" height="14" fill="${[C.red, C.mustard, C.teal, C.pink, C.white][i % 5]}" transform="${T(x, y, ct * 300 * (i % 2 ? 1 : -1) + i * 20)}"/>`; } return s; }
    if (a.fx === 'leaves' || a.fx === 'petals') { const t0 = +a.t || 0; if (lt < t0) return ''; let s = ''; const cols = a.fx === 'petals' ? ['#f4c6cc', '#f8dde0', '#eeb3bb'] : leafC; for (let i = 0; i < (a.n || 14); i++) { const sp = 50 + hsh(i) * 60, k = (((lt - t0) * sp / (VH + 70)) + hsh(i + 9)) % 1, x = hsh(i + 4) * VW + Math.sin(lt * 1.5 + i) * 50, y = -40 + k * (VH + 70); s += `<g transform="${T(x, y, lt * 90 * (i % 2 ? 1 : -1) + i * 40)}"><path d="M0 -15 Q11 -4 0 15 Q-11 -4 0 -15Z" fill="${cols[i % cols.length]}"/></g>`; } return s; }
    if (a.fx === 'hearts') { const t0 = +a.t || 0; if (lt < t0) return ''; const at = a.at || [50, 60]; let s = ''; for (let i = 0; i < (a.n || 5); i++) { const k = ((lt - t0) * .35 + i / (a.n || 5)) % 1; s += `<g transform="${T(at[0] * VW / 100 + Math.sin(k * 8 + i) * 60 + (i - 2) * 40, at[1] * VH / 100 - k * 420, 0, .55 * (1 - k * .4))}" opacity="${cl((1 - k) * 2).toFixed(2)}" filter="url(#mkpPaper)">${PR.heart({ color: [C.pink, '#f08a5d', C.mustard][i % 3], layers: false })}</g>`; } return s; }
    if (a.fx === 'sparkles') { const t0 = +a.t || 0, ar = a.area || [10, 10, 90, 70]; let s = ''; for (let i = 0; i < (a.n || 12); i++) { const ap = P(lt, t0 + hsh(i + 77) * 1.5, t0 + .4 + hsh(i + 77) * 1.5); if (ap <= 0) continue; const x = (ar[0] + hsh(i + 50) * (ar[2] - ar[0])) * VW / 100, y = (ar[1] + hsh(i + 60) * (ar[3] - ar[1])) * VH / 100; s += `<g transform="${T(x, y, 0, ap * (.6 + .5 * Math.abs(Math.sin(lt * 5 + i))) * 1.2)}">${twinkle('#fff6d6', 16)}</g>`; } return s; }
    if (a.fx === 'birds') { let s = ''; const n = a.n || 3; for (let i = 0; i < n; i++) s += `<g transform="${T(L(VW * .85, VW * .1, ((lt / (a.speed || 4)) + i * .25) % 1), VH * (.17 + i * .04), 0, .9)}">${PR.bird({ _i: i }, lt)}</g>`; return s; }
    if (a.fx === 'fade') { const tt = a.t || [0, 1]; return `<rect width="${VW}" height="${VH}" fill="${col(a.color) || '#1a0f08'}" opacity="${(P(lt, +tt[0], +tt[1]) * (a.op != null ? +a.op : .92)).toFixed(3)}"/>`; }
    if (a.fx === 'dim') return `<rect width="${VW}" height="${VH}" fill="${col(a.color) || '#8b8f99'}" opacity="${a.op != null ? a.op : .22}"/>`;
    if (a.fx === 'sweep') { // broom crossing the frame clearing dust, leaving swept arcs: t:[t0,t1], x:[x0%,x1%]
      const tt = a.t || [.2, 3.5], xx = a.x || [20, 82], bx = L(xx[0], xx[1], eio(P(lt, +tt[0], +tt[1]))) * VW / 100, gy = (a.y || 83) * VH / 100, sw = Math.sin(lt * 9) * 16; let s = '';
      for (let i = 0; i < 26; i++) { const ax = VW * .135 + i * VW * .027; if (ax < bx - 60) s += `<path d="M${ax - 60} ${VH * .52 + ((i * 37) % 220)} q60 -40 120 0" stroke="#c9b28c" stroke-width="5" fill="none" stroke-linecap="round"/>`; }
      for (let i = 0; i < (a.n || 46); i++) { const px = VW * .167 + hsh(i + 70) * VW * .68, py = VH * .39 + hsh(i + 80) * VH * .48, k = P(bx, px - 40, px + 240); if (k >= 1) continue; const leaf = i % 3 === 0; s += `<g transform="${T(px + k * 200, py - k * 60, i * 30 + k * 200)}" opacity="${(1 - k).toFixed(2)}">${leaf ? `<path d="M0 -14 Q10 -4 0 14 Q-10 -4 0 -14Z" fill="${leafC[i % 4]}"/>` : `<circle r="${(4 + hsh(i) * 4).toFixed(1)}" fill="#9c8866"/>`}</g>`; if (!leaf && k === 0) s += `<circle cx="${px.toFixed(0)}" cy="${py.toFixed(0)}" r="${(12 + 4 * Math.abs(Math.sin(lt * 4 + i))).toFixed(1)}" fill="none" stroke="#fff6d6" stroke-width="2" opacity=".5"/>`; }
      for (let i = 0; i < 6; i++) { const sx = VW * .135 + i * VW * .104; if (sx < bx - 200) s += `<g transform="${T(sx, VH * .48 + ((i * 91) % 300), 0, .6 + Math.abs(Math.sin(lt * 5 + i)) * .6)}" filter="url(#mkpFlat)">${twinkle('#fffaf0', 16)}</g>`; }
      const shirt = col(a.sleeve) || '#4f7f80';
      s += `<g transform="${T(bx, gy, sw, a.size || 1.55)}" filter="url(#mkpPaper)"><path d="M260 -640 L0 -300 M330 -560 L0 -200" stroke="${shirt}" stroke-width="44" stroke-linecap="round" fill="none"/>${PR.broom()}<circle cx="0" cy="-300" r="22" fill="${C.skin}"/><circle cx="0" cy="-200" r="22" fill="${C.skin}"/></g>`;
      return s;
    }
    if (a.fx === 'pencil') { const tt = a.t || [1, 3], rows = a.rows || 4, at = a.at || [70, 45], k = P(lt, +tt[0], +tt[1]) * rows, row = Math.min(rows - 1, Math.floor(k)); if (lt < +tt[0] - .1 || lt > +tt[1] + .4) return ''; const sc = a.size || 1; return `<g transform="${T(at[0] * VW / 100 + (-80 + (k % 1) * 40) * sc, at[1] * VH / 100 + (-104 + row * 64) * sc + J(11, 4))}" filter="url(#mkpPaper)">${PR.pencil()}</g>`; }
    return '';
  }

  // ---------- defs ----------
  function defs(id) {
    return `<defs><filter id="mkpPaper" x="-15%" y="-15%" width="130%" height="135%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/><feDropShadow in="d" dx="0" dy="6" stdDeviation="4" flood-color="#3a2410" flood-opacity="0.33"/></filter>
<filter id="mkpFlat" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="5" stdDeviation="3" flood-color="#3a2410" flood-opacity="0.25"/></filter>
<filter id="mkpGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="9"/><feColorMatrix type="saturate" values="0"/></filter>
<radialGradient id="mkpVig" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#2a1608" stop-opacity="0"/><stop offset="100%" stop-color="#2a1608" stop-opacity=".42"/></radialGradient>
<radialGradient id="mkpGlow"><stop offset="0%" stop-color="#ffe7a3" stop-opacity=".95"/><stop offset="45%" stop-color="#ffd27a" stop-opacity=".45"/><stop offset="100%" stop-color="#ffc56a" stop-opacity="0"/></radialGradient>
<radialGradient id="mkpWarm"><stop offset="0%" stop-color="#fff1d0" stop-opacity=".9"/><stop offset="100%" stop-color="#fff1d0" stop-opacity="0"/></radialGradient></defs>`;
  }

  // ---------- public: draw one stage at scene-local time ----------
  function draw(st, ltRaw, env) {
    const U = env.U, VW = env.W / U, VH = env.H / U, dur = env.dur || 5;
    const step = st.step != null ? +st.step : 12;
    const lt = step > 0 ? Math.floor(ltRaw * step + 1e-6) / step : ltRaw; TQ = lt;
    const ctx = { VW, VH, dur, skyC: lerpCol(st.sky != null ? st.sky : (st.set === 'village' ? 'night' : st.set === 'hall' ? 'warm' : st.set === 'room' ? '#efdcbc' : st.set === 'board' ? 'kraft' : 'day'), lt, st.skyDur || dur) };
    const scrollV = st.scroll || 0, stopAt = st.scrollStop != null ? +st.scrollStop : Infinity, acc = st.scrollAccel;
    ctx.scrollPx = acc ? Math.pow(Math.max(0, Math.min(lt, stopAt) - (+acc || 0)), 1.6) * scrollV * 1.6 : Math.min(lt, stopAt) * scrollV; ctx.scroll = ctx.scrollPx;
    let s = `<rect width="${VW}" height="${VH}" fill="${ctx.skyC}"/>`;
    if (st.set === 'dusk' && st.sky == null) s = `<rect width="${VW}" height="${VH}" fill="url(#mkpDusk)"/><linearGradient id="mkpDusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3f4373"/><stop offset="55%" stop-color="#9a6a8e"/><stop offset="100%" stop-color="#f29a62"/></linearGradient>`;
    s += decor(st, ctx, lt);
    s += (SETS[st.set || 'plain'] || SETS.plain)(st, ctx, lt);
    (st.actors || []).forEach((a0, i) => {
      if (!a0) return; const a = Object.assign({ _i: i }, a0);
      if (a.fx) { if (a.t != null && !Array.isArray(a.t) && a.fx !== 'confetti' && a.fx !== 'leaves' && a.fx !== 'petals' && a.fx !== 'hearts' && a.fx !== 'sparkles' && lt < +a.t) return; if (a.until != null && lt > +a.until) return; s += drawFx(a, lt, ctx); return; }
      const fx = enterFx(a, lt); if (!fx) return;
      const pos = anchorOf(a, ctx, lt);
      const inner = a.char ? drawChar(a, lt, ctx, pos, fx) : drawProp(a, lt, ctx, pos);
      if (!inner) return;
      const flat = a.prop && PROP_FLAT[a.prop] || a.paper === false;
      const sc = (a.size != null ? +a.size : 1) * fx.s, flip = a.flip ? ' scale(-1 1)' : '';
      s += `<g transform="${T(pos.x, pos.y + fx.dy, (a.rot || 0) + fx.rot, sc)}${flip}"${flat ? ' filter="url(#mkpFlat)"' : ' filter="url(#mkpPaper)"'}${fx.op < 1 || a.op != null ? ` opacity="${(fx.op * (a.op != null ? +a.op : 1)).toFixed(3)}"` : ''}>${inner}</g>`;
    });
    if (st.dim) s += `<rect width="${VW}" height="${VH}" fill="#1a0f08" opacity="${st.dim}"/>`;
    if (st.grain !== false) s += `<rect width="${VW}" height="${VH}" filter="url(#mkpGrain)" opacity=".13" style="mix-blend-mode:multiply"/>`;
    if (st.vignette !== false) s += `<rect width="${VW}" height="${VH}" fill="url(#mkpVig)"/>`;
    const sid = env.id || '';
    return (defs() + `<g transform="scale(${U})">${s}</g>`).replace(/mkp(Paper|Flat|Grain|Vig|Glow|Warm|Dusk)/g, 'mkp$1' + sid);
  }
  function maxTime(st) { // latest key time mentioned in a stage (for auto scene length)
    let m = 0; const scan = v => { if (v == null) return; if (typeof v === 'number') m = Math.max(m, v); else if (Array.isArray(v)) v.forEach(x => typeof x === 'number' && (m = Math.max(m, x))); };
    (st.actors || []).forEach(a => { if (!a) return; scan(a.t); scan(a.until); ['keys', 'move', 'trunk'].forEach(k => a[k] && Object.keys(a[k]).forEach(t => m = Math.max(m, +t))); scan(a.checks); scan(a.stamp); scan(a.on); scan(a.tidy); scan(a.bloom); scan(a.clap); });
    return m;
  }
  G.MKP = { draw, maxTime, PR, SETS, POSE, FACE, CHARS, FONT_HAND, FONT_SERIF };
})(typeof window !== 'undefined' ? window : globalThis);
