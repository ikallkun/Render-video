#!/usr/bin/env node
// ============================================================================
// ASSEMBLE — gabungkan Stage X + Loading v1 + Master VS Code → satu video akhir.
//
// Urutan default (alur cerita lagu ini):
//   Stage X (Termux + Gboard)  : 0 – 20,083 dtk — video saja + SFX ketikan (x_typing_sfx.wav)
//   Loading v1 (16% → 100%)    : 4,6 dtk — AUDIO master 0–4,6 dtk (intro instrumental) mulai di sini
//   Master VS Code (4,6 → 67)  : 62,4 dtk — mulai tepat di lirik pertama; audio lanjut 4,6 → 67 dtk
//   (intro dive 0–4,6 dtk di awal master dilewati; baris wrapper `export async function…` /
//    `const lyrics = [` tetap ada di editor dan ikut terlihat di atas lirik; credit hold tetap di akhir).
//
// Audio akhir = [SFX ketikan Stage X] + [audio master penuh 0–67 dtk].
// Karena Loading (4,6) + Master terpotong (62,4) = 67,0 = durasi audio master, lagu mengalir
// mulus dari intro saat Loading langsung ke lirik pertama tanpa jeda/dobel.
//
// Video: X + Loading di-concat stream-copy; master dipotong frame-akurat di 4,6 dtk (frame 276)
// lalu di-encode ulang dengan pengaturan x264 yang sama agar bisa stream-copy concat.
//
// Usage:
//   node scripts/assemble.mjs                        # default: x,load,master
//   node scripts/assemble.mjs --order=load,master    # tanpa stage X (audio mulai di master)
//   node scripts/assemble.mjs --order=x,master       # tanpa loading v1
//   node scripts/assemble.mjs --order=master         # master saja (re-mux audio)
// Opsi: --master=…  --x=…  --load=…  --sfx=…  --out=…  --order=x,load,master  --master-start=4.6  --force
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { META } from '../choreography.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'output');
const WANT = { width: 1080, height: 1920, fps: 60, pix: 'yuv420p', codec: 'h264' };
const MASTER_START_DEFAULT = 4.6; // detik — awal lirik pertama di master (intro instrumental 0–4,6)

const DEFAULT_INPUTS = {
  master: path.join(OUT_DIR, META.outputName || 'master_1080x1920_60fps.mp4'),
  x: path.join(ROOT, 'stages/x-terminal/out/x_terminal_1080x1920_60fps.mp4'),
  load: path.join(ROOT, 'stages/loading/out/loading_v1_1080x1920_60fps.mp4'),
  sfx: path.join(ROOT, 'stages/x-terminal/out/x_typing_sfx.wav'),
};
const base = path.basename(DEFAULT_INPUTS.master).replace(/\.mp4$/i, '');
const opt = {
  master: DEFAULT_INPUTS.master,
  x: DEFAULT_INPUTS.x,
  load: DEFAULT_INPUTS.load,
  sfx: DEFAULT_INPUTS.sfx,
  out: path.join(OUT_DIR, `${base}_lengkap.mp4`),
  order: 'x,load,master',
  masterStart: MASTER_START_DEFAULT,
  force: false,
};

for (const a of process.argv.slice(2)) {
  const m = /^--([a-z-]+)(?:=(.*))?$/.exec(a);
  if (!m) throw new Error('Argumen tidak dikenal: ' + a);
  const [, key, val] = m;
  if (key === 'force') opt.force = true;
  else if (['master', 'x', 'load', 'sfx', 'out'].includes(key)) opt[key] = path.resolve(ROOT, val);
  else if (key === 'order') opt.order = String(val);
  else if (key === 'master-start') opt.masterStart = Number(val);
  else throw new Error('Opsi tidak dikenal: --' + key);
}

