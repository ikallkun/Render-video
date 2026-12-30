# Status Bar Kit — HAIKAL Edition

Aset status bar Android (tema HP Termux) untuk header video **1080 × 1920**.
Semua ikon adalah **SVG vektor murni** — teks sudah diubah jadi `<path>`, jadi tidak butuh font
apa pun saat dirender/dipakai di video. Aman di-zoom tanpa pecah.

Di-trace dari rekaman layar HP asli (720 × 1612, baris header 0–56, frame bersih ±1 dtk; arsip rekaman tidak disertakan di template).
Geometri rekaman (satuan px 720) dikali **×1,5** ke kanvas 1080; tinggi bar = 84 px (rasio 90 : 7, sama dengan 720 : 56).

---

## Aturan header final (sesuai instruksi)

| Bagian | Isi di header final |
|---|---|
| Kiri setelah jam | **Hanya ikon notifikasi Droide**, langsung di slot notifikasi pertama (x = 159,6). Ikon perekam layar & Termux **tidak dipakai** di header final — keduanya hanya ada di file arsip `statusbar_recording_ref.svg`. |
| Kanan (urutan) | `0,00` / `B/S` · `Vo` / `LTE` · `4G` + panah aktivitas abu + 4 bar putih · `4G` + 2 bar putih + 2 bar abu · baterai outline + nub + isi abu 87% + angka `87` |
| Jam | `14.43` (path murni) |
| Warna | putih `#ffffff` · abu `#4b4b4b` (isi baterai, 2 bar sinyal idle, panah aktivitas) · latar `#000000` |

Nilai `14.43`, `0,00 B/S`, dan `87` adalah kondisi HP di rekaman; ubah lewat builder kalau perlu (lihat bawah).

## Daftar file

| File | viewBox | Isi | Dipakai di `statusbar.svg`? |
|---|---|---|---|
| `statusbar.svg` | `0 0 1080 84` | **Header final lengkap** (latar hitam penuh + jam + Droide + semua ikon kanan) | — (ini hasilnya) |
| `statusbar_recording_ref.svg` | `0 0 1080 84` | Tata letak mentah rekaman: kamera + Droide + Termux di posisi aslinya | Tidak — hanya untuk QA/verifikasi piksel |
| `ic_clock_14_43.svg` | `0 0 87 31` | Jam `14.43` | ya |
| `ic_notif_droide.svg` | `0 0 29 30` | Ikon notifikasi Droide: cincin + sayap kanan-atas + chevron `>` | ya |
| `ic_notif_screenrecorder.svg` | `0 0 27 20` | Ikon perekam layar (kamera + lensa) | **arsip** |
| `ic_notif_termux.svg` | `0 0 29 25` | Ikon Termux `>_` | **arsip** |
| `ic_data_speed.svg` | `0 0 45 36` | `0,00` / `B/S` | ya |
| `ic_volte.svg` | `0 0 32 35` | `Vo` / `LTE` | ya |
| `ic_4g_data.svg` | `0 0 57 35` | `4G` + panah ↑↓ abu + 4 bar putih (bar terpendek = bar pertama) | ya |
| `ic_4g_signal.svg` | `0 0 57 35` | `4G` + 4 bar: 2 putih (aktif) + 2 abu `#4b4b4b` (idle) | ya |
| `ic_battery.svg` | `0 0 71 35` | Baterai: outline, nub, isi abu 87% dari track, angka `87` | ya |
| `ic_activity_arrows.svg` | `0 0 18 35` | Komponen panah aktivitas data (bagian dari `ic_4g_data`) | via `ic_4g_data` |
| `make_statusbar.py` | — | Builder semua SVG di atas (satu-satunya sumber kebenaran) | — |

Tidak ada ikon yang bergantung pada file lain (kecuali `ic_4g_data.svg` yang memuat panahnya sendiri).

## Cara pakai di video / HTML

```html
<!-- di dalam stage 1080x1920 -->
<img src="assets/statusbar/statusbar.svg"
     style="position:absolute;left:0;top:0;width:1080px;height:84px;display:block">
```

atau CSS:

