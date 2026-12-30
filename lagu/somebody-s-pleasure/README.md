# HAIKAL Edition — Template Video Lirik Kinetic VS Code 3D

Template reusable untuk video lirik 1080×1920 @ 60 fps bergaya VS Code 3D (DNA `datang-lagi/`),
dengan alur cerita **Stage X (Termux + Gboard) → Loading v1 → Master VS Code**, background reaktif,
momen perbaikan kata ala IntelliSense, dan credit `created by HAIKAL` yang hold sampai frame terakhir.

- **Aturan & standar lengkap**: [`HAIKAL_EDITION.md`](HAIKAL_EDITION.md) — baca ini sebelum mengisi lagu baru.
- **Stage X / Loading v1**: [`stages/README.md`](stages/README.md).
- **Status bar kit**: [`assets/statusbar/README.md`](assets/statusbar/README.md).
- **Referensi gaya final**: `../datang-lagi/` (jangan diubah) dan `../lyricsenrai/` (grammar interaksi).

> Isi `_template/` adalah **demo 13 detik** ("Contoh Lagu" / "Nama Artis") untuk smoke-test engine.
> Jangan render demo ini sebagai video final — buat lagu baru di `../lagu/<judul>/`.

---

## 1. Mulai lagu baru

Dari folder `_template/`:

```bash
npm run new-song -- "Judul Lagu" "Nama Artis"
# = node scripts/new_song.mjs "Judul Lagu" "Nama Artis"
# → menyalin template ke ../lagu/<slug>/ dan mengisi identitas lagu di choreography.js
cd ../lagu/<slug>
```

Yang diisi otomatis: `songTitle`, `artist`, `title`/`fnName` (camelCase), `outputName`,
`creditTitle`, `creditArtist`, `credit.sub`, nama file aktif di explorer & terminal logs.
Sisanya (`LINES`, `CAMERA_SHOTS`, `OUTRO`, komponen pendukung) masih contoh — ganti sesuai lagu.

Atau salin manual: `cp -r _template ../lagu/<judul>` lalu edit `choreography.js`.

### Langkah produksi

| # | Langkah | Perintah | Catatan |
|---|---|---|---|
| 1 | Siapkan audio | lihat §2 | `assets/edit.wav` 48 kHz stereo, di-pad sampai `META.duration` |
| 2 | Isi `choreography.js` | — | META, LINES, CAMERA_SHOTS, OUTRO, log, impact, dll. Ikuti `HAIKAL_EDITION.md` |
| 3 | Audit lirik/timing | `npm run audit` | tulis `preview/timing_table.md`; cek warna ≥3 & ejaan `uncertain` |
| 4 | Preview live (opsional) | `npm run preview` | buka `http://127.0.0.1:4174/` (butuh `assets/edit.mp3` untuk suara) |
| 5 | **Preview gate** | `npm run light-preview` | 360×640 @ 12 fps + audio → `preview/preview_360x640_12fps.mp4` + contact sheet |
| 6 | Smoke test render | `node scripts/render.mjs --frames=4 --audio=0 --out=output/_smoke.mp4` | pastikan 0 error console; hapus file smoke setelahnya |
| 7 | Benchmark | `npm run benchmark` | proyeksi waktu di device |
| 8 | Render master | `node scripts/render.mjs --chunk=1/12` … `--chunk=12/12`, lalu `npm run render:merge` | atau penuh: `npm run render`; lihat §4 |
| 9 | Stage X photo + video | `npm run stage:x` | default 1080×1920@60; `--mode=photo` hanya foto |
| 10 | Loading v1 | `npm run stage:loading` | default 1080×1920@60, 16%→100% + hold |
| 11 | **Rakit video akhir** | `npm run assemble` | X → Loading → Master, audio master digeser; `ASSEMBLE OK` |
| 12 | (Opsional) TikTok HD 60fps | `npm run tiktok -- output/<file>_lengkap.mp4 output/<file>_TIKTOK_HD_60FPS.mp4` | ingest 1080×1920 60 fps |

---

## 2. Audio & aset per lagu

Template sengaja **tidak** menyertakan audio. File yang diharapkan di `assets/`:

