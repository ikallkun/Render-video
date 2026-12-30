#!/usr/bin/env node
// ============================================================================
// LIGHT PREVIEW — 360x640 @ 12 fps with audio + contact sheet + key stills
//   node scripts/preview.mjs            → preview/preview_360x640_12fps.mp4 (light preview gate)
//   node scripts/preview.mjs --limit=24 → quick pipeline test
// Uses headed Chromium under Xvfb (Mesa llvmpipe) via scripts/harness.mjs.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openStudio, webglRenderer } from './harness.mjs';
import { META, LINES, OUTRO } from '../choreography.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PREV_DIR = path.join(ROOT, 'preview');
const FRAMES_DIR = path.join(PREV_DIR, 'frames');
const LOG_FILE = path.join(PREV_DIR, 'preview.log');
const AUDIO_WAV = path.resolve(ROOT, META.audioWav || 'assets/edit.wav');
fs.mkdirSync(FRAMES_DIR, { recursive: true });

const opt = { width: 360, height: 640, fps: 12, out: path.join(PREV_DIR, 'preview_360x640_12fps.mp4'), limit: 0 };
for (const a of process.argv.slice(2)) {
  const m = /^--([a-z]+)=(.*)$/.exec(a);
  if (!m) continue;
  if (m[1] === 'out') opt.out = path.resolve(ROOT, m[2]);
  else opt[m[1]] = Number(m[2]);
}
const { width: W, height: H, fps: FPS } = opt;
const DURATION = Number(META.duration);
const ALL_FRAMES = Math.round(DURATION * FPS);
const TOTAL = opt.limit > 0 ? Math.min(ALL_FRAMES, opt.limit) : ALL_FRAMES;

const specialTimes = [];
for (const ln of LINES) {
  if (ln.autocomplete?.tOpen) specialTimes.push(Math.min(DURATION - 0.05, ln.autocomplete.tOpen + 0.14));
  if (ln.autocomplete?.tAccept) specialTimes.push(Math.min(DURATION - 0.05, ln.autocomplete.tAccept + 0.06));
}
if (Number.isFinite(OUTRO.creditInEnd)) specialTimes.push(Math.min(DURATION - 0.05, OUTRO.creditInEnd + 0.5));
const KEY_TIMES = Array.from({ length: 16 }, (_, i) => DURATION * (0.03 + (i * 0.94) / 15))
  .concat(specialTimes)
  .map((t) => +Math.max(0.05, Math.min(DURATION - 0.05, t)).toFixed(2))
  .sort((a, b) => a - b)
  .filter((t, i, a) => i === 0 || t - a[i - 1] > 0.06);
const keyFrames = new Map();
for (const t of KEY_TIMES) {
  const f = Math.min(ALL_FRAMES - 1, Math.round(t * FPS));
  keyFrames.set(f, t);
}

const log = (s) => fs.appendFileSync(LOG_FILE, s + '\n');
function hms(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

log(`\n===== ${new Date().toISOString()} preview ${W}x${H}@${FPS} total=${TOTAL} =====`);
fs.rmSync(opt.out, { force: true });
fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });

if (!fs.existsSync(AUDIO_WAV)) {
  console.error(`Audio file not found: ${AUDIO_WAV}\nSiapkan audio (lihat README) sebelum preview — preview butuh audio untuk sinkronisasi.`);
  process.exit(1);
}
const studio = await openStudio({ width: W, height: H });
const { page, errors } = studio;
console.log(`Preview ${W}x${H} @ ${FPS} fps · ${TOTAL} frames · renderer: ${await webglRenderer(page)}`);

const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'png', '-i', 'pipe:0',
  '-i', AUDIO_WAV,
  '-filter_complex', `[1:a]apad=whole_dur=${DURATION},atrim=0:${DURATION},asetpts=N/SR/TB[a]`,
  '-map', '0:v:0', '-map', '[a]',
  '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-r', String(FPS), '-frames:v', String(TOTAL),
  '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2',
  '-t', String(DURATION), '-movflags', '+faststart', opt.out];
const encoder = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
let ffErr = '', encoderExit = null;
encoder.stderr.on('data', (d) => { ffErr = (ffErr + d.toString()).slice(-4000); });
encoder.stdin.on('error', () => {});
const encoderDone = new Promise((resolve) => {
  encoder.on('error', (e) => { encoderExit = -1; resolve({ code: -1, err: e.message }); });
  encoder.on('close', (code) => { encoderExit = code; resolve({ code }); });
});

