// ============================================================================
// SOMEBODY'S PLEASURE — Aziz Hedra · VS Code Kinetic Code Lyric Choreography
// HAIKAL Edition — 67.0 s timeline @ 1080x1920 (sim 120 Hz, output 60 fps):
//   0.00– 4.60  intro dive — `export async function somebodySPleasure() {` /
//               `const lyrics = [` (audio potongan 61.5 s, intro instrumental)
//   4.60–60.06  14 lyric-string rows (timing kata dari audio + video referensi)
//  60.20–61.50  closing code rows `];` / `return lyrics;` / `}` / comment
//  61.55–63.40  zolly pull-back ke FULL editor overview (20 baris)
//  64.10–64.65  fade ke #000000 · 64.80–65.35 credit fade-in
//  65.35–67.00  credit HOLD sampai frame terakhir (tanpa fade-out)
// ============================================================================

export const META = {
  // ── Identitas lagu ──
  songTitle: 'Somebody\'s Pleasure',
  artist: 'Aziz Hedra',
  // ── Identitas IDE ──
  title: 'somebodySPleasure.ts',
  author: 'HAIKAL',
  brandTab: 'haikal.ts',
  fnName: 'somebodySPleasure',
  fileIcon: 'TS',
  langLabel: 'TypeScript',
  tabIconCol: '#3178c6',
  tab2IconCol: '#9d174d',
  accentCol: '#f472b6',

  // ── Output ──
  width: 1080,
  height: 1920,
  fps: 120,                    // simulasi internal (2 langkah per frame output 60 fps)
  duration: 67.0,              // detik — master 67.0 s (audio 61.5 s + silent tail)
  totalFrames: 8040,           // duration * fps
  outputName: 'somebody_s_pleasure_1080x1920_60fps.mp4',
  audioWav: 'assets/edit.wav',

  // ── Musik (scripts/extract/audio_envelopes.py) ──
  bpm: 124.14,
  beatPhase: 0.425,

  // ── Mood & look (DNA datang-lagi) ──
  moodShift: [9998, 9999],
  flareWindow: [9996, 9997, 9998, 9999],
  highlightWord: '',
  highlightAt: 9999,
  blurAmount: 1.30,
  monitorFx: 0.85,
  darkFx: 0.0,
  darkDesat: 0.24,
  camBold: 1.12,
  scrollKeepRow: 14,
  seed: 2026,

  // ── HAIKAL Edition — background reaktif ──
  bgTintStrength: 0.18,
  bgTintFade: 0.16,

  // ── Chrome IDE ──
  gitBumpAt: 60.24,            // `];` menutup array → activity badge 1 → 2
  errorTimes: [],
  clearErrorAt: 9999,

  // ── End credit (hold sampai frame terakhir, TANPA fade-out) ──
  creditTitle: 'Somebody\'s Pleasure',
  creditArtist: 'Aziz Hedra',
};

export const LAYOUT = {
  charAdv: 9.05,
  centerCol: 15.5,
  actBarW: 80,
  sideW: 352,
  minimapRes: 220,
};

// One Dark Pro Flat — palet warna emosi frasa.
export const PALETTE = {
  kw: '#c678dd',
  fn: '#61afef',
  obj: '#e06c75',
  strGold: '#e5c07b',
  strGreen: '#98c379',
  teal: '#56b6c2',
  orange: '#d19a66',
  danger: '#ff5370',
  white: '#e6edf3',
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
  { indent: 2, icon: 'TS', iconCol: '#3178c6', name: 'somebodySPleasure.ts', col: '#f0f6fc', active: true, git: 'M' },
  { indent: 2, icon: 'TS', iconCol: '#56b6c2', name: 'haikal.ts', col: '#9ca3af' },
  { indent: 2, icon: 'TS', iconCol: '#3178c6', name: 'lirik.d.ts', col: '#8b949e' },
  { indent: 1, icon: '{}', iconCol: '#e5c07b', name: 'package.json', col: '#8b949e' },
  { indent: 1, icon: 'M↓', iconCol: '#61afef', name: 'README.md', col: '#8b949e' },
];

