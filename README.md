# Naturalis Lingua

Platform visualisasi interaktif untuk belajar AI dan Data Science dalam Bahasa Indonesia.

Situs utama berada di [naturalis-lingua.github.io](https://naturalis-lingua.github.io/). Jalankan dari akar situs. Untuk memindahkan catatan dari situs lama, ekspor cadangan di Panduan Belajar Mandiri lalu impor berkas tersebut di laboratorium baru. Simpan ulang halaman yang akan digunakan secara offline.

## Tech Stack

- **D3.js** untuk semua visualisasi berbasis data (attention matrix, embedding space, tokenisasi, decision boundary, dsb.)
- Static site, dihosting gratis di GitHub Pages
- 100% Bahasa Indonesia, dengan dark mode otomatis (mengikuti preferensi sistem, bisa di-toggle manual)

## Bidang pembelajaran

[Video singkat di TikTok](https://www.tiktok.com/@naturalis_lingua) melengkapi visualisasi dan laboratorium di situs ini.

[Urutan bidang](scripts/fields.json) mencakup **160 topik**. Gunakan atribut `field` pada katalog untuk menentukan bidang. Alamat lama dipertahankan agar tautan, catatan, dan progres tetap berlaku.

| Bidang | Topik |
| --- | ---: |
| Pengantar Pemelajaran Mesin | 30 |
| Pemelajaran Mesin Lanjut | 31 |
| Kecerdasan Komputasional | 37 |
| Pemelajaran Mendalam | 21 |
| Pemrosesan Bahasa Alami | 41 |

## Progres belajar dan latihan

1. Buka [Progres Belajar](https://naturalis-lingua.github.io/progres/) untuk melanjutkan topik terakhir, melihat jumlah topik selesai per bidang, serta mencari judul atau isi catatan. Tandai topik dari materi, laboratorium, atau halaman progres. Gunakan filter **Ditandai** untuk menemukannya lagi.
2. Pilih topik di **Peta prasyarat**. Ikuti cabang ke bekal awal atau topik lanjutan. Buka laboratorium untuk menyunting catatan dan menyelesaikan delapan soal Uji Pemahaman.
3. Coba **Tes diagnostik** sebelum belajar dan **Evaluasi lintas bidang** sesudahnya. Masing-masing mengambil sepuluh soal berbeda, dua per bidang. Hasilnya memberi gambaran dari sampel kecil dan menyarankan materi yang perlu ditinjau. Hanya Uji Pemahaman di laboratorium yang menandai topik selesai.
4. Periksa **Pengulangan berkala** untuk menguji ulang hingga lima topik jatuh tempo per sesi. Setelah kuis selesai atau jawaban asesmen keliru, periksa jadwal berikutnya. Jawaban benar saat uji ulang memperpanjang jeda bertahap dari 1 ke 3, 7, 14, lalu 30 hari. Jika keliru, ulangi besok. Jadwal mengikuti tanggal setempat di perangkat dan diperbarui paling banyak sekali sehari per topik.

### Saat berbagi layar

Buka [mode kelas](https://naturalis-lingua.github.io/progres/?mode=kelas) sebelum mulai berbagi layar. Pilih topik untuk mendiskusikan kasus, buka pembahasan, atau kerjakan latihan bersama. Halaman menyembunyikan progres, catatan, penanda, dan riwayat asesmen pribadi. Latihan kelas tidak menyimpan hasil atau mengubah jadwal pribadi.

**Mode kelas hanya berlaku di halaman Progres.** Hentikan berbagi layar sebelum mengikuti tautan ke materi, laboratorium, atau kembali ke mode mandiri. Siapa pun yang memakai profil peramban yang sama bisa membuka kembali mode mandiri.

### Data pribadi dan belajar luring

- Data belajar tersimpan di peramban pada perangkat yang dipakai. Gunakan profil terpisah pada komputer bersama. Menghapus data situs dapat menghilangkan progres.
- Untuk memindahkan data, gunakan cadangan JSON di Panduan Belajar Mandiri pada laboratorium. Cadangan memuat catatan, progres, penanda, jadwal pengulangan, serta hasil terakhir tes diagnostik dan evaluasi. Ukuran berkas dibatasi 1 MB dan setiap entri dibatasi 50.000 karakter. Impor mempertahankan data lokal yang berbeda. Muat ulang halaman dan periksa hasilnya sebelum menghapus data asal. Simpan berkas ini secara pribadi.
- Untuk membagikan ringkasan, pilih **Unduh CSV** atau **Cetak laporan** di halaman Progres. Laporan memuat semua topik, bidang, estimasi menit, dan status selesai, tanpa catatan, penanda, atau hasil asesmen. Periksa status belajar sebelum membagikannya.
- Gunakan tombol simpan luring di materi atau laboratorium saat masih terhubung. Salinan mencakup halaman Progres dan pasangan materi serta laboratorium topik tersebut. Simpan setiap topik lain yang diperlukan dan uji dengan koneksi dimatikan. Ulangi penyimpanan setelah pembaruan situs.

## Pengembangan

Bangun materi dengan HTML, CSS, dan JavaScript. Visualisasi dapat memanfaatkan D3.js yang disertakan di repositori.

Data numerik dibuat ulang menggunakan skrip Python. Jalankan `python scripts/regenerate.py` dari akar repositori setelah memasang `requirements.txt`. Dataset ML dikunci pada commit `41db3dc8c328eab6e7fa5f5604194ab5e49c4d05` repositori [dasar-machine-learning](https://github.com/FeliksMakarios/dasar-machine-learning/tree/41db3dc8c328eab6e7fa5f5604194ab5e49c4d05). Variabel `DASAR_ML_DIR` dapat menunjuk salinan lokal commit tersebut.

Sembilan topik ML Lanjut dibuat oleh `scripts/generate_advanced.py`, berdasarkan masukan di `scripts/advanced_inputs.json`. Eksperimen regularisasi memakai dataset digits, pembagian data tetap, arsitektur sama, dan tiga benih. Hasilnya merupakan eksperimen pendamping, bukan keluaran notebook asli yang belum tersedia di repositori. Tata letak diagram, skor ilustratif, dan metadata pembelajaran dibedakan dari hasil pelatihan pada panduan setiap topik.

Jalankan `python scripts/build_lessons.py` untuk memperbarui panduan 160 topik (langkah Eksplorasi dan Perhitungan tiap topik ada di `STEPS` pada `scripts/lessons.py`). Footer dan ringkasan meta deskripsi yang dipakai bersama oleh skrip pembangun ada di `scripts/site_parts.py`. Uji Pemahaman tiap topik mencakup dua soal hitung, dua studi kasus, dua pernyataan (`CHECKS`) dan dua pilihan ganda (`CHOICES`) di `scripts/quizzes.py`; pada `CHOICES`, opsi pertama adalah jawaban benar dan `build_catalog.py` mengacak posisinya secara tetap. Langkah panduan di `scripts/lessons.py` boleh memakai `$...$` untuk rumus dan `` `...` `` untuk kode. Jalankan `python scripts/build_seo.py` setelah menambah atau mengganti judul halaman untuk memperbarui meta deskripsi, Open Graph, dan `sitemap.xml`. Gambar pratinjau berbagi dibuat ulang dengan `python scripts/build_og_images.py`. Perilaku tab dipusatkan di `assets/js/tabs.js`. Warna situs mengikuti palet Seri LLM (hijau, krem, sage, dan aksen amber) yang didefinisikan sebagai token di `assets/css/main.css`; visualisasi mengambil warnanya lewat `KupasPalette()` di `assets/js/palette.js`, bukan menulis nilai hex sendiri. Visualisasi yang memilih warna di JavaScript diberi atribut `data-theme-aware` pada tag `viz.js`; saat tema diganti, `learning.js` membangun ulang isi `<main>` dan menjalankan ulang skripnya tanpa memuat ulang halaman. Rujukan buku yang belum memiliki judul, edisi, dan halaman terverifikasi tidak diperlakukan sebagai bukti salah cetak. Kode komputasional merupakan implementasi pengajaran mandiri. Demo pembelajaran kompetitif tidak dilabeli sebagai LVQ tersupervisi.

## Pemeriksaan

1. Pasang Python 3.11 atau lebih baru dan `pip install -r requirements.txt`.
2. Jalankan `python -m unittest discover -s tests` untuk pemeriksaan numerik dan struktur situs.
3. Pasang dependensi peramban dengan `npm ci` dan `npx playwright install --with-deps chromium`.
4. Jalankan `npm test` untuk menguji seluruh halaman, tab, tema, dan tampilan ponsel.

GitHub Actions menjalankan pemeriksaan tersebut untuk setiap pull request. Situs tetap berupa HTML, CSS, dan D3 tanpa proses kompilasi aplikasi.

Baca [panduan kontribusi dan rilis](CONTRIBUTING.md) untuk pemeriksaan privasi, audit visual, dan verifikasi setelah penerbitan.

## Lisensi

MIT

## Sumber materi dan generator

Katalog memuat **160 topik**, termasuk 34 modul interaktif Fase 5, 21 modul Kecerdasan Komputasional, 22 modul NLP dan 44 modul Paket B. Materi, rujukan, batas nilai kontrol, dan delapan latihan per modul interaktif ada di `scripts/ml_modules.json`, `scripts/kk_modules.json`, `scripts/nlp_modules.json`, `scripts/expansion_ml.json` dan `scripts/expansion_nlp.json`. Gunakan `assets/js/ml-series.js` untuk fungsi hitung dan `tests/ml-series.cjs` untuk contoh acuan. Grafik memakai skala vertikal masing-masing dan tabel laboratorium menampilkan perbandingan nilai pilihan, tetangga, dan batas. Semua perhitungan berjalan lokal di peramban.

- Katalog dan indeks pencarian dihasilkan dari `scripts/lessons.py`, `scripts/new_lessons.py`, dan `scripts/quizzes.py`. `scripts/topic_descriptions.py` menyimpan empat kalimat pengantar tiap topik untuk daftar mata kuliah, trek, dan pencarian. `assets/lessons.json` adalah keluaran terstruktur; jangan menyunting keluarannya secara manual.
- Setiap topik memiliki delapan latihan dengan pembahasan, terdiri atas dua pernyataan benar atau salah, dua pilihan ganda, dua studi kasus, dan dua hitungan. Jawaban desimal dapat menggunakan titik atau koma. Topik selesai setelah kedelapan jawaban benar dalam satu sesi. Status selesai dari versi sebelumnya tetap berlaku. Catatan dan progres tersimpan di browser, dapat diekspor/impor tanpa akun. Impor tidak menimpa catatan lokal yang berbeda.
- Setiap tab materi memiliki pertanyaan prediksi dan pembahasan di `scripts/examples.json`. Gunakan kunci topik dan tab yang sama dengan `scripts/introductions.json`. Contoh hitungan berdiri sendiri dan tidak mengubah progres kuis.
- Untuk menambah latihan, isi `scripts/practice.json` sesuai nama direktori topik. Letakkan jawaban benar di posisi pertama setiap kasus. Generator akan mengatur posisi opsi. Gunakan hasil hitungan dengan representasi desimal berhingga karena pemeriksaan memakai nilai angka persis. Pastikan instruksi eksperimen dapat diikuti dengan kontrol dan hasil yang ada di laboratorium.
- `scripts/foundations.py` memuat bekal matematika dan tautan bacaan. Pilih satu bekal melalui `foundation` dan jelaskan kaitannya melalui `insight`. Bekal ini muncul di pengantar pertama dan panduan laboratorium.
- Tautan eksperimen menyertakan tab dan kontrol bernama. Catatan, jawaban kuis, dan pilihan diagram tanpa kontrol bernama tidak disertakan.
- Pergantian tema mempertahankan input melalui kompatibilitas replay. NER, langkah/seleksi Transformer, dan mask dropout juga memiliki adapter `KupasState.getState/setState` yang memulihkan keadaan eksplisit. Modul baru dengan keadaan tersembunyi sebaiknya mendaftarkan adapter ini.
- `assets/js/experiments.js` menyediakan eksperimen hitung pendamping: contoh sintetis ditandai berbeda dari hasil pelatihan ulang. Tabel memuat hasil numerik yang dapat dibaca tanpa menafsirkan warna grafik.

Untuk membangun halaman dan metadata setelah menyunting konten:

```sh
python scripts/build_new_lessons.py
python scripts/build_lessons.py
python scripts/build_catalog.py
python scripts/build_topic_previews.py
python scripts/build_seo.py
```

`python scripts/regenerate.py` juga menjalankan generator data dan memerlukan akses ke dataset sumber. Pelatihan churn memakai grid search 5-fold dan dapat memakan waktu lebih lama. Snapshot embedding pendamping dibuat dengan `python scripts/generate_embedding_companion.py`: PPMI/SVD atas 30 kalimat sintetis yang disertakan, bukan benchmark embedding umum. Evaluasi huruf tambahan menolak pola piksel yang sama dengan train/test sebelumnya; hasilnya tetap terbatas pada korupsi empat template yang sama.

`npm run test:learning` menjalankan pemeriksaan DOM dan numerik JavaScript tanpa browser. `npm test` menambahkan Playwright untuk seluruh halaman, termasuk tab visualisasi dan laboratorium, lebar 320/390/768/1280, pemulihan tema, dan penyimpanan offline. Sejumlah halaman representatif diperiksa pada tema terang dan gelap dengan axe-core WCAG 2 A/AA dan 2.1 AA; ini bukan sertifikasi aksesibilitas menyeluruh. GitHub Actions menyimpan tangkapan layar dan hasil axe selama tujuh hari.

Lihat [CHANGELOG.md](CHANGELOG.md), [THIRD_PARTY.md](THIRD_PARTY.md), dan [AUDIT_IMPLEMENTATION.md](AUDIT_IMPLEMENTATION.md) untuk perubahan, atribusi, dan batas cakupan.

### Visualisasi, laboratorium, dan trek belajar

Setiap topik memiliki dua alamat: `/<direktori-asal>/<topik>/` untuk visualisasi dan `/<direktori-asal>/<topik>/laboratorium/` untuk eksperimen perhitungan, panduan, dan kuis. Catatan menggunakan identitas topik yang sama dengan versi halaman tunggal, sehingga catatan lama tetap tersedia. Durasi pada daftar merupakan estimasi total kedua bagian, bukan durasi masing-masing tombol.

Trek Belajar menawarkan satu bidang, AI dari nol dan penerapan AI. Urutan lintas bidang ada di assets/js/catalog.js.

Untuk membangun ulang halaman tanpa melatih ulang dataset, jalankan `python scripts/rebuild.py`. Ikuti [panduan modul](MODUL.md) untuk menambah materi dan menguji hasilnya. Situs memiliki 331 halaman indeks yang mencakup 160 materi, 160 laboratorium, lima bidang, beranda, Tentang, Trek Belajar, Fondasi, Glosarium, dan Progres.

## Standar akademik dan alur penambahan materi

- [Kurikulum](scripts/curriculum.json) menyimpan capaian yang dapat diamati, topik bekal awal, dan bacaan pendalaman. Gunakan identitas jalur lengkap dari [urutan bidang](scripts/fields.json). Bekal boleh lintas bidang dan harus muncul lebih awal dalam urutan global. Ini saran belajar, bukan syarat akses.
- [Bibliografi](scripts/bibliography.json) memetakan URL ke judul dan penulis atau penerbit. Gunakan halaman penulis, penerbit, dokumentasi resmi, atau repositori terbuka. Periksa judul, bagian yang relevan, dan akses tanpa pembayaran. Tautan baca gratis tidak selalu mengizinkan distribusi ulang.
- [Pembangun akademik](scripts/academic.py) menyatukan sumber materi, sumber setiap panel pengantar, dan bacaan tambahan. Cantumkan minimal dua URL berbeda per topik. Kaitkan sumber dengan panel yang benar. Sebutkan asumsi, asal data, skala, dan perbedaan dari implementasi pustaka di panduan. Jangan memakai tanggal tinjauan seragam sebagai bukti validasi.
- Sesudah mengubah sumber, bangun ulang halaman sesuai langkah di atas. Tambahkan perhitungan pembanding di [pengujian akademik](tests/test_academic.py). Jalankan `python3 -m unittest discover -s tests` dan `npm test`. Pemeriksaan otomatis menilai konsistensi keluaran dan angka contoh. Penilaian substansi dan kecocokan sumber tetap memerlukan pembacaan isi.
- Batas cakupan saat ini ada di [catatan audit](AUDIT_AKADEMIK.md).

### Kriteria penerimaan materi baru

1. Nyatakan capaian yang dapat diuji, prasyarat dan batas contoh. Pisahkan data simulasi dari hasil pelatihan.
2. Tuliskan definisi dan contoh sebelum kontrol. Hubungkan setiap panel dengan bacaan publik berjudul melalui daftar URL setelah teks pengantar. Periksa nomor sitasi hasil pembuatan halaman. Tambahkan istilah baru di `scripts/glossary.json` bila diperlukan.
3. Sebutkan satuan, dimensi, konvensi tanda, dan kondisi ketika rumus tidak terdefinisi. Periksa hitungan independen, batas kontrol, serta kecocokan angka di grafik dan laboratorium.
4. Siapkan dua soal benar/salah, dua pilihan ganda, dua kasus, dan dua hitungan. Setiap soal harus menyertakan data yang diperlukan dan alasan jawaban. Periksa setiap pengecoh agar hanya satu jawaban benar.
5. Jalankan tes Python dan JavaScript, periksa tema, tampilan ponsel dan navigasi papan ketik. Pada tinjauan substansi, catat bagian sumber pendukung dan asumsi yang belum terverifikasi.

## Jalur pendukung dan kontrol visualisasi

Jalur [Fondasi](https://naturalis-lingua.github.io/fondasi/) memuat 28 unit dalam enam kelompok. Gunakan ID stabil seperti `/fondasi/#gradien` pada tautan materi. Rumus dan contoh Python dijalankan sebagai simulasi lokal di JavaScript. Uji seluruh posisi penggeser dengan `node tests/fondasi.cjs`.

Tambahkan petunjuk bacaan saat mendaftarkan URL di `scripts/bibliography.json`. Entri di `scripts/reading_guides.json` berupa teks atau objek yang memetakan nama topik ke bagian bacaan. Perbarui tanggal pemeriksaan di `scripts/academic.py` hanya setelah pemeriksaan berikutnya selesai.

Kontrol layar penuh mengikuti dukungan peramban. Pemutaran diberikan pada panel yang memiliki urutan langkah atau satu parameter yang dapat ditelusuri. Simulasi jam dan layar penuh ada di `node tests/playback.cjs`. Uji peramban menjalankan kontrol asli pada RNN.

## Neural Network Playground

Buka [Playground](https://naturalis-lingua.github.io/ml-lanjut/optimizer/#playground). Tujuh materi memakai komponen yang sama. Pelatihan klasifikasi biner berjalan lokal hingga 500 epoch. Untuk membandingkan SGD dan Adam, gunakan data, bobot awal, urutan batch dan laju belajar yang sama. Periksa juga sensitivitas terhadap laju belajar.

Tombol Simpan sesi menyimpan satu sesi Playground bersama di peramban. Tombol Simpan konfigurasi di luar Playground menyimpan kontrol eksperimen per halaman secara terpisah. Masing-masing menyediakan pemulihan dan penghapusan. Catatan dan jawaban kuis tidak termasuk dalam sesi eksperimen.
