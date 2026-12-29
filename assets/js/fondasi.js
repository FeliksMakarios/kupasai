/* One mini-lesson per hash. The diagram samples every allowed slider value. */
(() => {
  'use strict';
  const d2l = 'https://d2l.ai/chapter_preliminaries/';
  const mit = 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/pages/';
  const sources = {
    lin: ['Dive into Deep Learning · Linear Algebra', d2l+'linear-algebra.html'],
    det: ['Georgia Tech · Interactive Linear Algebra, Determinants and Volumes', 'https://textbooks.math.gatech.edu/ila/determinants-volumes.html'],
    eigen: ['MIT OpenCourseWare · Eigenvalues and Eigenvectors', mit+'least-squares-determinants-and-eigenvalues/eigenvalues-and-eigenvectors/'],
    svd: ['MIT OpenCourseWare · Singular Value Decomposition', mit+'positive-definite-matrices-and-applications/singular-value-decomposition/'],
    calc: ['Dive into Deep Learning · Calculus', d2l+'calculus.html'],
    prob: ['Dive into Deep Learning · Probability and Statistics', d2l+'probability.html'],
    bin: ['NIST · Binomial Distribution', 'https://www.itl.nist.gov/div898/handbook/eda/section3/eda366i.htm'],
    corr: ['SciPy · Pearson correlation coefficient', 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.pearsonr.html'],
    stats: ['OpenIntro Statistics · Sections 5.1 and 7.1', 'https://www.openintro.org/book/os/'],
    cov: ['Mathematics for Machine Learning · Chapter 6, Probability and Distribution', 'https://mml-book.github.io/'],
    ci: ['NIST · What are confidence intervals?', 'https://www.itl.nist.gov/div898/handbook/prc/section1/prc14.htm'],
    information: ['Dive into Deep Learning · Entropy, Cross-Entropy, and KL Divergence', 'https://d2l.ai/chapter_mdl-information-theory/mdl-information-theory.html'],
    mi: ['scikit-learn · Mutual information score (nats)', 'https://scikit-learn.org/stable/modules/generated/sklearn.metrics.mutual_info_score.html'],
    python: ['Python Tutorial · An Informal Introduction to Python', 'https://docs.python.org/3/tutorial/introduction.html'],
    numpy: ['NumPy · The absolute basics for beginners', 'https://numpy.org/doc/stable/user/absolute_beginners.html'],
    pandas: ['pandas · How do I select a subset of a DataFrame?', 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/03_subset_data.html'],
    tensor: ['NumPy · reshape', 'https://numpy.org/doc/stable/reference/generated/numpy.reshape.html']
  };
  const units = [];
  function add(id, name, source, topic, topicName, concept, prompt, control, measure, calculate, reason) {
    const [label,min,max,start,step=1] = control;
    units.push({id,name,source,topic,topicName,concept,prompt,label,min,max,start,step,measure,calculate,reason,group});
  }
  const fmt = x => Number(x.toFixed(5)).toLocaleString('id-ID', {maximumFractionDigits:5});
  const entropy = p => p===0 || p===1 ? 0 : -p*Math.log2(p)-(1-p)*Math.log2(1-p);
  const cross = q => -.8*Math.log2(q)-.2*Math.log2(1-q);

  let group = 'Aljabar linear';
  add('vektor','Vektor dan panjangnya','lin','ml/jarak','Jarak',
    'Vektor menyimpan sejumlah nilai dalam urutan tertentu. Pada bidang datar, vektor (x, 3) membawa kita dari titik asal ke titik berkoordinat x dan 3. Panjangnya adalah jarak lurus antara kedua titik.',
    'Apakah membalik tanda x mengubah panjang vektor?',
    ['Komponen x',-8,8,4],'Panjang vektor',
    x=>[Math.hypot(x,3),'√(('+x+')² + 3²) = √'+(x*x+9)],
    'Nilai 4 dan −4 sama-sama memberi panjang 5. Kuadrat menghilangkan tanda komponen, sehingga arah dapat berubah meski panjang tetap.');
  add('matriks','Perkalian matriks dan vektor','lin','ml/vektor-matriks','Vektor dan matriks',
    'Matriks dapat mewakili beberapa aturan hitung sekaligus. Baris pertama (2, 3) dan kedua (1, 4) menyatakan harga dua barang di dua toko. Vektor kolom (x, 2) memuat banyak barang yang dibeli.',
    'Pada jumlah berapa kedua toko sama murah?',
    ['Jumlah barang pertama',0,8,3],'Selisih biaya toko 1 − toko 2',
    x=>[x-2,'A · [x, 2]ᵀ = ['+(2*x+6)+', '+(x+8)+']ᵀ'],
    'Toko pertama mengenakan biaya 2x + 6, toko kedua x + 8. Saat x = 2 keduanya bernilai 10. Urutan barang pada kolom matriks harus sama dengan urutan pada vektor.');
  add('produk-titik','Hasil kali titik (dot product)','lin','nlp/self-attention','Self-Attention',
    'Dua vektor berdimensi sama menghasilkan satu skor ketika komponen yang seposisi dikalikan, lalu dijumlahkan. Skor ini juga bergantung pada panjang vektor. Pada attention, skor dapat diskalakan sebelum masuk ke softmax.',
    'Kapan (2, −1) tegak lurus dengan (x, 4)?',
    ['Komponen x',-4,6,1],'Hasil kali titik',
    x=>[2*x-4,'2 × ('+x+') + (−1) × 4'],
    'Kedua vektor tak nol saling tegak lurus saat hasil kali titiknya nol. Di sini 2x − 4 = 0 menghasilkan x = 2.');
  add('transformasi','Transformasi linear','det','ml-lanjut/pca','PCA',
    'Transformasi linear mempertahankan penjumlahan vektor dan perkalian dengan skalar. Matriks diagonal dengan entri k dan 2 mengalikan koordinat horizontal dengan k dan vertikal dengan 2. Terapkan pada persegi satuan.',
    'Apa yang terjadi pada luas saat k menjadi negatif?',
    ['Faktor horizontal k',-5,5,2],'Luas setelah transformasi',
    k=>[2*Math.abs(k),'|det diag('+k+', 2)| = |'+2*k+'|'],
    'Tanda negatif membalik orientasi. Luas mengikuti nilai mutlak determinan. Saat k nol, persegi menyusut menjadi ruas garis dengan luas nol.');
  add('eigen','Nilai dan vektor eigen','eigen','ml-lanjut/pca','PCA',
    'Vektor eigen v adalah vektor tak nol yang memenuhi Av = λv. Untuk matriks simetris A dengan kedua entri diagonal 2 dan entri lainnya t, ambil v = (1, 1). Bandingkan hasil kali Av dengan v.',
    'Kapan arah hasil berlawanan dengan arah v?',
    ['Entri luar diagonal t',-6,6,1],'Nilai eigen λ untuk v',
    t=>[2+t,'Av = ('+(2+t)+', '+(2+t)+') = '+(2+t)+'v'],
    'Jika t < −2 maka λ negatif dan arah berbalik. Saat t = −2, Av adalah vektor nol. Matriks contoh ini tidak selalu merupakan matriks kovarians.');
  add('svd','Dekomposisi nilai singular (SVD)','svd','ml-lanjut/pca','PCA',
    'SVD menguraikan A menjadi UΣVᵀ. Nilai singular pada diagonal Σ menyatakan besar peregangan sepanjang arah utama. Untuk A = diag(4, t), pendekatan peringkat satu mempertahankan peregangan terbesar.',
    'Saat t melampaui 4, komponen mana yang dibuang?',
    ['Entri diagonal t',-8,8,2],'Galat Frobenius minimum untuk peringkat satu',
    t=>[Math.min(4,Math.abs(t)),'σ₁ = '+Math.max(4,Math.abs(t))+', σ₂ = '+Math.min(4,Math.abs(t))],
    'Galat sama dengan nilai singular terkecil pada contoh dua dimensi ini. Saat |t| > 4, komponen pertama dibuang. Saat |t| = 4, ada beberapa pendekatan yang sama baiknya.');

  group = 'Kalkulus';
  add('fungsi','Fungsi dan prediksi','calc','ml/linear-regression','Regresi linear',
    'Sebuah fungsi memetakan setiap masukan yang sah ke satu keluaran. Model ŷ = 3x + 2 memprediksi biaya berdasarkan jumlah unit. Konstanta 2 adalah biaya saat jumlahnya nol.',
    'Berapa tambahan biaya untuk dua unit lagi?',
    ['Jumlah unit x',0,15,4],'Prediksi biaya',
    x=>[3*x+2,'ŷ = 3 × '+x+' + 2'],
    'Tambahan dua unit selalu menaikkan prediksi sebesar 6. Intersep menggeser semua prediksi dengan jumlah yang sama.');
  add('turunan','Turunan dan kemiringan','calc','ml-lanjut/gradient-descent','Gradient Descent',
    'Turunan mengukur laju perubahan lokal. Untuk galat kuadrat L(x) = (x − 3)², turunan menyatakan kemiringan garis singgung pada posisi x. Tanda turunan memberi petunjuk arah penurunan.',
    'Di sisi mana langkah penurunan perlu memperbesar x?',
    ['Posisi x',-3,9,1],'Turunan L′(x)',
    x=>[2*(x-3),'L′ = 2('+x+' − 3), L = '+(x-3)**2],
    'Di kiri 3, turunannya negatif sehingga x − αL′ bergerak ke kanan untuk α positif. Langkah yang terlalu besar dapat melampaui titik minimum.');
  add('parsial','Turunan parsial','calc','ml-lanjut/generalizing-gd','Gradient Descent multivariabel',
    'Turunan parsial mengubah satu variabel sambil menahan yang lain tetap. Untuk f(x,y) = x²y + y², suku y² tetap saat kita mengubah x. Evaluasi kemiringan terhadap x di x = 2 untuk beberapa nilai y.',
    'Mengapa kemiringan terhadap x masih bergantung pada y?',
    ['Nilai tetap y',-5,5,3],'∂f/∂x di x = 2',
    y=>[4*y,'2xy = 2 × 2 × ('+y+')'],
    'Masing-masing nilai y memberi irisan fungsi yang berbeda. Faktor y tetap mengalikan x² pada irisan tersebut, sehingga ikut menentukan kemiringan.');
  add('gradien','Gradien dan ukuran langkah','calc','ml-lanjut/optimizer','Optimizer',
    'Gradien mengumpulkan turunan parsial menjadi vektor. Pada L(x,y) = x² + y², gradien di (3,4) ialah (6,8). Ambil satu langkah melawan gradien menggunakan laju belajar α.',
    'Laju mana yang membuat galat baru sama dengan galat awal 25?',
    ['Laju belajar α',0,1.5,.25,.05],'Galat setelah satu langkah',
    a=>[25*(1-2*a)**2,'(3 − 6α, 4 − 8α) = ('+fmt(3-6*a)+' ; '+fmt(4-8*a)+')'],
    'α = 0 membuat posisi tetap. α = 1 memantulkan posisi ke (−3,−4). α = 0,5 langsung mencapai minimum dalam contoh khusus ini.');
  add('rantai','Aturan rantai','calc','ml-lanjut/backprop-visualizer','Backpropagation',
    'Apabila x memengaruhi u lalu u memengaruhi L, kalikan kedua turunan lokal untuk menemukan pengaruh x pada L. Misalkan u = 2x + 1 dan L = u². Backpropagation memakai aturan ini saat menelusuri jaringan.',
    'Apa akibatnya jika faktor du/dx terlewat?',
    ['Masukan x',-4,4,1,.5],'dL/dx',
    x=>[4*(2*x+1),'u = '+(2*x+1)+', dL/dx = (2u) × 2'],
    'Turunan terhadap u ialah 2u. Karena du/dx = 2, memakai 2u saja memberi setengah dari gradien yang benar untuk contoh ini.');

  group = 'Probabilitas';
  add('distribusi','Distribusi binomial','bin','ml/peluang','Peluang',
    'Distribusi probabilitas menetapkan peluang untuk hasil yang mungkin. Dalam empat percobaan independen dengan peluang sukses p yang sama, jumlah sukses mengikuti distribusi binomial. Amati peluang tepat dua sukses.',
    'Mengapa peluang ini justru turun jika p mendekati satu?',
    ['Peluang sukses p',0,1,.3,.05],'Peluang tepat dua sukses',
    p=>[6*p*p*(1-p)**2,'P(X = 2) = 6 × '+fmt(p)+'² × '+fmt(1-p)+'²'],
    'Ada enam urutan dengan dua sukses dan dua gagal. Jika p mendekati satu, dua kegagalan makin jarang. Peluang tepat dua sukses terbesar saat p = 0,5.');
  add('bersyarat','Peluang bersyarat','prob','ml/precision-recall','Precision dan Recall',
    'Peluang bersyarat membatasi kelompok yang diperhitungkan. Dari 100 pesan, model menandai 20 sebagai spam. Di antara 20 itu, sebanyak k memang spam. Pertanyaannya adalah peluang sebuah pesan benar-benar spam jika sudah ditandai.',
    'Berapa pesan spam yang diperlukan agar presisi mencapai 0,9?',
    ['Spam yang ditandai k',0,20,15],'P(spam | ditandai)',
    k=>[k/20,k+' / 20'],
    'Sebanyak 18 dari 20 pesan perlu benar-benar spam. Penyebutnya adalah semua pesan yang ditandai. Jumlah spam yang lolos belum diketahui, sehingga recall belum dapat ditentukan.');
  add('bayes','Teorema Bayes','prob','ml/naive-bayes','Naive Bayes',
    'Teorema Bayes memperbarui peluang awal setelah menerima bukti. Filter menandai 90% spam dan 10% pesan biasa. Geser proporsi spam dalam 1.000 pesan untuk melihat komposisi kelompok yang ditandai.',
    'Apakah 90% pesan yang ditandai selalu spam?',
    ['Persentase spam',1,99,10],'P(spam | ditandai)',
    k=>[9*k/(9*k+100-k),9*k+' / ('+9*k+' + '+(100-k)+')'],
    'Saat 10% pesan adalah spam, ada 90 spam dan 90 pesan biasa yang ditandai pada proporsi contoh ini. Peluang yang dicari hanya 0,5 karena pesan biasa jauh lebih banyak.');
  add('ekspektasi','Nilai harapan','cov','ml-lanjut/biaya-kelas','Biaya kesalahan klasifikasi',
    'Ekspektasi adalah rata-rata berbobot peluang setiap hasil. Salah menolak transaksi berbiaya 8 unit dan keputusan benar berbiaya 1 unit. Model sederhana ini hanya memuat kedua kemungkinan tersebut.',
    'Kapan biaya rata-rata melebihi 4,5 unit?',
    ['Peluang salah tolak p',0,1,.2,.05],'Ekspektasi biaya',
    p=>[1+7*p,'8 × '+fmt(p)+' + 1 × '+fmt(1-p)],
    'Untuk p > 0,5, biaya harapan lebih dari 4,5. Satu transaksi tetap berbiaya 1 atau 8. Nilai harapan merangkum rata-rata jangka panjang pada peluang yang tetap.');

  group = 'Statistika';
  add('varians','Varians populasi','cov','ml/standardisasi','Standardisasi',
    'Varians merangkum penyebaran nilai di sekitar rata-ratanya melalui kuadrat selisih. Gunakan tiga nilai 5 − d, 5, dan 5 + d sebagai seluruh populasi. Rata-ratanya selalu 5.',
    'Apa yang terjadi pada varians ketika jarak d dilipatgandakan?',
    ['Jarak d',0,10,3],'Varians populasi',
    d=>[2*d*d/3,'('+d+'² + 0² + '+d+'²) / 3'],
    'Varians menjadi empat kali lipat. Untuk mengestimasi varians populasi dari sampel acak independen dengan rata-rata sampel, penaksir tak bias memakai pembagi n − 1.');
  add('kovarians','Kovarians','cov','ml-lanjut/pca','PCA',
    'Kovarians mengukur kecenderungan dua besaran bergerak bersama relatif terhadap rata-rata masing-masing. Gunakan tiga pasangan yang sama mungkin, dengan X = (−1, 0, 1) dan Y = (2, 4, y).',
    'Saat y berapa kovariansnya nol?',
    ['Nilai terakhir y',-4,8,5],'Kovarians populasi',
    y=>[(y-2)/3,'E[XY] − E[X]E[Y] = ('+y+' − 2) / 3'],
    'Saat y = 2, kontribusi dua titik ekstrem saling meniadakan. Kovarians nol masih memungkinkan hubungan nonlinier. Dalam contoh ini Y paling besar saat X nol.');
  add('korelasi','Korelasi Pearson','corr','ml-lanjut/seleksi-fitur','Seleksi fitur',
    'Korelasi Pearson membagi kovarians dengan hasil kali simpangan baku. Coba X = (−1, 0, 1) dan Y = (−1, y, 1). Ubah nilai tengah Y dan amati kekuatan hubungan liniernya.',
    'Bagaimana jika nilai tengah menyimpang jauh dari nol?',
    ['Nilai tengah y',-10,10,2],'Korelasi Pearson',
    y=>[Math.sqrt(3/(3+y*y)),'r = √(3 / (3 + ('+y+')²))'],
    'Saat y = 0, X dan Y identik sehingga r = 1. Penyimpangan memperbesar simpangan baku Y sementara kovarians tetap. Korelasi tidak mendefinisikan hubungan sebab akibat.');
  add('sampel','Pengambilan sampel dan galat baku','stats','ml/pembagian-data','Pembagian data',
    'Rata-rata sampel dapat berubah saat kita mengambil sampel baru. Untuk pengamatan independen dari distribusi yang sama dengan simpangan baku 12, galat baku rata-rata adalah 12 dibagi akar ukuran sampel n.',
    'Berapa kali lipat n diperlukan untuk memangkas galat baku menjadi separuh?',
    ['Ukuran sampel n',1,64,9],'Galat baku rata-rata',
    n=>[12/Math.sqrt(n),'12 / √'+n],
    'Dari n = 9 ke n = 36, galat baku turun dari 4 ke 2. Perlu empat kali jumlah pengamatan. Menambah sampel tetap tidak memperbaiki bias pemilihan data.');
  add('interval','Interval kepercayaan','ci','ml/statistika','Statistika',
    'Misalkan pengamatan independen berdistribusi normal dengan simpangan baku populasi diketahui sebesar 10. Pertahankan rata-rata sampel 50 untuk membandingkan lebar interval kepercayaan 95% bagi rata-rata populasi. Gunakan nilai kritis sekitar 1,96.',
    'Apa yang menyempit saat n membesar?',
    ['Ukuran sampel n',1,64,16],'Lebar interval',
    n=>{ const e=19.6/Math.sqrt(n); return [2*e,'50 ± '+fmt(e)+' → ['+fmt(50-e)+' ; '+fmt(50+e)+']']; },
    'Setengah lebar adalah 1,96 × 10 / √n. Dalam pengambilan sampel berulang, sekitar 95% interval yang dibentuk dengan prosedur ini akan memuat rata-rata populasi.');

  group = 'Teori informasi';
  add('entropi','Entropi Shannon','information','ml/decision-tree','Pohon keputusan',
    'Entropi mengukur rata-rata informasi yang diperoleh ketika hasil terungkap. Misalkan dua kelas memiliki peluang p dan 1 − p. Logaritma basis dua memberikan satuan bit. Kontribusi 0 log₂ 0 ditetapkan nol melalui limit.',
    'Pada campuran kelas mana ketidakpastian paling besar?',
    ['Peluang kelas pertama p',0,1,.25,.05],'Entropi dalam bit',
    p=>[entropy(p),'H(p) = −p log₂ p − (1 − p) log₂(1 − p)'],
    'Dua kelas yang sama mungkin menghasilkan 1 bit. Ketika salah satu kelas pasti muncul, tidak ada lagi ketidakpastian sehingga entropinya nol.');
  add('entropi-silang','Entropi silang','information','ml/logistic-regression','Regresi logistik',
    'Entropi silang merangkum penalti logaritmik prediksi terhadap distribusi acuan. Misalkan peluang kelas positif sebenarnya 0,8. Sebuah model selalu memberi peluang q untuk kelas positif dan 1 − q untuk kelas negatif.',
    'Mengapa q mendekati satu masih menghasilkan penalti?',
    ['Prediksi q',.05,.95,.5,.05],'Entropi silang dalam bit',
    q=>[cross(q),'−0,8 log₂('+fmt(q)+') − 0,2 log₂('+fmt(1-q)+')'],
    'Kelas negatif tetap muncul dengan peluang 0,2. Prediksi yang terlalu yakin memberi penalti besar pada kelas itu. Minimum tercapai saat q = 0,8.');
  add('kl','Divergensi Kullback–Leibler','information','ml-lanjut/kalibrasi','Kalibrasi probabilitas',
    'Divergensi KL dari P ke Q mengukur tambahan rata-rata penalti logaritmik akibat menggunakan Q untuk data dari P. Ambil P = (0,8 ; 0,2) dan Q = (q ; 1 − q). Urutan distribusi penting karena pembobotan mengikuti P.',
    'Di mana tambahan penalti menjadi nol?',
    ['Peluang model q',.05,.95,.25,.05],'Divergensi KL dalam bit',
    q=>[q===.8 ? 0 : cross(q)-entropy(.8),'H(P,Q) − H(P) ≈ '+fmt(cross(q))+' − '+fmt(entropy(.8))],
    'Saat q = 0,8 kedua distribusi sama. KL selalu nonnegatif, tetapi umumnya tidak simetris. Di sini q dibatasi agar kedua kelas memperoleh peluang positif.');
  add('informasi','Informasi bersama','mi','ml-lanjut/seleksi-fitur','Seleksi fitur',
    'Informasi bersama mengukur pengurangan ketidakpastian tentang X setelah mengamati Y. Di sini X adalah bit acak seimbang. Salin X menjadi Y, lalu balik bit secara independen dengan peluang p. Kita memakai bit, sedangkan dokumentasi scikit-learn memakai nat.',
    'Apakah salinan yang selalu terbalik kehilangan seluruh informasi?',
    ['Peluang pembalikan p',0,1,.2,.05],'Informasi bersama dalam bit',
    p=>[1-entropy(p),'I(X;Y) = 1 − H(p) ≈ 1 − '+fmt(entropy(p))],
    'Saat p = 1 kita dapat membalik Y kembali dan mengetahui X dengan pasti. Hanya pada p = 0,5 salinan independen dari X sehingga informasi bersama nol.');

  group = 'Pemrograman';
  add('python','Python dan potongan daftar','python','ml/pandas','Pengolahan data dengan pandas',
    'Indeks daftar Python dimulai dari nol. Potongan data[:k] mengambil elemen dari awal hingga tepat sebelum indeks k. Contoh ini menyimulasikan keluaran kode untuk empat nilai tetap tanpa menjalankan Python.',
    'Jika k = 2, apakah nilai ketiga ikut dijumlahkan?',
    ['Batas akhir k',0,4,2],'Jumlah nilai terpilih',
    k=>{const a=[2,4,8,16].slice(0,k);return [a.reduce((s,v)=>s+v,0),'data = [2, 4, 8, 16]\nsum(data[:'+k+'])\n# Pilihan ['+a.join(', ')+']'];},
    'Potongan berhenti sebelum indeks 2 sehingga hanya 2 dan 4 yang masuk. Jika k = 0, daftar kosong dan sum menghasilkan nol.');
  add('numpy','NumPy dan operasi per elemen','numpy','ml/vektor-matriks','Vektor dan matriks',
    'Array NumPy mendukung operasi aritmetika per elemen. Saat array dikalikan skalar, setiap elemen dikalikan dengan nilai itu. Contoh ini menyimulasikan hasil perkalian dan penjumlahan dengan NumPy.',
    'Apa bedanya dengan mengalikan daftar Python dengan 2?',
    ['Pengali k',0,8,2],'Jumlah elemen setelah perkalian',
    k=>[6*k,'import numpy as np\na = np.array([1, 2, 3])\n(a * '+k+').sum()\n# Array hasil ['+[k,2*k,3*k].join(', ')+']'],
    'Untuk k = 2, array menjadi [2, 4, 6]. Operasi [1, 2, 3] * 2 pada daftar Python mengulang isinya sehingga ada enam elemen.');
  add('pandas','pandas dan seleksi baris','pandas','ml/pandas','Pengolahan data dengan pandas',
    'Seleksi Boolean memakai satu nilai benar atau salah untuk tiap baris. Pada simulasi ini, tabel berisi empat skor. Filter mempertahankan setiap baris yang memenuhi syarat, termasuk skor yang berulang.',
    'Berapa baris yang lolos ketika ambang tepat 70?',
    ['Ambang skor',40,100,70,5],'Jumlah baris terpilih',
    k=>[[50,70,70,90].filter(x=>x>=k).length,'import pandas as pd\ndf = pd.DataFrame({"skor": [50, 70, 70, 90]})\nlen(df[df["skor"] >= '+k+'])'],
    'Tiga baris lolos karena dua skor 70 dan satu skor 90 memenuhi syarat. Dengan tanda >, hanya skor 90 yang lolos.');
  add('tensor','Array, tensor, dan urutan sumbu','tensor','nlp/autograd','Tensor dan Autograd',
    'Tensor numerik dapat disimpan sebagai array multidimensi. Simulasi ini membentuk 2 kelompok berisi 3 baris dan 4 kolom dari bilangan 0 hingga 23. Dalam urutan C bawaan NumPy, indeks kolom berubah paling cepat.',
    'Indeks mana yang berubah setelah elemen keempat?',
    ['Indeks datar i',0,23,12],'Nilai pada indeks tiga dimensi',
    i=>[i,'import numpy as np\nt = np.arange(24).reshape(2, 3, 4)\nt['+Math.floor(i/12)+', '+Math.floor(i%12/4)+', '+i%4+']'],
    'Setelah indeks [0, 0, 3] muncul [0, 1, 0]. Setiap 12 elemen kita berpindah kelompok. Mengubah bentuk dengan reshape tetap mempertahankan jumlah elemen.');

  const byId = id => document.getElementById(id);
  const area = byId('area'), unit = byId('unit'), input = byId('parameter');
  const plot = byId('plot');
  let lesson;
  let samples;
  [...new Set(units.map(l=>l.group))].forEach(name=>area.add(new Option(name,name)));

  function draw() {
    const x = Number(input.value);
    const selected = Math.round((x-lesson.min)/lesson.step);
    const [value,expression] = lesson.calculate(x);
    byId('current').textContent=fmt(x);
    byId('answer').textContent=fmt(value);
    byId('expression').textContent=expression;
    Array.from(plot.children).forEach((bar,i)=>bar.classList.toggle('selected',i===selected));
    plot.setAttribute('aria-label',lesson.measure+'. '+samples.map(([v,y])=>fmt(v)+' menghasilkan '+fmt(y)).join('. '));
  }

  // Use one fixed zero baseline and range per lesson so comparisons remain valid.
  function makeChart() {
    samples = Array.from({length:1+Math.round((lesson.max-lesson.min)/lesson.step)},(_,i)=>{
      const v=Number((lesson.min+i*lesson.step).toFixed(6));
      return [v,lesson.calculate(v)[0]];
    });
    const heights = samples.map(([,y])=>y);
    const lo = Math.min(0,...heights), hi = Math.max(0,...heights);
    const scale = 100/(hi-lo || 1);
    plot.replaceChildren();
    for (const [,y] of samples) {
      const bar = document.createElement('span');
      const mark = document.createElement('i');
      const axis = document.createElement('b');
      mark.style.height = Math.abs(y)*scale+'%';
      mark.style.bottom = (Math.min(0,y)-lo)*scale+'%';
      axis.style.bottom = -lo*scale+'%';
      bar.append(mark,axis);
      plot.append(bar);
    }
    byId('scale').textContent = lesson.label+' dari '+fmt(lesson.min)+' hingga '+fmt(lesson.max)+
      ' (kiri ke kanan). Skala hasil '+fmt(lo)+' hingga '+fmt(hi)+'. Kolom berlatar kuning menandai pilihan Anda.';
  }

  function link(id,other,arrow) {
    const el=byId(id);
    el.hidden=!other;
    if (!other) { el.removeAttribute('href'); return; }
    el.href='#'+other.id;
    el.textContent=arrow==='←' ? '← '+other.name : other.name+' →';
  }

  function show() {
    lesson = units.find(l=>l.id===location.hash.slice(1)) || units[0];
    const i = units.indexOf(lesson);
    area.value=lesson.group;
    unit.replaceChildren();
    units.filter(l=>l.group===lesson.group).forEach(l=>unit.add(new Option(l.name,l.id)));
    unit.value=lesson.id;
    document.title=lesson.name+' · Fondasi — Naturalis Lingua';
    byId('position').textContent='Unit '+(i+1)+' dari '+units.length+' · '+lesson.group;
    for (const id of ['concept','prompt','measure']) byId(id).textContent=lesson[id];
    byId('subject').textContent=lesson.name;
    byId('reason').open=false;
    byId('reason').querySelector('p').textContent=lesson.reason;
    byId('application').href='/'+lesson.topic+'/';
    byId('application').textContent=lesson.topicName;
    const [title,url]=sources[lesson.source];
    byId('reading').textContent=title;
    byId('reading').href=url;
    document.querySelector('label[for="parameter"]').textContent=lesson.label;
    byId('lower').textContent=fmt(lesson.min);
    byId('upper').textContent=fmt(lesson.max);
    input.min=lesson.min;
    input.max=lesson.max;
    input.step=lesson.step;
    input.value=lesson.start;
    link('back',units[i-1],'←');
    link('forward',units[i+1],'→');
    if (i===units.length-1) {
      const next=byId('forward');
      next.href='/trek-belajar/';
      next.textContent='Trek Belajar →';
      next.hidden=false;
    }
    makeChart();
    draw();
    byId('lesson-path').hidden=false;
  }

  input.addEventListener('input',draw);
  byId('restore').addEventListener('click',()=>{input.value=lesson.start;draw();});
  unit.addEventListener('change',()=>{location.hash=unit.value;});
  area.addEventListener('change',()=>{location.hash=units.find(l=>l.group===area.value).id;});
  window.addEventListener('hashchange',()=>{
    const navigating = document.activeElement!==area && document.activeElement!==unit;
    show();
    if (navigating) {
      byId('subject').focus({preventScroll:true});
      byId('subject').scrollIntoView?.({block:'start'});
    }
  });
  show();
})();