export const TERMINAL_LOGS = [
  { t0: 0.08, t1: 0.62, prefix: 'haikal@studio ', pCol: '#98c379', text: '$ npx tsx somebodySPleasure.ts', col: '#d1d5db' },
  { t0: 1.25, t1: 1.95, prefix: '♪ ', pCol: '#c678dd', text: 'now playing  Somebody\'s Pleasure — Aziz Hedra', col: '#9ca3af' },
  { t0: 61.70, t1: 62.30, prefix: '✓ ', pCol: '#98c379', text: 'compiled somebodySPleasure() · 14 lyric strings · 5 fixes · 0 errors', col: '#98c379' },
];

export const IMPACT_TIMES = [
  { t: 0.24, s: 0.80 },
  { t: 27.62, s: 0.98 },  // "insecure" accepted
  { t: 45.52, s: 1.02 },  // "pleasure" accepted
  { t: 50.28, s: 0.96 },  // outro hook entry
  { t: 60.22, s: 0.72 },  // `];` closes the array
];

export const ERROR_GLITCH_WINDOWS = [];

export const RACK_FOCUS_WINDOWS = [
  { t0: 0.00, t1: 0.44, shift: 58.0, mode: 'intro' },
  { t0: 6.00, t1: 6.46, shift: 30.0 },
  { t0: 11.28, t1: 11.80, shift: 30.0 },
  { t0: 15.42, t1: 15.96, shift: 30.0 },
  { t0: 27.10, t1: 27.74, shift: 30.0 },
  { t0: 45.10, t1: 45.68, shift: 30.0 },
  { t0: 61.50, t1: 62.20, shift: 24.0 },
];

const tok = (text, color, t0, t1, opts = {}) => ({ text, color, t0, t1, ...opts });

// Lyric string-literal row builder.
// words: [[text, colorKey, t0, t1, opts?], ...]
function lyric(num, tOpen, words, tClose, extra = {}) {
  const tokens = [tok('"', 'punct', tOpen, tOpen + 0.025, { snapIn: true })];
  words.forEach(([text, color, t0, t1, opts], i) => {
    tokens.push(tok((i ? ' ' : '') + text, color, t0, t1, { bgWord: true, ...opts }));
  });
  tokens.push(tok('"', 'punct', tClose, tClose + 0.025, { snapIn: true }));
  tokens.push(tok(',', 'punct', tClose + 0.03, tClose + 0.07));
  return { num, indent: 2, tokens, ...extra };
}

