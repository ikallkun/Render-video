#!/usr/bin/env node
// ============================================================================
// ASSEMBLE — gabungkan master VS Code + stage X + loading v1 → satu video akhir.
//
// Urutan default (alur cerita):
//   Stage X (Termux + Gboard) → Loading v1 (16% → 100% + hold) → Master VS Code
//   (lirik + credit `created by HAIKAL` yang hold sampai frame terakhir).
//
// Audio diambil dari master (AAC 48k stereo) dan digeser sebesar total durasi
// klip stage di depannya; klip stage sendiri silent. Video di-concat stream-copy
// (tanpa re-encode) — semua klip wajib 1080×1920, 60 fps CFR, H.264 yuv420p
// (encode stage di stages/shared/stage_render.mjs sudah disamakan dengan render.mjs).
//
// Usage:
//   node scripts/assemble.mjs                        # default: x,load,master
//   node scripts/assemble.mjs --order=load,master    # tanpa stage X
//   node scripts/assemble.mjs --order=x,master       # tanpa loading v1
//   node scripts/assemble.mjs --order=master         # master saja (re-mux audio)
// Opsi: --master=…  --x=…  --load=…  --out=…  --order=x,load,master  --force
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

const DEFAULT_INPUTS = {
  master: path.join(OUT_DIR, META.outputName || 'master_1080x1920_60fps.mp4'),
  x: path.join(ROOT, 'stages/x-terminal/out/x_terminal_1080x1920_60fps.mp4'),
  load: path.join(ROOT, 'stages/loading/out/loading_v1_1080x1920_60fps.mp4'),
};
const base = path.basename(DEFAULT_INPUTS.master).replace(/\.mp4$/i, '');
const opt = {
  master: DEFAULT_INPUTS.master,
  x: DEFAULT_INPUTS.x,
  load: DEFAULT_INPUTS.load,
  out: path.join(OUT_DIR, `${base}_lengkap.mp4`),
  order: 'x,load,master',
  force: false,
};

for (const a of process.argv.slice(2)) {
  const m = /^--([a-z]+)(?:=(.*))?$/.exec(a);
  if (!m) throw new Error('Argumen tidak dikenal: ' + a);
  const [, key, val] = m;
  if (key === 'force') opt.force = true;
  else if (['master', 'x', 'load', 'out'].includes(key)) opt[key] = path.resolve(ROOT, val);
  else if (key === 'order') opt.order = String(val);
  else throw new Error('Opsi tidak dikenal: --' + key);
}

const fmtHms = (sec) => {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
const mb = (n) => (n / 1048576).toFixed(1) + ' MB';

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

const tokens = String(opt.order || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!tokens.length) throw new Error('--order kosong');
for (const t of tokens) if (!(t in DEFAULT_INPUTS)) throw new Error(`--order: nama tidak dikenal "${t}" (pakai: x, load, master)`);
if (new Set(tokens).size !== tokens.length) throw new Error('--order: ada nama dobel');
if (!tokens.includes('master')) throw new Error('--order wajib menyertakan master (sumber audio + video utama)');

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
  const cIdx = tokens.indexOf(t);
  const audioDelay = cIdx === 0 ? 0 : segs.reduce((s, x) => s + x.frames, 0) / WANT.fps;
  segs.push({ key: t, ...p, audioDelay });
}

const masterSeg = segs.find((s) => s.key === 'master');
if (!masterSeg.a) throw new Error('Master tidak punya stream audio: ' + masterSeg.file + '\nRender master dengan audio (node scripts/render.mjs --merge) atau tambahkan audio dulu.');
for (const s of segs) if (s.key !== 'master' && s.a) console.log(`[assemble] catatan: audio di "${s.key}" diabaikan — audio akhir diambil dari master.`);

const totalFrames = segs.reduce((s, x) => s + x.frames, 0);
const totalDur = totalFrames / WANT.fps;
const delayMs = Math.round(masterSeg.audioDelay * 1000);

fs.mkdirSync(path.dirname(opt.out), { recursive: true });
if (fs.existsSync(opt.out) && !opt.force) {
  console.log(`[assemble] output sudah ada: ${path.relative(ROOT, opt.out)} — pakai --force untuk menimpa.`);
  process.exit(0);
}

console.log('[assemble] urutan:', segs.map((s) => `${s.key} (${s.frames} fr, ${s.duration.toFixed(2)} s)`).join(' → '));
console.log(`[assemble] total ${totalFrames} frame = ${totalDur.toFixed(2)} s @ ${WANT.fps} fps · audio master delay ${delayMs} ms`);

const tmpDir = path.join(OUT_DIR, '.assemble_tmp');
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });
const listTxt = path.join(tmpDir, 'concat.txt');
fs.writeFileSync(listTxt, segs.map((s) => `file '${s.file.replace(/'/g, "'\\''")}'`).join('\n') + '\n');

const af = `[1:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,adelay=${delayMs}:all=1,apad=whole_dur=${totalDur.toFixed(4)},atrim=0:${totalDur.toFixed(4)},asetpts=N/SR/TB[a]`;
const ffArgs = ['-y', '-hide_banner', '-loglevel', 'error',
  '-f', 'concat', '-safe', '0', '-i', listTxt,
  '-i', masterSeg.file,
  '-filter_complex', af,
  '-map', '0:v:0', '-map', '[a]',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
  '-t', totalDur.toFixed(4), '-movflags', '+faststart', opt.out];

const t0 = Date.now();
fs.rmSync(opt.out, { force: true });
const r = spawnSync('ffmpeg', ffArgs, { encoding: 'utf8' });
if (r.status !== 0) { console.error(r.stderr); throw new Error('FFmpeg assemble gagal'); }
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
