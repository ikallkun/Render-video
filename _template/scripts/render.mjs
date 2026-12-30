#!/usr/bin/env node
// ============================================================================
// HAIKAL Edition — 1080x1920 @ 60 fps CFR renderer (engine 120 Hz sim)
// Durasi, judul output, dan audio dibaca dari choreography.js (META).
//
//   node scripts/render.mjs                  full single-pass render (video+audio)
//   node scripts/render.mjs --chunk=1/12     render chunk 1 of 12 -> output/chunks/chunk_01.mp4
//   node scripts/render.mjs --merge          concat chunks + audio -> output/<META.outputName>
//   node scripts/render.mjs --benchmark      sample frames, estimate render time
//   node scripts/render.mjs --frames=8 --out=output/smoke.mp4 --audio=1   (smoke test)
//   node scripts/render.mjs --clip=38.2,1.5     1080p60 A/V clip (start s, duration s)
//
// Env: PORT (default 4174), FPS (default 60), CHUNKS (default 12), CRF (default 15)
// Rendering uses headed Chromium under Xvfb (Mesa llvmpipe) — see scripts/harness.mjs.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openStudio, grabFrame, webglRenderer, DEFAULT_URL, PROJECT_ROOT } from './harness.mjs';
import { META } from '../choreography.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'output');
const CHUNK_DIR = path.join(OUT_DIR, 'chunks');
const AUDIO_WAV = path.resolve(ROOT, META.audioWav || 'assets/edit.wav');
const FINAL_NAME = META.outputName || 'haikal_edition_1080x1920_60fps.mp4';
const FINAL_MP4 = path.join(OUT_DIR, FINAL_NAME);
const LOG_FILE = path.join(OUT_DIR, 'render.log');
const WIDTH = 1080, HEIGHT = 1920;
const FPS = Number(process.env.FPS || 60);
const CHUNKS = Number(process.env.CHUNKS || 12);
const CRF = String(process.env.CRF || 15);
const DURATION = Number(META.duration);
const TOTAL_FRAMES = Math.round(DURATION * FPS);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(CHUNK_DIR, { recursive: true });

function parseArgs(argv) {
  const o = { chunk: null, merge: false, benchmark: false, force: false, frames: null, out: null, audio: false, keep: false, clip: null };
  for (const a of argv) {
    if (a === '--merge') o.merge = true;
    else if (a === '--benchmark') o.benchmark = true;
    else if (a === '--force') o.force = true;
    else if (a === '--audio' || a === '--audio=1') o.audio = true;
    else if (a === '--audio=0') o.audio = false;
    else if (a === '--keep') o.keep = true;
    else if (a.startsWith('--chunk=')) o.chunk = a.slice(8);
    else if (a.startsWith('--frames=')) o.frames = Number(a.slice(9));
    else if (a.startsWith('--out=')) o.out = path.resolve(ROOT, a.slice(6));
    else if (a.startsWith('--chunks=')) o.chunkCount = Number(a.slice(9));
    else if (a.startsWith('--clip=')) o.clip = a.slice(7);
    else throw new Error(`Unknown argument: ${a}`);
  }
  return o;
}

