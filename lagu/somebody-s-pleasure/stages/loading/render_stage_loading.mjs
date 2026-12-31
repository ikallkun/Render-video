#!/usr/bin/env node
// Render STAGE LOADING v1 mandiri — melanjutkan bar dari akhir stage X (default 16%) → 100% → hold.
// Sambungkan setelah clip stage X: 16% terakhir sama persis (judul, artis, blok, status, posisi).
//
//   node stages/loading/render_stage_loading.mjs                               # produksi 1080×1920@60 (total 4.6 dtk = intro lagu)
//   node stages/loading/render_stage_loading.mjs --size=540 --fps=24 --limit=3 # quick preview / uji sambungan
// Opsi: --size=1080|540  --fps=60  --start=16  --dur=3.1  --hold=1.5  --limit=0  --out=…  --sheet=1|0
// Catatan lagu ini: total 4,6 dtk dipilih agar sama dengan intro instrumental
// (audio master 0–4,6 dtk diputar selama Loading; master lalu lanjut dari lirik pertama).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { META } from '../../choreography.js';
import { parseArgs, hms, openStage, setStageSize, renderClip, makeSheet, probeFile } from '../shared/stage_render.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, 'out');
const FRAMES_ROOT = '/tmp/opencode/haikal_stage_loading_frames';
const opt = parseArgs(process.argv.slice(2), { size: 1080, fps: 60, start: 16, dur: 3.1, hold: 1.5, limit: 0, out: '', sheet: 1 });

const S = Number(opt.size) === 540 ? 540 : 1080;
const H = S === 540 ? 960 : 1920;
const FPS = Math.max(1, Number(opt.fps) || 60);
const query = {
  title: META.songTitle || 'Judul Lagu',
  artist: META.artist || '',
  start: Number(opt.start), dur: Number(opt.dur), hold: Number(opt.hold), fps: 60,
};
fs.mkdirSync(OUT_DIR, { recursive: true });
const CLIP_FILE = opt.out ? path.resolve(opt.out) : path.join(OUT_DIR, `loading_v1_${S}x${H}_${FPS}fps.mp4`);
const SHEET_FILE = path.join(OUT_DIR, `sheet_loading_${S}p.jpg`);

console.log(`LOADING v1 — "${query.title}" · ${query.artist} · ${query.start}% → 100% dalam ${query.dur}s + hold ${query.hold}s`);

const { browser, page, errs } = await openStage(path.join(__dirname, 'loading_v1.html'), {
  viewport: S === 540 ? { width: 560, height: 980 } : { width: 1080, height: 1920 },
  query, expect: 'window.__ready === true && window.TL',
});
await setStageSize(page, S);
const TL = await page.evaluate(() => window.TL);
const fullFrames = Math.ceil(TL.total * FPS - 1e-6);
const frames = opt.limit > 0 ? Math.min(fullFrames, Math.round(Number(opt.limit) * FPS)) : fullFrames;
const dur = frames / FPS;
console.log(`TIMELINE  total=${TL.total.toFixed(2)}s  frames=${frames}@${FPS}fps (${dur.toFixed(2)}s)`);
const t0 = Date.now();
await renderClip({ page, fps: FPS, frames, framesDir: path.join(FRAMES_ROOT, 'mp4'), outFile: CLIP_FILE, width: S, height: H });
console.log(`OK clip   ${path.relative(process.cwd(), CLIP_FILE)}  ${frames} frames  ${dur.toFixed(2)}s  ${(fs.statSync(CLIP_FILE).size / 1024).toFixed(0)} KB  (${hms((Date.now() - t0) / 1000)})  [${probeFile(CLIP_FILE)}]`);

if (opt.sheet && Number(opt.limit) === 0) {
  const D = TL.dur, T = TL.total;
  const times = [0, D * 0.18, D * 0.38, D * 0.58, D * 0.78, D * 0.93, T - 0.05]
    .map((t) => +Math.max(0, Math.min(dur - 0.02, t)).toFixed(2))
    .filter((t, i, a) => i === 0 || t - a[i - 1] > 0.04);
  await makeSheet({ page, times, outFile: SHEET_FILE, tmpDir: path.join(FRAMES_ROOT, 'sheet') });
  console.log(`OK sheet  ${path.relative(process.cwd(), SHEET_FILE)}  (${times.join(', ')})`);
}
if (errs.length) console.log('PAGE ERRORS:', errs);
await browser.close();
