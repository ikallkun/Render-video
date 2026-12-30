# HAIKAL EDITION — Standar Video Lirik Kinetic VS Code 3D

Dokumen ini adalah **kontrak mutu** untuk semua video lirik yang dibuat dari `_template/`.
Setiap lagu baru = salinan `_template/` di `lagu/<judul>/` yang mengikuti aturan di sini.
Saat ada konflik antara kebiasaan `lyricsenrai` dan aturan HAIKAL Edition, **aturan HAIKAL Edition yang menang**.

---

## 1. Identitas & output

| Item | Standar |
|---|---|
| Resolusi | **1080×1920** (9:16) |
| Frame rate | **60 fps CFR** (simulasi internal engine 120 Hz, `META.fps = 120`) |
| Codec | H.264 High + **AAC** 48 kHz stereo, Rec.709, `+faststart` |
| Durasi | Mengikuti lagu; `META.duration = totalFrames / 120` |
| Credit akhir | `created by HAIKAL` + `Judul • Artis`, **hold sampai frame terakhir tanpa fade-out** |
| Gerbang rilis | Wajib **preview gate** (light preview + audit + cek visual) sebelum render penuh |
| Progres | Live progress di terminal (%, frame, elapsed, fps, ETA, s/frame) + log `output/render.log` |

Urutan video akhir (hasil `scripts/assemble.mjs`):

```
Stage X (Termux + Gboard) → Loading v1 (16% → 100% + hold) → Master VS Code (lirik → credit hold)
```

Master VS Code selalu menjadi penutup, sehingga frame terakhir video = credit card.

---

## 2. DNA visual (dikunci dari `datang-lagi/`)

- **Referensi gaya**: `datang-lagi/` (engine + `CAMERA_SHOTS` + `camBold`) dan `REFERENCE_DNA.md` di sana. Jangan improvisasi gaya gerak baru.
- **Palet**: One Dark Pro Flat (`PALETTE` di `choreography.js`): kw `#c678dd`, fn `#61afef`, obj `#e06c75`, gold `#e5c07b`, emerald `#98c379`, teal `#56b6c2`, amber `#d19a66`, crimson `#ff5370`, putih `#e6edf3`, punct `#8b949e`.
- **Permukaan**: hitam pekat `#000000` di luar monitor, panel IDE flat tanpa gradient; glow hanya dari bloom/halation optik.
- **Font**: Cascadia Code (`assets/CascadiaCode.ttf`), body 108 px; hero token memakai glow/weight, bukan ganti font.
- **Chrome IDE**: tab aktif `<fnName>.ts`, brand tab `<brandTab>`, breadcrumb, activity bar, explorer, minimap, terminal panel, status bar, caret + refleksi garis aktif.
- **Credit**: line 1 `created by` abu-abu regular + `HAIKAL` bold putih; line 2 `Judul • Artis` monospace muted; latar `#000000` polos, tanpa kotak/watermark.

---

## 3. Warna lirik — mengikuti emosi frasa

Aturan (berlaku untuk semua `LINES`):

1. **Warna = emosi frasa**, bukan fungsi sintaks. Palet tetap One Dark Pro Flat.
2. **Unit = satu frasa napas emosional** (satu tarikan napas saat dinyanyikan), bukan per kata acak.
3. **Konjungsi pendek** (`dan`, `atau`, `yang`, `di`, `ke`, `dari`, `itu`, `ini`, …) ikut bergabung ke frasa tetangganya — tidak berdiri sendiri sebagai warna baru kecuali memang menjadi jeda emosi.
4. **Opsi A**: kata yang sama di baris berbeda **boleh berbeda warna** mengikuti emosi barisnya masing-masing (tidak ada kamus warna per kata).
5. Baris **≥ 3 kata wajib minimal 3 warna** (di luar tanda baca), **tanpa batas maksimum**. Kalau emosi alaminya cuma 1–2 warna, pecah sub-frasa dengan hue yang masih sekeluarga/berdekatan (mis. `obj` ↔ `danger`, `orange` ↔ `strGold`).
6. Baris **1–2 kata dikecualikan** (boleh 1–2 warna).
7. **Teks akhir selalu lirik asli** — warna/efek tidak boleh mengubah ejaan, kapitalisasi, atau tanda baca lirik. Salah ketik hanya boleh muncul sementara di momen koreksi lalu diganti kata asli.
8. `scripts/timing_audit.mjs` menandai `warna <3 ⚠` untuk baris ≥ 3 kata — wajib bersih sebelum rilis.