// ── LINES: 2 wrapper + 14 baris lirik + 4 closing = 20 baris ──
// 5 momen perbaikan kata (IntelliSense autocomplete + liveReplace):
//   L1 blink · L2 goodbye · L3 away · L7 insecure · L11 pleasure
export const LINES = [
  // 01 ── wrapper: export async function somebodySPleasure() {
  {
    num: '01',
    indent: 0,
    tokens: [
      tok('export ', 'kw', 0.04, 0.12),
      tok('async ', 'kw', 0.14, 0.21),
      tok('function ', 'kw', 0.23, 0.32),
      tok('somebodySPleasure', 'fn', 0.34, 0.58),
      tok('(', 'brGold', 0.60, 0.62, { snapIn: true }),
      tok(')', 'brGold', 0.63, 0.65, { snapIn: true }),
      tok(' ', 'punct', 0.66, 0.67),
      tok('{', 'brViolet', 0.68, 0.72, { snapIn: true }),
    ],
  },
  // 02 ── const lyrics = [
  {
    num: '02',
    indent: 2,
    tokens: [
      tok('const ', 'kw', 3.52, 3.62),
      tok('lyrics', 'obj', 3.64, 3.80),
      tok(' = ', 'punct', 3.82, 3.88),
      tok('[', 'brGold', 3.90, 3.96, { snapIn: true }),
    ],
  },

  // 03 ── L1  It was in a blink of an eye  (koreksi: blin → blink)
  lyric('03', 4.60, [
    ['It', 'fn', 4.76, 4.98],
    ['was', 'fn', 5.14, 5.50],
    ['in', 'teal', 5.62, 5.84],
    ['a', 'teal', 5.90, 5.98],
    ['blink', 'strGold', 6.30, 6.40],
    ['of', 'orange', 6.90, 7.14],
    ['an', 'orange', 7.24, 7.56],
    ['eye', 'obj', 7.76, 8.44],
  ], 8.50, {
    cursorColor: '#e5c07b',
    liveReplace: {
      colStart: 13,
      oldText: 'blin',
      oldColor: 'orange',
      tOldStart: 5.98,
      tOldEnd: 6.12,
      tSelectStart: 6.14,
      tReplaceAt: 6.30,
    },
    autocomplete: {
      tOpen: 6.00,
      tSelect: 6.16,
      tAccept: 6.30,
      anchorChar: 15,
      items: [
        { kind: 'm', label: 'blink', sig: '(moment)', color: '#e5c07b' },
        { kind: 'm', label: 'blank', sig: '(empty)', color: '#d19a66' },
        { kind: 'm', label: 'blind', sig: '(unseen)', color: '#e06c75' },
      ],
    },
  }),

  // 04 ── L2  Find a way how to say goodbye  (koreksi: goodby → goodbye)
  lyric('04', 9.05, [
    ['Find', 'teal', 9.20, 9.54],
    ['a', 'teal', 9.58, 9.86],
    ['way', 'fn', 9.90, 10.18],
    ['how', 'fn', 10.22, 10.70],
    ['to', 'orange', 10.74, 10.98],
    ['say', 'strGold', 11.02, 11.22],
    ['goodbye', 'obj', 11.64, 11.74],
  ], 12.36, {
    cursorColor: '#e06c75',
    liveReplace: {
      colStart: 23,
      oldText: 'goodby',
      oldColor: 'orange',
      tOldStart: 11.26,
      tOldEnd: 11.44,
      tSelectStart: 11.46,
      tReplaceAt: 11.64,
    },
    autocomplete: {
      tOpen: 11.28,
      tSelect: 11.46,
      tAccept: 11.64,
      anchorChar: 26,
      items: [
        { kind: 'f', label: 'goodbye', sig: '(farewell)', color: '#e06c75' },
        { kind: 'f', label: 'goodnight', sig: '(night)', color: '#56b6c2' },
        { kind: 'f', label: 'goodwill', sig: '(kindness)', color: '#98c379' },
      ],
    },
  }),

  // 05 ── L3  I've got to take me away  (koreksi: awya → away)
  lyric('05', 12.78, [
    ['I\'ve', 'fn', 12.82, 13.34],
    ['got', 'fn', 13.40, 13.72],
    ['to', 'teal', 13.74, 14.24],
    ['take', 'orange', 14.30, 14.90],
    ['me', 'strGold', 14.92, 15.36],
    ['away', 'danger', 15.80, 15.90],
  ], 16.46, {
    cursorColor: '#ff5370',
    liveReplace: {
      colStart: 21,
      oldText: 'awya',
      oldColor: 'orange',
      tOldStart: 15.40,
      tOldEnd: 15.58,
      tSelectStart: 15.60,
      tReplaceAt: 15.80,
    },
    autocomplete: {
      tOpen: 15.42,
      tSelect: 15.60,
      tAccept: 15.80,
      anchorChar: 23,
      items: [
        { kind: 'v', label: 'away', sig: '(far)', color: '#ff5370' },
        { kind: 'v', label: 'awake', sig: '(alert)', color: '#61afef' },
        { kind: 'v', label: 'always', sig: '(forever)', color: '#e5c07b' },
      ],
    },
  }),

  // 06 ── L4  From all sadness  (emoji frasa: sendu → berat → perih)
  lyric('06', 17.05, [
    ['From', 'kw', 17.22, 17.62],
    ['all', 'orange', 17.66, 17.92],
    ['sadness', 'danger', 17.94, 19.40],
  ], 21.25),

  // 07 ── L5  Stitch all my wounds  (putih "my" = jeda hitam sesaat)
  lyric('07', 21.58, [
    ['Stitch', 'strGreen', 21.86, 22.20],
    ['all', 'fn', 22.22, 22.52],
    ['my', 'white', 22.56, 22.88],
    ['wounds', 'danger', 22.98, 23.42],
  ], 23.52),

  // 08 ── L6  Confess all the sins
  lyric('08', 23.68, [
    ['Confess', 'kw', 23.78, 24.38],
    ['all', 'orange', 24.44, 24.76],
    ['the', 'orange', 24.80, 24.98],
    ['sins', 'danger', 25.02, 25.46],
  ], 25.58),

  // 09 ── L7  And took all my insecure  (koreksi: insecrue → insecure)
  lyric('09', 25.80, [
    ['And', 'teal', 25.84, 26.08],
    ['took', 'fn', 26.12, 26.48],
    ['all', 'obj', 26.52, 26.82],
    ['my', 'orange', 26.86, 27.02],
    ['insecure', 'danger', 27.62, 27.72],
  ], 29.65, {
    cursorColor: '#ff5370',
    liveReplace: {
      colStart: 17,
      oldText: 'insecrue',
      oldColor: 'orange',
      tOldStart: 27.06,
      tOldEnd: 27.30,
      tSelectStart: 27.34,
      tReplaceAt: 27.62,
    },
    autocomplete: {
      tOpen: 27.10,
      tSelect: 27.34,
      tAccept: 27.62,
      anchorChar: 21,
      items: [
        { kind: 'p', label: 'insecure', sig: '(unsure)', color: '#ff5370' },
        { kind: 'v', label: 'insure', sig: '(cover)', color: '#e5c07b' },
        { kind: 'p', label: 'insecurely', sig: '(weakly)', color: '#c678dd' },
      ],
    },
  }),

  // 10 ── L8  When will I got the love
  lyric('10', 30.18, [
    ['When', 'teal', 30.28, 31.06],
    ['will', 'fn', 31.10, 31.44],
    ['I', 'fn', 31.46, 31.70],
    ['got', 'orange', 31.74, 32.34],
    ['the', 'orange', 32.38, 32.76],
    ['love', 'danger', 32.80, 33.58],
  ], 33.62),

  // 11 ── L9  That is so pure?  (kata tanya ditarik pelan mengikuti sustain)
  lyric('11', 33.78, [
    ['That', 'fn', 33.84, 34.28],
    ['is', 'teal', 34.34, 34.68],
    ['so', 'teal', 34.76, 35.90],
    ['pure?', 'strGold', 36.00, 38.20],
  ], 38.42),

  // 12 ── L10  Gotta have to always make sure
  lyric('12', 38.68, [
    ['Gotta', 'obj', 38.82, 39.38],
    ['have', 'obj', 39.40, 39.68],
    ['to', 'orange', 39.72, 39.94],
    ['always', 'strGold', 40.00, 40.72],
    ['make', 'strGold', 40.76, 41.44],
    ['sure', 'strGreen', 41.48, 42.08],
  ], 42.18),

  // 13 ── L11  That I'm not just somebody's pleasure  (koreksi: plesure → pleasure)
  lyric('13', 42.36, [
    ['That', 'teal', 42.52, 42.98],
    ['I\'m', 'fn', 43.02, 43.52],
    ['not', 'kw', 43.56, 43.74],
    ['just', 'orange', 43.78, 43.98],
    ['somebody\'s', 'orange', 44.02, 45.02],
    ['pleasure', 'danger', 45.52, 45.64],
  ], 48.10, {
    cursorColor: '#ff5370',
    liveReplace: {
      colStart: 30,
      oldText: 'plesure',
      oldColor: 'orange',
      tOldStart: 45.06,
      tOldEnd: 45.30,
      tSelectStart: 45.34,
      tReplaceAt: 45.52,
    },
    autocomplete: {
      tOpen: 45.10,
      tSelect: 45.34,
      tAccept: 45.52,
      anchorChar: 34,
      items: [
        { kind: 'n', label: 'pleasure', sig: '(delight)', color: '#ff5370' },
        { kind: 'n', label: 'pressure', sig: '(stress)', color: '#e5c07b' },
        { kind: 'n', label: 'treasure', sig: '(gem)', color: '#56b6c2' },
      ],
    },
  }),

  // 14 ── L12  Gotta have
  lyric('14', 49.85, [
    ['Gotta', 'orange', 50.28, 50.86],
    ['have', 'obj', 51.05, 51.78],
  ], 51.96),

  // 15 ── L13  Gotta have
  lyric('15', 52.12, [
    ['Gotta', 'strGold', 52.34, 52.92],
    ['have', 'orange', 53.10, 54.02],
  ], 54.14),

  // 16 ── L14  To always make sure  (hold lirik sampai 60.06 seperti referensi)
  lyric('16', 54.30, [
    ['To', 'fn', 54.38, 54.68],
    ['always', 'strGold', 54.74, 55.46],
    ['make', 'orange', 55.50, 56.38],
    ['sure', 'strGreen', 56.48, 57.78],
  ], 60.06),

  // 17 ── closing `];`
  {
    num: '17',
    indent: 2,
    tokens: [tok('];', 'brGold', 60.22, 60.34, { snapIn: true })],
  },
  // 18 ── return lyrics;
  {
    num: '18',
    indent: 2,
    tokens: [
      tok('return ', 'kw', 60.40, 60.50),
      tok('lyrics', 'obj', 60.52, 60.64),
      tok(';', 'punct', 60.66, 60.70),
    ],
  },
  // 19 ── closing brace
  {
    num: '19',
    indent: 0,
    tokens: [tok('}', 'brViolet', 60.84, 60.90, { snapIn: true })],
  },
  // 20 ── closing comment (last active row)
  {
    num: '20',
    indent: 2,
    tokens: [
      tok('// ', 'comment', 60.98, 61.04, { snapIn: true }),
      tok('Somebody\'s Pleasure · Aziz Hedra', 'comment', 61.06, 61.50),
    ],
  },
];

