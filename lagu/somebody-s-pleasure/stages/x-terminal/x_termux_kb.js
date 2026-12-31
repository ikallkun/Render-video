// HAIKAL Edition — Stage X: Termux + Gboard → transisi A (tanpa flying bar) → loading v1.
// Deterministic: window.seek(t) renders any time; window.TIMELINE exposes all key times.
// Konfigurasi lagu lewat query string (diisi stages/x-terminal/render_stage_x.mjs dari choreography.js):
//   ?title=…&artist=…&duration=60&bpm=128&lines=14&shots=63&frames=3600&fps=60&output=…mp4&chunks=12
const $ = (id) => document.getElementById(id);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const easeIn = (u) => u * u * u;
const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a, b, u) => a + (b - a) * u;
const blink = (t) => (Math.floor(t / 0.55) % 2 === 0 ? '1' : '0');

const Q = new URLSearchParams(location.search);
const qs = (k, d) => { const v = Q.get(k); return v != null && v !== '' ? v : d; };
const CFG = {
  title: qs('title', 'Contoh Lagu'),
  artist: qs('artist', 'Nama Artis'),
  duration: Number(qs('duration', 13)),
  bpm: Number(qs('bpm', 96)),
  lines: Number(qs('lines', 4)),
  shots: Number(qs('shots', 20)),
  frames: Number(qs('frames', 780)),
  fps: Number(qs('fps', 60)),
  chunks: Number(qs('chunks', 12)),
  output: qs('output', 'contoh_lagu_1080x1920_60fps.mp4'),
};
const CMD1 = 'node buat-video "' + CFG.title + '"';
const CMD2 = 'buka output/' + CFG.output;
const SPIN = ['◐', '◓', '◑', '◒'];
const KB_TOTAL = 726;
const PROMPT = '<span class="ok">haikal@studio</span>:<span class="cy">~/lagu</span> <span class="fill">$</span>';

/* ═══════════════ Typing generator (deterministic, human-ish rhythm) ═══════════════ */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function infoFor(ch) {
  if (ch === ' ') return { key: 'space', popup: false, gapExtra: 0.035 };
  if (/[a-z]/.test(ch)) return { key: ch, popup: ch, gapExtra: 0 };
  if (/[A-Z]/.test(ch)) return { key: ch.toLowerCase(), popup: ch, gapExtra: 0.10, shift: true };
  if (/[0-9]/.test(ch)) return { key: 'n' + ch, popup: ch, gapExtra: 0.012 };
  const map = {
    '-': { key: 'h', popup: '-', dur: 0.19, gapExtra: 0.055 },
    '"': { key: 'x', popup: '"', dur: 0.19, gapExtra: 0.055 },
    "'": { key: 'g', popup: "'", dur: 0.19, gapExtra: 0.055 },
    '’': { key: 'g', popup: '’', dur: 0.19, gapExtra: 0.055 },
    '_': { key: 'f', popup: '_', dur: 0.19, gapExtra: 0.055 },
    '.': { key: '.', popup: false, gapExtra: 0.012 },
    '/': { key: '/', popup: '/', slash: true, gapExtra: 0.245 },
  };
  if (!map[ch]) throw new Error('no key mapping for: ' + ch);
  return map[ch];
}
function buildTyping(cmd, start, { base, jitter, seed }) {
  const rnd = rng(seed);
  const events = [];
  let T = start;
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    const inf = infoFor(ch);
    if (i > 0) {
      const prev = infoFor(cmd[i - 1]);
      let gap = base + (rnd() * 2 - 1) * jitter + inf.gapExtra;
      if (prev.slash) gap += 0.045;
      T += Math.max(0.088, gap);
    }
    events.push({
      i, ch, T, key: inf.key, popup: inf.popup,
      slash: !!inf.slash, shift: !!inf.shift, layer: inf.slash ? 'S' : 'L',
    });
  }
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const inf = infoFor(ev.ch);
    const nextT = i + 1 < events.length ? events[i + 1].T : ev.T + 0.17;
    ev.dur = Math.min(inf.dur || 0.125, Math.max(0.07, nextT - ev.T - 0.02));
    ev.commit = ev.T + 0.025;
    if (ev.slash) {
      ev.q123 = { from: ev.T - 0.185, to: ev.T - 0.085 };
      ev.symOn = ev.T - 0.135;
      ev.symOff = ev.T + 0.105;
    }
  }
  return { events, lastCommit: events[events.length - 1].commit };
}