| File | Wajib? | Fungsi |
|---|---|---|
| `edit.wav` | ya untuk preview/render ber-audio | master audio 48 kHz stereo, sudah di-pad senyap sampai `META.duration` |
| `edit.mp3` | opsional | audio preview live (`npm run preview`); tanpa ini studio tetap jalan tanpa suara |
| `edit_envelopes.json` | opsional | envelope 120 Hz (kick/vokal) untuk beat & libs; tanpa ini engine memakai fallback kick bersih |

Membuat dari lagu sumber (ffmpeg + ffprobe di PATH):

```bash
# Opsi A — potong + padding + BPM + envelope sekaligus (menulis edit.wav, edit.mp3, edit_envelopes.json)
node scripts/extract/extract_audio_beats.mjs --input lagu.mp3 --start 0 --duration 60 --outdir ./assets
# lalu samakan durasi edit.wav dengan META.duration (apad + atrim) bila perlu:
ffmpeg -y -i assets/edit.wav -af "apad=whole_dur=60,atrim=0:60,asetpts=N/SR/TB" -ar 48000 -ac 2 -c:a pcm_s16le assets/edit.wav

# Opsi B — envelope saja dari edit.wav yang sudah ada (butuh numpy + scipy):
python3 scripts/extract/audio_envelopes.py assets/edit.wav assets/edit_envelopes.json 60
```

`server.mjs` menyediakan manifes `/__assets.json` (keberadaan `edit.wav`, `edit.mp3`, `edit_envelopes.json`),
jadi halaman & engine **tidak memicu 404** saat aset opsional belum ada.

---

## 3. Struktur folder

```
_template/                      (salinan bersih → lagu/<judul>/)
├── HAIKAL_EDITION.md           kontrak mutu / aturan
├── README.md                   file ini
├── choreography.js             META, LAYOUT, PALETTE, LINES, CAMERA_SHOTS, OUTRO (+ komponen demo)
├── engine.js                   renderer WebGL2 VS Code 3D (kamera, DOF, bloom, bg reaktif, focusWindows)
├── index.html                  studio live + capture mode + overlay credit
├── server.mjs                  static server + /__assets.json
├── package.json                npm scripts
├── assets/
│   ├── CascadiaCode.ttf        font utama
│   └── statusbar/              kit SVG status bar final + make_statusbar.py + README
├── data/                       (kosong) → isi lirik-timing.json bila ada ejaan uncertain
├── scripts/
│   ├── harness.mjs             Xvfb + Chromium headed (ANGLE llvmpipe) + openStudio/grabFrame
│   ├── preview.mjs             light preview 360×640 @ 12 fps + contact sheet (butuh edit.wav)
│   ├── render.mjs              master 1080×1920 @ 60 fps: full / --chunk / --merge / --clip / --benchmark
│   ├── assemble.mjs            gabung Stage X + Loading + Master → output/<nama>_lengkap.mp4
│   ├── new_song.mjs            scaffold lagu baru ke ../lagu/<slug>/
│   ├── timing_audit.mjs        tabel audit → preview/timing_table.md
│   ├── tiktok_prep.mjs         konversi ingest TikTok HD 60 fps (opsional)
│   └── extract/                (opsional) analyze_reference, extract_audio_beats, audio_envelopes
└── stages/
    ├── README.md               panduan stage X, transisi A, loading v1
    ├── shared/                 loading_v1.{css,js} + stage_render.mjs
    ├── x-terminal/             x_termux_kb.{html,css,js} + render_stage_x.mjs → out/
    └── loading/                loading_v1.{html,css,js} + render_stage_loading.mjs → out/
```

Folder hasil (dibuat otomatis, tidak ikut disalin `new_song`): `output/`, `preview/`, `stages/*/out/`.

---

## 4. Render master 1080×1920 @ 60 fps

Semua dijalankan dari folder lagu. Render di device ini lambat (llvmpipe) → **wajib chunked** kalau penuh.

```bash
# benchmark cepat (proyeksi durasi)
node scripts/render.mjs --benchmark

# klip pendek 1080p60 + audio untuk cek kualitas
node scripts/render.mjs --clip=5.6,1.2 --out=output/clip_koreksi.mp4

# chunked: 12 chunk, aman bila terputus (chunk yang sudah lengkap otomatis di-SKIP)
node scripts/render.mjs --chunk=1/12
node scripts/render.mjs --chunk=2/12
# ... sampai 12/12, lalu:
node scripts/render.mjs --merge          # → output/<META.outputName> + VERIFY OK

# atau sekali jalan penuh:
node scripts/render.mjs
```

