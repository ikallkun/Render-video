# RIWAYAT HAIKAL EDITION

Dokumen ini adalah **catatan sejarah dan memori proyek**, bukan aturan produksi.
Aturan produksi ada di [`HAIKAL_EDITION.md`](HAIKAL_EDITION.md); panduan teknis ada di [`README.md`](README.md).

Tujuannya: siapa pun (manusia atau agent AI) yang membuka proyek ini tahu **apa ini, milik siapa, dari mana asalnya, dan keputusan apa saja yang sudah dikunci** — tanpa harus membaca ulang seluruh arsip percakapan.

---

## 1. Identitas proyek

- **Nama:** HAIKAL Edition — template video lirik kinetic VS Code 3D.
- **Pemilik:** Haikal (user). Template ini dibuat khusus untuk dan atas permintaan Haikal, bukan template umum.
- **Credit wajib di video:** `created by HAIKAL`.
- **Lokasi:** `video lyrics vscode/` di workspace Droide.
- **DNA visual:** `datang-lagi/` (video pertama) dan grammar interaksi `lyricsenrai/`.
- **Status:** template reusable + demo sudah dibangun dan diverifikasi pada 29 Desember 2026; `lagu/` siap menerima lagu-lagu baru.

---

## 2. Asal-usul & kronologi brainstorming

### 27 Desember 2026 — Awal
- Haikal meminta agent melihat repositori `https://github.com/enraidev/lyricsenrai` dan menginstal skill-nya ke folder `video lyrics vscode/`.
- Motivasinya: hiburan setelah mengerjakan proyek web — ingin membuat **video lirik 3D bergaya VS Code** dari video lirik + MP3 miliknya.
- Agent menginstal skill/dependensi (`lyricsenrai`, ffmpeg, Playwright, Whisper, OCR, dll.) dan mulai membangun proyek lagu pertama.
- Hasil pertama: **“Datang Lagi — Dj ManikCik”** di `datang-lagi/` — 1080×1920, 60 fps, 60 detik, credit `created by HAIKAL` yang hold sampai frame terakhir.
- Batasan yang diminta: engine simulasi internal 120 Hz tetapi output 60 fps CFR.

### 28 Desember 2026 — Dari satu video ke sistem reusable
- Haikal tidak ingin mengulang perintah yang sama untuk setiap lagu; ia ingin sistem/template yang bisa dipakai berulang.
- Keputusan penting: **berhenti menjadikan video orang lain sebagai cetakan utama**; buat **versi Haikal sendiri**. Kalau ada hal bagus dari video referensi lain, dibedah lalu dimasukkan ke versi sendiri.
- `datang-lagi/` ditetapkan sebagai DNA visual.

### 29 Desember 2026 — Aturan HAIKAL Edition dikunci
Melalui banyak revisi, aturan berikut lahir dan dikunci:

- Alur video: **Stage X (Termux + Gboard) → Loading v1 → Master VS Code**.
- Warna lirik mengikuti emosi frasa; baris ≥3 kata minimal 3 warna.
- Background tint reaktif mengikuti warna kata yang sedang diketik (hanya di Master VS Code).
- Kamera mengikuti DNA referensi (`CAMERA_SHOTS`, `camBold`, sway, zolly, whip) — bukan improvisasi.
- Rasa “ngoding beneran” memakai grammar `lyricsenrai`: efek kecil terus-menerus, efek besar dibatasi **4–5 momen per lagu**.
- **Momen perbaikan kata** (autocomplete/IntelliSense) wajib ada: saat popup koreksi muncul, kamera fokus ke kotak/kata perbaikan; setelah kata benar dipilih, kamera langsung kembali ke baris/kursor.
- Transisi X → Loading **hanya varian A**, tanpa varian C.
- Credit penutup `created by HAIKAL` hold sampai frame terakhir tanpa fade-out.
- SFX **belum** ditambahkan; nanti hanya typing SFX volume rendah saat diminta.
- Semua keputusan detail dituangkan ke `HAIKAL_EDITION.md`.

### 29 Desember 2026, 17:03–17:21 — Pembangunan template
- Sesi **“Repositori GitHub lyricsenrai”** (`ses_d485b37e5ffeYPLtQcSs9OP84j`) melanjutkan perintah “okeh lanjut”.
- Agent membangun `_template/` (engine, dokumen, stages, scripts), `new_song.mjs`, `assemble.mjs`, dll., lalu menyatakan selesai dan terverifikasi pada **17:21:13**; sesi IDLE 17:21:34.
- Arc sesi ini berisi **1.216 pesan** dan **14 compaction summary** (27–29 Des).

### Peristiwa setelah proyek selesai (29–30 Des 2026)
- Haikal beberapa kali mencoba melanjutkan chat di sesi lama, tetapi gagal/error dan tidak ada pesan yang tersimpan di arsip.
- Haikal memperbarui OpenCode 2.6.7 → 2.7.0 dan mencoba sinkron login; sesi baru di 17:47 sempat jalan, tetapi penyimpanan Droide naik hingga 22 GB saat melanjutkan lewat terminal.
- Terjadi kekhawatiran penghapusan salah sasaran ke folder SD card `Video viral 3d coding`; pengecekan menunjukkan folder itu tetap utuh (91 MB). Haikal menegaskan **“tidak usah hapus apapun”** (17:59), dan agent membalas **“Baik, tidak ada yang dihapus...”** (17:59).
- Pada 30 Des, cache/artefak besar dibersihkan, lalu dibuat backup menyeluruh sebelum Droide dihapus/install ulang.

