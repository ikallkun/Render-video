// ============================================================================
// HAIKAL Edition — VS Code Kinetic Lyric Choreography (template / demo)
// ----------------------------------------------------------------------------
// Salin folder _template ke lagu/<judul>/ lalu ganti isi file ini dengan lagu
// baru: META, LINES (lirik + timing per kata), CAMERA_SHOTS, OUTRO.
// Demo 13 dtk ini sengaja kecil supaya bisa dipakai smoke-test engine.
// Aturan lengkap: HAIKAL_EDITION.md
// ============================================================================

export const META = {
  // ── Identitas lagu (wajib diisi saat produksi) ──
  songTitle: 'Contoh Lagu',
  artist: 'Nama Artis',
  // ── Identitas IDE ──
  title: 'contohLagu.ts',      // nama file tab aktif
  author: 'HAIKAL',            // brand / prompt terminal: haikal@studio
  brandTab: 'haikal.ts',
  fnName: 'contohLagu',
  fileIcon: 'TS',
  langLabel: 'TypeScript',
  tabIconCol: '#3178c6',
  tab2IconCol: '#9d174d',
  accentCol: '#f472b6',

  // ── Output ──
  width: 1080,
  height: 1920,
  fps: 120,                    // simulasi internal (2 langkah per frame output 60 fps)
  duration: 13.0,              // detik — samakan dengan totalFrames / fps
  totalFrames: 1560,           // duration * fps
  outputName: 'contoh_lagu_1080x1920_60fps.mp4',
  audioWav: 'assets/edit.wav', // audio siap pakai (sudah di-pad ke duration)

  // ── Musik (hasil scripts/extract/extract_audio_beats.mjs) ──
  bpm: 96,
  beatPhase: 0.0,

  // ── Mood & look (default mengikuti REFERENCE_DNA datang-lagi) ──
  moodShift: [9998, 9999],     // [t0,t1] hangat → dingin; aktifkan saat ada bridge instrumental
  flareWindow: [9996, 9997, 9998, 9999],
  highlightWord: '',           // highlight kemunculan kata yang sama (opsional)
  highlightAt: 9999,
  blurAmount: 1.30,
  monitorFx: 0.85,
  darkFx: 0.0,
  darkDesat: 0.24,
  camBold: 1.12,               // DNA kamera referensi — jangan diubah tanpa alasan
  scrollKeepRow: 14,
  seed: 2026,

  // ── HAIKAL Edition — background reaktif ──
  // Tint gelap = hitam dicampur warna kata aktif (0.15–0.25). Kata putih → hitam.
  bgTintStrength: 0.18,
  bgTintFade: 0.16,            // detik (transisi halus ±0.15–0.20)

  // ── Chrome IDE ──
  gitBumpAt: 9.05,
  errorTimes: [],
  clearErrorAt: 9999,

  // ── End credit (hold sampai frame terakhir, TANPA fade-out) ──
  creditTitle: 'Contoh Lagu',
  creditArtist: 'Nama Artis',
};

export const LAYOUT = {
  charAdv: 9.05,
  centerCol: 15.5,
  actBarW: 80,
  sideW: 352,
  minimapRes: 220,
};

// One Dark Pro Flat — palet warna terminal/kode yang dipakai untuk emosi lirik.
// Warna ditentukan per FRASA (bukan fungsi sintaks). Lihat HAIKAL_EDITION.md §5.
export const PALETTE = {
  kw: '#c678dd',       // orchid
  fn: '#61afef',       // sky-blue
  obj: '#e06c75',      // coral-red
  strGold: '#e5c07b',  // gold
  strGreen: '#98c379', // emerald
  teal: '#56b6c2',     // cyan
  orange: '#d19a66',   // amber
  danger: '#ff5370',   // crimson-rose
  white: '#e6edf3',    // netral
  punct: '#8b949e',
  brGold: '#e5c07b',
  brViolet: '#c678dd',
  brCyan: '#56b6c2',
  comment: '#7c889c',
  backing: '#f472b6',
  gutter: '#2f3644',
  gutterAct: '#7d8590',
};

export const EXPLORER_FILES = [
  { indent: 1, icon: '▾', iconCol: '#9ca3af', name: 'src', col: '#cbd5e1' },
  { indent: 2, icon: 'TS', iconCol: '#3178c6', name: 'contohLagu.ts', col: '#f0f6fc', active: true, git: 'M' },
  { indent: 2, icon: 'TS', iconCol: '#56b6c2', name: 'haikal.ts', col: '#9ca3af' },
  { indent: 2, icon: 'TS', iconCol: '#3178c6', name: 'lirik.d.ts', col: '#8b949e' },
  { indent: 1, icon: '{}', iconCol: '#e5c07b', name: 'package.json', col: '#8b949e' },
  { indent: 1, icon: 'M↓', iconCol: '#61afef', name: 'README.md', col: '#8b949e' },
];