```css
.statusbar{position:absolute;left:0;top:0;width:1080px;height:84px;
  background:url("assets/statusbar/statusbar.svg") 0 0 / 1080px 84px no-repeat}
```

- Tempel di **y = 0**. Latar SVG sudah hitam penuh 1080 × 84, jadi aman menimpa header lama.
- Karena vektor, cukup set `width:1080px;height:84px` — tetap tajam di render 2×/4K.
- File statis (tanpa animasi).

## Verifikasi

Gambar preview/QA awal (galeri ikon, perbandingan dengan rekaman, crop referensi) sudah dibersihkan dari template;
angka verifikasi yang tercatat saat trace (rata-rata selisih piksel 0–255 pada skala 720, area tinta):

| Area | Selisih | Catatan |
|---|---|---|
| **Seluruh header** | **3,3** | ≈ 1,3% |
| Jam `14.43` | 4,2 | bbox & posisi cocok |
| Kamera (arsip) | 4,6 | |
| Droide | 6,0 | |
| Termux (arsip) | 3,0 | |
| `0,00 B/S` | 12,7 | |
| `VoLTE` | 13,2 | |
| `4G data` | 13,9 | |
| `4G sinyal` | 7,2 | |
| Baterai | 15,9 | |

Batas luar setiap ikon cocok dalam **≤ 1 px** di skala 720. Sisa selisih berasal dari font HP asli
(Roboto/Google Sans, tidak tersedia di perangkat build) yang diganti Liberation Sans Bold/Regular
dengan lebar & posisi glyph dikunci ke rekaman, ditambah blur perekaman 720p — tidak terlihat di ukuran video.

## Ganti jam / persen baterai / regenerate

Butuh `fontTools` **hanya saat build** (`PYTHONPATH=/tmp/opencode/pylib` atau `pip install fonttools`) dan font
`/usr/share/fonts/truetype/liberation/LiberationSans-{Bold,Regular}.ttf`. Saat dipakai di video tidak butuh apa-apa.

```bash
cd "video lyrics vscode/_template/assets/statusbar"
PYTHONPATH=/tmp/opencode/pylib python3 make_statusbar.py     # tulis ulang semua SVG
```

- **Baterai %**: ubah `BATTERY_PCT = 87` di `make_statusbar.py` (isi abu mengikuti `%` dari track; angka ikut berubah).
  Untuk pemakaian lain: `icon_battery(pct=42)` atau `compose_statusbar(..., battery_pct=42)`.
- **Jam**: `compose_statusbar(..., clock='09.41')` (teks jam otomatis jadi path; lebar dikunci ke 82,2 unit).
- **Daftar ikon notifikasi kiri**: `compose_statusbar({'ic_notif_droide'}, centered=True)`; ikon berikutnya otomatis
  mengisi slot ke-2, ke-3, dst. (pitch 32 px rekaman = 48 unit).
- **Posisi/ukuran tiap ikon**: konstanta di fungsi `icon_*()` masing-masing (satuan lokal = 1,5 × px rekaman);
  titik tempel global ada di `PLACEMENT` (koordinat rekaman) dan `NOTIF_SLOT_X` untuk header final.
- Builder memakai parameter bawaan yang sudah dioptimalkan terhadap rekaman — jangan ubah angka tanpa cek ulang
  visual: render ulang foto Stage X (`node stages/x-terminal/render_stage_x.mjs --mode=photo` →
  `stages/x-terminal/out/x_terminal_keyboard.png`) lalu periksa header 84 px di bagian atas.

## Status integrasi

- **Sudah dipasang** di Stage X `_template/stages/x-terminal/x_termux_kb.html` (dan ikut tersalin ke setiap `lagu/<judul>/`):
  `<img class="tx-status-img" src="../../assets/statusbar/statusbar.svg" width="1080" height="84" alt="">` di dalam `#phone`.
  Title bar jendela (`.tx-idbar`) sudah dihapus; `.tx-body` dimulai tepat di bawah header (top 84 px).
- Dipakai juga tidak langsung oleh master VS Code? Tidak — master punya chrome IDE sendiri; header Android hanya di Stage X.
- `datang-lagi/` (video final referensi) tidak disentuh.
