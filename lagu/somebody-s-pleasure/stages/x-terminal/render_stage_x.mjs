#!/usr/bin/env node
// Render STAGE X — Termux + Gboard (status bar final, tanpa title bar) → transisi A (zoom/bloom + flash putih) → cut ke Loading v1 penuh.
// Sumber data lagu: ../../choreography.js (META, LINES, CAMERA_SHOTS) — otomatis mengikuti lagu.
//
//   node stages/x-terminal/render_stage_x.mjs                                  # produksi: photo + video 1080×1920@60 (lama di device)
//   node stages/x-terminal/render_stage_x.mjs --photo                          # hanya foto 1080×1920 → out/x_terminal_keyboard.png
//   node stages/x-terminal/render_stage_x.mjs --mode=video --size=540 --fps=24 # quick preview 540×960@24
//   ... --limit=8                                                              # potong N detik pertama (uji cepat)
// Opsi: --size=1080|540  --fps=60  --limit=0  --mode=all|photo|video  --out=…  --sheet=1|0
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { META, LINES, CAMERA_SHOTS } from '../../choreography.js';
import { parseArgs, hms, openStage, setStageSize, renderClip, makeSheet, probeFile } from '../shared/stage_render.mjs';
import { writeTypingSfx } from './typing_sfx.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, 'out');
const FRAMES_ROOT = '/tmp/opencode/haikal_stage_x_frames';
const opt = parseArgs(process.argv.slice(2), { size: 1080, fps: 60, limit: 0, mode: 'all', out: '', sheet: 1 });

const S = Number(opt.size) === 540 ? 540 : 1080;
const H = S === 540 ? 960 : 1920;
const FPS = Math.max(1, Number(opt.fps) || 60);
const lyricLines = LINES.filter((l) => (l.tokens || []).some((t) => t.bgWord)).length;
const query = {
  title: META.songTitle || 'Judul Lagu',
  artist: META.artist || '',
  duration: META.duration,
  bpm: META.bpm || 120,
  lines: lyricLines,
  shots: CAMERA_SHOTS.length,
  frames: Math.round(Number(META.duration) * 60),
  fps: 60,
  chunks: Number(process.env.CHUNKS || 12),
  output: META.outputName || 'output_1080x1920_60fps.mp4',
};
fs.mkdirSync(OUT_DIR, { recursive: true });

const PHOTO_FILE = path.join(OUT_DIR, 'x_terminal_keyboard.png');
const CLIP_FILE = opt.out ? path.resolve(opt.out) : path.join(OUT_DIR, `x_terminal_${S}x${H}_${FPS}fps.mp4`);
const SHEET_FILE = path.join(OUT_DIR, `sheet_x_terminal_${S}p.jpg`);
const SFX_FILE = path.join(OUT_DIR, 'x_typing_sfx.wav');
const SFX_JSON = path.join(OUT_DIR, 'x_typing_sfx.json');

console.log(`STAGE X — "${query.title}" · ${query.artist} · ${query.duration}s · ${query.bpm} bpm · ${query.lines} baris lirik · ${query.shots} shot → ${query.output}`);

/* ── 1) FOTO 1080×1920 (momen sebelum Enter pada `buka output/…`) ── */
if (opt.mode === 'all' || opt.mode === 'photo') {
  const { browser, page, errs } = await openStage(path.join(__dirname, 'x_termux_kb.html'), {
    viewport: { width: 1200, height: 2000 }, query, expect: 'window.__ready === true && window.TIMELINE',
  });
  const TL = await page.evaluate(() => window.TIMELINE);
  await setStageSize(page, 1080);
  await page.evaluate((t) => { window.__photo = true; window.seek(t); }, TL.photoT);
  await page.waitForTimeout(120);
  await page.locator('#phone').screenshot({ path: PHOTO_FILE, type: 'png' });
  const buf = fs.readFileSync(PHOTO_FILE);
  console.log(`OK photo  ${path.relative(process.cwd(), PHOTO_FILE)}  ${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}  ${(buf.length / 1024).toFixed(0)} KB  (t=${TL.photoT.toFixed(2)}s)`);
  if (errs.length) console.log('PAGE ERRORS:', errs);
  await browser.close();
}

