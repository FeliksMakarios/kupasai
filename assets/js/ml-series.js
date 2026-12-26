/* Pure numerical models shared by diagrams, lab tables and regression tests.
   Each row holds one measured quantity for the same control setting. */
(function(global){
 'use strict';
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const models={
  statistika:x=>({'Rata-rata':(10+x)/5,Median:3}),
  peluang:x=>({'Pembeli di antara pengunjung baru (%)':5*x,'Pengunjung baru di antara pembeli (%)':100*x/(16+x)}),
  'vektor-matriks':x=>({'Skor pertama':6+x,'Skor kedua':2+2*x}),
  'pembagian-data':x=>({Latih:160-2*x,Validasi:2*x,Uji:40}),
  imputasi:x=>({'Hanya latih':4,'Gabungan bocor':(12+x)/4}),
  standardisasi:x=>({'Skor z':(x-10)/2,'Skala min–maks':x/20}),
  encoding:x=>({Bus:+(x===1),Kereta:+(x===2),Kapal:+(x===3)}),
  'galat-regresi':x=>({MAE:(3+x)/3,RMSE:Math.sqrt((5+x*x)/3),MSE:(5+x*x)/3}),
  knn:x=>{
   const a=[...'ABBAABA'].slice(0,x).filter(v=>v==='A').length;
   return {'Suara A':a,'Suara B':x-a};
  },
  'precision-recall':x=>({Precision:8/(8+x),Recall:0.8,F1:16/(18+x)}),
  'validasi-silang':x=>({'Rata-rata (%)':(240+x)/4,'Minimum (%)':Math.min(74,x),'Maksimum (%)':Math.max(86,x)}),
  'bias-varians':x=>{
   const a=[4,6,x],m=mean(a);
   return {'Bias kuadrat':(m-6)**2,Varians:mean(a.map(v=>(v-m)**2)),MSE:mean(a.map(v=>(v-6)**2))};
  },
  jarak:x=>({Euclidean:Math.hypot(3,x),Manhattan:3+x}),
  ridge:x=>({'Tanpa penalti':3,Ridge:12/(4+x)}),
  lasso:x=>({'Bobot 1':Math.max(6-x,0),'Bobot 2':Math.max(3-x,0),'Bobot 3':Math.max(1-x,0)}),
  polinomial:x=>({Linear:1+2*x,Kuadrat:1+2*x+x*x}),
  svm:x=>({Skor:x-3,'Hinge loss':Math.max(0,4-x)}),
  'kernel-rbf':x=>({'γ = 0,1':Math.exp(-.1*x*x),'γ = 0,5':Math.exp(-.5*x*x),'γ = 1':Math.exp(-x*x)}),
  bagging:x=>({'Gabungan':(18+x)/3,Target:10,'Galat absolut':Math.abs((18+x)/3-10)}),
  adaboost:x=>{
   const alpha=.5*Math.log((100-x)/x);
   return {'Bobot suara':alpha,'Faktor salah':Math.exp(alpha),'Faktor benar':Math.exp(-alpha)};
  },
  'gradient-boosting':x=>({'Prediksi baru':4+.06*x,Residual:8-.06*x,Target:12}),
  pca:x=>({'Satu komponen (%)':900/(13+x),'Dua komponen (%)':1300/(13+x),'Semua (%)':100}),
  'seleksi-fitur':x=>{
   const n=[0,2,5].filter(v=>v>x).length;
   return {Lolos:n,Gugur:3-n};
  },
  dbscan:x=>{
   const points=[0,1,2,6,10],near=(a,b)=>Math.abs(a-b)<=x;
   const cores=points.filter(a=>points.filter(b=>near(a,b)).length>=3);
   const noise=points.filter(a=>!cores.some(b=>near(a,b)));
   return {Inti:cores.length,Batas:points.length-cores.length-noise.length,Derau:noise.length};
  },
  hierarkis:x=>({Single:3,Average:mean([5,x,3,x-2]),Complete:x}),
  gmm:x=>{
   const a=Math.exp(-((x-3)**2)/8),b=Math.exp(-((x-7)**2)/8);
   return {'Pusat 3':a/(a+b),'Pusat 7':b/(a+b)};
  },
  anomali:x=>{
   const d=[2,3,5,6].map(v=>Math.abs(v-x)).sort((a,b)=>a-b);
   return {'Skor jarak':mean(d.slice(0,2)),Ambang:3};
  },
  'pencarian-parameter':x=>({Kandidat:3*x,'Pelatihan validasi':15*x,'Total pelatihan':15*x+1}),
  'kurva-belajar':x=>({'Selisih awal (poin)':33,'Selisih akhir (poin)':95-x}),
  kalibrasi:x=>({'Prediksi (%)':80,'Frekuensi (%)':x,'Selisih absolut (poin)':Math.abs(80-x)}),
  'biaya-kelas':x=>({'Biaya A':4+5*x,'Biaya B':16+x}),
  permutasi:x=>({'Penurunan (poin)':85-x}),
  pdp:x=>({'Profil 1':2*x,'Profil 2':16-2*x,'Rata-rata':8}),
  'validasi-waktu':x=>({'Awal validasi':x+1,'Akhir validasi':x+2,'Periode tersisa':10-x})
 };
 global.MLSeries=models;
})(typeof window==='undefined'?module.exports:window);