function logLine(s) {
  fs.appendFileSync(LOG_FILE, s + '\n');
}
function nowStamp() {
  return new Date().toISOString();
}
function hms(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function probeFrames(file) {
  try {
    const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames,width,height,avg_frame_rate', '-of', 'json', file], { encoding: 'utf8' });
    if (r.status !== 0) return null;
    const j = JSON.parse(r.stdout);
    const s = j.streams?.[0];
    if (!s) return null;
    return { frames: Number(s.nb_read_frames), width: Number(s.width), height: Number(s.height), fps: s.avg_frame_rate };
  } catch { return null; }
}

// ── FFmpeg command builders ────────────────────────────────────────────────
const VIDEO_ENCODE = [
  '-c:v', 'libx264', '-preset', 'fast', '-crf', CRF,
  '-profile:v', 'high', '-level:v', '5.1',
  '-x264-params', 'aq-mode=3:aq-strength=1.0:colorprim=bt709:transfer=bt709:colormatrix=bt709',
  '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
];
const AAC = ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2'];
const AUDIO_FILTER = `[1:a]apad=whole_dur=${DURATION},atrim=0:${DURATION},asetpts=N/SR/TB[a]`;

function parseChunkArg(arg) {
  const m = /^(\d+)\/(\d+)$/.exec(arg || '');
  if (!m) throw new Error('--chunk must look like 1/12');
  const idx = Number(m[1]), n = Number(m[2]);
  if (!(idx >= 1 && idx <= n && n >= 1)) throw new Error('chunk index out of range');
  return { idx, n };
}
function chunkRange(idx, n, total = TOTAL_FRAMES) {
  const fStart = Math.floor(((idx - 1) * total) / n);
  const fEnd = Math.floor((idx * total) / n);
  return { fStart, fEnd, count: fEnd - fStart };
}

// ── Core frame renderer (deterministic, frame n at t = n / FPS) ─────────────
async function renderRange({ fStart, fEnd, outFile, label, withAudio, force = false, quiet = false, audioFilter = AUDIO_FILTER, outDuration = DURATION }) {
  if (withAudio && !fs.existsSync(AUDIO_WAV)) throw new Error(`Audio file not found: ${AUDIO_WAV} — siapkan audio (lihat README) atau pakai --audio=0 untuk smoke test.`);
  const count = fEnd - fStart;
  if (!force && fs.existsSync(outFile) && !withAudio) {
    const p = probeFrames(outFile);
    if (p && p.frames === count && p.width === WIDTH && p.height === HEIGHT) {
      const msg = `[${label}] SKIP — already complete (${p.frames} frames, ${p.width}x${p.height}) ${path.basename(outFile)}`;
      console.log(msg); logLine(msg);
      return { skipped: true, outFile };
    }
  }

  let attempt = 0;
  let lastErr = null;
  while (attempt < 3) {
    attempt++;
    fs.rmSync(outFile, { force: true });
    const tWall0 = Date.now();
    let studio = null, encoder = null, encoderDone = null, ffErr = '', encoderExit = null;
    try {
      studio = await openStudio({ width: WIDTH, height: HEIGHT });
      const { page, errors } = studio;
      const renderer = await webglRenderer(page);
      const startMsg = `[${label}] start  frames ${fStart}..${fEnd - 1} (${count})  t=${(fStart / FPS).toFixed(3)}..${((fEnd - 1) / FPS).toFixed(3)}s  renderer=${renderer}  attempt=${attempt}`;
      console.log(startMsg); logLine(`${nowStamp()} ${startMsg}`);
      logLine(`# chunk=${label} fStart=${fStart} fEnd=${fEnd} fps=${FPS} crf=${CRF} out=${path.basename(outFile)} node=${process.version}`);

      const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error',
        '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'png', '-i', 'pipe:0'];
      if (withAudio) ffArgs.push('-i', AUDIO_WAV, '-filter_complex', audioFilter, '-map', '0:v:0', '-map', '[a]');
      ffArgs.push(...VIDEO_ENCODE, '-r', String(FPS), '-frames:v', String(count));
      if (withAudio) ffArgs.push(...AAC, '-t', String(outDuration));
      ffArgs.push('-movflags', '+faststart', outFile);

      encoder = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
      encoder.stderr.on('data', (d) => { ffErr = (ffErr + d.toString()).slice(-6000); });
      encoder.stdin.on('error', () => {});
      encoderDone = new Promise((resolve) => {
        encoder.on('error', (e) => { encoderExit = -1; resolve({ code: -1, err: e.message }); });
        encoder.on('close', (code) => { encoderExit = code; resolve({ code }); });
      });

      const t0 = performance.now();
      let lastPct = -1;
      let frameMsAvg = 0;
      for (let i = 0; i < count; i++) {
        if (encoderExit !== null) throw new Error('FFmpeg exited early: ' + (ffErr || encoderExit));
        const globalFrame = fStart + i;
        const t = globalFrame / FPS;
        const fT0 = performance.now();
        const b64 = await page.evaluate(async (tt) => {
          const diag = window.__seek(tt);
          if (!diag?.finite) throw new Error('Non-finite camera/scene at t=' + tt);
          return window.__capturePNG('image/png').split(',')[1];
        }, t);
        if (errors.length) throw new Error('Browser error: ' + errors[0]);
        const buf = Buffer.from(b64, 'base64');
        const writeOk = encoder.stdin.write(buf);
        if (!writeOk) await new Promise((res) => encoder.stdin.once('drain', res));
        const frameMs = performance.now() - fT0;
        frameMsAvg = frameMsAvg ? frameMsAvg * 0.9 + frameMs * 0.1 : frameMs;

        const elapsed = (performance.now() - t0) / 1000;
        const done = i + 1;
        const pct = (done / count) * 100;
        const fpsNow = done / Math.max(0.001, elapsed);
        const eta = (count - done) / Math.max(1e-6, fpsNow);
        logLine(`${nowStamp()} ${label} F ${String(done).padStart(String(count).length, '0')}/${count} globalF=${String(globalFrame).padStart(4, '0')} t=${t.toFixed(4)} pct=${pct.toFixed(2)} ms=${frameMs.toFixed(0)} bytes=${buf.length}`);

        if (!quiet) {
          const line = `[${label}] ${pct.toFixed(1).padStart(5)}%  F ${String(done).padStart(String(count).length, '0')}/${count}  (global ${String(globalFrame + 1).padStart(4, '0')}/${TOTAL_FRAMES})  |  elapsed ${hms(elapsed)}  |  ${fpsNow.toFixed(2)} fps  |  ETA ${hms(eta)}  |  ${(frameMsAvg / 1000).toFixed(2)} s/frame`;
          const ipct = Math.floor(pct + 1e-9);
          if (ipct > lastPct) {
            // permanent progress line at each 1 %
            lastPct = ipct;
            process.stdout.write(`\r${line}\n`);
          } else {
            process.stdout.write(`\r${line}`);
          }
        }
      }
      process.stdout.write('\n');
      encoder.stdin.end();
      const res = await encoderDone;
      if (res.code !== 0) throw new Error('FFmpeg failed: ' + (res.err || ffErr));
      const probe = probeFrames(outFile);
      const elapsed = (Date.now() - tWall0) / 1000;
      const doneMsg = `[${label}] DONE  ${count} frames in ${hms(elapsed)} (${(count / elapsed).toFixed(3)} fps avg) -> ${path.basename(outFile)}  ${probe ? `probe=${probe.frames}fr ${probe.width}x${probe.height} ${probe.fps}` : 'probe=unavailable'}`;
      console.log(doneMsg); logLine(`${nowStamp()} ${doneMsg}`);
      if (probe && probe.frames !== count) throw new Error(`Frame count mismatch: expected ${count}, got ${probe.frames}`);
      return { skipped: false, outFile, probe };
    } catch (err) {
      lastErr = err;
      const msg = `[${label}] ERROR attempt ${attempt}: ${String(err?.message || err).slice(0, 400)}`;
      console.error('\n' + msg); logLine(`${nowStamp()} ${msg}`);
      try { if (encoder && encoderExit === null) { encoder.stdin.destroy(); encoder.kill('SIGKILL'); } } catch {}
      try { if (studio) await studio.close(); } catch {}
      try { fs.rmSync(outFile, { force: true }); } catch {}
      await new Promise((r) => setTimeout(r, 1500));
    } finally {
      try { if (studio) await studio.close(); } catch {}
    }
  }
  throw lastErr || new Error('render failed');
}

// ── Merge chunks + audio ────────────────────────────────────────────────────
async function mergeChunks({ chunkCount }) {
  const listDir = fs.readdirSync(CHUNK_DIR).filter((f) => /^chunk_\d+\.mp4$/.test(f)).sort();
  if (!listDir.length) throw new Error('No chunks found in output/chunks — render chunks first.');
  let expectedFrames = 0;
  const listTxt = path.join(CHUNK_DIR, 'concat.txt');
  const listLines = [];
  const n = chunkCount || listDir.length;
  for (let idx = 1; idx <= n; idx++) {
    const file = path.join(CHUNK_DIR, `chunk_${String(idx).padStart(2, '0')}.mp4`);
    if (!fs.existsSync(file)) throw new Error(`Missing chunk ${idx}/${n}: ${file}`);
    const p = probeFrames(file);
    if (!p) throw new Error(`Chunk unreadable: ${file}`);
    const want = chunkRange(idx, n).count;
    if (p.frames !== want) throw new Error(`Chunk ${idx} has ${p.frames} frames, expected ${want}`);
    if (p.width !== WIDTH || p.height !== HEIGHT) throw new Error(`Chunk ${idx} has wrong size ${p.width}x${p.height}`);
    expectedFrames += p.frames;
    listLines.push(`file '${file.replace(/'/g, "'\\''")}'`);
  }
  if (expectedFrames !== TOTAL_FRAMES) throw new Error(`Chunks cover ${expectedFrames} frames, expected ${TOTAL_FRAMES}`);
  fs.writeFileSync(listTxt, listLines.join('\n') + '\n');

  const msg = `[merge] concatenating ${n} chunks (${expectedFrames} frames) + audio (apad→${DURATION}s) → ${path.basename(FINAL_MP4)}`;
  console.log(msg); logLine(`${nowStamp()} ${msg}`);
  fs.rmSync(FINAL_MP4, { force: true });
  const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'concat', '-safe', '0', '-i', listTxt,
    '-i', AUDIO_WAV,
    '-filter_complex', AUDIO_FILTER,
    '-map', '0:v:0', '-map', '[a]',
    '-c:v', 'copy', ...AAC,
    '-t', String(DURATION), '-movflags', '+faststart', FINAL_MP4];
  const r = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
  if (r.status !== 0) { console.error(r.stderr); throw new Error('FFmpeg merge failed'); }
  verifyFinal(FINAL_MP4);
}