/* ── 2) VIDEO stage X + transisi A → loading v1 (sampai 16%) ── */
if (opt.mode === 'all' || opt.mode === 'video') {
  const { browser, page, errs } = await openStage(path.join(__dirname, 'x_termux_kb.html'), {
    viewport: S === 540 ? { width: 560, height: 980 } : { width: 1080, height: 1920 },
    query, expect: 'window.__ready === true && window.TIMELINE',
  });
  await setStageSize(page, S);
  const TL = await page.evaluate(() => window.TIMELINE);
  const fullFrames = Math.ceil(TL.duration * FPS - 1e-6);
  const frames = opt.limit > 0 ? Math.min(fullFrames, Math.round(Number(opt.limit) * FPS)) : fullFrames;
  const dur = frames / FPS;
  console.log(`TIMELINE  total=${TL.duration.toFixed(2)}s  frames=${frames}@${FPS}fps (${dur.toFixed(2)}s)  zoom=${TL.zoom.toFixed(2)}  enter1=${TL.enter1.toFixed(2)}  enter2=${TL.enter2.toFixed(2)}  flash=${TL.flashStart.toFixed(2)}–${TL.flashEnd.toFixed(2)}`);
  // SFX ketikan (klik keyboard + Enter) dari T1_EVENTS/T2_EVENTS — berhenti saat keyboard turun.
  const ev = await page.evaluate(() => ({
    t1: window.T1_EVENTS, t2: window.T2_EVENTS,
    enter1: window.TIMELINE.enter1, enter2: window.TIMELINE.enter2,
    kbDown1: window.TIMELINE.kbDown1, kbDown2: window.TIMELINE.kbDown2,
  }));
  const sfx = writeTypingSfx({ events1: ev.t1, events2: ev.t2, timeline: ev, duration: dur, outFile: SFX_FILE, jsonFile: SFX_JSON });
  console.log(`OK sfx    ${path.relative(process.cwd(), SFX_FILE)}  ${sfx.clicks} klik  ${sfx.duration.toFixed(2)}s  peak=${sfx.peak.toFixed(3)}  rms=${sfx.rms.toFixed(4)}`);
  const t0 = Date.now();
  await renderClip({ page, fps: FPS, frames, framesDir: path.join(FRAMES_ROOT, 'mp4'), outFile: CLIP_FILE, width: S, height: H });
  console.log(`OK clip   ${path.relative(process.cwd(), CLIP_FILE)}  ${frames} frames  ${dur.toFixed(2)}s  ${(fs.statSync(CLIP_FILE).size / 1024).toFixed(0)} KB  (${hms((Date.now() - t0) / 1000)})  [${probeFile(CLIP_FILE)}]`);

  if (opt.sheet && Number(opt.limit) === 0) {
    const slashT = await page.evaluate(() => { const e = window.T2_EVENTS.find((x) => x.slash); return e ? e.T : null; });
    const raw = [
      0.25, 0.74, TL.type1Start + 1.4, TL.enter1 - 0.2, TL.enter1 + 0.95, TL.enter1 + 3.2,
      TL.prompt2 + 0.22, TL.type2Start + 1.4, slashT, TL.last2 - 0.2, TL.enter2 + 0.05,
      TL.zoom + 0.22, TL.zoom + 0.55, TL.zoom + 0.82,
    ].filter((x) => x != null);
    const times = raw.map((t) => +Math.max(0, Math.min(dur - 0.02, t)).toFixed(2))
      .sort((a, b) => a - b).filter((t, i, a) => i === 0 || t - a[i - 1] > 0.05);
    await makeSheet({ page, times, outFile: SHEET_FILE, tmpDir: path.join(FRAMES_ROOT, 'sheet') });
    console.log(`OK sheet  ${path.relative(process.cwd(), SHEET_FILE)}  (${times.map((x) => x.toFixed(2)).join(', ')})`);
  }
  if (errs.length) console.log('PAGE ERRORS:', errs);
  await browser.close();
}
