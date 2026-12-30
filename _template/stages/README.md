# Stages — Stage X (Termux + Gboard), Transisi A, Loading v1

Tiga bagian sebelum master VS Code di video akhir:

```
… [opsional: tes render master]  →  Stage X  →  Loading v1  →  Master VS Code (credit di akhir)
```

Urutan perakitan diatur `scripts/assemble.mjs` (`--order=x,load,master` default).

---

## 1. Stage X — `x-terminal/`

| File | Fungsi |
|---|---|
| `x_termux_kb.html` | Markup HP Android: status bar final (`../../assets/statusbar/statusbar.svg`), terminal Termux, extra keys, Gboard, overlay Loading v1, `#flash` |
| `x_termux_kb.css` | Gaya stage; **tanpa** `.tx-idbar` (title bar dihapus), `.tx-body` mulai di top **84 px** |
| `x_termux_kb.js` | Timeline deterministik `window.seek(t)`; config dari query string; ekspor `window.TIMELINE` |
| `render_stage_x.mjs` | Render foto & video via Chromium headed (Xvfb) → ffmpeg |

Semua data lagu diambil otomatis dari `choreography.js` (`META`, `LINES`, `CAMERA_SHOTS`):

| Query | Sumber |
|---|---|
| `title`, `artist` | `META.songTitle`, `META.artist` |
| `duration`, `bpm` | `META.duration`, `META.bpm` |
| `lines` | jumlah baris `LINES` yang punya token `bgWord` |
| `shots` | `CAMERA_SHOTS.length` |
| `frames`, `fps`, `chunks` | `Math.round(duration*60)`, `60`, `CHUNKS` env (default 12) |
| `output` | `META.outputName` → perintah `buka output/<outputName>` |

Cerita di terminal:
1. `haikal@studio:~/lagu $ node buat-video "<Judul>"` diketik dengan Gboard (popup tombol + getaran visual), Enter → keyboard turun.
2. Log build berjalan (durasi/BPM, jumlah baris & shot, WebGL2, resolusi, jumlah frame, progress bar, `merge + verifikasi`, `selesai`).
3. Prompt baru → `buka output/<outputName>` diketik → Enter → keyboard turun → **transisi A** → Loading v1 fade-in sampai **16%**.

```bash
# dari folder lagu
npm run stage:x            # produksi 1080×1920@60: foto + video ke stages/x-terminal/out/
npm run stage:x:photo      # hanya foto out/x_terminal_keyboard.png (1080×1920)
npm run stage:x:quick      # video 540×960@24 (cepat, cek visual)

# opsi lengkap:
node stages/x-terminal/render_stage_x.mjs --size=540 --fps=24 --limit=8 --mode=video --sheet=0 --out=/tmp/opencode/x.mp4
```

- Opsi: `--size=1080|540`, `--fps=60`, `--limit=0` (potong N detik pertama), `--mode=all|photo|video`, `--out=…`, `--sheet=1|0`.
- Output default: `out/x_terminal_keyboard.png`, `out/x_terminal_1080x1920_60fps.mp4`, `out/sheet_x_terminal_1080p.jpg` (sheet hanya bila `--limit=0`).
- Frame sementara: `/tmp/opencode/haikal_stage_x_frames/`.
- `window.TIMELINE`: `zoom`, `loadFade`, `loadBarStart`, `loadBarEnd`, `loadEndPct` (16), `photoT`, `duration`, `enter1`, `enter2`, `prompt2`, `last2`, dll.

---

## 2. Transisi X → Loading (hanya A)

Tidak ada varian C (bar terbang). Urutan di `x_termux_kb.js` (`seek` fase akhir):

| Waktu (`zt = t − TL.zoom`) | Efek |
|---|---|
| `zoom` | Enter `buka output/…` selesai; keyboard turun |
| `zoom + 0.00 → +0.40` | Terminal zoom-in + bloom: `#phone` scale 1→2.1, blur 10 px, brightness 1.8, opacity → 0.04 |
| `zoom + 0.04 → +0.54` | Flash putih tipis `#e8f0ff`, opacity `sin(u·π) · 0.40` |
| `zoom + 0.50` (`TL.loadFade`) | Loading v1 mulai fade-in menimpa terminal |
| `zoom + 0.62 → +0.98` | Prompt `$ play "<Judul>"` fade-in |
| `zoom + 0.64 → +0.98` | Bar `[ … ] 16 blok` fade-in |
| `zoom + 0.77 → +2.02` (`loadBarStart` → `loadBarEnd`) | Blok terisi 0% → **16%** (easeOut) — `TL.loadEndPct = 16` |
| `zoom + 0.98 → +1.34` | Baris status `> memuat audio…` fade-in |
| `zoom + 2.16` (`TL.duration`) | Selesai — bingkai terakhir = Loading v1 16% (siap disambung stage loading) |

