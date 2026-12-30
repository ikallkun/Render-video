# lagu/

Folder untuk proyek video lirik per lagu. Satu lagu = satu folder hasil salinan `_template/`.

```bash
cd "../_template"
npm run new-song -- "Judul Lagu" "Nama Artis"
# → lagu/<slug>/  (identitas lagu sudah terisi di choreography.js)
cd "../lagu/<slug>"
```

Isi tiap folder lagu sama dengan `_template/` (lihat `_template/README.md` dan `_template/HAIKAL_EDITION.md`),
ditambah hasil produksi: `assets/edit.wav` (+ `edit.mp3`, `edit_envelopes.json`), `preview/`, `output/`,
`stages/*/out/`.

Acuan yang tidak boleh diubah: `../datang-lagi/`, `../lyricsenrai/`, `../video yang ingin ikal buat (jadikan sebagai referensi)/`.