Di `choreography.js`, helper `lyric(num, tOpen, words, tClose, extra)` menerima `[teks, colorKey, t0, t1, opts?]`; setiap kata otomatis `bgWord: true` (pemicu background reaktif).

---

## 4. Background reaktif (hanya di scene VS Code)

- Aktif **hanya saat lirik diketik di scene VS Code** (master). Stage X dan Loading v1 selalu **hitam statis**.
- Rumus: latar = hitam dicampur warna kata aktif dengan kekuatan `META.bgTintStrength` (default **0.18**, rentang wajar 0.15–0.25).
- Transisi halus `META.bgTintFade` (default **0.16 s**, rentang 0.15–0.20 s). Ganti kata → tint ikut berganti.
- **Kata putih/netral → `#000000`**; saat **jeda/akhir baris → kembali hitam** (engine menahan jeda singkat `BG_GAP_HOLD` 0.26 s lalu fade ke hitam).
- Implementasi: `boxShadow`/uniform `uBgTint` + jadwal `simBg` di `engine.js`; token dengan `bgWord: true` dikumpulkan `bgTokens`. Jangan menambah efek latar lain (partikel, gradien, light leak).

---

## 5. Kamera — DNA referensi, bukan improvisasi

- Kamera = **satu kesinambungan** mengikuti `CAMERA_SHOTS` (`S(t, dist, yaw, pitch, roll, fov, trackX, panBiasX, panBiasY, curve)`) dengan `camBold` default 1.12.
- Karakter: **sway kiri–kanan halus** mengikuti baris/kursor, sesekali **slow zoom-out lalu zoom-in** (`zolly`), aksen di beat kuat, framing mengikuti baris aktif. `snapOut` (arrival), `whip` (S-curve + shutter blur), `zolly`, `float` (Steadicam drift).
- **Tanpa shake acak**, tanpa jeda-jedug di tiap kick; timing shot **selalu disesuaikan ke lagu baru** (batas frasa + downbeat), bukan disalin buta dari lagu lain.
- Gaya gerak tidak boleh diimprovisasi di luar kosakata DNA di atas.
- **Fokus saat koreksi kata** (lihat §7): engine memakai `focusWindows` dari `line.autocomplete` / `line.correction` — kamera fokus cepat tapi mulus ke kotak popup lalu segera kembali ke baris/kursor.

---

## 6. Rasa ngoding beneran (grammar `lyricsenrai`)

Ambil grammar interaksi dari skill `lyricsenrai` (IntelliSense/autocomplete, live replace + kotak seleksi, squiggle error, diagnostic badge, minimap, terminal, git gutter, active line, keystroke flash, occurrence highlight). Terapkan dengan aturan:

- **Efek kecil** (keystroke flash, caret, active line, glow, minimap, badge) tampil **terus-menerus dan halus** — tidak flat, tidak ramai.
- **Efek besar** (highlight/glitch/occurrence/hero accent, dsb.) dibatasi **4–5 momen per lagu (minimal 4, maksimal 5)** dan ditempatkan di kata kuat.
- **Maksimal 1–2 aksen per baris.**
- Bukan sekadar hiasan: tiap efek harus terasa seperti perilaku IDE sungguhan saat orang mengetik kode.

---

## 7. Momen perbaikan kata (wajib ada, minimal 1 per lagu)

Alur demo (lihat `LINES` baris `04` di `choreography.js`):