`window.__photo = true` memaksa `paintFinalTerminal()` untuk foto state-independent (momen sebelum Enter pada `buka output/…`, `TL.photoT`). Momen 16% identik dengan bingkai pertama stage loading.

---

## 3. Loading v1 — `loading/` + `shared/`

| File | Fungsi |
|---|---|
| `../shared/loading_v1.css` | Gaya loading v1 (dipakai overlay stage X dan stage mandiri): `#ltitle` inline-block agar `fitTitle()` akurat |
| `../shared/loading_v1.js` | `window.LoadingV1`: `BLOCKS=16`, `STEPS`, `buildBlocks`, `paintBlocks` (pembulatan %, blok menyala `floor(pct/100·16)`), `stepText`, `fitTitle(maxW=900, min 40px)` |
| `loading_v1.html/css/js` | Stage mandiri: overlay selalu tampil, `window.TL = { start, dur, hold, total, pctAt(t) }` |
| `render_stage_loading.mjs` | Render video stage loading |
| `../shared/stage_render.mjs` | Helper bersama: `parseArgs`, `openStage`, `setStageSize`, `renderClip`, `makeSheet`, `probeFile` |

- Layout: latar `#000000`; kiri atas `$ play "<Judul>"`; tengah judul kapital (glow biru tipis, auto-fit ≤900 px) + artis + bar `[` 16 blok `]` + persen + `> <status>` dengan kursor blok.
- Status per progress: 0 `memuat audio…` · 25% `menyusun lirik…` · 50% `menyusun koreografi…` · 75% `merender frame…` · 97% `menggabungkan audio…` · 100% `selesai`.
- Progress mandiri: mulai `start` (default **16%**) → 100% dengan `easeOut` selama `dur` (default **8 dtk**), lalu `hold` (default **1.5 dtk**). Total 9.5 dtk.
- Tahap loading **statis hitam** — tidak ada tint reaktif dari lagu.

```bash
npm run stage:loading        # 1080×1920@60 → stages/loading/out/loading_v1_1080x1920_60fps.mp4
npm run stage:loading:quick  # 540×960@24
node stages/loading/render_stage_loading.mjs --size=1080 --fps=60 --start=16 --dur=8 --hold=1.5
```

- Opsi: `--size=1080|540`, `--fps=60`, `--start=16`, `--dur=8`, `--hold=1.5`, `--limit=0`, `--out=…`, `--sheet=1|0`.
- Output default: `out/loading_v1_1080x1920_60fps.mp4`, `out/sheet_loading_1080p.jpg`.
- Frame sementara: `/tmp/opencode/haikal_stage_loading_frames/`.

---

## 4. Kontrak encoding & perakitan

- `renderClip()` di `shared/stage_render.mjs` menulis MP4 dengan setelan yang sama dengan `scripts/render.mjs` (H.264 High 5.1, yuv420p, bt709 tv-range, `crf 15`, `preset fast`, `-movflags +faststart`) **hanya bila** `--size=1080 --fps=60`.
- `scripts/assemble.mjs` memeriksa setiap klip (h264, 1080×1920, 60/1 fps, yuv420p) lalu concat **stream-copy** + audio master yang di-geser `adelay` sebesar total durasi klip stage sebelumnya, di-`apad`/`atrim` ke total durasi, AAC 320k 48 kHz stereo.
- Klip stage di-render **tanpa audio**; audio akhir selalu dari master.
- Bila `assemble` mengeluh “tidak cocok untuk concat stream-copy”, berarti ada klip yang dirender di quick mode (540×960@24) — render ulang di 1080×1920@60 atau keluarkan dari `--order`.

---

## 5. Cek cepat sebelum produksi

```bash
# stage X 5 detik pertama (540×960@24) — cepat
node stages/x-terminal/render_stage_x.mjs --mode=video --size=540 --fps=24 --limit=5 --sheet=0 --out=/tmp/opencode/x_5s.mp4

# foto produksi 1080×1920
node stages/x-terminal/render_stage_x.mjs --mode=photo

# loading 2 detik (540×960@24)
node stages/loading/render_stage_loading.mjs --size=540 --fps=24 --limit=2 --out=/tmp/opencode/load_2s.mp4

# uji sambungan penuh tanpa 1080p (opsional, lebih lama): full 540@24 + sheet
node stages/x-terminal/render_stage_x.mjs --mode=video --size=540 --fps=24
node stages/loading/render_stage_loading.mjs --size=540 --fps=24
```
