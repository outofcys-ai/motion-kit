#!/usr/bin/env node
/* motion-kit CLI. Prints as little as possible: one result line + any problems. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const KIT = path.resolve(__dirname, '..');
const yaml = require(path.join(KIT, 'vendor', 'js-yaml.min.js'));

const USAGE = `motion-kit
  mk render <spec> [-o out.mp4] [--preview] [--fps N] [--hq] [--workers N] [--crf N]
  mk check  <spec>                 layout/timing check only (no rendering)
  mk sheet  <spec> [-o sheet.png]  one small frame per scene in a single image
  mk still  <spec> -t 1.5[,3] [-o f.png] [--scale 0.5]
  mk html   <spec> [-o player.html] self-contained interactive preview page
  mk info   <spec>                 timeline (scene starts/durations)
  mk fonts                         fetch Korean paper fonts (Gowun Batang, Nanum Pen) once
  mk help   [topic]                spec reference (topics: list with no arg)`;

// ---------- args ----------
function parseArgs(a) {
  const o = { _: [] };
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '-o') o.out = a[++i];
    else if (x === '-t') o.t = a[++i];
    else if (x.startsWith('--')) { const k = x.slice(2); const nx = a[i + 1]; if (nx != null && !nx.startsWith('-') && !['preview', 'hq', 'quiet', 'keep'].includes(k)) { o[k] = nx; i++; } else o[k] = true; }
    else o._.push(x);
  }
  return o;
}

// ---------- spec ----------
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' };
function parseSrt(src, off) {
  const ts = s => { const m = s.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : 0; };
  return src.replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim().split('\n')).filter(l => l.some(x => x.includes('-->'))).map(l => {
    const i = l.findIndex(x => x.includes('-->')), [a, b] = l[i].split('-->');
    return { a: +(ts(a) + off).toFixed(3), b: +(ts(b) + off).toFixed(3), text: l.slice(i + 1).join('\n') };
  });
}
function loadSpec(file, mode) {
  const src = fs.readFileSync(file, 'utf8');
  const spec = /\.json$/i.test(file) ? JSON.parse(src) : yaml.load(src);
  const dir = path.dirname(path.resolve(file));
  const missing = [];
  const fix = v => {
    if (typeof v !== 'string' || /^(https?:|data:)/.test(v)) return v;
    const p = path.resolve(dir, v.replace(/^file:\/\//, ''));
    if (!fs.existsSync(p)) { missing.push(v); return v; }
    if (mode === 'inline') { const ext = p.split('.').pop().toLowerCase(); return `data:${MIME[ext] || 'application/octet-stream'};base64,${fs.readFileSync(p).toString('base64')}`; }
    return 'file://' + p;
  };
  const isImgStr = v => typeof v === 'string' && /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(v);
  const walk = o => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      if ((k === 'img' || k === 'fontFile') && typeof o[k] === 'string') o[k] = fix(o[k]);
      else if (k === 'bg' && isImgStr(o[k])) o[k] = fix(o[k]);
      else walk(o[k]);
    }
  };
  walk(spec);
  if (spec.audio) spec._audio = path.resolve(dir, spec.audio);
  if (spec.voice) spec._voice = path.resolve(dir, spec.voice);
  if (typeof spec.subs === 'string') {
    const sf = path.resolve(dir, spec.subs);
    if (!fs.existsSync(sf)) { missing.push(spec.subs); spec.subs = []; }
    else spec.subs = parseSrt(fs.readFileSync(sf, 'utf8'), +(spec.subsAt != null ? spec.subsAt : spec.voiceAt || 0));
  }
  if (usesPaper(spec)) {
    if (!fontFaces().length) ensureFonts();
    spec._fonts = fontFaces().map(f => ({ family: f.family, weight: f.weight, url: mode === 'inline' ? `data:font/woff;base64,${fs.readFileSync(f.file).toString('base64')}` : 'file://' + f.file }));
  }
  return { spec, missing };
}

function pageHTML(spec, opts = {}) {
  const rt = fs.readFileSync(path.join(KIT, 'engine', 'runtime.js'), 'utf8') + '\n' + fs.readFileSync(path.join(KIT, 'engine', 'paper.js'), 'utf8');
  const ff = (spec._fonts || []).map(f => `@font-face{font-family:"${f.family}";font-weight:${f.weight};src:url("${f.url}")}`).join('');
  const json = JSON.stringify(spec).replace(/</g, '\\u003c');
  const player = opts.player ? PLAYER : '';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${opts.title || 'motion'}</title>
<style>${ff}html,body{margin:0;background:${opts.player ? '#111' : '#000'}}</style></head><body><div id="root"></div>
<script>${rt}</script>
<script>
window.__ready=(async()=>{const s=${json};
if(s.fontFile){try{const f=new FontFace('MKF','url("'+s.fontFile+'")');await f.load();document.fonts.add(f)}catch(e){}}
try{await Promise.all((s._fonts||[]).map(f=>document.fonts.load(f.weight+' 40px "'+f.family+'"','가나')))}catch(e){}
window.MK_I=MK.build(s,document.getElementById('root'));await MK_I.ready;
await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
MK_I.seek(0);return{W:MK_I.W,H:MK_I.H,fps:MK_I.fps,duration:MK_I.duration,timeline:MK_I.timeline};})();
</script>${player}</body></html>`;
}

const PLAYER = `<style>#root{position:fixed;left:50%;top:calc(50% - 24px);transform-origin:0 0}#bar{position:fixed;left:0;right:0;bottom:0;height:48px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#000c;color:#eee;font:14px system-ui}#bar input{flex:1}#bar button{background:#333;color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer}</style>
<div id="bar"><button id="pp">❚❚</button><input id="sc" type="range" min="0" max="1000" value="0"><span id="tm">0.0s</span></div>
<script>(async()=>{const I=await window.__ready;const root=document.getElementById('root'),sc=document.getElementById('sc'),tm=document.getElementById('tm'),pp=document.getElementById('pp');
function fit(){const s=Math.min(innerWidth/I.W,(innerHeight-56)/I.H);root.style.transform='scale('+s+') translate(-50%,-50%)';}fit();addEventListener('resize',fit);
let play=true,t=0,last=performance.now();function loop(n){if(play){t+=(n-last)/1000;if(t>=I.duration)t=0;}last=n;MK_I.seek(t);sc.value=t/I.duration*1000;tm.textContent=t.toFixed(1)+'s / '+I.duration.toFixed(1)+'s';requestAnimationFrame(loop);}requestAnimationFrame(loop);
pp.onclick=()=>{play=!play;pp.textContent=play?'❚❚':'▶';};sc.oninput=()=>{t=sc.value/1000*I.duration;play=false;pp.textContent='▶';};
addEventListener('keydown',e=>{if(e.code==='Space'){pp.click();e.preventDefault();}});})();</script>`;

// ---------- browser ----------
function loadPW() {
  const names = ['playwright-core', 'playwright'];
  const roots = [path.join(KIT, 'node_modules'), path.join(KIT, '..', 'node_modules'), '/opt/npm-tools/node_modules'];
  try { roots.push(cp.execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()); } catch (e) { }
  for (const n of names) { try { return require(n); } catch (e) { } for (const r of roots) { try { return require(path.join(r, n)); } catch (e) { } } }
  console.error('x playwright not found. run: npm i --prefix ' + KIT + ' playwright-core'); process.exit(2);
}
function chromePath(pw) {
  const c = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];
  try { const p = pw.chromium.executablePath(); if (p && fs.existsSync(p)) return p; } catch (e) { }
  return c.find(p => fs.existsSync(p));
}
async function openPage(specFile, o, scale) {
  const { spec, missing } = loadSpec(specFile, 'file');
  if (o.fps) spec.fps = +o.fps;
  const pw = loadPW();
  const exe = chromePath(pw);
  const browser = await pw.chromium.launch({ executablePath: exe, args: ['--allow-file-access-from-files', '--font-render-hinting=none', '--hide-scrollbars', '--force-color-profile=srgb'] });
  const tmp = path.join(os.tmpdir(), 'mk-' + process.pid + '-' + Date.now() + '.html');
  fs.writeFileSync(tmp, pageHTML(spec));
  const mkPage = async () => {
    const page = await browser.newPage({ viewport: { width: 64, height: 64 }, deviceScaleFactor: scale || 1 });
    const cdp = await page.context().newCDPSession(page);
    const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
    await page.goto('file://' + tmp);
    const info = await page.evaluate(() => window.__ready).catch(e => { throw new Error((errs[0] || e.message)); });
    await page.setViewportSize({ width: info.W, height: info.H });
    await page.evaluate(() => MK_I.seek(0));
    // fast capture straight from the compositor
    const grab = async (fmt, q) => Buffer.from((await cdp.send('Page.captureScreenshot', fmt === 'png' ? { format: 'png', optimizeForSpeed: true } : { format: 'jpeg', quality: q, optimizeForSpeed: true })).data, 'base64');
    return { page, info, errs, grab };
  };
  const first = await mkPage();
  return { browser, spec, missing, tmp, mkPage, ...first, close: async () => { await browser.close(); try { fs.unlinkSync(tmp); } catch (e) { } } };
}

function printCheck(c, missing) {
  (missing || []).forEach(m => console.log('x missing file: ' + m));
  c.errors.forEach(e => console.log('x ' + e));
  c.warns.forEach(w => console.log('! ' + w));
  const n = c.errors.length + (missing || []).length;
  return n ? `check: ${n} error${n > 1 ? 's' : ''}${c.warns.length ? `, ${c.warns.length} warn` : ''}` : (c.warns.length ? `check: ${c.warns.length} warn` : 'check: ok');
}

function ffmpeg(args) {
  return cp.spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'ignore', 'pipe'] });
}
const waitProc = p => new Promise((res, rej) => { let err = ''; p.stderr.on('data', d => err += d); p.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg: ' + err.trim().split('\n').pop()))); });

// ---------- audio: narration over music with automatic ducking ----------
function probeDur(f) { try { return +cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`).toString().trim(); } catch (e) { return 0; } }
async function mixVoice(spec, out, duration) {
  const v = spec._voice, m = spec._audio && fs.existsSync(spec._audio) ? spec._audio : null;
  if (!fs.existsSync(v)) { console.log('x missing voice: ' + spec.voice); return; }
  const at = +(spec.voiceAt || 0), vd = probeDur(v), vEnd = at + vd;
  const base = spec.volume != null ? +spec.volume : 1, duck = spec.duck != null ? +spec.duck : .38, vv = spec.voiceVolume != null ? +spec.voiceVolume : 1.15;
  const fo = Math.max(0, duration - (spec.fadeOut != null ? +spec.fadeOut : 4)), fd = duration - fo;
  const ramp = .7, a1 = Math.max(0, at - ramp);
  const vol = `if(lt(t,${a1}),${base},if(lt(t,${at}),${base}-(t-${a1})/${ramp}*${base - duck},if(lt(t,${vEnd}),${duck},if(lt(t,${vEnd + 1.5}),${duck}+(t-${vEnd})/1.5*${base - duck},${base}))))`;
  const ms = Math.round(at * 1000);
  const fc = m ? `[1:a]atrim=0:${duration},apad,atrim=0:${duration},volume='${vol}':eval=frame,afade=t=in:d=0.3,afade=t=out:st=${fo}:d=${fd}[m];[2:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${ms}|${ms},volume=${vv}[v];[m][v]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[a]`
    : `[1:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${ms}|${ms},volume=${vv},apad,atrim=0:${duration}[a]`;
  const ins = m ? ['-i', m, '-i', v] : ['-i', v];
  await waitProc(ffmpeg(['-i', out + '.noaudio.mp4', ...ins, '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(duration), '-movflags', '+faststart', out]));
}

// ---------- Korean paper fonts (cached in <kit>/fonts, fetched once from npm @fontsource) ----------
const FONT_DIR = path.join(KIT, 'fonts');
const FONT_PKGS = [['@fontsource/gowun-batang', 'Gowun Batang', ['400', '700']], ['@fontsource/nanum-pen-script', 'Nanum Pen', ['400']]];
function fontFaces() {
  if (!fs.existsSync(FONT_DIR)) return [];
  const out = [];
  fs.readdirSync(FONT_DIR).forEach(f => { const m = f.match(/^(gowun-batang|nanum-pen-script)-korean-(\d+)-normal\.woff2?$/); if (m) out.push({ family: m[1] === 'gowun-batang' ? 'Gowun Batang' : 'Nanum Pen', weight: m[2], file: path.join(FONT_DIR, f) }); });
  return out;
}
function ensureFonts(force) {
  if (!force && fontFaces().length >= 3) return true;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mk-fonts-'));
  try {
    fs.mkdirSync(FONT_DIR, { recursive: true });
    for (const [pkg, , weights] of FONT_PKGS) {
      const tgz = cp.execSync(`npm pack ${pkg} --silent`, { cwd: tmp, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split('\n').pop();
      cp.execSync(`tar -xzf "${tgz}"`, { cwd: tmp });
      const base = pkg.split('/')[1];
      weights.forEach(w => { const f = `${base}-korean-${w}-normal.woff`, src = path.join(tmp, 'package', 'files', f); if (fs.existsSync(src)) fs.copyFileSync(src, path.join(FONT_DIR, f)); });
      fs.rmSync(path.join(tmp, 'package'), { recursive: true, force: true });
    }
    return fontFaces().length >= 3;
  } catch (e) { return false; } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
const usesPaper = spec => !!(spec.subs || JSON.stringify(spec.scenes || []).match(/"stage"|"strip"|"font":"(paper|hand)"/));

// ---------- commands ----------
async function cmdRender(file, o) {
  const t0 = Date.now();
  const preview = !!o.preview;
  const scale = o.scale ? +o.scale : preview ? .5 : 1;
  if (preview && !o.fps) o.fps = 15;
  const P = await openPage(file, o, scale);
  const chk = await P.page.evaluate(() => MK_I.check());
  const chkLine = printCheck(chk, P.missing);
  const { fps, duration, W, H } = P.info;
  const N = Math.max(1, Math.round(duration * fps));
  const out = path.resolve(o.out || file.replace(/\.(ya?ml|json)$/i, '') + (preview ? '.preview.mp4' : '.mp4'));
  const workers = Math.max(1, Math.min(+o.workers || Math.min(4, os.cpus().length), Math.ceil(N / 30)));
  const per = Math.ceil(N / workers);
  const hq = !!o.hq, crf = o.crf || (preview ? 28 : 18);
  const segs = [];
  const job = async (w) => {
    const a = w * per, b = Math.min(N, a + per); if (a >= b) return;
    const pg = w === 0 ? P : await P.mkPage();
    const seg = workers === 1 ? out : path.join(os.tmpdir(), `mk-seg-${process.pid}-${w}.mp4`);
    segs[w] = seg;
    const ff = ffmpeg(['-f', 'image2pipe', '-framerate', String(fps), '-c:v', hq ? 'png' : 'mjpeg', '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(fps), ...(workers === 1 && !(P.spec._audio || P.spec._voice) ? ['-movflags', '+faststart'] : []), seg]);
    const done = waitProc(ff);
    for (let f = a; f < b; f++) {
      await pg.page.evaluate(t => MK_I.seek(t), f / fps);
      const buf = await pg.grab(hq ? 'png' : 'jpeg', preview ? 80 : 94);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await done;
  };
  await Promise.all(Array.from({ length: workers }, (_, w) => job(w)));
  await P.close();
  if (workers > 1) {
    const list = path.join(os.tmpdir(), `mk-list-${process.pid}.txt`);
    fs.writeFileSync(list, segs.filter(Boolean).map(s => `file '${s}'`).join('\n'));
    const tmpOut = (P.spec._audio || P.spec._voice) ? out + '.noaudio.mp4' : out;
    await waitProc(ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', tmpOut]));
    segs.forEach(s => s && fs.existsSync(s) && fs.unlinkSync(s)); fs.unlinkSync(list);
    if (P.spec._audio || P.spec._voice) fs.renameSync(tmpOut, out + '.noaudio.mp4');
  } else if (P.spec._audio || P.spec._voice) fs.renameSync(out, out + '.noaudio.mp4');
  if (P.spec._voice) {
    await mixVoice(P.spec, out, duration);
    try { fs.unlinkSync(out + '.noaudio.mp4'); } catch (e) { }
  } else if (P.spec._audio) {
    if (!fs.existsSync(P.spec._audio)) console.log('x missing audio: ' + P.spec.audio);
    else {
      const vol = P.spec.volume != null ? P.spec.volume : 1, fo = Math.max(0, duration - 1.2);
      await waitProc(ffmpeg(['-i', out + '.noaudio.mp4', '-i', P.spec._audio, '-filter_complex', `[1:a]volume=${vol},apad,atrim=0:${duration},afade=t=in:d=0.3,afade=t=out:st=${fo}:d=1.2[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(duration), '-movflags', '+faststart', out]));
    }
    try { fs.unlinkSync(out + '.noaudio.mp4'); } catch (e) { }
  }
  const sz = (fs.statSync(out).size / 1048576).toFixed(1);
  console.log(`✓ ${path.relative(process.cwd(), out) || out} · ${Math.round(W * scale)}x${Math.round(H * scale)} ${fps}fps · ${duration.toFixed(1)}s ${N}f · ${sz}MB · ${((Date.now() - t0) / 1000).toFixed(0)}s · ${chkLine}`);
}

async function cmdCheck(file, o) {
  const P = await openPage(file, o, .25);
  const c = await P.page.evaluate(() => MK_I.check());
  await P.close();
  console.log(`${printCheck(c, P.missing)} · ${P.info.duration.toFixed(1)}s, ${P.info.timeline.length} scenes`);
  process.exitCode = c.errors.length || P.missing.length ? 1 : 0;
}

async function shots(P, times, outs) {
  for (let i = 0; i < times.length; i++) {
    await P.page.evaluate(t => MK_I.seek(t), times[i]);
    await P.page.screenshot({ path: outs[i], type: 'png' });
  }
}
async function cmdSheet(file, o) {
  const scale = o.scale ? +o.scale : .3;
  const P = await openPage(file, o, scale);
  const c = await P.page.evaluate(() => MK_I.check());
  const times = o.t ? String(o.t).split(',').map(Number) : P.info.timeline.map(s => s.steady);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mk-sheet-'));
  const files = times.map((_, i) => path.join(dir, `s${String(i).padStart(3, '0')}.png`));
  await shots(P, times, files);
  await P.close();
  const n = times.length, cols = Math.min(n, P.info.W > P.info.H ? 3 : 5), rows = Math.ceil(n / cols);
  const out = path.resolve(o.out || file.replace(/\.(ya?ml|json)$/i, '') + '.sheet.png');
  await waitProc(ffmpeg(['-framerate', '1', '-i', path.join(dir, 's%03d.png'), '-vf', `tile=${cols}x${rows}:padding=6:margin=6:color=0x777777`, '-frames:v', '1', '-update', '1', out]));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`✓ ${path.relative(process.cwd(), out)} · ${n} frames @ ${times.map(t => t.toFixed(1)).join(',')}s · ${printCheck(c, P.missing)}`);
}
async function cmdStill(file, o) {
  const P = await openPage(file, o, o.scale ? +o.scale : .5);
  const times = String(o.t || '0').split(',').map(Number);
  const base = (o.out || file.replace(/\.(ya?ml|json)$/i, '') + '.still.png');
  const outs = times.map((t, i) => times.length === 1 ? base : base.replace(/\.png$/i, '') + `-${t}s.png`);
  await shots(P, times, outs);
  await P.close();
  console.log('✓ ' + outs.join(' '));
}
function cmdHtml(file, o) {
  const { spec, missing } = loadSpec(file, 'inline');
  const out = path.resolve(o.out || file.replace(/\.(ya?ml|json)$/i, '') + '.html');
  fs.writeFileSync(out, pageHTML(spec, { player: true, title: o.title || path.basename(file).replace(/\.\w+$/, '') }));
  missing.forEach(m => console.log('x missing file: ' + m));
  console.log(`✓ ${path.relative(process.cwd(), out)} · ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
}
async function cmdInfo(file, o) {
  const P = await openPage(file, o, .25);
  await P.close();
  console.log(`${P.info.W}x${P.info.H} ${P.info.fps}fps ${P.info.duration.toFixed(2)}s`);
  P.info.timeline.forEach((s, i) => console.log(`S${i + 1} @${s.start}s dur ${s.dur}s${s.tr !== 'none' ? ' tr ' + s.tr : ''}`));
}
function cmdHelp(topic) {
  const ref = fs.readFileSync(path.join(KIT, 'REFERENCE.md'), 'utf8');
  const secs = ref.split(/\n(?=## )/);
  if (!topic) { console.log('topics: ' + secs.filter(s => s.startsWith('## ')).map(s => s.slice(3).split('\n')[0].split(' ')[0]).join(', ')); return; }
  const hit = secs.filter(s => s.startsWith('## ') && s.slice(3).split('\n')[0].toLowerCase().includes(topic.toLowerCase()));
  console.log(hit.length ? hit.join('\n').trim() : 'no topic: ' + topic);
}

(async () => {
  const o = parseArgs(process.argv.slice(2));
  const [cmd, file] = o._;
  try {
    if (!cmd || cmd === '-h' || cmd === '--help') return console.log(USAGE);
    if (cmd === 'help') return cmdHelp(file);
    if (cmd === 'fonts') return console.log(ensureFonts(true) ? '✓ fonts: ' + fontFaces().map(f => f.family + ' ' + f.weight).join(', ') : 'x could not fetch fonts (npm registry unreachable?)');
    if (!file || !fs.existsSync(file)) { console.error('x spec not found: ' + file); process.exit(2); }
    const f = { render: cmdRender, check: cmdCheck, sheet: cmdSheet, still: cmdStill, html: cmdHtml, info: cmdInfo }[cmd];
    if (!f) return console.log(USAGE);
    await f(file, o);
  } catch (e) { console.error('x ' + (e && e.message ? e.message.split('\n')[0] : e)); process.exit(1); }
})();