1. Penyanyi salah ketik (mis. `rind`) → muncul **popup saran** (IntelliSense) berisi kata asli + 2 alternatif.
2. Popup tampil → kursor/selection menyorot pilihan → **kata yang benar dipilih**.
3. Kata salah diganti (`liveReplace`) menjadi **kata asli lirik** dan menyatu dalam baris.
4. **Kamera langsung fokus ke kotak koreksi/kata** selama saran tampil (`tOpen → tAccept`), lalu **langsung kembali ke baris/kursor** setelah kata benar dipilih — snap cepat tapi mulus.

Teknis:
- `line.autocomplete = { tOpen, tSelect, tAccept, anchorChar, items:[{ kind, label, sig, color }] }`
- `line.liveReplace = { colStart, oldText, oldColor, tOldStart, tOldEnd, tSelectStart, tReplaceAt }` (`tReplaceAt = autocomplete.tAccept`; opsional `closeParen`).
- Engine prebake menghitung `focusWindows` dan memblend target kamera ke popup:
  `popupX = (indent + anchorChar − CENTER_COL) · CHAR_ADV_3D + 12 + 38`, `popupY = worldY − 34`; spring target/eye diperkuat, weave diredam, `effDist × (1 − 0.17 · focusW)`.
- Detail komponen visual mengikuti `lyricsenrai`; jika berbeda dengan aturan HAIKAL Edition, aturan HAIKAL Edition yang dipakai.

---

## 8. Sumber lirik & timing

- Sumber lirik = **video MP4 acuan milik user** (frame + OCR) dan **audionya**; bukan tebakan.
- Timing tiap kata di-anchor ke **audio + waktu tampil di MP4 sumber**; baris dibuka ≈ 0.15 dtk sebelum suara masuk dan selesai di akhir frasa.
- Ejaan yang meragukan dicatat di `data/lirik-timing.json` (`uncertain: [{ line, word, note }]`) supaya muncul di `timing_audit` untuk dikonfirmasi telinga/mata.
- Audit (`npm run audit`) menghasilkan `preview/timing_table.md`: window buka/tutup, timing per kata, jumlah warna, squiggle, autocomplete/liveReplace, jadwal OUTRO, daftar ejaan tidak pasti.

---

## 9. Stage X — Termux + Gboard

File: `stages/x-terminal/x_termux_kb.{html,css,js}` + `render_stage_x.mjs`. Semua data lagu diambil dari `choreography.js` (`META`, `LINES`, `CAMERA_SHOTS`).

- **Status bar final**: `<img class="tx-status-img" src="../../assets/statusbar/statusbar.svg">` (jam `14.43`, ikon kiri hanya Droide, kanan `0,00 B/S`, `Vo/LTE`, `4G`+panah+4 bar putih, `4G`+2 putih/2 abu, baterai outline + isi 87 + angka 87). Kit ada di `assets/statusbar/` (`make_statusbar.py` untuk regenerate). Tidak ada jam sistem/status bar kedua.
- **Tanpa title bar jendela** (`.tx-idbar` dihapus — tidak ada titik merah/kuning/hijau, tidak ada judul `haikal — node buat-video "..."`). `.tx-body` dimulai di **top 84 px** (tepat di bawah status bar).
- Prompt `haikal@studio:~/lagu $`, log berjalan, progress, **extra keys** Termux, dan **Gboard** tetap ada dan terlihat wajar.
- Perintah dibangkitkan dari config, bukan hardcode:
  - `CMD1 = 'node buat-video "' + title + '"'`
  - `CMD2 = 'buka output/' + META.outputName`
- Log dinamis: `${duration} dtk · ${bpm} bpm`, `${lines} baris`, `${shots} shot`, `WebGL2 · ${chunks}x`, `1080x1920@${fps}`, `${frames} frame`, `output/${output}`; baris panjang otomatis mengecil (`fitRow`, ≥19 px).

---

## 10. Transisi X → Loading v1 — hanya A (tanpa C)

