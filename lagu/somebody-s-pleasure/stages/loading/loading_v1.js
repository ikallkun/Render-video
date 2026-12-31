// HAIKAL Edition — Stage Loading v1 mandiri (Terminal Boot + block progress bar).
// Progress 0% → 100% linear mengikuti detik intro lagu, tanpa hold.
// Query config (diisi render_stage_loading.mjs): ?title=…&artist=…&start=0&dur=4.6&hold=0
const $ = (id) => document.getElementById(id);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const Q = new URLSearchParams(location.search);
const qs = (k, d) => { const v = Q.get(k); return v != null && v !== '' ? v : d; };
const CFG = {
  title: qs('title', 'Contoh Lagu'),
  artist: qs('artist', 'Nama Artis'),
  start: Number(qs('start', 0)),
  dur: Number(qs('dur', 4.6)),
  hold: Number(qs('hold', 0)),
  fps: Number(qs('fps', 60)),
};

// Progress linear: tiap detik intro = persentase yang sama (0 dtk = 0%, 4,6 dtk = 100%).
const TL = {
  start: CFG.start,
  dur: CFG.dur,
  hold: CFG.hold,
  total: CFG.dur + CFG.hold,
  pctAt(t) { return CFG.start + (100 - CFG.start) * clamp01(t / CFG.dur); },
};
window.TL = TL;
window.CFG = CFG;

let cur = null;
window.seek = function (t) {
  if (!cur) {
    const lv = window.LoadingV1;
    lv.buildBlocks($('lblocks'));
    $('ltitle').textContent = CFG.title.toUpperCase();
    $('lartist').textContent = CFG.artist;
    $('lpromptTitle').textContent = '"' + CFG.title + '"';
    lv.fitTitle($('ltitle'));
    cur = { lv };
  }
  const tt = Math.max(0, Math.min(TL.total, Number(t) || 0));
  const pct = TL.pctAt(tt);
  const shown = cur.lv.paintBlocks($('lblocks'), pct);
  $('lpct').textContent = shown + '%';
  $('lstatusText').textContent = cur.lv.stepText(shown / 100);
  $('lcenter').style.opacity = '1';
  $('lcenter').style.transform = 'none';
  $('lprompt').style.opacity = '1';
  $('lbar').style.opacity = '1';
  $('lstatus').style.opacity = '1';
  $('lcur2').style.opacity = '1';
  $('flash').style.opacity = '0';
};
window.__ready = true;