function verifyFinal(file = FINAL_MP4) {
  const p = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(p.stdout);
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  const info = {
    file: path.basename(file),
    sizeMB: (Number(j.format.size) / 1048576).toFixed(2),
    formatDuration: Number(j.format.duration).toFixed(4),
    video: `${v.codec_name} ${v.profile} ${v.width}x${v.height} ${v.pix_fmt} ${v.color_range} ${v.color_space}/${v.color_transfer}/${v.color_primaries}`,
    r_frame_rate: v.r_frame_rate,
    avg_frame_rate: v.avg_frame_rate,
    frames: Number(v.nb_read_frames),
    videoDuration: Number(v.duration).toFixed(4),
    audio: a ? `${a.codec_name} ${a.sample_rate}Hz ${a.channels}ch dur=${Number(a.duration).toFixed(4)}` : 'none',
  };
  console.log('[verify]', JSON.stringify(info, null, 2));
  logLine(`${nowStamp()} [verify] ${JSON.stringify(info)}`);
  const problems = [];
  if (Number(v.nb_read_frames) !== TOTAL_FRAMES) problems.push(`frames=${v.nb_read_frames} != ${TOTAL_FRAMES}`);
  if (v.avg_frame_rate !== `${FPS}/1`) problems.push(`avg_frame_rate=${v.avg_frame_rate}`);
  if (Number(v.width) !== WIDTH || Number(v.height) !== HEIGHT) problems.push('wrong resolution');
  if (Math.abs(Number(v.duration) - DURATION) > 0.02) problems.push(`video duration ${v.duration}`);
  if (!a) problems.push('no audio stream');
  else if (Math.abs(Number(a.duration) - DURATION) > 0.05) problems.push(`audio duration ${a.duration}`);
  if (problems.length) { console.error('VERIFY FAILED: ' + problems.join('; ')); process.exitCode = 1; return false; }
  console.log(`VERIFY OK — 1080x1920 · ${FPS} fps CFR · ${TOTAL_FRAMES} frames · ${DURATION} s · audio AAC 48k stereo`);
  return true;
}