const fmtHms = (sec) => {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
const escPath = (file) => file.replace(/'/g, "'\\''");

function probe(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffprobe gagal: ${file}\n${r.stderr}`);
  const j = JSON.parse(r.stdout);
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  if (!v) throw new Error('Tidak ada stream video: ' + file);
  let frames = Number(v.nb_frames);
  if (!Number.isFinite(frames) || frames <= 0) {
    const c = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file], { encoding: 'utf8' });
    frames = Number(String(c.stdout).trim());
  }
  return {
    file, v, a, frames,
    codec: v.codec_name, width: Number(v.width), height: Number(v.height),
    fps: v.avg_frame_rate || v.r_frame_rate, pix: v.pix_fmt,
    duration: frames / WANT.fps,
  };
}

function probeAudioDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration,sample_rate,channels', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffprobe audio gagal: ${file}\n${r.stderr}`);
  const j = JSON.parse(r.stdout);
  const a = (j.streams || [])[0];
  if (!a) throw new Error('Tidak ada stream audio: ' + file);
  return { duration: Number(a.duration), sampleRate: Number(a.sample_rate), channels: Number(a.channels) };
}

function runFfmpeg(args, label) {
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(r.stderr);
    throw new Error(`${label} gagal (ffmpeg exit ${r.status})`);
  }
}

const tokens = String(opt.order || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!tokens.length) throw new Error('--order kosong');
for (const t of tokens) if (!(t in DEFAULT_INPUTS)) throw new Error(`--order: nama tidak dikenal "${t}" (pakai: x, load, master)`);
if (new Set(tokens).size !== tokens.length) throw new Error('--order: ada nama dobel');
if (!tokens.includes('master')) throw new Error('--order wajib menyertakan master (sumber audio + video utama)');

const fullStory = tokens.join(',') === 'x,load,master';
const masterStart = fullStory ? Number(opt.masterStart) : 0;
if (!Number.isFinite(masterStart) || masterStart < 0) throw new Error('--master-start tidak valid: ' + opt.masterStart);
const trimFrames = Math.round(masterStart * WANT.fps);

const segs = [];
for (const t of tokens) {
  const file = t === 'master' ? opt.master : t === 'x' ? opt.x : opt.load;
  if (!fs.existsSync(file)) {
    throw new Error(`Input "${t}" tidak ditemukan: ${file}\nRender dulu: ${t === 'master' ? 'node scripts/render.mjs (atau --merge)' : t === 'x' ? 'node stages/x-terminal/render_stage_x.mjs --mode=video --size=1080 --fps=60' : 'node stages/loading/render_stage_loading.mjs --size=1080 --fps=60'}`);
  }
  const p = probe(file);
  const problems = [];
  if (p.codec !== WANT.codec) problems.push(`codec ${p.codec} ≠ ${WANT.codec}`);
  if (p.width !== WANT.width || p.height !== WANT.height) problems.push(`ukuran ${p.width}x${p.height} ≠ ${WANT.width}x${WANT.height}`);
  if (p.fps !== `${WANT.fps}/1`) problems.push(`fps ${p.fps} ≠ ${WANT.fps}/1`);
  if (p.pix !== WANT.pix) problems.push(`pix_fmt ${p.pix} ≠ ${WANT.pix}`);
  if (problems.length) {
    throw new Error(`Input "${t}" tidak cocok untuk concat stream-copy: ${problems.join('; ')} — ${file}\nRender ulang klip ini di 1080×1920@60 (lihat README).`);
  }
  const trim = t === 'master' ? trimFrames : 0;
  if (trim >= p.frames) throw new Error(`Master terlalu pendek untuk dipotong ${masterStart}s (${p.frames} frame)`);
  const videoFrames = p.frames - trim;
  const audioDelay = segs.reduce((s, x) => s + x.frames, 0) / WANT.fps;
  segs.push({
    key: t, ...p, rawFrames: p.frames, trimFrames: trim,
    frames: videoFrames, duration: videoFrames / WANT.fps, audioDelay,
  });
}

const masterSeg = segs.find((s) => s.key === 'master');
if (!masterSeg.a) throw new Error('Master tidak punya stream audio: ' + masterSeg.file + '\nRender master dengan audio (node scripts/render.mjs --merge) atau tambahkan audio dulu.');
for (const s of segs) if (s.key !== 'master' && s.a) console.log(`[assemble] catatan: audio di "${s.key}" diabaikan — audio akhir diambil dari master.`);