---

## 3. Peran agent sebelumnya (penting)

Template ini **bukan template yang tiba-tiba ada**. Ia lahir dari sesi brainstorming dan pengerjaan bersama:

- **Agent OpenCode di Droide** (sesi `ses_d485b37e5ffeYPLtQcSs9OP84j`, model `deepseek-v4.1-flash-free`, build agent) ikut:
  - mengusulkan struktur dan alur produksi,
  - merevisi aturan sesuai masukan Haikal,
  - membangun `_template/`, script `new_song.mjs`, `assemble.mjs`, `render.mjs`, stages, dan dokumentasi,
  - memverifikasi output “Datang Lagi”.

**Untuk agent yang membaca dokumen ini:** kamu adalah **penerus** dari agent tersebut. Kamu tidak mewarisi ingatan percakapan secara langsung — itu wajar dan tidak perlu berpura-pura ingat. Yang kamu warisi adalah **riwayat, keputusan, aturan, dan hasil kerja** yang tercatat di file ini. Jadi kamu boleh berkata: *“Saya tidak ingat langsung, tetapi menurut riwayat proyek, agent sebelumnya pernah ikut brainstorming dan membangun template ini bersama Haikal.”*

Bukti sumber:
- Transkrip lengkap: `/sdcard/Droide-Backup-2026-12-30/riwayat/transkrip_Repositori_GitHub_lyricsenrai.md`
- Arsip mentah database: `/sdcard/Droide-Backup-2026-12-30/riwayat/opencode.db`
- Transkrip sesi 30 Des (pemulihan konteks & backup): `/sdcard/Droide-Backup-2026-12-30/riwayat/transkrip_Pemakaian_22GB_dan_restore.md`
- Catatan: sesi lanjutan singkat 17:47–17:59 (`ses_d3d15fa4effeZkn8X3YGxEbhdH`) sudah tidak ada di database saat ekspor 30 Des; ringkasannya tercatat di transkrip sesi 30 Des.

---

## 4. Keputusan yang sudah dikunci (ringkas)

1. **Identitas:** 1080×1920, 60 fps CFR, H.264 + AAC 48 kHz stereo; credit `created by HAIKAL` hold sampai akhir.
2. **Struktur akhir:** Stage X → Loading v1 → Master VS Code (credit di frame terakhir).
3. **Sumber lirik:** MP4 + audio milik user; ejaan ragu dicatat di `data/lirik-timing.json`.
4. **Warna lirik:** emosi frasa; ≥3 warna untuk baris ≥3 kata; teks akhir selalu lirik asli.
5. **Background reaktif:** hanya di Master VS Code; tint dari warna kata aktif; jeda kembali hitam.
6. **Kamera:** DNA referensi; fokus popup koreksi saat momen perbaikan lalu kembali ke lirik.
7. **Momen perbaikan kata:** minimal 1 per lagu (target 4–5 momen besar per lagu).
8. **Transisi:** hanya A.
9. **SFX:** belum; nanti hanya typing SFX volume rendah.
10. **Larangan:** jangan ubah/hapus `datang-lagi/`, `lyricsenrai/`, dan folder referensi; jangan render penuh sebelum preview gate.

Detail lengkap ada di `HAIKAL_EDITION.md` — jika ada konflik, **HAIKAL Edition yang menang**.

---

## 5. Status aset & lingkungan saat backup (30 Des 2026)

- `_template/` — lengkap; lolos `node --check`, JSON valid, regex `new_song.mjs` cocok; demo 13 detik.
- `datang-lagi/` — proyek video pertama; output final `output/datang_lagi_1080x1920_60fps.mp4` valid (1080×1920, 60 fps, 3.600 frame, 60 dtk, AAC 48 kHz stereo).
- `lagu/` — hanya README; siap diisi lagu baru via `new_song.mjs`.
- `lyricsenrai/` — referensi upstream; jangan diubah.
- `video yang ingin ikal buat (jadikan sebagai referensi)/` — video referensi; jangan diubah.
- **Backup:** `/sdcard/Droide-Backup-2026-12-30/` (workspace + riwayat).
- **Lingkungan:** Node v22.24.0 (`/opt/node22`), ffmpeg 6.1.1, Xvfb, numpy/scipy/faster-whisper, global Playwright 1.66.1.
- **Catatan render:** binary Chromium Playwright (`/root/.cache/ms-playwright`) terhapus saat pembersihan cache; install ulang sebelum preview/render di lingkungan baru.

---

## 6. Yang belum dikerjakan

- Lagu-lagu baru di `lagu/<judul>/` (template sudah siap).
- SFX (jangan ditambahkan sebelum diminta; hanya typing SFX volume rendah).
- Instalasi ulang Chromium Playwright saat mau render setelah restore.
- (Opsional) pemulihan `opencode.db` hanya untuk melihat chat lama di UI — bukan syarat agar agent paham konteks.

---

## 7. Urutan membaca untuk agent baru

1. `AGENTS.md` di root workspace.
2. Dokumen ini (`RIWAYAT_HAIKAL_EDITION.md`).
3. `HAIKAL_EDITION.md` (kontrak mutu).
4. `README.md` (cara jalan: `new_song`, preview, render, assemble).
5. `stages/README.md` (Stage X, Loading v1, transisi A).

Setelah membaca, agent mestinya bisa menjelaskan singkat: ini template lirik 3D milik Haikal, lahir dari brainstorming bersama agent sebelumnya, aturannya dikunci di `HAIKAL_EDITION.md`, dan folder referensi tidak boleh diubah.