/* ═══════════════ Timeline ═══════════════ */
const T1 = buildTyping(CMD1, 0.96, { base: 0.122, jitter: 0.024, seed: 7 });
const TL = {};
TL.type1Start = 0.96;
TL.last1 = T1.lastCommit;
TL.kbUp1 = [0.56, 0.86];
TL.enter1 = TL.last1 + 0.34;
TL.kbDown1 = [TL.enter1 + 0.07, TL.enter1 + 0.33];
const L0 = TL.enter1 + 0.39;

const LOGS = (() => {
  const logs = [];
  let cur = L0;
  const add = (key, label, dots, value, dur) => {
    const row = { key, label, dots, value, start: cur, done: cur + dur };
    row.dimAt = row.done + 0.09;
    cur = row.dimAt;
    logs.push(row);
    return row;
  };
  add('audio', 'membaca audio', '··········', CFG.duration + ' dtk · <span class="cy">' + CFG.bpm + ' bpm</span>', 0.34);
  add('lirik', 'membaca lirik mp4', '······', CFG.lines + ' baris', 0.28);
  add('koreo', 'menyusun koreografi', '····', CFG.shots + ' shot', 0.28);
  add('mesin', 'mesin render siap', '······', 'WebGL2 · ' + CFG.chunks + 'x', 0.30);
  const rStart = cur;
  const rDone = rStart + 1.86;
  const render = { key: 'render', label: 'render frame', dots: '···········', value: '1080x1920@' + CFG.fps, start: rStart, done: rDone, dimAt: rDone + 0.10 };
  const bar = { key: 'bar', start: rStart, done: rDone, dimAt: rDone + 0.10 };
  logs.push(render, bar);
  cur = rDone + 0.10;
  add('merge', 'merge + verifikasi', '·····', CFG.frames + ' frame', 0.27);
  const selesai = add('selesai', 'selesai', '······', 'output/' + CFG.output, 0.23);
  selesai.dimAt = null;
  return { all: logs, selesaiDone: selesai.done, renderStart: rStart, renderDone: rDone };
})();
const BAR = { start: LOGS.renderStart, done: LOGS.renderDone, dur: LOGS.renderDone - LOGS.renderStart };

TL.prompt2 = LOGS.selesaiDone + 0.18;
TL.kbUp2 = [TL.prompt2 + 0.05, TL.prompt2 + 0.33];
TL.type2Start = TL.prompt2 + 0.46;
const T2 = buildTyping(CMD2, TL.type2Start, { base: 0.108, jitter: 0.022, seed: 21 });
TL.last2 = T2.lastCommit;
TL.enter2 = TL.last2 + 0.34;
TL.kbDown2 = [TL.enter2 + 0.02, TL.enter2 + 0.28];
TL.zoom = TL.enter2 + 0.14;
TL.photoT = TL.last2 + 0.16;
// Transisi A (tanpa C): zoom/bloom + flash → loading v1 fade-in → bar 0 → 16%.
TL.loadFade = TL.zoom + 0.50;     // loading v1 mulai fade-in
TL.loadBarStart = TL.zoom + 0.77; // bar loading mulai naik
TL.loadBarEnd = TL.zoom + 2.02;   // bar mencapai 16%
TL.loadEndPct = 16;               // stage loading melanjutkan 16% → 100%
TL.duration = TL.zoom + 2.16;
window.TIMELINE = TL;
window.LOGS = LOGS.all;
window.CFG = CFG;
window.T1_EVENTS = T1.events;
window.T2_EVENTS = T2.events;

/* ═══════════════ Keyboard DOM ═══════════════ */
const SVG = {
  shift: '<svg width="50" height="50" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M24 8L7 26h9.5v13h15V26H41z"/></svg>',
  back: '<svg width="56" height="44" viewBox="0 0 54 42" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"><path d="M20 5h26a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H20L4 21z"/><path d="M27 14l13 14M40 14L27 28"/></svg>',
  globe: '<svg width="54" height="54" viewBox="0 0 54 54" fill="none" stroke="currentColor" stroke-width="4.2"><circle cx="27" cy="27" r="22"/><ellipse cx="27" cy="27" rx="10" ry="22"/><path d="M5.5 27h43M9.5 15h35M9.5 39h35"/></svg>',
  enter: '<svg width="52" height="52" viewBox="0 0 52 52" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M42 11v19a7 7 0 0 1-7 7H14"/><path d="M24 26L13 37l11 11"/></svg>',
};
const ROW_NUM = '1234567890'.split('');
const ROW_Q = [['q', '%'], ['w', '`'], ['e', '|'], ['r', '='], ['t', '['], ['y', ']'], ['u', '<'], ['i', '>'], ['o', '{'], ['p', '}']];
const ROW_A = [['a', '@'], ['s', '#'], ['d', '$'], ['f', '_'], ['g', '&'], ['h', '-'], ['j', '+'], ['k', '('], ['l', ')']];
const ROW_Z = [['z', '*'], ['x', '"'], ['c', "'"], ['v', ':'], ['b', ';'], ['n', '!'], ['m', '?']];
const SYM_R2 = '@ # $ _ & - + ( ) /'.split(' ');
const SYM_R3 = ['*', '"', "'", ':', ';', '!', '?', '=', '\\'];
const SYM_R4 = ['~', '`', '|', '^', '[', ']', '•'];