export const TERMINAL_LOGS = [
  { t0: 0.10, t1: 0.50, prefix: 'haikal@studio ', pCol: '#98c379', text: '$ npx tsx contohLagu.ts', col: '#d1d5db' },
  { t0: 4.95, t1: 5.45, prefix: '♪ ', pCol: '#c678dd', text: 'now playing  Contoh Lagu — Nama Artis', col: '#9ca3af' },
  { t0: 9.10, t1: 9.65, prefix: '✓ ', pCol: '#98c379', text: 'compiled contohLagu() · 4 lyric strings · 0 errors', col: '#98c379' },
];

export const IMPACT_TIMES = [
  { t: 0.24, s: 0.78 },
  { t: 1.05, s: 0.92 },
  { t: 6.25, s: 1.00 },  // correction accepted
];

export const ERROR_GLITCH_WINDOWS = [];

export const RACK_FOCUS_WINDOWS = [
  { t0: 0.00, t1: 0.42, shift: 56.0, mode: 'intro' },
];

const tok = (text, color, t0, t1, opts = {}) => ({ text, color, t0, t1, ...opts });

// Lyric string-literal row builder.
// words: [[text, colorKey, t0, t1, opts?], ...] — spasi otomatis di depan kata (kecuali kata pertama).
// Setiap kata lirik otomatis menjadi pemicu background reaktif (bgWord: true);
// warna putih/netral otomatis mengembalikan background ke hitam.
function lyric(num, tOpen, words, tClose, extra = {}) {
  const tokens = [tok('"', 'punct', tOpen, tOpen + 0.025, { snapIn: true })];
  words.forEach(([text, color, t0, t1, opts], i) => {
    tokens.push(tok((i ? ' ' : '') + text, color, t0, t1, { bgWord: true, ...opts }));
  });
  tokens.push(tok('"', 'punct', tClose, tClose + 0.025, { snapIn: true }));
  tokens.push(tok(',', 'punct', tClose + 0.03, tClose + 0.07));
  return { num, indent: 2, tokens, ...extra };
}

// ── LINES: wrapper + 4 baris lirik demo + penutup ──
// Aturan warna: tiap baris ≥3 kata = minimal 3 segmen warna (tanpa batas maks);
// baris 1–2 kata dikecualikan. Warna mengikuti emosi frasa (Opsi A: kata sama
// boleh beda warna di baris lain).
export const LINES = [
  {
    num: '01', indent: 0,
    tokens: [
      tok('export ', 'kw', 0.02, 0.10),
      tok('const ', 'kw', 0.10, 0.18),
      tok('lirik', 'fn', 0.18, 0.26),
      tok(' = [', 'brGold', 0.26, 0.34),
    ],
  },

  // L1 — 3 kata, 3 emosi: hangat → cinta → pujian (coral / crimson / amber)
  lyric('02', 0.98, [
    ['aku', 'obj', 1.06, 1.30],
    ['cinta', 'danger', 1.36, 1.66, { hero: 1.15 }],
    ['padamu', 'orange', 1.72, 2.08],
  ], 2.24),

  // L2 — kata putih di tengah: background kembali hitam saat "itu" diketik
  lyric('03', 2.94, [
    ['rindu', 'obj', 3.02, 3.32],
    ['itu', 'white', 3.38, 3.58],
    ['perih', 'danger', 3.64, 3.98, { hero: 1.1 }],
  ], 4.14),

  // L3 — MOMEN PERBAIKAN KATA (tipikal IntelliSense):
  //   salah ketik "rind" → popup 3 saran → pilih "rindu" → lanjut "padamu".
  //   Kamera otomatis fokus ke popup selama tOpen..tAccept lalu kembali ke baris.
  lyric('04', 4.82, [
    ['aku', 'white', 4.90, 5.12],
    ['rindu', 'obj', 6.25, 6.33, { snapIn: true }],
    ['padamu', 'orange', 6.40, 6.76],
  ], 6.86, {
    cursorColor: '#e06c75',
    liveReplace: {
      colStart: 5,          // posisi "rind" (di luar indent): setelah `"aku `
      oldText: 'rind',
      oldColor: 'orange',
      tOldStart: 5.40,
      tOldEnd: 5.70,
      tSelectStart: 5.76,
      tReplaceAt: 6.25,     // = autocomplete.tAccept
    },
    autocomplete: {
      tOpen: 5.86,
      tSelect: 6.06,
      tAccept: 6.25,
      anchorChar: 7,        // kolom (di luar indent) sebagai titik tengah popup
      items: [
        { kind: 'm', label: 'rindu', sig: '(heart)', color: '#e06c75' },
        { kind: 'm', label: 'rindukan', sig: '(longing)', color: '#d19a66' },
        { kind: 'm', label: 'kerinduan', sig: '(nostalgia)', color: '#e5c07b' },
      ],
    },
  }),

  // L4 — 4 frasa: netral → tumbuh → putih (jeda hitam) → hangat
  lyric('05', 7.14, [
    ['kau', 'teal', 7.22, 7.44],
    ['ada', 'strGreen', 7.50, 7.78],
    ['di', 'white', 7.84, 7.98],
    ['sini', 'strGold', 8.04, 8.36],
  ], 8.54),

  {
    num: '06', indent: 0,
    tokens: [tok('];', 'brGold', 8.76, 8.90, { snapIn: true })],
  },
];