1. Bar loading dirender sampai **100%** di dalam terminal X.
2. Muncul baris `merge + verifikasi` dan `selesai` (`output/<outputName>`), lalu user mengetik `$ buka output/<outputName>` (Enter).
3. **Zoom-in + bloom terminal** (root scale 1→2.1, blur 10 px, brightness 1.8, opacity→0.04 dalam 0.40 dtk) + **flash putih tipis** (`#e8f0ff`, puncak `sin·0.40` pada `zt` 0.04–0.54).
4. **Loading v1 fade-in** (0.50–0.92 dtk) menimpa layar; prompt `$ play "Judul"` (0.62–0.98), bar (0.64–0.98), status line (0.98–1.34), blok naik **0% → 16%** pada 0.77–2.02 dtk.
5. Di akhir stage X, loading v1 sudah di **16%** — sambungan ke stage loading mandiri mulus.

Tidak ada varian C (bar terbang/terpisah). Timeline diekspor di `window.TIMELINE` (`zoom`, `loadFade`, `loadBarStart`, `loadBarEnd`, `loadEndPct: 16`, `duration`).

---

## 11. Loading v1 — Terminal Boot + block progress bar

File: `stages/shared/loading_v1.{css,js}` (dipakai bersama overlay stage X dan stage mandiri), `stages/loading/loading_v1.{html,css,js}` + `render_stage_loading.mjs`.

- Latar hitam polos, font Cascadia Code.
- Kiri atas: `$ play "<Judul>"`.
- Tengah: judul lagu (kapital, glow biru tipis, auto-fit ≤ 900 px menyusut 2 px sampai 40 px), artis, lalu bar `[` **16 blok** `]` + persen, dan baris status `> memuat audio…` dengan kursor blok.
- Tahap status: 0 `memuat audio…` · 25% `menyusun lirik…` · 50% `menyusun koreografi…` · 75% `merender frame…` · 97% `menggabungkan audio…` · 100% `selesai`.
- Stage mandiri melanjutkan dari **16% → 100%** dengan `easeOut` selama `dur` (default **8 dtk**) lalu hold `hold` (default **1.5 dtk**); total 9.5 dtk. Bisa diubah via query/argumen `--start --dur --hold`.
- Tidak ada elemen lain (tanpa logo, partikel, atau ambience visual).

---

## 12. SFX (belum sekarang)

- **Jangan tambahkan SFX dulu.** Tambahkan hanya saat user meminta video lirik final.
- Saat diminta: **hanya typing SFX** — klik tombol keyboard termasuk Enter, diambil dari event `T1_EVENTS`/`T2_EVENTS`, **berhenti saat keyboard turun**.
- **Volume rendah.** Tanpa ambience, tanpa whoosh/riser, tanpa musik tambahan.

---

## 13. Larangan

- Jangan hapus/ubah `datang-lagi/`, `lyricsenrai/`, atau video di `video yang ingin ikal buat (jadikan sebagai referensi)/` — semuanya acuan.
- Jangan pakai watermark/credit selain `created by HAIKAL`.
- Jangan pakai hard cut, flash strobing, shake acak, pump beat kaku, partikel/light leak, atau gradien dekoratif.
- Jangan fade-out credit; frame terakhir harus menampilkan credit.
- Jangan mengubah teks lirik asli demi efek; jangan menaruh lirik menabrak chrome atau terpotong di overview.
- Jangan render penuh sebelum preview gate lolos.

---

## 14. Checklist rilis

- [ ] `npm run audit` — semua baris ≥ 3 kata punya ≥ 3 warna; tidak ada `⚠` ejaan yang belum dikonfirmasi.
- [ ] Preview gate (`npm run light-preview`) + contact sheet diperiksa: fokus koreksi kata, background reaktif, credit hold.
- [ ] `npm run stage:x` — foto 1080×1920 + video 1080×1920@60 (status bar final, tanpa title bar, cmd2 = `buka output/<outputName>`).
- [ ] `npm run stage:loading` — video 1080×1920@60 (16% → 100% + hold).
- [ ] Render master chunked + `--merge` → `VERIFY OK` (1080×1920, 60 fps CFR, frame & audio pas).
- [ ] `npm run assemble` → `ASSEMBLE OK` (urutan X → Loading → Master, credit di frame terakhir).
- [ ] `output/` hanya berisi hasil final yang dimaksud; file sementara/QA sudah dibersihkan.
