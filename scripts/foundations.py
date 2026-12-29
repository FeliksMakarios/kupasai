"""Short prerequisites shared by lessons and companion labs."""
import json
from html import escape
from pathlib import Path

PRACTICE = json.loads(Path(__file__).with_name('practice.json').read_text())
ALG = 'https://www.deeplearningbook.org/contents/linear_algebra.html'
CALC = 'https://www.deeplearningbook.org/contents/numerical.html'
PROB = 'https://www.deeplearningbook.org/contents/prob.html'
NOTES = {
    'rata': ('Rata-rata', 'Jumlahkan semua nilai yang disertakan, lalu bagi dengan banyaknya nilai itu. Untuk 2, 4, dan 9, rata-ratanya 15 ÷ 3 = 5. Jika 9 muncul dua kali, rata-ratanya menjadi 24 ÷ 4 = 6. Periksa apa yang dihitung sebagai satu pengamatan.', 'https://www.openintro.org/book/os/'),
    'fungsi': ('Fungsi dan masukan', 'Fungsi menghubungkan setiap masukan dengan satu keluaran. Untuk f(x) = 2x − 1, masukan 3 menghasilkan 5. Jika hasilnya diteruskan ke fungsi lain, gunakan 5 sebagai masukan berikutnya. Perhatikan tahap mana yang mengubah skala nilai.', CALC),
    'peluang': ('Peluang bersyarat', 'P(A | B) menyatakan peluang A ketika B diketahui terjadi. Jika 8 dari 20 pesan adalah spam dan 6 dari 8 spam memuat kata hadiah, frekuensi hadiah di antara spam adalah 6 ÷ 8. Untuk menaksir peluang spam di antara pesan berisi hadiah, kita perlu tahu jumlah semua pesan berisi hadiah.', PROB),
    'log': ('Logaritma dan informasi', 'Logaritma basis dua menjawab berapa pangkat dari 2 yang menghasilkan suatu bilangan. Karena 2⁻² = ¼, kejadian berpeluang ¼ membawa −log₂(¼) = 2 bit informasi. Entropi merata-ratakan informasi semua hasil dengan bobot peluangnya. Hasil berpeluang nol menyumbang nol berdasarkan limit.', 'https://www.deeplearningbook.org/contents/prob.html'),
    'jarak': ('Jarak dan arah', 'Untuk jarak Euclidean, kuadratkan selisih per koordinat, jumlahkan, lalu ambil akarnya. Jarak (0, 0) ke (3, 4) adalah √(9 + 16) = 5. Dua vektor (3, 4) dan (6, 8) juga berjarak 5, tetapi arahnya sama sehingga kemiripan kosinusnya 1.', ALG),
    'graf': ('Simpul dan sisi', 'Graf menghubungkan simpul melalui sisi. Pada peta, biaya rute A → B → C dengan biaya sisi 2 dan 5 adalah 7. Pada pewarnaan graf, sisi bisa berarti dua simpul harus berbeda warna. Tentukan arti sisi sebelum memilih cara mencari solusi.', 'https://artint.info/3e/html/ArtInt3e.html'),
    'vektor': ('Hasil kali titik', 'Vektor menyimpan deretan angka dalam urutan tertentu. Kalikan komponen yang berpasangan, lalu jumlahkan hasilnya. Untuk (2, −1) dan (3, 4), hasilnya 2 × 3 − 1 × 4 = 2. Kontribusi negatif dapat mengurangi total walaupun komponen lain besar.', ALG),
    'matriks': ('Bentuk dan perkalian matriks', 'Matriks 2 × 3 memiliki dua baris dan tiga kolom. Jika dikalikan dengan matriks 3 × 4, hasilnya berukuran 2 × 4. Setiap nilai berasal dari hasil kali titik satu baris dengan satu kolom. Tiga komponen di kedua sisi harus berpasangan.', ALG),
    'gradien': ('Gradien dan ukuran langkah', 'Gradien menunjukkan arah kenaikan tercepat secara lokal dalam jarak Euclidean. Untuk L(w) = w², turunannya 2w. Saat w = 3 dan laju belajar 0,1, satu langkah penurunan memberi 3 − 0,1 × 6 = 2,4. Langkah yang terlalu besar bisa melewati titik minimum dan menaikkan nilai L.', CALC),
    'rantai': ('Aturan rantai', 'Jika u = 3x dan y = u², perubahan x memengaruhi y melalui u. Kalikan turunan lokal untuk memperoleh dy/dx = 2u × 3. Pada x = 2, nilai u = 6 sehingga turunannya 36. Jika beberapa jalur menghubungkan x ke y, jumlahkan kontribusi tiap jalur.', CALC),
    'luas': ('Irisan dan gabungan', 'Luas kotak adalah lebar dikali tinggi. Jika dua kotak masing-masing memiliki luas 6 dan 4 dengan irisan 2, luas gabungannya 6 + 4 − 2 = 8. Irisan dikurangi sekali karena semula dihitung dua kali. Rasio irisan terhadap gabungan (IoU) adalah 2 ÷ 8 = 0,25.', 'https://arxiv.org/abs/1506.02640'),
    'urutan': ('Kecocokan token', 'Bandingkan “A B C” dengan “A C B”. Ketiga token cocok jika urutan diabaikan, tetapi subsekuens bersama terpanjang hanya memuat dua token, misalnya A C. Subsekuens boleh melewati posisi selama urutannya tetap. Periksa aturan pencocokan sebelum menafsirkan skor.', 'https://aclanthology.org/W04-1013/'),
}


UNITS = {'rata':'varians', 'fungsi':'fungsi', 'peluang':'bersyarat', 'log':'entropi',
         'jarak':'vektor', 'graf':'matriks', 'vektor':'produk-titik', 'matriks':'matriks',
         'gradien':'gradien', 'rantai':'rantai', 'luas':'fungsi', 'urutan':'vektor'}


def foundation(slug):
    item = PRACTICE[slug.split('/')[-1]]
    title, body, url = NOTES[item['foundation']]
    unit = UNITS[item['foundation']]
    return (f'<details class="foundation"><summary>Bekal matematika · {escape(title)}</summary>'
            f'<p>{escape(body)}</p><p><strong>Kaitan dengan topik ini</strong> — {escape(item["insight"])}</p>'
            f'<a href="/fondasi/#{unit}">Coba latihan fondasi</a> · <a href="{url}">Bacaan tentang {escape(title.lower())}</a></details>')

from ml_modules import MODULES
PRACTICE.update({slug.split('/')[-1]: m['practice'] for slug, m in MODULES.items()})
