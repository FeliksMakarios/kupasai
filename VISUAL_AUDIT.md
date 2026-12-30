# Audit visualisasi

Jalankan `npm test` dengan Chromium Playwright terpasang. Pemeriksaan di `tests/browser.cjs` membuka semua halaman situs dan menguji lebar 1280, 768, 390, dan 320 piksel untuk mendeteksi halaman yang melebar. Pada lebar 1280 dan 320 piksel, `tests/visual-audit.cjs` juga memeriksa diagram SVG di area utama setiap materi dalam `scripts/fields.json`. Setiap tab materi dibuka bergantian. Halaman tanpa tab diperiksa sekali per lebar.

## Membaca hasil

Ringkasan muncul di log dengan penanda `[SVG]`. Berkas `test-results/visual-audit.json` dalam artefak `browser-review` mencatat topik, tab, lebar layar, jumlah diagram, label, panah, serta indikasi berikut.

- `pair` berarti dua kotak teks beririsan lebih dari 2 piksel secara horizontal dan lebih dari 2 piksel serta 22% tinggi label terpendek secara vertikal.
- `outside` berarti label keluar lebih dari 2 piksel dari bingkai SVG yang membatasi tampilan.
- `arrow` berarti sampel lintasan garis berpenanda panah melewati bagian dalam kotak teks. Jarak sampel sekitar 3 piksel dengan batas 512 langkah per lintasan.

Tinjau indikasi pada topik, tab, dan lebar layar yang tercatat. Label miring, garis yang tertutup bidang warna, atau animasi yang sedang berjalan dapat memicu laporan meskipun teks terbaca. Pengujian gagal bila cakupan topik tidak lengkap, pengukuran seluruh label atau panah hilang, atau pemeriksaan khusus gagal. Indikasi lain dicatat untuk ditinjau.

## Kasus khusus

- **Jaringan saraf** dengan tiga lapisan tersembunyi dan lima neuron per lapisan menyisakan setidaknya empat piksel antara judul dan kotak neuron pada ponsel dan desktop.
- **Autograd** memeriksa apakah vektor gradien tetap di dalam kotak saat nilai berubah sepanjang propagasi balik.
- **Transformer** memeriksa jarak label Q dari lintasan panah serta batas gambar dan ukuran teks pada langkah encoder dan decoder.
- **Robot penyedot debu** memeriksa jalur setiap sisi agar berhenti di luar simpul.

Audit geometri mencakup keadaan awal tiap tab materi dan interaksi khusus yang diuji. Grafik kanvas, bentuk kepala panah, garis tanpa penanda panah, seluruh kombinasi masukan pengguna, dan setiap bingkai animasi masih memerlukan peninjauan tersendiri. Topik yang memakai tabel atau elemen HTML dapat tercatat tanpa label SVG.

Legenda rata-rata Algoritma Genetika dan label simpul bawah Backpropagation juga diuji terhadap batas bingkai pada kedua lebar layar.
