#!/usr/bin/env node
// ============================================================================
// NEW SONG — salin _template → ../lagu/<slug>/ lalu isi identitas lagu di choreography.js.
//
// Usage (dari folder _template/):
//   node scripts/new_song.mjs "Judul Lagu" "Nama Artis"
//   npm run new-song -- "Judul Lagu" "Nama Artis"
// Opsi: --from=<folder template>  --out=<folder tujuan>
//
// Yang diisi otomatis: songTitle, artist, title/fnName (camelCase), outputName,
// creditTitle, creditArtist, credit.sub, nama file aktif di EXPLORER_FILES, dan
// nama fungsi/lagu di TERMINAL_LOGS. Lirik + timing + kamera (LINES, CAMERA_SHOTS,
// OUTRO) tetap contoh demo — ganti sesuai lagu baru (lihat HAIKAL_EDITION.md).
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const pos = [];
let from = TEMPLATE_ROOT;
let outDir = null;
for (const a of args) {
  const m = /^--([a-z]+)=(.*)$/.exec(a);
  if (!m) { pos.push(a); continue; }
  if (m[1] === 'from') from = path.resolve(m[2]);
  else if (m[1] === 'out') outDir = path.resolve(m[2]);
  else throw new Error('Opsi tidak dikenal: --' + m[1]);
}
const [title, artist] = pos;
if (!title || !artist) {
  console.error('Usage: node scripts/new_song.mjs "Judul Lagu" "Nama Artis" [--from=…] [--out=…]');
  process.exit(1);
}
const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = strip(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'lagu';
const camel = strip(title).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join('') || 'laguBaru';
const outName = `${strip(title).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'lagu'}_1080x1920_60fps.mp4`;
const dest = outDir || path.resolve(TEMPLATE_ROOT, '../lagu', slug);
const src = from;

if (fs.existsSync(dest)) {
  console.error(`Folder tujuan sudah ada: ${dest}\nHapus/pindahkan dulu atau pakai --out=<folder lain>.`);
  process.exit(1);
}
if (!fs.existsSync(path.join(src, 'choreography.js'))) {
  console.error(`Template tidak ditemukan di: ${src}`);
  process.exit(1);
}

// Salin template tanpa artefak build/render.
const SKIP_DIRS = new Set(['node_modules', '.git', 'output', 'preview', 'ref_audit']);
function copyDir(s, d, rel = '') {
  fs.mkdirSync(d, { recursive: true });
  for (const ent of fs.readdirSync(s, { withFileTypes: true })) {
    const r = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      if (SKIP_DIRS.has(ent.name)) continue;
      // out/ stage berisi hasil render — jangan ikut disalin.
      if (/^stages\/(x-terminal|loading)\/out$/.test(r)) continue;
      copyDir(path.join(s, ent.name), path.join(d, ent.name), r);
    } else if (ent.isFile()) {
      if (/\.log$/.test(ent.name)) continue;
      fs.copyFileSync(path.join(s, ent.name), path.join(d, ent.name));
    }
  }
}
copyDir(src, dest);

// Isi identitas lagu di choreography.js
const q = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const choPath = path.join(dest, 'choreography.js');
let cho = fs.readFileSync(choPath, 'utf8');
function mustReplace(re, rep, label) {
  if (!re.test(cho)) throw new Error('new_song: gagal mengganti ' + label + ' di choreography.js (format template berubah?)');
  cho = cho.replace(re, rep);
}
mustReplace(/songTitle: '[^']*'/, `songTitle: '${q(title)}'`, 'songTitle');
mustReplace(/artist: '[^']*'/, `artist: '${q(artist)}'`, 'artist');
mustReplace(/title: '[^']*',/, `title: '${camel}.ts',`, 'title');
mustReplace(/fnName: '[^']*'/, `fnName: '${camel}'`, 'fnName');
mustReplace(/outputName: '[^']*'/, `outputName: '${outName}'`, 'outputName');
mustReplace(/creditTitle: '[^']*'/, `creditTitle: '${q(title)}'`, 'creditTitle');
mustReplace(/creditArtist: '[^']*'/, `creditArtist: '${q(artist)}'`, 'creditArtist');
mustReplace(/sub: '[^']*'/, `sub: '${q(title)} • ${q(artist)}'`, 'credit.sub');
mustReplace(/name: '[^']*\.ts', col: '#f0f6fc'/, `name: '${camel}.ts', col: '#f0f6fc'`, 'EXPLORER_FILES');
cho = cho.replace(/contohLagu/g, camel);
cho = cho.replace(/Contoh Lagu — Nama Artis/g, `${q(title)} — ${q(artist)}`);
fs.writeFileSync(choPath, cho);

console.log(`OK  ${path.relative(process.cwd(), dest)}`);
console.log(`    judul   : ${title}`);
console.log(`    artis   : ${artist}`);
console.log(`    tab     : ${camel}.ts  · fungsi ${camel}()`);
console.log(`    output  : output/${outName}`);
console.log(`    credit  : created by HAIKAL / ${title} • ${artist}`);
console.log('');
console.log('Langkah berikutnya (dari folder lagu baru):');
console.log('  1. Siapkan audio → assets/edit.wav (48 kHz stereo, di-pad sampai durasi) + opsional assets/edit.mp3 & assets/edit_envelopes.json');
console.log('  2. Isi META/LINES/CAMERA_SHOTS/OUTRO di choreography.js (aturan: _template/HAIKAL_EDITION.md)');
console.log('  3. npm run audit → npm run light-preview (preview gate) → render chunked + merge');
console.log('  4. npm run stage:x (foto + video) · npm run stage:loading · npm run assemble');
