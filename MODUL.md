# Menambahkan materi interaktif

Gunakan pola ini untuk eksperimen dengan satu penggeser bilangan bulat. Untuk diagram yang membutuhkan kontrol lain, pertahankan visualisasi khusus dan ikuti pengujian halaman yang sama.

## Contoh kerja

Gunakan entri `kecerdasan-komputasional/bfs` di `scripts/kk_modules.json` sebagai templat. Buat salinan untuk disunting dengan perintah berikut dari akar proyek.

```sh
python -c "import json; print(json.dumps(json.load(open('scripts/kk_modules.json'))['kecerdasan-komputasional/bfs'], ensure_ascii=False, indent=2))" > contoh-modul.json
```

1. Tentukan identitas unik berbentuk `bidang/topik` dan tambahkan entri ke berkas modul bidang. Daftar seri ada di `scripts/modules.py`. Gunakan `bounds` berurutan dari minimum, maksimum, lalu nilai awal. Rentang maksimal 100 langkah.
2. Tulis konsep, prasyarat, tugas yang dapat diulang, contoh beserta penjelasan, dan batas penyederhanaan. Periksa sumber terbuka dan catat bagian yang relevan di `bibliography.json` dan `reading_guides.json`. Lengkapi capaian di `curriculum.json` serta urutan di `fields.json` dalam direktori yang sama.
3. Sediakan dua soal per jenis untuk benar atau salah, pilihan ganda, perhitungan dan studi kasus. Letakkan jawaban benar di posisi pertama sebelum pengacakan. Hitung ulang kunci numerik secara terpisah di `tests/test_academic.py`.
4. Implementasikan fungsi deterministik tanpa akses halaman seperti `walk` di `assets/js/kk-series.js`. Kembalikan `metrics` dengan nama tetap dan angka hingga, serta `detail` yang menjelaskan hasil. Materi dan laboratorium memakai fungsi yang sama. Bila diperlukan, sertakan `trace` untuk diagram.
5. Tambahkan hitungan acuan independen untuk setiap posisi penggeser ke `tests/kk-series.cjs` atau pengujian seri terkait. Perbarui jumlah topik yang diharapkan dalam uji katalog. Hapus berkas contoh setelah isinya dipindahkan.

## Pemeriksaan sebelum publikasi

```sh
python -m pip install -r requirements.txt
npm ci
npx playwright install chromium
python scripts/rebuild.py
python -m unittest discover -s tests
npm test
```

Tinjau perubahan halaman, katalog, pratinjau dan peta situs sebelum menyertakannya dalam commit. Periksa label dan garis pada tema terang dan gelap. GitHub Actions menjalankan pengujian Python dan JavaScript pada setiap push dan pull request. Artefak browser-review menyimpan hasil pemeriksaan peramban.
