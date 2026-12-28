# Audit kurikulum Naturalis Lingua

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