// ── Benchmark ───────────────────────────────────────────────────────────────
async function benchmark() {
  console.log('[benchmark] opening studio…');
  let studio = null;
  try {
    studio = await openStudio({ width: WIDTH, height: HEIGHT });
    const { page, errors } = studio;
    console.log('[benchmark] renderer:', await webglRenderer(page));
    await page.evaluate(() => { window.__seek(0.3); window.__capturePNG('image/png'); }); // warm-up / shader compile
    const times = [];
    for (let k = 0; k < 16; k++) times.push(Math.max(0.1, Math.min(DURATION - 0.05, DURATION * (0.04 + (k * 0.92) / 15))));
    const rows = [];
    for (const t of times) {
      const s = Date.now();
      await page.evaluate((tt) => { window.__seek(tt); return window.__capturePNG('image/png'); }, t);
      const ms = Date.now() - s;
      rows.push({ t: Number(t.toFixed(2)), ms });
      process.stdout.write(`\r  sample t=${t.toFixed(2).padStart(5)}s  ${String(ms).padStart(5)} ms   `);
    }
    process.stdout.write('\n');
    const arr = rows.map((r) => r.ms).sort((a, b) => a - b);
    const avg = rows.reduce((a, r) => a + r.ms, 0) / rows.length;
    const est = (avg / 1000) * TOTAL_FRAMES;
    const msg = `[benchmark] samples(ms)=${rows.map((r) => r.ms).join(',')}\n[benchmark] min=${arr[0]} median=${Math.round((arr[7] + arr[8]) / 2)} max=${arr[arr.length - 1]} avg=${Math.round(avg)} ms/frame\n[benchmark] projected full render: ${TOTAL_FRAMES} frames × ${(avg / 1000).toFixed(2)} s ≈ ${hms(est)} (${(est / 60).toFixed(0)} min)`;
    console.log(msg); logLine(`${nowStamp()} ${msg.replace(/\n/g, ' | ')}`);
    if (errors.length) console.log('[benchmark] page errors:', errors.slice(0, 3));
    return { avg, est };
  } finally { if (studio) await studio.close(); }
}

