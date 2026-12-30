/* One-variable models for the introductory, advanced and neural-network tracks. */
(function (root) {
  'use strict';
  const fmt = v => v.toLocaleString('id-ID', {maximumFractionDigits:4});
  const sum = values => values.reduce((a,b)=>a+b,0);
  const mean = values => sum(values)/values.length;
  const center = values => values.map(v=>v-mean(values));
  const model = (metrics,detail,...rows) => ({
    metrics, detail,
    rows:rows.map(([key,...values])=>[key,values.map(v=>typeof v==='number'?fmt(v):v)])
  });
  root.ExtraML = {
    korelasi(x){
      const a=center([1,2,3]),b=center([0,1,x]);
      const dot=sum(a.map((v,i)=>v*b[i])), divisor=Math.hypot(...a)*Math.hypot(...b);
      return model({'Korelasi r':dot/divisor},'Bagi '+fmt(dot)+' dengan '+fmt(divisor)+' untuk memperoleh korelasi.',
        ['Jam terpusat',...a],['Penjualan terpusat',...b]);
    },
    minmax(x){
      const z=(x-10)/(40-10);
      return model({'Tanpa pemotongan':z,'Dipotong':Math.min(1,Math.max(0,z))},
        'Selisih '+(x-10)+' kg dibagi rentang latih 30 kg.', ['Min · x · maks',10,x,40]);
    },
    'skala-robust'(x){
      const iqr=28-12;
      return model({'Skor robust':(x-20)/iqr},'Selisih dari median = '+(x-20)+' jam. Bagi dengan IQR sebesar '+iqr+' jam.',
        ['Q1 · median · Q3',12,20,28]);
    },
    'baseline-mayoritas'(x){
      const missed=20-x;
      return model({'Akurasi (%)':100*x/20,'Terlambat terlewat':missed},'Selalu tebak tepat waktu. Jumlah benar sama dengan jumlah pesanan tepat waktu.',
        ['Benar · salah',x,missed]);
    },
    spesifisitas(x){
      const tn=20-x;
      return model({'Spesifisitas (%)':100*tn/20,'Alarm palsu (%)':100*x/20},
        'Dua kelompok ini bersama-sama mencakup seluruh surel sah.', ['Lolos · terblokir',tn,x]);
    },
    'f-beta'(x){
      const b=x/4,p=.8,r=.4,num=(1+b*b)*p*r,den=b*b*p+r;
      return model({'F-beta':num/den,F1:2*p*r/(p+r)},'Bagi '+fmt(num)+' dengan '+fmt(den)+'. Presisi dan recall tetap.',
        ['β · β²',b,b*b]);
    },
    'r-kuadrat'(x){
      const target=[2,4,6],ss=sum(center(target).map(v=>v*v)),error=(6-x)**2;
      return model({'R²':1-error/ss},'R² = 1 − '+error+' / '+ss+'.',
        ['Residual',0,0,6-x],['Galat kuadrat total · acuan',error,ss]);
    },
    'log-loss'(x){
      const p=x/10;
      return model({'Label 1':-Math.log(p),'Label 0':-Math.log(1-p)},
        'Ambil negatif logaritma alami peluang label aktual.', ['Peluang terlambat · tepat waktu',p,1-p]);
    },
    'knn-berbobot'(x){
      const weights=[x,4,6].map(d=>1/d);
      const p=weights[0]/sum(weights);
      return model({'Suara A berbobot':p,'Suara A seragam':1/3},
        'Jumlah bobot '+fmt(sum(weights))+'. Pemenang berbobot adalah '+(p>.5?'A':'B')+'.',
        ['Bobot A · B · B',...weights]);
    },
    silhouette(x){
      const a=3;
      return model({'Silhouette':(x-a)/Math.max(a,x)},'Selisih '+(x-a)+' dibagi '+Math.max(x,a)+'.',
        ['Internal · alternatif',a,x]);
    },
    'elastic-net'(x){
      const r=x/10,w=[3,-1],l1=r*sum(w.map(Math.abs)),l2=(1-r)*sum(w.map(v=>v*v))/2;
      return model({'Bagian L1':l1,'Bagian L2':l2,Total:l1+l2},
        'Jumlahkan '+fmt(l1)+' dan '+fmt(l2)+' untuk memperoleh penalti.', ['r · 1 − r',r,1-r]);
    },
    huber(x){
      const d=2,a=Math.abs(x),q=x*x/2;
      return model({Huber:a<=d?q:d*(a-d/2),'Setengah kuadrat':q},
        a<=d?'Kedua fungsi menggunakan setengah kuadrat.':'Cabang luar memberi 2 × ('+a+' − 1).',
        ['Besar residual · ambang',a,d]);
    },
    kuantil(x){
      const e=6-x,loss=q=>Math.max(e*q,e*(q-1));
      return model({'Kuantil 0,9':loss(.9),Median:loss(.5)},
        e===0?'Prediksi tepat.':e>0?'Terlalu rendah. Bobot untuk kuantil 0,9 adalah 0,9.':'Terlalu tinggi. Bobot untuk kuantil 0,9 adalah 0,1.',
        ['Aktual · prediksi · residual',6,x,e]);
    },
    brier(x){
      const p=x/10,errors=[1,1,1,0].map(y=>(p-y)**2);
      return model({'Brier':mean(errors),'Acuan 0,5':.25},'Rata-rata dari empat galat kuadrat memberi skor '+fmt(mean(errors))+'.',
        ['Galat kuadrat',...errors]);
    },
    voting(x){
      const tenths=[6,7,x],hard=tenths.filter(v=>v>=5).length/3,soft=sum(tenths)/30;
      return model({'Porsi suara cacat':hard,'Peluang rata-rata':soft},
        'Voting keras memilih cacat. Voting lunak memilih '+(soft>=.5?'cacat.':'tidak cacat.'),
        ['Peluang tiap model',...tenths.map(v=>v/10)]);
    },
    stacking(x){
      const parts=[1,.75*4,.25*x];
      return model({'Penggabung':sum(parts),'Rata-rata':mean([4,x])},'Jumlahkan intersep dan dua kontribusi model dasar.',
        ['Intersep · pertama · kedua',...parts]);
    },
    'validasi-kelompok'(x){
      const counts=[4,6,x],accuracy=[1,.5,0],correct=counts.map((n,i)=>accuracy[i]*n);
      return model({'Per objek (%)':100*mean(accuracy),'Per foto (%)':100*sum(correct)/sum(counts)},
        'Tujuh foto benar dari '+sum(counts)+' foto. Bobot tiap objek tetap sepertiga.',
        ['Foto A · B · C',...counts],['Benar',...correct]);
    },
    'batch-normalization'(x){
      const values=[2,4,x],m=mean(values),v=mean(center(values).map(t=>t*t)),z=(x-m)/Math.sqrt(v+.01);
      return model({'Normalisasi':z,'Keluaran':2*z+1},'Kurangi '+x+' dengan '+fmt(m)+', lalu bagi dengan √('+fmt(v)+' + 0,01).',
        ['Rata-rata · varians',m,v],['γ · β',2,1]);
    },
    pooling(x){
      const values=[2,6,0,x];
      return model({'Maksimum':Math.max(...values),'Rata-rata':mean(values)},'Jumlah seluruh aktivasi = '+sum(values)+'. Bagi empat untuk rata-rata.',
        ['Baris 1',2,6],['Baris 2',0,x]);
    },
    'residual-network'(x){
      const f=2-.5*x;
      return model({'Cabang F':f,'Keluaran blok':x+f},'Turunan keluaran terhadap masukan = 1 − 0,5 = 0,5.',
        ['Identitas · cabang · jumlah',x,f,x+f]);
    },
    'gradient-clipping'(x){
      const g=[3,4],scale=Math.min(1,x/Math.hypot(...g)),c=g.map(v=>v*scale);
      return model({'Komponen 1':c[0],'Komponen 2':c[1],'Norma akhir':Math.hypot(...c)},
        'Kalikan kedua komponen dengan '+fmt(scale)+'.', ['Norma awal · batas',5,x]);
    },
    'embedding-lookup'(x){
      const ids=[2,7,2],params=100*x;
      return model({'Parameter':params,'Nilai keluaran':ids.length*x},
        'Parameter float32 memerlukan '+fmt(params*4)+' byte. Dua ID unik menghasilkan tiga vektor keluaran.',
        ['ID produk',...ids],['Bentuk tabel','100 × '+x],['Bentuk keluaran','3 × '+x]);
    }
  };
})(typeof window==='undefined'?module.exports:window);
