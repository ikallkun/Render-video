// HAIKAL Edition — Loading v1 helpers (block bar, status steps, title fitting).
// Dimuat oleh stages/x-terminal (overlay transisi A) dan stages/loading (stage mandiri).
(function () {
  const BLOCKS = 16;
  // Ambang persen → teks status. Sinkron dengan log terminal stage X.
  const STEPS = [
    [0.00, 'memuat audio…'],
    [0.25, 'menyusun lirik…'],
    [0.50, 'menyusun koreografi…'],
    [0.75, 'merender frame…'],
    [0.97, 'menggabungkan audio…'],
    [1.00, 'selesai'],
  ];
  function buildBlocks(el, n = BLOCKS) {
    el.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const b = document.createElement('span');
      b.className = 'lblk';
      el.appendChild(b);
    }
  }
  // pct 0..100 → bulatkan dulu (angka % dan jumlah blok selalu kompak), nyalakan blok 0..lit-1.
  // Mengembalikan angka persen yang ditampilkan.
  function paintBlocks(el, pct) {
    const shown = Math.max(0, Math.min(100, Math.round(pct)));
    const lit = Math.max(0, Math.min(el.children.length, Math.floor((shown / 100) * el.children.length + 1e-9)));
    for (let i = 0; i < el.children.length; i++) el.children[i].classList.toggle('on', i < lit);
    return shown;
  }
  function stepText(p) {
    let s = STEPS[0][1];
    for (const [at, txt] of STEPS) if (p >= at - 1e-9) s = txt;
    return s;
  }
  // Kecilkan judul otomatis kalau lebih lebar dari maxW (judul panjang tetap 1 baris, rapi di tengah).
  function fitTitle(el, maxW = 900) {
    el.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(el).fontSize) || 112;
    while (el.scrollWidth > maxW && fs > 40) {
      fs -= 2;
      el.style.fontSize = fs + 'px';
    }
    return fs;
  }
  // Catatan: #ltitle wajib display:inline-block (lihat loading_v1.css) agar scrollWidth = lebar teks.
  window.LoadingV1 = { BLOCKS, STEPS, buildBlocks, paintBlocks, stepText, fitTitle };
})();