- Progress live: `% · frame global · elapsed · fps · ETA · s/frame`; satu baris permanen tiap 1%; log per frame di `output/render.log`.
- `--merge` memverifikasi jumlah frame, resolusi, fps, dan durasi audio; keluar `VERIFY OK` bila lolos.
- Env: `FPS=60`, `CHUNKS=12`, `CRF=15`, `PORT=4174`.
- Opsi lain: `--force`, `--keep`, `--audio=0|1` (untuk `--frames`).

### Stage X & Loading

```bash
npm run stage:x:quick      # 540×960@24, cepat — cek visual sebelum produksi
npm run stage:x            # produksi: out/x_terminal_keyboard.png (1080×1920) + out/x_terminal_1080x1920_60fps.mp4
npm run stage:loading:quick
npm run stage:loading      # out/loading_v1_1080x1920_60fps.mp4 (16% → 100% + hold 1.5 dtk)
```

Detail opsi & timeline: [`stages/README.md`](stages/README.md).

### Rakit video akhir

```bash
npm run assemble
# default: stage X → loading v1 → master  →  output/<nama>_lengkap.mp4
# opsi: --order=load,master | --order=x,master | --order=master
#       --master=… --x=… --load=… --out=… --force
```

Semua klip wajib 1080×1920, 60 fps CFR, H.264 yuv420p (encode stage sudah disamakan dengan `render.mjs`
supaya video bisa di-concat stream-copy tanpa re-encode). Audio diambil dari master dan di-geser sebesar
total durasi klip stage di depannya; klip stage silent. Hasil diverifikasi (`ASSEMBLE OK`).

---

## 5. Catatan teknis

- **Playwright + Xvfb**: `scripts/harness.mjs` mencari `playwright` lokal → global `npm root -g` → `/root/.local/lib/node_modules/playwright`. Chromium dijalankan **headed** di bawah Xvfb agar WebGL memakai ANGLE → Mesa llvmpipe (headless SwiftShader crash di perangkat ini). Flag: `--no-sandbox --disable-dev-shm-usage --autoplay-policy=no-user-gesture-required --mute-audio`.
- **Audio tidak diputar saat capture**: mode capture (`?capture=1`) tidak memuat audio; audio final di-mux ffmpeg dari `assets/edit.wav`.
- **Jangan hapus** `datang-lagi/`, `lyricsenrai/`, atau `video yang ingin ikal buat (jadikan sebagai referensi)/` di folder induk — semuanya acuan.
- **SFX belum ada** dan tidak dipasang otomatis (lihat `HAIKAL_EDITION.md` §12).

---

## 6. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| `Audio file not found: …/assets/edit.wav` | Siapkan `assets/edit.wav` (§2) atau untuk smoke test pakai `--audio=0` / `--frames`. |
| `preview.mjs` gagal karena audio | Light preview butuh `assets/edit.wav` (sinkronisasi); siapkan dulu. |
| `Browser error: [console.error] … 404` | Pastikan server yang jalan adalah `server.mjs` terbaru (endpoint `/__assets.json`). Matikan server lama di port 4174 lalu ulangi. |
| `assemble`: `tidak cocok untuk concat stream-copy` | Klip stage dirender di ukuran/fps lain (mis. quick 540×960@24). Render ulang di `--size=1080 --fps=60` (atau hapus dari `--order`). |
| Render penuh terputus | Ulangi perintah `--chunk=i/n` yang sama; chunk lengkap di-skip. Pastikan semua chunk ada lalu `--merge`. |
| WebGL context lost / crash | Pastikan tidak ada Chromium lain berebut memori; tutup aplikasi berat; ulangi chunk. `render.mjs` otomatis retry 3×. |
| Judul terlalu panjang di loading | `fitTitle()` otomatis mengecil sampai 40 px; kalau masih > 900 px, persingkat `META.songTitle` untuk tampilan stage. |
| Ejaan lirik diragukan | Catat di `data/lirik-timing.json` → `uncertain[]`; akan muncul di `npm run audit`. |
