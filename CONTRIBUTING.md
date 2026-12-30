# Berkontribusi pada Naturalis Lingua

## Melaporkan masalah

Sertakan alamat halaman, nama tab, langkah untuk mengulangi masalah, hasil yang diharapkan, dan hasil aktual. Untuk masalah visual, sertakan ukuran layar, peramban, tema, dan posisi kontrol. Untuk koreksi akademik, tunjukkan bagian yang perlu diperbaiki beserta tautan publik dan bagian sumber yang mendukungnya.

Gunakan data contoh. Hapus alamat surel, catatan pribadi, dan hasil belajar dari tangkapan layar. Jangan unggah cadangan JSON pribadi, data mahasiswa, token, atau kredensial.

## Mengubah materi atau fitur

1. Buat cabang dari versi terbaru cabang utama. Fokuskan satu pull request pada satu perubahan yang bisa ditinjau bersama pengujiannya.
2. Baca [panduan modul](MODUL.md) dan [standar akademik](README.md#standar-akademik-dan-alur-penambahan-materi). Perbarui sumber di `scripts/` terlebih dahulu. Katalog `assets/lessons.json` dan halaman hasil generator perlu dibangun ulang. Pertahankan identitas topik agar tautan, catatan, dan progres lama tetap dapat digunakan.
3. Untuk topik baru, periksa urutan bidang, prasyarat, capaian, delapan soal, pembahasan, dan bacaan yang dapat diakses publik. Bedakan data ilustrasi dari data pelatihan. Catat sumber dan hak penggunaan aset pihak ketiga di [THIRD_PARTY.md](THIRD_PARTY.md).
4. Untuk perubahan antarmuka, gunakan token warna bersama, teks yang jelas, dan kontrol yang dapat dijangkau lewat papan ketik. Uji tampilan sempit, mode gelap, dan keadaan saat penyimpanan peramban tidak tersedia.
5. Tambahkan pengujian yang akan gagal jika masalah muncul kembali. Ringkas perubahan yang terlihat oleh pengguna di [CHANGELOG.md](CHANGELOG.md).

## Menyiapkan dan menguji perubahan

Jalankan dari akar repositori. Lingkungan GitHub Actions memakai Python 3.11, Node.js 22, dan Chromium. Gunakan lingkungan virtual Python untuk memasang dependensi.

```sh
python -m pip install -r requirements.txt
npm ci
npx playwright install --with-deps chromium
python scripts/rebuild.py
python -m unittest discover -s tests
npm test
```

Untuk memeriksa halaman secara manual, jalankan `python -m http.server 8000 --bind 127.0.0.1` lalu buka [situs lokal](http://127.0.0.1:8000/). Untuk pemeriksaan cepat saat menyunting halaman Progres, jalankan `node tests/dashboard.cjs` dan `node tests/assessment.cjs`.

Periksa hasil pengujian peramban di `test-results/`. Berkas `visual-audit.json` mencatat indikasi label SVG keluar bingkai, label bertumpuk, dan jalur panah melintasi teks. Buka tab pada lebar yang dilaporkan untuk menilai temuan secara visual. Tes otomatis hanya memeriksa keadaan yang dijalankan. Periksa juga kontrol ekstrem dan perubahan tema. Jangan sertakan folder hasil uji dalam commit.

### Pemeriksaan privasi dan progres

- Buat catatan contoh di laboratorium dan tandai satu topik. Temukan keduanya di Progres, lalu periksa bahwa CSV dan pratinjau cetak memuat status semua topik tanpa isi catatan, penanda, atau skor asesmen.
- Buka [mode kelas lokal](http://127.0.0.1:8000/progres/?mode=kelas), muat ulang, dan kerjakan tes. Pastikan data pribadi tetap tersembunyi. Kembali ke mode mandiri dan pastikan hasil serta jadwal pribadi tetap sama. Mode kelas berakhir ketika pengguna membuka halaman lain.
- Uji ekspor dan impor JSON dengan profil peramban terpisah. Pastikan catatan lokal yang berbeda tetap utuh, cadangan lama dapat dibaca, dan penanda, jadwal, serta hasil asesmen dapat dipulihkan.
- Simpan satu topik untuk penggunaan luring. Putuskan koneksi dan buka kembali materi, laboratorium, dan Progres. Periksa juga tautan yang belum disimpan.

## Peninjauan dan rilis

1. Tinjau perubahan berkas sumber dan keluaran generator. Sertakan dalam pull request tujuan perubahan, hasil tes yang benar-benar dijalankan, batas pengujian, dan contoh sebelum serta sesudah jika tampilan berubah.
2. Periksa hasil GitHub Actions pada commit terbaru dan tinjau artefak `browser-review`. Catat temuan yang belum terselesaikan. Perubahan materi perlu ditinjau terhadap sumber dan contoh hitungan.
3. Setelah penggabungan, periksa status penerbitan GitHub Pages untuk commit yang dimaksud. Verifikasi [beranda](https://naturalis-lingua.github.io/), [Progres](https://naturalis-lingua.github.io/progres/), satu materi, dan laboratoriumnya dari profil bersih. Uji pula pembaruan salinan luring lama.
4. Jika terjadi regresi serius, identifikasi perubahan penyebab, buat commit pemulihan melalui pull request, jalankan kembali pemeriksaan, lalu verifikasi penerbitan ulang. Hindari menghapus data situs pengguna saat menyelidiki masalah.