// ── AFTER EFFECTS GRAPH-EDITOR CAMERA SHOTS (DNA referensi) ──
// S(t, dist, yaw, pitch, roll, fov, trackX, panBiasX, panBiasY, curve)
// curve = gerak DARI shot ini KE shot berikutnya: snapOut / whip / zolly / float.
const S = (t, dist, yaw, pitch, roll, fov, trackX, panBiasX, panBiasY, curve) =>
  ({ t, dist, yaw, pitch, roll, fov, trackX, panBiasX, panBiasY, curve });

const OV_DIST = 1720, OV_FOV = 38, OV_PANX = 21, OV_PANY = 160;

export const CAMERA_SHOTS = [
  // intro dive → L1
  S(0.00,  860,  0.44, -0.16,  0.13, 45, 0.30, -10,  10, 'snapOut'),
  S(0.44,  360, -0.30,  0.10, -0.09, 39, 0.92,   6,   0, 'float'),
  // L1  aku cinta padamu
  S(0.96,  370,  0.30,  0.09,  0.10, 38, 0.90,   8,   0, 'snapOut'),
  S(1.46,  300, -0.28, -0.06, -0.09, 36, 0.82, -14,  -2, 'float'),
  S(2.30,  340,  0.34, -0.05,  0.11, 37, 0.93,  -6,   0, 'whip'),
  S(2.82,  520, -0.20,  0.06, -0.06, 38, 0.55, -10,  -2, 'float'),
  // L2  rindu itu perih
  S(3.60,  320,  0.30,  0.07,  0.10, 36, 0.94,  10,   2, 'whip'),
  S(4.26,  560,  0.22,  0.05,  0.06, 38, 0.55, -12,  -2, 'float'),
  // L3  aku [rind → rindu] padamu  (camera fokus ke popup saat tOpen..tAccept)
  S(4.90,  400, -0.26,  0.07, -0.08, 37, 0.86,  -8,   0, 'snapOut'),
  S(5.35,  345,  0.22, -0.05,  0.08, 36, 0.90,   6,   2, 'float'),
  S(6.32,  370, -0.18,  0.05, -0.06, 36, 0.90,  -4,   0, 'float'),
  S(6.86,  560,  0.20,  0.05,  0.06, 38, 0.50, -12,  -2, 'whip'),
  // L4  kau ada di sini
  S(7.50,  320, -0.30,  0.08, -0.10, 36, 0.94,   8,   2, 'whip'),
  S(8.22,  380,  0.28, -0.06,  0.09, 37, 0.88,  -8,   0, 'float'),
  S(8.72,  560,  0.18,  0.05,  0.05, 38, 0.45, -12,  -2, 'whip'),
  // closing `];` → pull-back → hold
  S(9.04,  390,  0.26, -0.06,  0.08, 36, 0.88,   6,   0, 'snapOut'),
  S(9.44,  350, -0.18,  0.04, -0.05, 35, 0.92,  -8,   2, 'float'),
  S(9.86,  330, -0.10,  0.03, -0.04, 36, 0.90,  -4,   2, 'zolly'),
  S(10.42, OV_DIST, 0, 0, 0, OV_FOV, 0.0, OV_PANX, OV_PANY, 'zolly'),
  S(13.00, OV_DIST, 0, 0, 0, OV_FOV, 0.0, OV_PANX, OV_PANY, 'zolly'),
];

// Closing overview + fade + credit schedule (engine + index overlay read this).
export const OUTRO = {
  overviewAt: 10.18,
  overviewBlend: 0.95,
  overviewGoalStart: 10.30,
  overviewGoalEnd: 11.05,
  overviewScroll: 2.5,
  calmAt: 9.96,
  calmSpan: 1.50,
  fadeStart: 11.10,
  fadeEnd: 11.60,
  creditInStart: 11.82,
  creditInEnd: 12.32,
  credit: {
    pre: 'created by',
    name: 'HAIKAL',
    sub: 'Contoh Lagu • Nama Artis',
  },
};
