#!/usr/bin/env node
// Timing audit — tabel Markdown semua baris lirik + window ketik, timing per kata,
// dan flag ejaan yang belum pasti (data/lirik-timing.json → uncertain[]).
// Usage: node scripts/timing_audit.mjs [--out=preview/timing_table.md]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { META, LAYOUT, LINES, CAMERA_SHOTS, OUTRO } from '../choreography.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const outArg = process.argv.find((a) => a.startsWith('--out='));
const OUT = path.resolve(ROOT, outArg ? outArg.slice(6) : 'preview/timing_table.md');
const dataPath = path.join(ROOT, 'data/lirik-timing.json');
const data = fs.existsSync(dataPath) ? JSON.parse(fs.readFileSync(dataPath, 'utf8')) : {};
const uncertain = new Map((data.uncertain || []).map((u) => [u.line, u]));

const fx = (t) => (Number.isFinite(t) && t < 1000 ? t.toFixed(2) : '–');
const lines = [];
lines.push(`# ${META.songTitle || 'Judul'} — ${META.artist || 'Artis'} · Timing & Lyric Audit`);
lines.push('');
lines.push(`- Tab \`${META.title}\` · ${META.langLabel} · brand \`${META.brand || META.author}\` · ${META.width}×${META.height} · output 60 fps CFR (sim ${META.fps} Hz) · ${Number(META.duration).toFixed(1)} s · ${Math.round(META.duration * 60)} frame`);
lines.push(`- Audio: \`${META.audioWav || 'assets/edit.wav'}\` · BPM ${META.bpm} · beat ${(60 / META.bpm).toFixed(4)} s · phase ${META.beatPhase}`);
lines.push(`- Layout: charAdv ${LAYOUT.charAdv} · centerCol ${LAYOUT.centerCol} · actBarW ${LAYOUT.actBarW} · sideW ${LAYOUT.sideW} · minimapRes ${LAYOUT.minimapRes}`);
lines.push(`- BG reaktif: strength ${(META.bgTintStrength ?? 0.18)} · fade ${(META.bgTintFade ?? 0.16)} s · kata putih/netral & jeda → #000`);
const pullShot = CAMERA_SHOTS[CAMERA_SHOTS.length - 3];
const holdShot = CAMERA_SHOTS[CAMERA_SHOTS.length - 2];
if (pullShot && holdShot) {
  lines.push(`- Camera: ${CAMERA_SHOTS.length} shot · overview pull-back ${fx(pullShot.t)}–${fx(holdShot.t)} · hold ${fx(holdShot.t)}–${fx(OUTRO.fadeStart)} · fade ${fx(OUTRO.fadeStart)}–${fx(OUTRO.fadeEnd)} · credit ${fx(OUTRO.creditInStart)}–${fx(OUTRO.creditInEnd)} (held sampai ${Number(META.duration).toFixed(1)} s, tanpa fade-out)`);
}
lines.push('');
lines.push('## Baris lirik (string literal)');
lines.push('');
lines.push('| # | Row | Isi baris | Buka `"` | Timing kata (mulai–selesai, s) | Tutup `",` | Efek / flag |');
lines.push('|---|-----|-----------|---------:|-------------------------------|-----------:|-------------|');

let n = 0;
for (const line of LINES) {
  const toks = line.tokens || [];
  const full = toks.map((t) => t.text).join('');
  if (!full.startsWith('"')) continue; // hanya baris lirik string-literal
  n++;
  const open = toks[0];
  const closeTok = toks[toks.length - 2];
  const words = toks.slice(1, -2);
  const wordTxt = words
    .map((w) => `\`${w.text.trim()}\` ${w.t0.toFixed(2)}–${w.t1.toFixed(2)} (${(w.t1 - w.t0).toFixed(2)} s${w.hero ? `, hero ${w.hero}` : ''})`)
    .join(' · ');
  const flags = [];
  const colorSet = new Set(words.map((w) => w.color).filter((c) => c !== 'white'));
  if (words.length >= 3) flags.push(`warna: ${colorSet.size} warna${colorSet.size < 3 ? ' ⚠ <3' : ''}`);
  if (line.squiggle) flags.push(`squiggle \`${full.slice(line.squiggle.startChar, line.squiggle.endChar)}\` @ ${fx(line.squiggle.tStart)}`);
  if (line.autocomplete) flags.push(`autocomplete ${fx(line.autocomplete.tOpen)}→${fx(line.autocomplete.tAccept)} · saran: ${line.autocomplete.items.map((i) => i.label).join(' / ')}`);
  if (line.liveReplace) flags.push(`liveReplace \`${line.liveReplace.oldText}\` ${fx(line.liveReplace.tOldStart)}→${fx(line.liveReplace.tReplaceAt)}`);
  const u = uncertain.get(n);
  if (u) flags.push(`⚠ **${u.word}** — ${u.note}`);
  lines.push(`| ${String(n).padStart(2, '0')} | ${line.num || '—'} | \`${full}\` | ${fx(open?.t0)} | ${wordTxt} | ${fx(closeTok?.t0)} (end ${fx((closeTok?.t0 ?? 0) + 0.07)}) | ${flags.join('; ') || '—'} |`);
}

lines.push('');
lines.push('## Jadwal penutup (OUTRO)');
lines.push('');
lines.push('| Fase | Window (s) | Catatan |');
lines.push('|------|-----------:|---------|');
const closing = [
  ['Mulai overview (blend ke flat)', `${fx(OUTRO.overviewAt)}–${fx((OUTRO.overviewAt ?? 0) + (OUTRO.overviewBlend ?? 0))}`, `scroll goal ${OUTRO.overviewGoalStart}–${OUTRO.overviewGoalEnd} → overviewScroll ${OUTRO.overviewScroll}`],
  ['Calm (gerak kamera mereda)', `${fx(OUTRO.calmAt)}–${fx((OUTRO.calmAt ?? 0) + (OUTRO.calmSpan ?? 0))}`, 'beat zoom & weave turun halus ke 0'],
  ['Fade ke #000000', `${fx(OUTRO.fadeStart)}–${fx(OUTRO.fadeEnd)}`, 'master fade (video)'],
  ['Jeda hitam', `${fx(OUTRO.fadeEnd)}–${fx(OUTRO.creditInStart)}`, 'hitam pekat'],
  [`Credit fade-in \`${OUTRO.credit?.pre || 'created by'} ${OUTRO.credit?.name || 'HAIKAL'}\` / \`${OUTRO.credit?.sub || ''}\``, `${fx(OUTRO.creditInStart)}–${fx(OUTRO.creditInEnd)}`, 'naik 9 px → duduk di posisi akhir'],
  ['Credit hold sampai frame terakhir', `${fx(OUTRO.creditInEnd)}–${Number(META.duration).toFixed(2)}`, '**tanpa fade-out** (frame terakhir = credit)'],
];
for (const [a, b, c] of closing) lines.push(`| ${a} | ${b} | ${c} |`);

lines.push('');
lines.push('## Ejaan yang perlu dikonfirmasi telinga/mata');
lines.push('');
if ((data.uncertain || []).length) {
  for (const u of data.uncertain) lines.push(`- **L${u.line} \`${u.word}\`** — ${u.note}`);
} else {
  lines.push('- (tidak ada di data/lirik-timing.json)');
}
lines.push('');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'));
console.log(lines.join('\n'));
console.log(`\nSaved: ${OUT}`);