try {
  await page.evaluate(() => { window.__seek(0.3); window.__capturePNG('image/png'); });
  const t0 = performance.now();
  let lastPct = -1;
  for (let f = 0; f < TOTAL; f++) {
    if (encoderExit !== null) throw new Error('FFmpeg exited early: ' + ffErr);
    const t = f / FPS;
    const fT0 = performance.now();
    const b64 = await page.evaluate(async (tt) => {
      const diag = window.__seek(tt);
      if (!diag?.finite) throw new Error('Non-finite scene at t=' + tt);
      return window.__capturePNG('image/png').split(',')[1];
    }, t);
    if (errors.length) throw new Error('Browser error: ' + errors[0]);
    const buf = Buffer.from(b64, 'base64');
    if (!encoder.stdin.write(buf)) await new Promise((r) => encoder.stdin.once('drain', r));
    const ms = performance.now() - fT0;
    if (keyFrames.has(f)) fs.writeFileSync(path.join(FRAMES_DIR, `f_${f}_${keyFrames.get(f).toFixed(2)}.png`), buf);
    log(`${new Date().toISOString()} F ${String(f + 1).padStart(4, '0')}/${TOTAL} t=${t.toFixed(4)} ms=${ms.toFixed(0)} bytes=${buf.length}`);
    const done = f + 1, elapsed = (performance.now() - t0) / 1000;
    const fpsNow = done / Math.max(0.001, elapsed), eta = (TOTAL - done) / Math.max(1e-6, fpsNow);
    const pct = (done / TOTAL) * 100;
    const line = `[preview] ${pct.toFixed(1).padStart(5)}%  F ${String(done).padStart(4, '0')}/${TOTAL}  |  elapsed ${hms(elapsed)}  |  ${fpsNow.toFixed(2)} fps  |  ETA ${hms(eta)}  |  ${(ms / 1000).toFixed(2)} s/frame`;
    const ipct = Math.floor(pct + 1e-9);
    if (ipct > lastPct) { lastPct = ipct; process.stdout.write(`\r${line}\n`); }
    else process.stdout.write(`\r${line}`);
  }
  process.stdout.write('\n');
  encoder.stdin.end();
  const res = await encoderDone;
  if (res.code !== 0) throw new Error('FFmpeg failed: ' + (res.err || ffErr));
} catch (e) {
  try { encoder.stdin.destroy(); encoder.kill('SIGKILL'); } catch {}
  await studio.close();
  throw e;
}
await studio.close();

const probe = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_frames,duration,sample_rate,channels', '-of', 'compact', opt.out], { encoding: 'utf8' });
console.log(probe.stdout.trim());
log(`DONE ${opt.out} | ${probe.stdout.trim().replace(/\n/g, ' | ')}`);

// ── Contact sheets from key frames (5 cols x 2 rows per sheet, labelled) ──
if (opt.limit === 0) {
  const py = String.raw`
import sys, glob, os
from PIL import Image, ImageDraw
frames_dir, out_dir = sys.argv[1], sys.argv[2]
files = sorted(glob.glob(os.path.join(frames_dir, 'f_*.png')), key=lambda p: float(os.path.basename(p).rsplit('_', 1)[1][:-4]))
if files:
    w, h = Image.open(files[0]).size
    cols, rows = 5, 2
    per = cols * rows
    for si in range(0, len(files), per):
        chunk = files[si:si+per]
        sheet = Image.new('RGB', (w * cols, h * rows), (8, 8, 10))
        for i, fp in enumerate(chunk):
            im = Image.open(fp).convert('RGB')
            x, y = (i % cols) * w, (i // cols) * h
            sheet.paste(im, (x, y))
            label = os.path.basename(fp).rsplit('_', 1)[1][:-4] + 's'
            d = ImageDraw.Draw(sheet)
            tw = d.textlength(label)
            d.rectangle((x + w - tw - 14, y, x + w, y + 22), fill=(0, 0, 0))
            d.text((x + w - tw - 6, y + 4), label, fill=(230, 237, 243))
        out = os.path.join(out_dir, f'contact_sheet_{si // per + 1}.jpg')
        sheet.save(out, quality=90)
        print('sheet ->', out, sheet.size)
`;
  const r = spawnSync('python3', ['-c', py, FRAMES_DIR, PREV_DIR], { encoding: 'utf8' });
  if (r.stdout) console.log(r.stdout.trim());
  if (r.status !== 0) console.log('contact sheet step failed:', (r.stderr || '').slice(-500));
}
