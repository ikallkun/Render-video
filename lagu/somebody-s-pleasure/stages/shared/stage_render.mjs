// HAIKAL Edition — shared helpers untuk render stage DOM (stage X & loading v1).
// Stage dirender deterministik lewat window.seek(t) → screenshot per frame → ffmpeg H.264.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { loadPlaywright, ensureDisplay } from '../../scripts/harness.mjs';

export function parseArgs(argv, defaults) {
  const o = { ...defaults };
  for (const a of argv) {
    const m = /^--([a-z]+)(?:=(.*))?$/.exec(a);
    if (!m) throw new Error('Argumen tidak dikenal: ' + a);
    const key = m[1];
    const val = m[2] === undefined ? true : m[2];
    if (key === 'mode' || key === 'out') o[key] = String(val);
    else o[key] = typeof defaults[key] === 'boolean' ? val !== 'false' && val !== '0' : Number(val);
  }
  return o;
}

export function hms(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Buka file stage di Chromium headed (Xvfb/llvmpipe) + query config. */
export async function openStage(file, { viewport, query = {}, expect = 'window.__ready === true' } = {}) {
  ensureDisplay();
  const pw = loadPlaywright();
  const browser = await pw.chromium.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--force-color-profile=srgb', '--force-device-scale-factor=1'],
  });
  const page = await browser.newPage({ viewport: viewport || { width: 560, height: 980 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('[console] ' + m.text()); });
  const q = new URLSearchParams(query).toString();
  const url = pathToFileURL(path.resolve(file)).href + (q ? '?' + q : '');
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(expect, null, { timeout: 60000 });
  await page.waitForTimeout(250);
  return { browser, page, errs };
}

/** Ukuran produksi 1080×1920: #stage penuh, #phone tanpa scale(0.5). */
export async function setStageSize(page, size) {
  if (Number(size) !== 1080) return;
  await page.evaluate(() => {
    const st = document.getElementById('stage');
    st.style.width = '1080px';
    st.style.height = '1920px';
    document.getElementById('phone').style.transform = 'none';
  });
}

/** Render frame 0..frames-1 → PNG → MP4 (H.264, yuv420p, faststart). */
export async function renderClip({ page, fps, frames, framesDir, outFile, width = 540, height = 960 }) {
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  const stage = page.locator('#stage');
  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    const t = f / fps;
    await page.evaluate((tt) => window.seek(tt), t);
    await stage.screenshot({ path: path.join(framesDir, `f_${String(f).padStart(4, '0')}.png`), type: 'png' });
    if (f % 24 === 0 || f === frames - 1) {
      const el = (Date.now() - t0) / 1000;
      console.log(`  frame ${String(f + 1).padStart(4)}/${frames} (${String(Math.round((f + 1) / frames * 100)).padStart(3)}%)  t=${t.toFixed(2)}s  elapsed=${hms(el)}  eta=${hms((frames - f - 1) * el / (f + 1))}`);
    }
  }
  fs.rmSync(outFile, { force: true });
  // Encode disamakan dengan scripts/render.mjs (master) supaya klip stage bisa di-concat
  // stream-copy oleh scripts/assemble.mjs tanpa re-encode.
  const vf = `scale=${width}:${height}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(fps), '-i', path.join(framesDir, 'f_%04d.png'),
    '-vf', vf,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '15', '-profile:v', 'high', '-level:v', '5.1',
    '-x264-params', 'aq-mode=3:aq-strength=1.0:colorprim=bt709:transfer=bt709:colormatrix=bt709',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-r', String(fps), '-movflags', '+faststart', outFile]);
  return { frames, sec: (Date.now() - t0) / 1000 };
}

/** Contact sheet dari momen-momen penting (klik visual QA). */
export async function makeSheet({ page, times, outFile, tmpDir, cols = 4, tileW = 270, tileH = 480 }) {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  const stage = page.locator('#stage');
  for (let i = 0; i < times.length; i++) {
    await page.evaluate((tt) => window.seek(tt), times[i]);
    await stage.screenshot({ path: path.join(tmpDir, `s_${String(i).padStart(2, '0')}.png`), type: 'png' });
  }
  const rows = Math.ceil(times.length / cols);
  fs.rmSync(outFile, { force: true });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(tmpDir, 's_%02d.png'),
    '-vf', `scale=${tileW}:${tileH},tile=${cols}x${rows}:padding=6:margin=6:color=0x141414`,
    '-frames:v', '1', '-q:v', '2', outFile]);
  return rows * cols;
}

export function probeFile(file) {
  try {
    return execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
      'stream=codec_name,width,height,avg_frame_rate,nb_frames,duration', '-of', 'compact=p=0:nk=1', file], { encoding: 'utf8' }).trim();
  } catch { return '(probe gagal)'; }
}