function mkKey(id, o) {
  const el = document.createElement('div');
  el.className = 'key' + (o.cls ? ' ' + o.cls : '');
  el.dataset.id = id;
  if (o.sub != null) {
    const s = document.createElement('span'); s.className = 'sub'; s.textContent = o.sub; el.appendChild(s);
  }
  if (o.svg) el.insertAdjacentHTML('beforeend', o.svg);
  else { const l = document.createElement('span'); l.className = 'kl'; l.textContent = o.m; el.appendChild(l); }
  return el;
}
function row(cls, keys) {
  const r = document.createElement('div'); r.className = 'kr ' + cls;
  keys.forEach((k) => r.appendChild(k));
  return r;
}
function buildLetters() {
  const L = document.createElement('div'); L.className = 'layer on'; L.dataset.layer = 'L';
  L.appendChild(row('r1 g10', ROW_NUM.map((d) => mkKey('L:n' + d, { m: d }))));
  L.appendChild(row('r2 g10', ROW_Q.map(([k, s]) => mkKey('L:' + k, { m: k, sub: s }))));
  L.appendChild(row('r3 g9', ROW_A.map(([k, s]) => mkKey('L:' + k, { m: k, sub: s }))));
  L.appendChild(row('r4', [
    mkKey('L:shift', { svg: SVG.shift, cls: 'sp w126' }),
    ...ROW_Z.map(([k, s]) => mkKey('L:' + k, { m: k, sub: s, cls: 'grow7' })),
    mkKey('L:back', { svg: SVG.back, cls: 'sp w132' }),
  ]));
  L.appendChild(row('r5', [
    mkKey('L:?123', { m: '?123', cls: 'sp pill w118' }),
    mkKey('L:,', { m: ',', cls: 'bare w104' }),
    mkKey('L:globe', { svg: SVG.globe, cls: 'sp w112' }),
    mkKey('L:space', { m: 'Indonesia', cls: 'space' }),
    mkKey('L:.', { m: '.', cls: 'bare w104' }),
    mkKey('L:enter', { svg: SVG.enter, cls: 'enter w144' }),
  ]));
  return L;
}
function buildSymbols() {
  const S = document.createElement('div'); S.className = 'layer'; S.dataset.layer = 'S';
  S.appendChild(row('r1 g10', ROW_NUM.map((d) => mkKey('S:n' + d, { m: d }))));
  S.appendChild(row('r2 g10', SYM_R2.map((c) => mkKey('S:' + c, { m: c }))));
  S.appendChild(row('r3 g9', SYM_R3.map((c) => mkKey('S:' + c, { m: c }))));
  S.appendChild(row('r4', [
    mkKey('S:ABC', { m: 'ABC', cls: 'sp pill w126' }),
    ...SYM_R4.map((c) => mkKey('S:' + c, { m: c, cls: 'grow7' })),
    mkKey('S:back', { svg: SVG.back, cls: 'sp w132' }),
  ]));
  S.appendChild(row('r5', [
    mkKey('S:ABC2', { m: 'ABC', cls: 'sp pill w118' }),
    mkKey('S:,', { m: ',', cls: 'bare w104' }),
    mkKey('S:globe', { svg: SVG.globe, cls: 'sp w112' }),
    mkKey('S:space', { m: 'Indonesia', cls: 'space' }),
    mkKey('S:.', { m: '.', cls: 'bare w104' }),
    mkKey('S:enter', { svg: SVG.enter, cls: 'enter w144' }),
  ]));
  return S;
}