const totalFrames = segs.reduce((s, x) => s + x.frames, 0);
const totalDur = totalFrames / WANT.fps;
const xSeg = segs.find((s) => s.key === 'x');
const loadSeg = segs.find((s) => s.key === 'load');
const masterAudioDur = Number(masterSeg.a.duration);

if (fullStory) {
  if (!fs.existsSync(opt.sfx)) {
    throw new Error(`SFX ketikan tidak ditemukan: ${opt.sfx}\nRender dulu Stage X: npm run stage:x (menghasilkan x_typing_sfx.wav).`);
  }
  const sfxInfo = probeAudioDuration(opt.sfx);
  if (Math.abs(sfxInfo.duration - xSeg.duration) > 0.05) {
    throw new Error(`Durasi SFX (${sfxInfo.duration.toFixed(3)}s) ≠ durasi Stage X (${xSeg.duration.toFixed(3)}s) — render ulang stage:x`);
  }
  const afterX = loadSeg.duration + masterSeg.duration;
  if (Math.abs(afterX - masterAudioDur) > 0.05) {
    throw new Error(`Loading (${loadSeg.duration.toFixed(2)}s) + Master terpotong (${masterSeg.duration.toFixed(2)}s) = ${afterX.toFixed(2)}s harus sama dengan durasi audio master (${masterAudioDur.toFixed(2)}s). Pastikan Loading 4,6 dtk dan master 67 dtk.`);
  }
}

fs.mkdirSync(path.dirname(opt.out), { recursive: true });
if (fs.existsSync(opt.out) && !opt.force) {
  console.log(`[assemble] output sudah ada: ${path.relative(ROOT, opt.out)} — pakai --force untuk menimpa.`);
  process.exit(0);
}

console.log('[assemble] urutan:', segs.map((s) => `${s.key} (${s.frames} fr, ${s.duration.toFixed(2)} s${s.trimFrames ? `, master mulai ${(s.trimFrames / WANT.fps).toFixed(2)} s` : ''})`).join(' → '));
console.log(`[assemble] total ${totalFrames} frame = ${totalDur.toFixed(2)} s @ ${WANT.fps} fps`);
if (fullStory) {
  console.log(`[assemble] audio: SFX ketikan Stage X 0–${xSeg.duration.toFixed(2)}s → audio master 0–${masterAudioDur.toFixed(2)}s mulai saat Loading (t=${xSeg.duration.toFixed(3)}s); master video mulai ${masterStart}s (frame ${trimFrames})`);
}

const tmpDir = path.join(OUT_DIR, '.assemble_tmp');
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });

// ── Potong master mulai frame 276 (4,6 dtk) — frame-akurat, re-encode pengaturan sama ──
let masterVideoFile = masterSeg.file;
if (masterSeg.trimFrames > 0) {
  masterVideoFile = path.join(tmpDir, 'master_trim.mp4');
  const trimVf = `trim=start_frame=${masterSeg.trimFrames}:end_frame=${masterSeg.rawFrames},setpts=PTS-STARTPTS,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`;
  runFfmpeg(['-y', '-hide_banner', '-loglevel', 'error',
    '-i', masterSeg.file,
    '-vf', trimVf, '-an', '-frames:v', String(masterSeg.frames),
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '15', '-profile:v', 'high', '-level:v', '5.1',
    '-x264-params', 'aq-mode=3:aq-strength=1.0:colorprim=bt709:transfer=bt709:colormatrix=bt709',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-r', String(WANT.fps), '-movflags', '+faststart', masterVideoFile], 'Potong master');
  const tp = probe(masterVideoFile);
  if (tp.frames !== masterSeg.frames || tp.width !== WANT.width || tp.height !== WANT.height || tp.pix !== WANT.pix) {
    throw new Error(`Hasil potong master tidak valid: ${tp.frames} frame ${tp.width}x${tp.height} ${tp.pix} (harus ${masterSeg.frames} frame ${WANT.width}x${WANT.height} ${WANT.pix})`);
  }
}

const videoFiles = segs.map((s) => (s.key === 'master' ? masterVideoFile : s.file));
const listTxt = path.join(tmpDir, 'concat.txt');
fs.writeFileSync(listTxt, videoFiles.map((f) => `file '${escPath(f)}'`).join('\n') + '\n');

let af;
let audioInputs;
if (fullStory) {
  const xDur = xSeg.duration.toFixed(6);
  const mDur = masterAudioDur.toFixed(6);
  const tDur = totalDur.toFixed(6);
  af = [
    `[1:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,atrim=0:${xDur},apad=whole_dur=${xDur},asetpts=N/SR/TB[sfx]`,
    `[2:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,atrim=0:${mDur},asetpts=N/SR/TB[mus]`,
    `[sfx][mus]concat=n=2:v=0:a=1,atrim=0:${tDur},asetpts=N/SR/TB[a]`,
  ].join(';');
  audioInputs = ['-i', opt.sfx, '-i', masterSeg.file];
} else {
  const delayMs = Math.round(masterSeg.audioDelay * 1000);
  af = `[1:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,adelay=${delayMs}:all=1,apad=whole_dur=${totalDur.toFixed(4)},atrim=0:${totalDur.toFixed(4)},asetpts=N/SR/TB[a]`;
  audioInputs = ['-i', masterSeg.file];
}

const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'concat', '-safe', '0', '-i', listTxt,
  ...audioInputs,
  '-filter_complex', af,
  '-map', '0:v:0', '-map', '[a]',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
  '-t', totalDur.toFixed(4), '-movflags', '+faststart', opt.out];

const t0 = Date.now();
fs.rmSync(opt.out, { force: true });
runFfmpeg(ffArgs, 'FFmpeg assemble');
fs.rmSync(tmpDir, { recursive: true, force: true });

// ── Verifikasi hasil ──
const p = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', opt.out], { encoding: 'utf8' });
const j = JSON.parse(p.stdout);
const v = j.streams.find((s) => s.codec_type === 'video');
const a = j.streams.find((s) => s.codec_type === 'audio');
const info = {
  file: path.relative(ROOT, opt.out),
  size: mb(Number(j.format.size)),
  duration: Number(j.format.duration).toFixed(3),
  video: `${v.codec_name} ${v.profile} ${v.width}x${v.height} ${v.pix_fmt} ${v.color_space}/${v.color_transfer}/${v.color_primaries}`,
  avg_frame_rate: v.avg_frame_rate,
  frames: Number(v.nb_read_frames),
  audio: a ? `${a.codec_name} ${a.sample_rate}Hz ${a.channels}ch dur=${Number(a.duration).toFixed(3)}` : 'tidak ada',
};
console.log('[assemble] verify', JSON.stringify(info, null, 2));
const problems = [];
if (info.frames !== totalFrames) problems.push(`frames ${info.frames} ≠ ${totalFrames}`);
if (v.avg_frame_rate !== `${WANT.fps}/1`) problems.push(`avg_frame_rate ${v.avg_frame_rate}`);
if (Number(v.width) !== WANT.width || Number(v.height) !== WANT.height) problems.push('resolusi salah');
if (Math.abs(Number(j.format.duration) - totalDur) > 0.05) problems.push(`durasi ${j.format.duration} ≠ ${totalDur.toFixed(3)}`);
if (!a) problems.push('tidak ada audio');
else if (Math.abs(Number(a.duration) - totalDur) > 0.05) problems.push(`durasi audio ${a.duration} ≠ ${totalDur.toFixed(3)}`);
if (problems.length) {
  console.error('ASSEMBLE VERIFY FAILED: ' + problems.join('; '));
  process.exitCode = 1;
} else {
  console.log(`ASSEMBLE OK — ${WANT.width}x${WANT.height} · ${WANT.fps} fps CFR · ${totalFrames} frame · ${totalDur.toFixed(2)} s · ${info.size} · ${fmtHms((Date.now() - t0) / 1000)}`);
}
