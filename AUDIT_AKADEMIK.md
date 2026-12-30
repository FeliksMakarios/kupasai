# Audit kurikulum Naturalis Lingua

## Paket A dan B · 30 Desember 2026

Katalog memuat 160 materi, 160 laboratorium, 1.280 soal dan 201 istilah. Pemeriksaan otomatis mencocokkan dua kunci numerik per topik, urutan prasyarat serta konsistensi rujukan. Sebanyak 553 posisi kontrol pada 44 modul baru dibandingkan dengan perhitungan acuan. Untuk Playground, pengujian membandingkan gradien dengan selisih hingga, menguji isolasi data validasi, pembaruan parameter SGD dan Adam, serta kelanjutan sesi setelah dipulihkan.

Dari 171 URL unik, 163 merespons pemeriksaan pertama dengan HTTP 200. Lima bab Dive into Deep Learning memakai salinan di repositori resmi buku setelah server utama menolak pemeriksaan otomatis. Tiga URL lama untuk metode bukti Dempster dan optimasi koloni semut serta lebah mengalami pembatasan akses atau kendala resolusi nama. Pembaca mungkin perlu menyelesaikan verifikasi di situs penerbit. Status akses bukan jaminan kesahihan ilmiah. Audit ini belum mencakup telaah pakar independen atas seluruh materi.

## Cakupan awal

Katalog memuat 73 topik dalam lima bidang, 107 hubungan bekal belajar, dan 165 penempatan rujukan dari 108 URL unik. Beberapa URL mengarah ke bagian berbeda dari dokumen yang sama. Peta terarah di [kurikulum](scripts/curriculum.json) dapat ditelusuri melalui Bekal awal pada tiap materi. Sebagai contoh, evaluasi model mendahului precision dan recall, yang kemudian dipakai pada biaya kesalahan dan penilaian entitas.

Untuk setiap topik, pengujian membandingkan dua kunci angka dengan hitungan terpisah dan mencocokkan daftar sumber materi, laboratorium, dan katalog. Soal hitungan yang bergantung pada soal sebelumnya perlu dibaca berurutan. Tes tambahan meliputi 34 model numerik bersama, gradien dengan beda hingga, pencarian, IoU, centroid, dan matriks kebingungan. Lulus pengujian tidak menyatakan bahwa setiap narasi, distraktor, atau langkah animasi sudah ditelaah pakar.

## Temuan dan batas per bidang

| Bidang | Penyesuaian dan batas | Pendalaman yang masih diperlukan |
| --- | --- | --- |
| Pengantar Pemelajaran Mesin | Statistika memakai OpenIntro. Peluang dan aljabar linear mendapat bab tersendiri. Data uji dipisahkan dari proses pemilihan model. | Tambahkan contoh pembagian berdasarkan identitas kelompok dan perbandingan hasil pada data yang berkorelasi. |
| Pemelajaran Mesin Lanjut | Bedakan faktor normalisasi penalti Lasso dari Ridge. Radius DBSCAN positif dan sampel menghitung dirinya sendiri. Skor kurva belajar ditandai sebagai ilustrasi. | Bandingkan contoh manual dengan model terlatih pada beberapa pembagian data. |
| Kecerdasan Komputasional | Referensi pencarian dan kendala memakai buku Poole dan Mackworth serta catatan Berkeley. Pencarian kawanan dan inferensi fuzzy menggunakan bacaan terpisah. | Periksa kembali atribusi contoh lama pada graf AND-OR. Pecah ACO, ABC, dan fuzzy jika masing-masing mendapat eksperimen tersendiri. |
| Pemelajaran Mendalam | Pisahkan aliran maju, turunan lokal, dan akumulasi gradien. Tautkan materi perhatian ke literatur primer. | Uji lebih banyak bentuk tensor dan masker. Jelaskan perbedaan pembaruan parameter pada pustaka yang berbeda. |
| Pemrosesan Bahasa Alami | ROUGE menjadi sumber utama peringkasan. BLEU berasal dari evaluasi terjemahan. Evaluasi dukungan klaim memiliki rujukan terpisah. | Perluas contoh bahasa Indonesia untuk variasi morfologi, entitas bertumpuk, dan jawaban tanpa bukti. |

## Batas antarbahasan

