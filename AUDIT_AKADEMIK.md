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