// ── Main ────────────────────────────────────────────────────────────────────
const opt = parseArgs(process.argv.slice(2));
logLine(`\n===== ${nowStamp()} render.mjs ${process.argv.slice(2).join(' ')} =====`);

if (opt.benchmark) {
  await benchmark();
} else if (opt.merge) {
  await mergeChunks({ chunkCount: opt.chunkCount });
} else if (opt.chunk) {
  const { idx, n } = parseChunkArg(opt.chunk);
  const { fStart, fEnd, count } = chunkRange(idx, n);
  const outFile = path.join(CHUNK_DIR, `chunk_${String(idx).padStart(2, '0')}.mp4`);
  console.log(`Chunk ${idx}/${n} — frames ${fStart}..${fEnd - 1} (${count} frames, ${(count / FPS).toFixed(2)} s) — total ${n} chunks`);
  await renderRange({ fStart, fEnd, outFile, label: `Chunk ${idx}/${n}`, withAudio: false, force: opt.force });
} else if (opt.clip) {
  const [cs, cd] = opt.clip.split(',').map(Number);
  if (!(cs >= 0 && cd > 0 && cs + cd <= DURATION + 1e-6)) throw new Error('--clip=START,DURATION invalid');
  const fStart = Math.round(cs * FPS), fEnd = Math.min(TOTAL_FRAMES, Math.round((cs + cd) * FPS));
  const dur = (fEnd - fStart) / FPS;
  const outFile = opt.out || path.join(OUT_DIR, `clip_1080p60_${cs.toFixed(1)}s_${dur.toFixed(2)}s.mp4`);
  const audioF = `[1:a]atrim=${cs}:${(cs + dur).toFixed(4)},asetpts=N/SR/TB,apad=whole_dur=${dur.toFixed(4)},atrim=0:${dur.toFixed(4)}[a]`;
  await renderRange({ fStart, fEnd, outFile, label: `clip ${cs.toFixed(1)}s+${dur.toFixed(2)}s`, withAudio: true, force: true, audioFilter: audioF, outDuration: dur.toFixed(4) });
  const p = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_frames,duration,sample_rate,channels', '-of', 'compact', outFile], { encoding: 'utf8' });
  console.log(p.stdout.trim());
} else if (opt.frames) {
  const outFile = opt.out || path.join(OUT_DIR, `smoke_${opt.frames}f.mp4`);
  await renderRange({ fStart: 0, fEnd: opt.frames, outFile, label: 'smoke', withAudio: opt.audio, force: true, quiet: false });
  if (opt.audio) {
    const p = probeFrames(outFile);
    console.log('smoke probe:', p);
  }
} else {
  // full single-pass render (video + audio)
  await renderRange({ fStart: 0, fEnd: TOTAL_FRAMES, outFile: FINAL_MP4, label: 'FULL', withAudio: true, force: true });
  verifyFinal(FINAL_MP4);
}