// ── AFTER EFFECTS GRAPH-EDITOR CAMERA SHOTS (DNA referensi) ──
const S = (t, dist, yaw, pitch, roll, fov, trackX, panBiasX, panBiasY, curve) =>
  ({ t, dist, yaw, pitch, roll, fov, trackX, panBiasX, panBiasY, curve });

const OV_DIST = 1720, OV_FOV = 38, OV_PANX = 21, OV_PANY = 201;

export const CAMERA_SHOTS = [
  // intro dive → wrapper rows 01–02 (intro instrumental 0–4.6)
  S(0.00,  860,  0.44, -0.18,  0.14, 46, 0.30, -10,  12, 'snapOut'),
  S(0.50,  350, -0.30,  0.10, -0.09, 39, 0.94,   6,   0, 'float'),
  S(1.30,  330,  0.26, -0.07,  0.08, 36, 0.90,  -8,   2, 'float'),
  S(2.45,  420, -0.26,  0.08, -0.08, 38, 0.62,   8,   0, 'float'),
  S(3.55,  360,  0.28, -0.06,  0.09, 36, 0.92,  -6,   2, 'snapOut'),
  S(4.25,  300, -0.22,  0.06, -0.07, 35, 0.98,   8,   0, 'float'),
  // L1  It was in a blink of an eye  (blink correction 6.00–6.30)
  S(4.72,  420,  0.32, -0.08,  0.10, 38, 0.86,  -8,   0, 'snapOut'),
  S(5.45,  320, -0.24,  0.07, -0.08, 36, 0.94,  10,  -2, 'float'),
  S(6.20,  310,  0.28, -0.06,  0.10, 36, 0.96,  -6,   2, 'zolly'),
  S(6.95,  280, -0.26,  0.08, -0.09, 35, 0.97,  10,   0, 'float'),
  S(7.55,  350,  0.30, -0.05,  0.09, 37, 0.90, -10,   2, 'whip'),
  // L2  Find a way how to say goodbye  (goodbye correction 11.28–11.64)
  S(9.15,  480, -0.30,  0.09, -0.10, 39, 0.78,   6,   0, 'snapOut'),
  S(9.85,  350,  0.28, -0.07,  0.09, 36, 0.92, -10,   2, 'float'),
  S(10.90, 300, -0.32,  0.06, -0.10, 35, 0.96,   8,   0, 'zolly'),
  S(11.70, 370,  0.24, -0.06,  0.08, 37, 0.90,  -8,   2, 'float'),
  // L3  I've got to take me away  (away correction 15.42–15.80)
  S(12.85, 450,  0.30, -0.08,  0.10, 38, 0.82,  -6,   0, 'snapOut'),
  S(13.55, 320, -0.26,  0.07, -0.09, 36, 0.94,  10,   0, 'float'),
  S(14.45, 290,  0.30, -0.06,  0.11, 35, 0.97,  -8,   2, 'zolly'),
  S(15.55, 360, -0.24,  0.06, -0.08, 36, 0.93,  12,   0, 'float'),
  // L4  From all sadness  (hold sendu sampai 21.25)
  S(17.12, 520, -0.28,  0.08, -0.09, 39, 0.70,   4,   0, 'snapOut'),
  S(17.95, 360,  0.26, -0.06,  0.09, 36, 0.90,  -8,   2, 'float'),
  S(18.85, 320, -0.30,  0.06, -0.09, 35, 0.94,   8,   0, 'float'),
  S(19.90, 390,  0.22, -0.05,  0.08, 37, 0.86,  -6,   2, 'float'),
  // L5  Stitch all my wounds
  S(21.68, 430,  0.28, -0.07,  0.10, 37, 0.84,  -6,   0, 'whip'),
  S(22.25, 310, -0.26,  0.06, -0.09, 35, 0.96,   8,   2, 'float'),
  S(22.95, 340,  0.28, -0.05,  0.08, 36, 0.93,  -8,   0, 'whip'),
  // L6  Confess all the sins
  S(23.75, 420, -0.30,  0.08, -0.09, 37, 0.84,   6,   0, 'snapOut'),
  S(24.35, 300,  0.26, -0.06,  0.09, 35, 0.96,  -8,   2, 'float'),
  S(25.00, 350, -0.24,  0.05, -0.08, 36, 0.92,   8,   0, 'float'),
  // L7  And took all my insecure  (insecure correction 27.10–27.62)
  S(25.88, 480,  0.30, -0.08,  0.10, 38, 0.78,  -6,   0, 'whip'),
  S(26.60, 340, -0.28,  0.07, -0.09, 36, 0.92,  10,   0, 'float'),
  S(27.65, 300,  0.26, -0.05,  0.09, 35, 0.96,  -6,   2, 'float'),
  S(28.65, 420, -0.22,  0.06, -0.07, 37, 0.84,   8,   0, 'float'),
  // L8  When will I got the love
  S(30.25, 500,  0.32, -0.08,  0.10, 39, 0.74,  -8,   0, 'snapOut'),
  S(31.05, 330, -0.26,  0.07, -0.09, 36, 0.94,  10,   2, 'float'),
  S(31.85, 300,  0.30, -0.06,  0.10, 35, 0.97,  -8,   0, 'zolly'),
  S(32.55, 370, -0.24,  0.05, -0.08, 37, 0.90,   6,   2, 'float'),
  // L9  That is so pure?  (drawl "pure?" 36.0–38.2)
  S(33.85, 440,  0.28, -0.07,  0.09, 37, 0.84,  -6,   0, 'snapOut'),
  S(34.55, 320, -0.26,  0.06, -0.08, 36, 0.94,   8,   0, 'float'),
  S(35.40, 300,  0.28, -0.05,  0.09, 35, 0.96,  -8,   2, 'zolly'),
  S(36.40, 360, -0.22,  0.06, -0.07, 36, 0.90,   8,  -2, 'float'),
  S(37.65, 330,  0.24, -0.05,  0.08, 35, 0.93,  -6,   2, 'float'),
  // L10  Gotta have to always make sure
  S(38.78, 520, -0.32,  0.09, -0.10, 39, 0.72,   6,   0, 'whip'),
  S(39.50, 350,  0.28, -0.07,  0.09, 36, 0.92, -10,   2, 'float'),
  S(40.20, 300, -0.30,  0.06, -0.10, 35, 0.96,   8,   0, 'zolly'),
  S(40.95, 320,  0.30, -0.06,  0.10, 35, 0.95,  -8,   2, 'float'),
  S(41.60, 380, -0.22,  0.05, -0.08, 37, 0.88,   8,   0, 'float'),
  // L11  That I'm not just somebody's pleasure  (pleasure correction 45.10–45.52)
  S(42.45, 500,  0.30, -0.08,  0.10, 39, 0.76,  -8,   0, 'snapOut'),
  S(43.15, 340, -0.28,  0.07, -0.09, 36, 0.92,  10,   0, 'float'),
  S(43.95, 300,  0.30, -0.06,  0.11, 35, 0.96,  -8,   2, 'zolly'),
  S(44.75, 290, -0.26,  0.07, -0.09, 35, 0.97,  10,   0, 'float'),
  S(45.35, 310,  0.28, -0.06,  0.10, 35, 0.96,  -8,   2, 'float'),
  S(46.25, 420, -0.20,  0.06, -0.07, 37, 0.84,   6,   0, 'float'),
  S(47.30, 470,  0.18, -0.05,  0.06, 38, 0.76,  -8,   0, 'float'),
  // L12  Gotta have (50.28)
  S(50.02, 560, -0.26,  0.08, -0.08, 39, 0.64,   4,   0, 'snapOut'),
  S(50.55, 350,  0.26, -0.06,  0.09, 36, 0.92,  -8,   2, 'float'),
  S(51.35, 330, -0.28,  0.06, -0.09, 35, 0.94,   8,   0, 'float'),
  // L13  Gotta have (52.34)
  S(52.25, 480,  0.30, -0.07,  0.10, 38, 0.78,  -8,   0, 'whip'),
  S(52.90, 320, -0.26,  0.06, -0.09, 35, 0.95,  10,   2, 'float'),
  S(53.55, 340,  0.28, -0.05,  0.08, 36, 0.93,  -8,   0, 'float'),
  // L14  To always make sure  (hold sampai 60.06)
  S(54.38, 500, -0.30,  0.08, -0.09, 38, 0.76,   6,   0, 'snapOut'),
  S(54.95, 340,  0.26, -0.06,  0.09, 36, 0.93, -10,   2, 'float'),
  S(55.75, 300, -0.28,  0.07, -0.09, 35, 0.96,   8,   0, 'float'),
  S(56.60, 330,  0.28, -0.05,  0.09, 35, 0.94,  -8,   2, 'float'),
  S(57.55, 390, -0.22,  0.06, -0.07, 37, 0.88,   8,   0, 'float'),
  S(59.10, 420,  0.18, -0.05,  0.06, 37, 0.84,  -6,   2, 'float'),
  // closing rows 17–20
  S(60.20, 400, -0.24,  0.06, -0.08, 36, 0.90,   6,   0, 'snapOut'),
  S(60.45, 360,  0.22, -0.05,  0.07, 35, 0.92,  -8,   2, 'float'),
  S(60.85, 350, -0.20,  0.05, -0.06, 35, 0.92,   8,   2, 'snapOut'),
  S(61.05, 420,  0.18, -0.05,  0.06, 37, 0.86,  -8,   0, 'float'),
  // pull-back zolly to full-editor overview
  S(61.55, 420,  0.14,  0.04,  0.05, 37, 0.80,  -6,   0, 'zolly'),
  S(63.40, OV_DIST, 0, 0, 0, OV_FOV, 0.0, OV_PANX, OV_PANY, 'zolly'),
  S(67.00, OV_DIST, 0, 0, 0, OV_FOV, 0.0, OV_PANX, OV_PANY, 'zolly'),
];

// Closing overview + fade + credit schedule.
export const OUTRO = {
  overviewAt: 61.50,
  overviewBlend: 0.95,
  overviewGoalStart: 61.60,
  overviewGoalEnd: 63.15,
  overviewScroll: 12,
  calmAt: 61.45,
  calmSpan: 1.80,
  fadeStart: 64.10,
  fadeEnd: 64.65,
  creditInStart: 64.80,
  creditInEnd: 65.35,
  credit: {
    pre: 'created by',
    name: 'HAIKAL',
    sub: 'Somebody\'s Pleasure • Aziz Hedra',
  },
};