const keyEls = {};
let layerL, layerS;
function initLoading() {
  const lv = window.LoadingV1;
  lv.buildBlocks($('lblocks'));
  $('ltitle').textContent = CFG.title.toUpperCase();
  $('lartist').textContent = CFG.artist;
  $('lpromptTitle').textContent = '"' + CFG.title + '"';
  lv.fitTitle($('ltitle'));
  window.__loading = { title: $('ltitle').textContent, artist: $('lartist').textContent, blocks: $('lblocks').children.length };
}
function setup() {
  const host = $('kbLayers');
  layerL = buildLetters(); layerS = buildSymbols();
  host.appendChild(layerL); host.appendChild(layerS);
  document.querySelectorAll('[data-r]').forEach((el) => { rows[el.getAttribute('data-r')] = el; });
  document.querySelectorAll('.key[data-id]').forEach((el) => { keyEls[el.dataset.id] = el; });
  initLoading();
}
// Baris terminal panjang (judul / nama output) otomatis mengecil agar tidak terpotong.
function fitRow(el, basePx = 30) {
  el.style.fontSize = '';
  let fs = basePx;
  while (el.scrollWidth > el.clientWidth && fs > 19) { fs -= 1; el.style.fontSize = fs + 'px'; }
}
const rows = {};
const keyPos = {};
function measurePos(el) {
  let x = 0, y = 0, n = el;
  const phone = $('phone');
  while (n && n !== phone) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/* ═══════════════ Rendering helpers ═══════════════ */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function typedCount(events, t) {
  let n = 0;
  for (const ev of events) if (ev.commit <= t) n++; else break;
  return n;
}
function logRowHTML(r, t) {
  if (t >= r.done) {
    const vOp = easeOut(clamp01((t - r.done) / 0.18));
    return `<span class="ok">✓</span> ${r.label} <span class="dots">${r.dots}</span> <span style="opacity:${vOp.toFixed(3)}">${r.value}</span>`;
  }
  const sp = SPIN[Math.floor((t - r.start) / 0.12) % 4];
  return `<span class="yl">${sp}</span> ${r.label} <span class="dots">${r.dots}</span>`;
}
function barRowHTML(t) {
  const p = clamp01((t - BAR.start) / BAR.dur);
  const n = Math.floor(p * 20 + 1e-6);
  const blocks = `<span data-blocks><span class="fill">${'▰'.repeat(n)}</span><span class="empt">${'▱'.repeat(20 - n)}</span></span>`;
  const pct = Math.round(p * 100) + '%';
  const etaSec = Math.max(0, Math.ceil((1 - p) * BAR.dur));
  const eta = 'ETA 00:' + String(etaSec).padStart(2, '0');
  return `    ${blocks}  <span class="pct">${pct}</span>  <span class="dm">${eta}</span>`;
}
function kbLevel(t) {
  const segs = [[TL.kbUp1, 'up'], [TL.kbDown1, 'down'], [TL.kbUp2, 'up'], [TL.kbDown2, 'down']];
  let v = 0;
  for (const [r, mode] of segs) {
    const a = r[0], b = r[1];
    if (t >= b) v = mode === 'up' ? 1 : 0;
    else if (t > a) {
      const u = (t - a) / (b - a);
      return mode === 'up' ? easeOut(u) : 1 - easeInOut(u);
    }
    else break;
  }
  return v;
}

let prevDown = [];
let cur = null;

window.seek = function (t) {
  const photo = !!window.__photo;
  if (!cur) {
    setup();
    Object.keys(keyEls).forEach((id) => { keyPos[id] = measurePos(keyEls[id]); });
    cur = { xr: null, final: false };
  }
  const root = document.querySelector('[data-root]');
  const flash = $('flash'), overlay = $('load');
  const lcenter = $('lcenter'), lprompt = $('lprompt'), lbar = $('lbar'), lstatus = $('lstatus');
  const lpct = $('lpct'), lcur2 = $('lcur2'), lstatusText = $('lstatusText');
  const kbwrap = $('kbwrap'), extra = $('extrakeys'), bubbleEl = $('bubble'), bubbleL = $('bubbleL');

  const zt = t - TL.zoom;
  if (zt >= 0) {
    // ── Transisi A saja (TANPA flying bar C): terminal zoom/bloom + flash → loading v1 fade-in ──
    if (!cur.final) { paintFinalTerminal(); cur.final = true; }
    kbwrap.style.transform = 'translateY(' + KB_TOTAL + 'px)';
    extra.style.bottom = '0px';
    bubbleEl.style.display = 'none';
    if (!cur.xr) {
      const r = measurePos(rows.bar.querySelector('[data-blocks]'));
      cur.xr = { left: r.x, top: r.y + r.h * 0.1, width: r.w, height: r.h * 0.8 };
    }
    const xr = cur.xr;
    rows.bar.style.visibility = 'hidden';

    // terminal zoom-in ke arah bar + bloom lembut
    const u = clamp01(zt / 0.40);
    const e = easeIn(u);
    root.style.transformOrigin = ((xr.left + xr.width / 2) / 1080 * 100).toFixed(2) + '% ' + ((xr.top + xr.height / 2) / 1920 * 100).toFixed(2) + '%';
    root.style.transform = 'scale(' + (1 + 1.1 * e).toFixed(4) + ')';
    root.style.opacity = String(1 - e * 0.96);
    root.style.filter = 'blur(' + (10 * e).toFixed(2) + 'px) brightness(' + (1 + 0.8 * e).toFixed(2) + ')';

    // white flash halus saat handoff
    const fu = clamp01((zt - 0.04) / 0.50);
    flash.style.opacity = (Math.sin(fu * Math.PI) * 0.40).toFixed(3);

    // loading v1 fade-in; progress mulai 0 → 16% (stage loading melanjutkan 16% → 100%)
    overlay.style.opacity = '1';
    const ut = easeOut(clamp01((zt - 0.50) / 0.42));
    lcenter.style.opacity = String(ut);
    lcenter.style.transform = 'translateY(' + ((1 - ut) * 18).toFixed(2) + 'px)';
    lprompt.style.opacity = String(easeOut(clamp01((zt - 0.62) / 0.36)));
    lbar.style.opacity = String(easeOut(clamp01((zt - 0.64) / 0.34)));
    lstatus.style.opacity = String(easeOut(clamp01((zt - 0.98) / 0.36)));
    lcur2.style.opacity = '1';
    const fp = TL.loadEndPct * easeOut(clamp01((zt - 0.77) / 1.25));
    const shown = LoadingV1.paintBlocks($('lblocks'), fp);
    lpct.textContent = shown + '%';
    lstatusText.textContent = LoadingV1.stepText(fp / 100);
    return;
  }

  // reset transisi (kembali ke fase terminal)
  cur.final = false;
  root.style.transform = 'none'; root.style.opacity = '1'; root.style.filter = 'none'; root.style.transformOrigin = '50% 50%';
  flash.style.opacity = '0';
  overlay.style.opacity = '0';
  lcenter.style.opacity = '0'; lcenter.style.transform = 'none';
  lprompt.style.opacity = '0'; lbar.style.opacity = '0'; lstatus.style.opacity = '0'; lcur2.style.opacity = '0';

  // ── keyboard posisi ──
  const kb = kbLevel(t);
  kbwrap.style.transform = 'translateY(' + (KB_TOTAL * (1 - kb)).toFixed(2) + 'px)';
  extra.style.bottom = (KB_TOTAL * kb).toFixed(2) + 'px';

  // ── layer ?123 (khusus '/') ──
  let sym = false;
  for (const ev of T2.events) if (ev.slash && t >= ev.symOn && t < ev.symOff) sym = true;
  layerL.classList.toggle('on', !sym);
  layerS.classList.toggle('on', sym);

  // ── tombol ditekan + bubble popup ──
  const down = new Set();
  let bub = null;
  let shiftAct = false;
  for (const ev of T1.events.concat(T2.events)) {
    if (t >= ev.T - 0.004 && t < ev.T + ev.dur) {
      down.add((ev.layer || 'L') + ':' + ev.key);
      if (ev.popup) bub = ev;
    }
    if (ev.slash && t >= ev.q123.from && t < ev.q123.to) down.add('L:?123');
    if (ev.shift && t >= ev.T - 0.11 && t < ev.T + 0.07) shiftAct = true;
  }
  for (const et of [TL.enter1, TL.enter2]) if (t >= et - 0.004 && t < et + 0.15) down.add('L:enter');
  for (const id of prevDown) if (!down.has(id) && keyEls[id]) keyEls[id].classList.remove('down');
  for (const id of down) if (keyEls[id]) keyEls[id].classList.add('down');
  prevDown = Array.from(down);
  keyEls['L:shift'].classList.toggle('act', shiftAct);
  keyEls['L:shift'].classList.toggle('down', shiftAct);

  if (bub && kb > 0.86) {
    const pos = keyPos[(bub.layer || 'L') + ':' + bub.key];
    const rise = easeOut(clamp01((t - bub.T) / 0.06));
    const bx = pos.x - 70;
    const by = pos.y - 172 + (1 - rise) * 8;
    bubbleEl.style.display = 'block';
    bubbleEl.style.transform = 'translate(' + bx.toFixed(2) + 'px,' + by.toFixed(2) + 'px)';
    bubbleL.textContent = bub.popup;
  } else {
    bubbleEl.style.display = 'none';
  }

  // ── terminal: cmd1 ──
  const n1 = typedCount(T1.events, t);
  let cur1 = '';
  if (t < TL.enter1) {
    const op = photo ? '1' : (t >= TL.type1Start - 0.06 ? '1' : blink(t));
    cur1 = '<span class="cur" style="opacity:' + op + '"></span>';
  }
  rows.cmd1.innerHTML = PROMPT + ' ' + esc(CMD1.slice(0, n1)) + cur1;
  fitRow(rows.cmd1);

  // ── terminal: log rows ──
  for (const lg of LOGS.all) {
    if (lg.key === 'bar') continue;
    const el = rows[lg.key];
    if (t < lg.start) { el.style.visibility = 'hidden'; el.style.opacity = '0'; continue; }
    el.style.visibility = 'visible';
    const o = easeOut(clamp01((t - lg.start) / 0.18));
    const dim = lg.dimAt ? 1 - 0.28 * clamp01((t - lg.dimAt) / 0.25) : 1;
    el.style.opacity = (o * dim).toFixed(3);
    el.style.transform = 'translateY(' + ((1 - o) * 9).toFixed(2) + 'px)';
    el.innerHTML = '  ' + logRowHTML(lg, t);
    fitRow(el);
  }
  // bar row
  {
    const el = rows.bar;
    if (t < BAR.start) { el.style.visibility = 'hidden'; el.style.opacity = '0'; }
    else {
      el.style.visibility = 'visible';
      const o = easeOut(clamp01((t - BAR.start) / 0.18));
      const dim = 1 - 0.28 * clamp01((t - BAR.done - 0.10) / 0.25);
      el.style.opacity = (o * dim).toFixed(3);
      el.style.transform = 'translateY(' + ((1 - o) * 9).toFixed(2) + 'px)';
      el.innerHTML = barRowHTML(t);
      fitRow(el);
    }
  }

  // ── terminal: prompt baru + cmd2 (satu baris, seperti prompt asli) ──
  const p2o = easeOut(clamp01((t - TL.prompt2) / 0.16));
  const n2 = typedCount(T2.events, t);
  let cur2 = '';
  if (t >= TL.prompt2 && t < TL.enter2) {
    const op = photo ? '1' : (t >= TL.type2Start - 0.05 ? '1' : blink(t));
    cur2 = '<span class="cur" style="opacity:' + op + '"></span>';
  }
  rows.cmd2.innerHTML = (t >= TL.prompt2 ? PROMPT + ' ' + esc(CMD2.slice(0, n2)) : '') + cur2;
  fitRow(rows.cmd2);
  rows.cmd2.style.opacity = p2o.toFixed(3);
  rows.cmd2.style.transform = 'translateY(' + ((1 - p2o) * 8).toFixed(2) + 'px)';
};

// State terminal lengkap (dipakai saat seek langsung ke fase transisi, tanpa bergantung frame sebelumnya).
function paintFinalTerminal() {
  rows.cmd1.innerHTML = PROMPT + ' ' + esc(CMD1);
  fitRow(rows.cmd1);
  for (const lg of LOGS.all) {
    if (lg.key === 'bar') continue;
    const el = rows[lg.key];
    el.style.visibility = 'visible';
    el.style.opacity = lg.dimAt ? '0.72' : '1';
    el.style.transform = 'none';
    el.innerHTML = '  ' + logRowHTML(lg, lg.done + 10);
    fitRow(el);
  }
  rows.bar.style.visibility = 'visible';
  rows.bar.style.opacity = '1';
  rows.bar.style.transform = 'none';
  rows.bar.innerHTML = barRowHTML(BAR.done + 10);
  rows.cmd2.innerHTML = PROMPT + ' ' + esc(CMD2);
  rows.cmd2.style.opacity = '1';
  rows.cmd2.style.transform = 'none';
  fitRow(rows.cmd2);
}
window.__photo = false;
window.__ready = true;