Pembagian data, validasi silang, dan validasi waktu menjawab pertanyaan berbeda tentang pemisahan akhir, variasi skor, dan urutan waktu. Autograd melengkapi penelusuran manual pada backpropagation. Peringkasan mengukur kecocokan dengan acuan, sementara evaluasi generatif juga menguji dukungan sumber. Untuk materi baru, periksa dahulu apakah tujuan belajar berbeda dan apakah contoh baru lebih cocok sebagai panel di topik yang ada.

## Fase 6B · Pemeriksaan lanjutan

Katalog kini memuat 112 URL unik dan 169 penempatan rujukan. Setiap pengantar memiliki sitasi lokal bernomor sesuai urutan daftar pustaka topiknya. Sumber tambahan membahas komputasi numerik, WordPiece, NMS, dan recall penelusuran dokumen. Glosarium berisi 50 padanan istilah Indonesia–Inggris dan definisi ringkas yang terhubung dengan materi.

### Perubahan hasil pemeriksaan

- **Kalibrasi.** Kunci pernyataan kedua dibetulkan menjadi benar. Pada dua kelompok dengan prediksi 0,8 dan 0,3, frekuensi positif empiris dapat mencapai 0,8 dan 0,1. Kecocokan pada kelompok pertama saja belum cukup untuk menyimpulkan kalibrasi model. Lihat [diagram reliabilitas](https://scikit-learn.org/stable/modules/calibration.html).
- **Pencarian dan generasi.** [Recall penelusuran](https://lightning.ai/docs/torchmetrics/stable/retrieval/recall.html) membutuhkan himpunan dokumen relevan per pertanyaan. Demo memakai korpus lengkap sebagai acuan, sekalipun dokumen A disembunyikan. Pertanyaan baru tanpa anotasi tidak diberi angka. Untuk alpha-beta, pemangkasan bergantung pada urutan dan tidak selalu mengurangi evaluasi daun.
- **Optimisasi.** Untuk k ≥ 1, konvergensi dari setiap titik awal pada kuadratik demo memerlukan 0 < α < 2/k. Pada k = 20 dan α = 0,1, komponen kedua berganti tanda tanpa mengecil. Kenaikan sesaat pada grafik saja belum membuktikan divergensi. Lihat [komputasi numerik](https://www.deeplearningbook.org/contents/numerical.html).
- **Jaringan saraf.** Dropout saat evaluasi meneruskan nilai nol. Hasil tanpa perubahan bobot untuk masukan nol dibatasi pada SGD biasa tanpa momentum dan penalti. NMS membandingkan kandidat dengan kotak yang dipertahankan pada putaran tersebut, memakai [batas IoU yang ketat](https://docs.pytorch.org/vision/stable/generated/torchvision.ops.nms.html).
- **Bahasa.** Aturan penggantian seluruh kata dengan [UNK] berlaku pada [WordPiece yang dicontohkan](https://huggingface.co/docs/course/en/chapter6/6). Tanda petik membedakan kata “tidak” sebagai objek yang dihapus dari negasi dalam instruksi.

### Batas verifikasi

Dari 584 butir, 31 pertanyaan, pilihan atau pembahasan diperbarui. Tes mengirim setiap kunci melalui formulir dan membandingkan 146 hasil numerik dengan perhitungan terpisah. Perbandingan grafik dengan tabel mencakup 34 modul pada nilai minimum, awal, dan maksimum. Kesesuaian dua tampilan yang memakai model yang sama tidak menjamin kebenaran model. Pemeriksaan sitasi menjamin keterhubungan teknis. Pencocokan setiap klaim dengan halaman sumber, telaah independen seluruh pengecoh, dan verifikasi setiap animasi masih terbuka.

## Fase 6C · Telaah kuis dan hitungan

Pada 29 Desember 2026, peninjauan editorial berbantuan AI mencakup pertanyaan, pilihan jawaban, kunci, dan pembahasan untuk 584 butir pada 73 topik. Ada 43 butir yang diperjelas pada 30 topik, mencakup 12 pernyataan benar atau salah, 18 soal pilihan ganda, 9 studi kasus, dan 4 soal hitungan. Angka kunci untuk seluruh soal hitungan tetap sama. Beberapa posisi pilihan berubah karena generator mengurutkan pilihan berdasarkan teks pertanyaan.

| Bidang | Butir yang ditinjau | Topik dengan revisi kuis | Contoh perbaikan |
| --- | ---: | ---: | --- |
| Pengantar Pemelajaran Mesin | 160 | 7 | Penambahan konstanta mempertahankan urutan sampel. SSE minimum global dapat tetap saat jumlah pusat bertambah. |
| Pemelajaran Mesin Lanjut | 192 | 8 | Perjelas asumsi bobot dan simpangan baku campuran Gaussian, normalisasi AdaBoost, serta perbandingan biaya prediksi. |
| Kecerdasan Komputasional | 40 | 1 | Perbandingan rute ACO memakai feromon awal positif dan membedakan penguapan dengan penambahan feromon. |
| Pemelajaran Mendalam | 128 | 10 | Perjelas tanda turunan, bias momen Adam, kontribusi satu lintasan ReLU dan batas kombinasi konveks pada perhatian. |
| Pemrosesan Bahasa Alami | 64 | 4 | Perjelas batas kata WordPiece, normalisasi kosinus, pencocokan ketat entitas, dan pembatasan frekuensi n-gram dalam BLEU. |

### Pemeriksaan yang dapat diulang

- Jalankan `python3 -m unittest discover -s tests` untuk membandingkan 146 jawaban hitungan dengan perhitungan terpisah. Uji tambahan di [test_6c.py](tests/test_6c.py) memeriksa apakah putaran pilihan mempertahankan jawaban dan pembahasan penulis. Angka yang setara seperti 0,5 dan 50% tidak boleh menjadi dua pilihan dalam soal yang sama.
- Jalankan `node tests/learning.cjs` untuk menguji setiap kunci, 439 pengecoh pilihan ganda dan studi kasus, serta 146 alternatif keliru pada soal benar atau salah. Pemeriksaan memantau skor dan isi umpan balik sesudah setiap klik.
- [Pengujian model](tests/ml-series.cjs) mencocokkan 1.980 keluaran pada 784 pengaturan bilangan bulat yang tersedia dalam 34 modul dengan perhitungan acuan. Misalnya, untuk Lasso, uji mencari nilai terkecil fungsi tujuan pada kisi bilangan bulat karena koefisien awal dan ambang dalam contoh ini bulat. Untuk DBSCAN, uji memeriksa jumlah titik inti, batas, dan derau ketika radius melewati ambang jarak antartitik.

### Dasar untuk memeriksa kembali revisi

- [K-Means dalam panduan scikit-learn](https://scikit-learn.org/stable/modules/clustering.html#k-means) membahas ketergantungan hasil pada inisialisasi. Pada dua titik identik, satu maupun dua pusat yang berimpit dengan titik tersebut sama-sama menghasilkan SSE nol.
- [Kepentingan permutasi pada fitur berkorelasi](https://scikit-learn.org/stable/modules/permutation_importance.html#misleading-values-on-strongly-correlated-features) menjelaskan mengapa informasi fitur lain dapat mengurangi perubahan skor setelah pengacakan.
- [Kingma dan Ba, Algorithm 1](https://arxiv.org/pdf/1412.6980#page=2) memisahkan momen pertama dan kedua Adam beserta pembagi koreksi bias masing-masing.
- [Papineni dkk., bagian 2.1](https://aclanthology.org/P02-1040.pdf#page=2) menunjukkan bahwa pengulangan kata pada kandidat tidak boleh menyumbang lebih banyak kecocokan daripada frekuensi maksimum kata itu pada satu acuan.

### Batas hasil

Uji pilihan memeriksa kesesuaian dengan kunci penulis. Kebenaran semantis dan mutu pengecoh masih memerlukan telaah pakar independen serta data respons peserta. Uji numerik seluruh pengaturan berlaku untuk 34 modul yang menggunakan MLSeries. Modul lain memiliki cakupan uji khusus masing-masing. Audit ini belum memeriksa setiap kombinasi animasi dan setiap klaim terhadap halaman literatur aslinya.

### Panduan bacaan dan batas pemeriksaan sumber

Sebanyak 111 dari 112 URL awal merespons dengan HTTP 200 pada pemeriksaan 29 Desember 2026. URL lama untuk teori Dempster–Shafer tidak merespons. Penggantinya, [bagian 2.1 artikel di Entropy](https://www.mdpi.com/1099-4300/21/2/211), menjelaskan massa, belief, plausibility, dan normalisasi konflik. Artikel dapat dibaca melalui penelusuran web, meski permintaan otomatis langsung menerima HTTP 403.

Petunjuk pada tiap entri mengarahkan pembaca ke bab, bagian, parameter, atau konsep yang relevan. Respons HTTP hanya mengukur keterjangkauan pada saat pengujian. Nomor bab dalam buku daring dapat berubah mengikuti edisi.
