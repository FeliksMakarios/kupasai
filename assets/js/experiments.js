/* Additional calculations are independent, explicitly labelled teaching experiments. */
(function(){
'use strict';
const main=document.querySelector('main[data-space="laboratorium"]'),slug=main?.dataset.topic.split('/').at(-1);
const supported=['logistic-regression','churn-prediction','cnn-basics','backprop-visualizer','self-attention','gradient-descent','nonlinearity-activation','forward-propagation','penalaran-ketidakpastian','market-basket','linear-regression','regularization','random-forest','algoritma-genetika','word-embeddings','clustering','jaringan-syaraf-tiruan','autograd','rnn','lstm-attention','generalizing-gd','streetlight-backprop','decision-tree','pandas','naive-bayes','pemodelan-pencarian','teknik-pemecahan','kecerdasan-kawanan-fuzzy','transformer','text-classification','summarization','question-answering','ner','object-detection'];
if(!main||!supported.includes(slug)||document.getElementById('extra-experiment'))return;
const panel=document.createElement('section');panel.className='learning-aid';panel.id='extra-experiment';const h=document.createElement('h2');h.textContent='Eksperimen Perhitungan';panel.appendChild(h);const controls=document.createElement('div'),output=document.createElement('div');controls.className='experiment-controls';output.setAttribute('aria-live','polite');panel.append(controls,output);document.getElementById('companion-experiment').appendChild(panel);
const inputs={};let update=()=>{};
function number(key,label,min,max,step,value){const l=document.createElement('label'),e=document.createElement('input');e.id='experiment-'+key;e.type='number';e.min=min;e.max=max;e.step=step;e.value=value;l.htmlFor=e.id;l.textContent=label;const field=document.createElement('div');field.append(l,e);controls.append(field);inputs[key]=e;e.addEventListener('input',()=>update());return e;}
function choice(key,label,options){const l=document.createElement('label'),e=document.createElement('select');e.id='experiment-'+key;l.htmlFor=e.id;l.textContent=label;for(const[k,v]of options){const o=document.createElement('option');o.value=k;o.textContent=v;e.appendChild(o);}const field=document.createElement('div');field.append(l,e);controls.append(field);inputs[key]=e;e.addEventListener('change',()=>update());return e;}
const value=k=>Math.max(+inputs[k].min,Math.min(+inputs[k].max,Number(inputs[k].value)||0));
function p(s){const e=document.createElement('p');e.textContent=s;output.appendChild(e);}
function table(head,rows){const wrap=document.createElement('div');wrap.className='table-scroll';const t=document.createElement('table');t.className='topic-table';const tr=t.createTHead().insertRow();head.forEach(x=>{const th=document.createElement('th');th.scope='col';th.textContent=x;if(!/\s/.test(String(x)))th.className='nowrap';tr.appendChild(th);});const body=t.createTBody();rows.forEach(row=>{const tr=body.insertRow();row.forEach(v=>{const cell=tr.insertCell();cell.textContent=v;if(!/\s/.test(String(v)))cell.className='nowrap';});});wrap.appendChild(t);output.appendChild(wrap);}
const fmt=x=>Number.isFinite(x)?x.toFixed(5):'tidak terdefinisi';
if(slug==='logistic-regression'){
 number('threshold','Ambang kelas versicolor',.01,.99,.01,.5);
 update=()=>{output.replaceChildren();const D=LOGREG_DATA,t=value('threshold');let tp=0,fp=0,tn=0,fn=0;D.points.filter(d=>d.test).forEach(d=>{const p=1/(1+Math.exp(-(D.b+D.w[0]*d.x+D.w[1]*d.y))),pred=p>=t;if(d.label===1){if(pred)tp++;else fn++;}else{if(pred)fp++;else tn++;}});table(['TP','FP','TN','FN','Precision','Recall'],[[tp,fp,tn,fn,fmt(tp/(tp+fp)||0),fmt(tp/(tp+fn)||0)]]);p('Probabilitas sigmoid dihitung dari bobot model yang sama dengan visualisasi. Ambang '+t+'. Gunakan data validation untuk memilih ambang operasional; data uji di sini untuk ilustrasi.');};
}else if(slug==='churn-prediction'){
 choice('model','Model',[['lr','Logistic regression'],['rf','Random forest']]);number('threshold','Ambang prediksi churn',0,1,.01,.5);number('fp','Biaya false positive',0,100,1,1);number('fn','Biaya false negative',0,100,1,5);
 update=()=>{output.replaceChildren();const row=CHURN_DATA.evaluation[inputs.model.value][Math.round(value('threshold')*100)],[[tn,fp],[fn,tp]]=row.matrix;table(['TN','FP','FN','TP','Biaya total'],[[tn,fp,fn,tp,fp*value('fp')+fn*value('fn')]]);p('Ambang '+fmt(row.threshold)+'; biaya = FP × biaya FP + FN × biaya FN. Matriks berasal dari prediksi data uji tetap, bukan pelatihan ulang ketika kontrol digeser.');};
}else if(slug==='cnn-basics'){
 number('stride','Stride',1,3,1,1);number('padding','Zero padding',0,2,1,0);number('center','Bobot tengah kernel',-5,5,.1,1);
 update=()=>{output.replaceChildren();const image=CNN_DATA.image,n=image.length,stride=Math.round(value('stride')),pad=Math.round(value('padding')),kernel=[[0,-1,0],[-1,value('center'),-1],[0,-1,0]],size=Math.floor((n+2*pad-3)/stride)+1,rows=[];
 for(let y=0;y<size;y++){const row=[];for(let x=0;x<size;x++){let sum=0;for(let ky=0;ky<3;ky++)for(let kx=0;kx<3;kx++)sum+=(image[y*stride+ky-pad]?.[x*stride+kx-pad]||0)*kernel[ky][kx];row.push(fmt(sum));}rows.push(row);}
 p('Input [1,1,'+n+','+n+'], kernel [1,1,3,3], output [1,1,'+size+','+size+']. Ukuran = floor((N+2P−K)/S)+1, dilation=1. Operasi cross-correlation; kernel tidak dibalik. Setiap keluaran melihat patch 3×3, termasuk padding nol di tepi.');table(['k₁','k₂','k₃'],kernel);table(Array.from({length:size},(_,i)=>'Kolom '+i),rows);};
}else if(slug==='backprop-visualizer'){
 number('i','Indeks input i',0,2,1,0);number('j','Indeks hidden j',0,3,1,2);choice('epsilon','Epsilon', [['0.001','10⁻³'],['0.00001','10⁻⁵'],['0.0000001','10⁻⁷']]);
 update=()=>{output.replaceChildren();const D=BP_DATA,i=Math.round(value('i')),j=Math.round(value('j')),eps=+inputs.epsilon.value,w=D.W01_initial.map(r=>r.slice()),z=D.W12_initial.map((_,k)=>D.x.reduce((s,x,l)=>s+x*w[l][k],0));function loss(){const hidden=D.W12_initial.map((_,k)=>Math.max(0,D.x.reduce((s,x,l)=>s+x*w[l][k],0)));const pred=hidden.reduce((s,x,k)=>s+x*D.W12_initial[k],0);return .5*(pred-D.target)**2;}const pred=z.reduce((s,x,k)=>s+Math.max(0,x)*D.W12_initial[k],0),analytic=(pred-D.target)*D.W12_initial[j]*(z[j]>0?1:0)*D.x[i],original=w[i][j];w[i][j]=original+eps;const plus=loss();w[i][j]=original-eps;const minus=loss();const numeric=(plus-minus)/(2*eps);table(['Bobot','L(w+ε)','L(w−ε)','Analitik','Numerik','Galat absolut'],[['W01['+i+','+j+']',fmt(plus),fmt(minus),fmt(analytic),fmt(numeric),Math.abs(analytic-numeric).toExponential(3)]]);p('Loss = ½(prediksi−target)². Input baris [1,3] × W01 [3,4] → hidden [1,4] × W12 [4,1] → output [1,1]. '+(Math.abs(z[j])<=eps*Math.abs(D.x[i])?'Perturbasi melintasi titik patah ReLU; finite difference tidak harus cocok dengan konvensi turunan di nol.':'Perturbasi tidak melintasi titik patah ReLU terpilih.'));};
}else if(slug==='self-attention'){
 number('temperature','Temperatur softmax',.1,5,.1,1);choice('mask','Mask', [['none','Tanpa mask'],['causal','Causal'],['padding','Token ke-3 adalah padding']]);number('position','Bobot posisi sederhana',0,1,.1,0);
 update=()=>{output.replaceChildren();const pos=value('position'),x=[[1,0],[0,1],[1,1]].map((r,i)=>[r[0]+i*pos,r[1]]),temp=value('temperature'),mode=inputs.mask.value,rows=[];for(let i=0;i<3;i++){const scores=x.map((k,j)=>(mode==='causal'&&j>i||mode==='padding'&&j===2)?-Infinity:(x[i][0]*k[0]+x[i][1]*k[1])/Math.sqrt(2)/temp),max=Math.max(...scores),exp=scores.map(s=>Math.exp(s-max)),total=exp.reduce((a,b)=>a+b,0),weights=exp.map(s=>s/total),v=[0,1].map(d=>weights.reduce((s,w,j)=>s+w*x[j][d],0));rows.push([i,...scores.map(s=>s===-Infinity?'−∞':fmt(s)),...weights.map(fmt),fmt(weights.reduce((a,b)=>a+b,0)),v.map(fmt).join(', ')]);}p('Contoh 3 token × 2 dimensi, Q=K=V=X; bukan bobot linguistik terlatih. Skor = QKᵀ/√2/temperatur. Mask padding menyembunyikan key, bukan menghapus baris query. Posisi sederhana ditambah ke komponen pertama; ini bukan positional encoding model asli.');table(['Query','s₀','s₁','s₂','a₀','a₁','a₂','Σ bobot','Konteks'],rows);};
}else if(slug==='gradient-descent'){
 number('x','Input x',.1,5,.1,1);number('alpha','Learning rate α',.01,3,.01,.1);number('w','Bobot awal',-5,5,.1,0);
 update=()=>{output.replaceChildren();const x=value('x'),alpha=value('alpha'),target=1,rows=[];let w=value('w');for(let i=0;i<=15;i++){const pred=w*x,loss=.5*(pred-target)**2;rows.push([i,fmt(w),fmt(pred),fmt(loss)]);w-=alpha*(pred-target)*x;}p('Loss ½(wx−1)². Faktor galat per langkah = 1−αx² = '+fmt(1-alpha*x*x)+'. Konvergensi jika 0<αx²<2; osilasi teredam jika 1<αx²<2. αx²=2 memberi osilasi tanpa redaman (kecuali mulai pada optimum).');table(['Langkah','w','Prediksi','Loss'],rows);};
}else if(slug==='nonlinearity-activation'||slug==='forward-propagation'){
 number('x','Input x',-10,10,.1,1);number('w','Bobot w',-5,5,.1,1);number('b','Bias b',-5,5,.1,0);choice('activation','Aktivasi',[['relu','ReLU'],['sigmoid','Sigmoid'],['tanh','Tanh'],['linear','Linear']]);
 update=()=>{output.replaceChildren();const z=value('x')*value('w')+value('b'),kind=inputs.activation.value,y=kind==='relu'?Math.max(0,z):kind==='sigmoid'?1/(1+Math.exp(-z)):kind==='tanh'?Math.tanh(z):z,d=kind==='relu'?(z>0?1:0):kind==='sigmoid'?y*(1-y):kind==='tanh'?1-y*y:1;table(['z=wx+b','a(z)','da/dz','da/dw'],[[fmt(z),fmt(y),fmt(d),fmt(d*value('x'))]]);p('Neuron skalar; input, bobot dan keluaran masing-masing berdimensi 1. Sigmoid/tanh dapat jenuh. ReLU dengan z<0 tidak meneruskan gradien pada contoh ini; satu input negatif belum membuktikan neuron mati untuk seluruh data. Pada z=0, turunan ReLU ditetapkan 0 sebagai konvensi.');};
}else if(slug==='penalaran-ketidakpastian'){
 number('prior','Prior P(H)',0,1,.01,.2);number('like','P(E|H)',0,1,.01,.9);number('false','P(E|¬H)',0,1,.01,.3);number('conflict','Konflik Dempster K',0,1,.01,.2);
 update=()=>{output.replaceChildren();const prior=value('prior'),a=prior*value('like'),b=(1-prior)*value('false'),den=a+b,k=value('conflict');table(['P(H)P(E|H)','P(¬H)P(E|¬H)','P(E)','P(H|E)'],[[fmt(a),fmt(b),fmt(den),den?fmt(a/den):'Tidak terdefinisi: P(E)=0']]);p('Contoh Bayes biner, bukan diagnosis. Untuk kombinasi Dempster, faktor normalisasi 1/(1−K) = '+(k===1?'tidak terdefinisi (konflik total)':fmt(1/(1-k)))+'. Faktor besar ketika konflik tinggi tidak berarti bukti makin tepercaya; ini eksperimen terpisah dari prior Bayes.');};
}else if(slug==='market-basket'){
 number('n','Jumlah transaksi',1,10000,1,100);number('a','Transaksi berisi A',0,10000,1,20);number('b','Transaksi berisi B',0,10000,1,90);number('ab','Transaksi berisi A dan B',0,10000,1,18);
 update=()=>{output.replaceChildren();const n=Math.round(value('n')),a=Math.round(value('a')),b=Math.round(value('b')),ab=Math.round(value('ab'));if(a>n||b>n||ab>Math.min(a,b)||ab<Math.max(0,a+b-n)){p('Hitungan tidak konsisten: 0≤AB≤min(A,B)≤N dan AB≥A+B−N.');return;}table(['Support A∩B','Confidence A→B','Lift','Jumlah bukti'],[[fmt(ab/n),a?fmt(ab/a):'Tidak terdefinisi',a&&b?fmt(ab*n/(a*b)):'Tidak terdefinisi',ab]]);p('Preset awal memiliki confidence 0.9 tetapi lift 1: B memang muncul pada 90% transaksi. Aturan dengan sedikit bukti lebih rentan berubah pada sampel baru.');};
}else if(slug==='linear-regression'){
 choice('predictionMode','Prediksi pada data sintetis',[['constant','Satu nilai tetap'],['exact','Prediksi tepat']]);
 number('constant','Nilai prediksi tetap',-10,10,.5,6);
 update=()=>{
  output.replaceChildren();
  const rows=LR_DATA.simple.residuals,n=rows.length;
  const mae=rows.reduce((s,r)=>s+Math.abs(r.residual),0)/n;
  const rmse=Math.sqrt(rows.reduce((s,r)=>s+r.residual**2,0)/n);
  p('Data uji model asli menghasilkan MAE = '+fmt(mae)+' dan RMSE = '+fmt(rmse)+'. Keduanya memakai satuan target.');
  const actual=[1,2,3],exact=inputs.predictionMode.value==='exact';
  inputs.constant.disabled=exact;
  const predicted=actual.map(y=>exact?y:value('constant'));
  const mean=2,sse=actual.reduce((s,y,i)=>s+(y-predicted[i])**2,0),sst=actual.reduce((s,y)=>s+(y-mean)**2,0);
  p('Percobaan terpisah dengan tiga pengamatan sintetis dan rata-rata 2.');
  table(['Aktual','Prediksi','Residual','Kuadrat residual'],actual.map((y,i)=>[y,predicted[i],y-predicted[i],(y-predicted[i])**2]));
  p('R² = 1 − '+sse+' / '+sst+' = '+fmt(1-sse/sst)+'. '+(sse===0?'Semua prediksi tepat.':sse===sst?'Galat kuadrat sama dengan prediksi rata-rata.':'Galat kuadrat lebih besar daripada jika selalu memprediksi rata-rata.'));
 };
}else if(slug==='regularization'){
 number('dropProbability','Peluang dropout pada ilustrasi (0–0,95)',0,.95,.05,.25);
 update=()=>{
  output.replaceChildren();
  table(['Kondisi','Rata-rata akurasi uji','SD sampel (n−1)'],['baseline','dropout'].map(k=>{
   const values=REG_DATA.repeats.map(r=>r[k]),mean=values.reduce((a,b)=>a+b,0)/values.length;
   const sd=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/(values.length-1));
   return [k,fmt(mean),fmt(sd)];
  }));
  p('Tabel merangkum tiga seed pada pembagian data tetap. Simpangan baku antar-seed belum menggambarkan variasi pada pembagian data lain.');
  const drop=value('dropProbability'),keep=1-drop,scaled=6/keep;
  p('Ilustrasi terpisah untuk satu aktivasi bernilai 6. Mengubah peluang di sini tidak melatih ulang model pada tabel.');
  table(['Kondisi','Peluang','Keluaran saat latihan'],[['Dibuang',fmt(drop),0],['Dipertahankan',fmt(keep),fmt(scaled)]]);
  p('Nilai harapan = '+fmt(drop)+' × 0 + '+fmt(keep)+' × '+fmt(scaled)+' ≈ '+fmt(keep*scaled)+'. Saat evaluasi, aktivasi 6 diteruskan tanpa pengacakan.');
 };
}else if(slug==='random-forest'){
 number('forest-seed','Seed bootstrap dan kandidat fitur',0,999,1,42);choice('forest-query','Input untuk forest mini',[['0,0','[0,0]'],['0,1','[0,1]'],['1,0','[1,0]'],['1,1','[1,1]']]);
 number('prob1','P(kelas 1) pohon 1',0,1,.01,.51);number('prob2','P(kelas 1) pohon 2',0,1,.01,.51);number('prob3','P(kelas 1) pohon 3',0,1,.01,.01);
 update=()=>{output.replaceChildren();const values=[1,2,3].map(i=>value('prob'+i)),hard=values.filter(v=>v>.5).length,mean=values.reduce((a,b)=>a+b,0)/3;p('Demo sintetis: suara mayoritas label keras = kelas '+Number(hard>=2)+', rata-rata probabilitas = '+fmt(mean)+' → kelas '+Number(mean>.5)+'. Pada tie 0.5 dipilih kelas 0 sesuai urutan kelas [0,1]. Rata-rata probabilitas berbeda dari mayoritas suara.');p('Bootstrap mengambil baris dengan pengembalian untuk setiap pohon. Random Forest mengacak kandidat fitur pada setiap split; tujuh pohon ilustratif di panel utama memakai subset fitur tetap dan bukan pengganti model forest 100 pohon.');
 const data=[[0,0,0],[0,1,1],[1,0,1],[1,1,0],[0,1,1],[1,0,1]],logs=[],samples=[],q=inputs['forest-query'].value.split(',').map(Number);let seed=Math.round(value('forest-seed'));const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function grow(indices,depth,path,tree){const prob=indices.reduce((s,i)=>s+data[i][2],0)/indices.length;if(depth===2||prob===0||prob===1){logs.push([tree,path,'daun',indices.join(', '),fmt(prob)]);return {prob};}const f=Math.floor(rand()*2),left=indices.filter(i=>data[i][f]===0),right=indices.filter(i=>data[i][f]===1);logs.push([tree,path,'x'+f+' ≤ 0.5',indices.join(', '),fmt(prob)]);if(!left.length||!right.length)return{prob};return{prob,f,left:grow(left,depth+1,path+'L',tree),right:grow(right,depth+1,path+'R',tree)};}
 function predict(node){if(!node.left)return node.prob;return predict(q[node.f]===0?node.left:node.right);}
 const probabilities=[];for(let tree=1;tree<=3;tree++){const indices=Array.from({length:6},()=>Math.floor(rand()*6));samples.push([tree,indices.join(', ')]);probabilities.push(predict(grow(indices,0,'root',tree)));}
 p('Forest mini sintetis: 6 baris, dua fitur biner, 3 pohon, kedalaman maksimum 2, satu kandidat fitur acak per node. Ini implementasi pengajaran tersendiri. Indeks bootstrap boleh berulang.');table(['Pohon','Indeks bootstrap'],samples);table(['Pohon','Node','Fitur kandidat / aturan','Indeks contoh','P(kelas 1)'],logs);table(['Pohon','Probabilitas pada input terpilih'],probabilities.map((p,i)=>[i+1,fmt(p)]));p('Rata-rata probabilitas forest mini = '+fmt(probabilities.reduce((a,b)=>a+b,0)/3)+'. Dataset [x0,x1,y]: '+JSON.stringify(data)+'. Tidak ada klaim performa pada data uji dari demonstrasi ini.');
};
}else if(slug==='algoritma-genetika'){
 number('budget','Anggaran evaluasi fitness',10,10000,10,1000);number('population','Ukuran populasi',2,200,1,20);
 update=()=>{output.replaceChildren();const budget=Math.round(value('budget')),n=Math.round(value('population'));p('Jika seluruh n individu dievaluasi pada inisialisasi dan tiap generasi tanpa cache, anggaran '+budget+' memungkinkan '+Math.max(0,Math.floor(budget/n)-1)+' generasi lengkap setelah inisialisasi'+(budget<n?' (anggaran bahkan belum cukup untuk populasi awal)':'')+'. Konvensi biaya ini dinyatakan eksplisit; implementasi caching/elitisme dapat berbeda.');p('Best-so-far adalah maksimum semua fitness yang pernah diamati dan tidak menurun. Best-current hanya maksimum populasi saat ini dan dapat menurun tanpa elitisme. Bandingkan keberhasilan beberapa seed pada anggaran evaluasi yang sama.');};}else if(slug==='word-embeddings'){
 const words=['raja','ratu','guru','dosen','ayah','ibu'];choice('a','Kata pertama',words.map(w=>[w,w]));choice('b','Kata kedua',words.map(w=>[w,w]));inputs.b.value='ratu';
 update=()=>{output.replaceChildren();const pairs=[['Manual',EMBEDDING_DATA.words.map(w=>({word:w.word,vector:w.vector,xy:[w.x,w.y]}))],['Dilatih pada korpus mini',window.EmbeddingCompanion.words]];table(['Representasi','Jarak dimensi penuh','Jarak proyeksi 2D','Kosinus dimensi penuh'],pairs.map(([label,rows])=>{const a=rows.find(w=>w.word===inputs.a.value),b=rows.find(w=>w.word===inputs.b.value),distance=(x,y)=>Math.sqrt(x.reduce((s,v,i)=>s+(v-y[i])**2,0));const norm=Math.hypot(...a.vector)*Math.hypot(...b.vector);
  const dot=a.vector.reduce((s,x,i)=>s+x*b.vector[i],0);
  return[label,fmt(distance(a.vector,b.vector)),fmt(distance(a.xy,b.xy)),norm?fmt(dot/norm):'tidak terdefinisi'];}));p('Snapshot terlatih: cooccurrence jendela 2 → PPMI → SVD 8 dimensi, dari 30 kalimat sintetis berlisensi MIT. Bukan word2vec atau model bahasa Indonesia produksi. Dimensi manual pada panel utama adalah pilihan penulis, bukan sifat objektif kelompok manusia. Skala dua representasi berbeda; koordinat manual juga dinormalisasi untuk tampilan. Jarak proyeksi bukan pengganti jarak embedding asli.');const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Lihat seluruh korpus latihan';details.append(summary);window.EmbeddingCompanion.corpus.forEach(line=>{const row=document.createElement('p');row.textContent=line;details.appendChild(row);});output.appendChild(details);};
}else if(slug==='clustering'){
 choice('scaling','Skala fitur',[['true','Standardisasi'],['false','Satuan asli']]);choice('seed','Seed',[['42','42'],['43','43'],['44','44']]);choice('k','Jumlah cluster',[['2','2'],['3','3'],['4','4'],['5','5']]);number('route','Indeks rute',0,CLUSTER_DATA.flights.length-1,1,0);
 update=()=>{output.replaceChildren();const D=CLUSTER_DATA,row=D.experiments.find(r=>r.scaled===(inputs.scaling.value==='true')&&r.seed===+inputs.seed.value&&r.k===+inputs.k.value),i=Math.round(value('route')),f=D.flights[i],x=[f.durasi,f.jarak].map((v,j)=>row.scaled?(v-D.scaler.mean[j])/D.scaler.scale[j]:v),distances=row.centers.map((c,k)=>[k,Math.sqrt(c.reduce((s,v,j)=>s+(v-x[j])**2,0))]);p('K-means, n_init=10. Inertia='+fmt(row.inertia)+', silhouette='+fmt(row.silhouette)+'. Nilai inertia antar skala tidak langsung sebanding; silhouette juga memakai geometri skala yang dipilih.');p('Rute '+f.kode+': '+f.asal+' → '+f.tujuan+'. Label cluster '+row.labels[i]+'. Label angka dapat bertukar antar seed tanpa mengubah pembagian.');table(['Centroid','Jarak Euclidean dalam skala terpilih'],distances.map(([k,d])=>[k,fmt(d)]));};
}else if(slug==='jaringan-syaraf-tiruan'){
 number('sample','Vektor data SOM (indeks mulai 0)',0,KK4_DATA.lvq.data.length-1,1,0);
 update=()=>{output.replaceChildren();const D=KK4_DATA,b=D.backprop,i=Math.round(value('sample')),x=D.lvq.data[i],rows=[];table(['Huruf','Accuracy train','Accuracy test sintetis'],b.hurufList.map(h=>[h,fmt(b.akurasi[h]),fmt(b.akurasiTest[h])]));p('Train '+b.nTrain+' gambar; test '+b.nTest+' gambar sintetis baru dengan seed '+b.testSeed+'. Keluarga pola dan tingkat noise sama; ini belum evaluasi tulisan tangan manusia yang beragam.');D.som.wFinal.forEach((row,y)=>row.forEach((w,k)=>rows.push([y+','+k,Math.sqrt(w.reduce((s,v,j)=>s+(v-x[j])**2,0))])));rows.sort((a,b)=>a[1]-b[1]);table(['Node SOM','Jarak Euclidean dari bobot tersimpan (dibulatkan)'],rows.map(([k,d])=>[k,fmt(d)]));p('BMU adalah node dengan jarak minimum. SOM memperbarui juga tetangga BMU; LVQ terawasi menggunakan kecocokan label, sedangkan kompetisi tanpa label pada panel lain bukan LVQ.');};
}else if(slug==='autograd'){
 number('b','Variabel b',-5,5,.1,2);number('backward','Jumlah backward tanpa zero_grad',1,5,1,1);
 update=()=>{output.replaceChildren();const b=value('b'),n=Math.round(value('backward'));table(['Lintasan','Kontribusi gradien'],[['b×b',fmt(2*b)],['3×b','3'],['Total d(b²+3b)/db',fmt(2*b+3)],['Akumulasi '+n+' backward',fmt(n*(2*b+3))]]);p('Gradien cabang dijumlahkan dalam satu backward. Akumulasi lintas backward berbeda: jika graf digunakan ulang di PyTorch, retain_graph atau perhitungan forward baru diperlukan; zero_grad mengosongkan buffer, bukan mengubah turunan fungsi.');};
}else if(slug==='rnn'){
 number('weight','Bobot rekuren w',-2,2,.05,.7);number('input','Input konstan x',-2,2,.1,.1);number('steps','Panjang urutan',1,30,1,10);
 update=()=>{output.replaceChildren();let h=0,gradient=1;const rows=[],w=value('weight'),x=value('input');for(let i=1;i<=Math.round(value('steps'));i++){h=Math.tanh(x+w*h);const local=w*(1-h*h);gradient*=local;rows.push([i,fmt(h),fmt(local),gradient.toExponential(4)]);}table(['t','hₜ=tanh(x+w hₜ₋₁)','∂hₜ/∂hₜ₋₁','∂hₜ/∂h₀'],rows);p('RNN skalar tanpa output loss. Dalam RNN vektor, faktor lokal menjadi matriks Jacobian; bukan satu konstanta g yang universal.');};
}else if(slug==='lstm-attention'){
 number('forget','Forget logit',-8,8,.1,2);number('input','Input logit',-8,8,.1,-1);number('candidate','Kandidat sel',-1,1,.1,.5);number('previous','Sel sebelumnya',-3,3,.1,1);number('score','Selisih skor attention dua value',-8,8,.1,0);
 update=()=>{output.replaceChildren();const sigmoid=x=>1/(1+Math.exp(-x)),f=sigmoid(value('forget')),i=sigmoid(value('input')),c=f*value('previous')+i*value('candidate'),a=sigmoid(value('score')),context=a*2+(1-a)*8;table(['f','i','cₜ=f cₜ₋₁+i kandidat','a₁','a₂','Konteks value [2,8]'],[[fmt(f),fmt(i),fmt(c),fmt(a),fmt(1-a),fmt(context)]]);p('Gerbang input dan forget tidak harus berjumlah satu. Sebaliknya, bobot softmax attention berjumlah satu: konteks selalu di interval [2,8]. Kandidat di sini diedit langsung dalam rentang tanh.');};
}else if(slug==='generalizing-gd'){
 number('x1','Input pertama',-3,3,.1,1);number('x2','Input kedua',-3,3,.1,2);number('alpha','Learning rate',0,1,.01,.1);choice('freeze','Pembekuan',[['no','Tidak dibekukan'],['yes','Bekukan baris pertama']]);
 update=()=>{output.replaceChildren();const x=[value('x1'),value('x2')],w=[[.2,-.1],[.3,.4]],target=[1,0],prediction=[0,1].map(j=>x.reduce((s,v,i)=>s+v*w[i][j],0)),delta=prediction.map((v,j)=>v-target[j]);table(['Bobot W[i,j]','Sebelum','Gradien xᵢδⱼ','Sesudah'],w.flatMap((row,i)=>row.map((v,j)=>[i+','+j,fmt(v),fmt(x[i]*delta[j]),fmt(v-(i===0&&inputs.freeze.value==='yes'?0:value('alpha')*x[i]*delta[j]))])));p('Orientasi: input [1,2] × W [2,2] → prediksi [1,2]. Loss = ½Σ(prediksi−target)². Membekukan baris mengubah pembaruan, bukan gradien matematisnya.');};
}else if(slug==='streetlight-backprop'){
 choice('pattern','Pola lampu untuk inferensi',Array.from({length:8},(_,i)=>[i.toString(2).padStart(3,'0'),i.toString(2).padStart(3,'0')]));
 update=()=>{output.replaceChildren();const x=inputs.pattern.value.split('').map(Number),w=SL_DATA.wholeDataset.finalWeights,pred=x.reduce((s,v,i)=>s+v*w[i],0);p('Pola ['+x+'], bobot akhir ['+w.map(fmt)+'], prediksi dot product = '+fmt(pred)+'.');p('Pola yang belum ada pada data latihan bukan bukti generalisasi sampai label acuannya diketahui. Jangan otomatis menjadikan lampu tengah sebagai label untuk semua kombinasi; itu asumsi aturan tugas yang harus dinyatakan.');};
}else if(slug==='decision-tree'){
 number('left0','Anak kiri: kelas 0',0,20,1,4);number('left1','Anak kiri: kelas 1',0,20,1,1);number('right0','Anak kanan: kelas 0',0,20,1,1);number('right1','Anak kanan: kelas 1',0,20,1,4);
 update=()=>{output.replaceChildren();const a=value('left0'),b=value('left1'),c=value('right0'),d=value('right1'),entropy=(x,y)=>{const n=x+y;return n?-[x,y].filter(v=>v>0).reduce((s,v)=>s+v/n*Math.log2(v/n),0):0;},n=a+b+c+d;if(!n){p('Tambahkan minimal satu contoh.');return;}const parent=entropy(a+c,b+d),left=entropy(a,b),right=entropy(c,d),weighted=(a+b)/n*left+(c+d)/n*right;table(['H induk','H kiri','H kanan','H anak tertimbang','Gain'],[[fmt(parent),fmt(left),fmt(right),fmt(weighted),fmt(parent-weighted)]]);p('Bobot kiri '+fmt((a+b)/n)+' dan kanan '+fmt((c+d)/n)+'. Anak kosong menyumbang bobot nol. Gain pada train bukan jaminan peningkatan test.');table(['Max depth','Accuracy train','Accuracy test','Jumlah node'],DT_DATA.depth_comparison.map(function(r){return[r.depth===null?'Tanpa batas':r.depth,fmt(r.train_accuracy),fmt(r.test_accuracy),r.nodes];}));p('Pembagian tetap '+DT_DATA.n_train+' train / '+DT_DATA.n_test+' test. Perbandingan test ini demonstrasi; jangan memilih kedalaman lalu menganggap skor test sebagai estimasi final yang bebas bias.');};
}else if(slug==='pandas'){
 choice('operation','Operasi tabel mini',[['drop','dropna'],['fill','fillna(0)'],['mask','isnull']]);number('bin','Nilai untuk pd.cut (0,10], (10,20]',0,20,1,10);
 update=()=>{output.replaceChildren();const rows=[['A',5],['B',null],['C',15]],mode=inputs.operation.value;table(['Baris asli','Nilai'],rows.map(([id,v])=>[id,v===null?'NaN':v]));const result=mode==='drop'?rows.filter(r=>r[1]!==null):mode==='fill'?rows.map(([id,v])=>[id,v??0]):rows.map(([id,v])=>[id,v===null]);table(['Hasil terpisah','Nilai / mask'],result);p('Ukuran sebelum 3×2 → sesudah '+result.length+'×2. isnull tidak menghapus baris. Untuk pd.cut right=True, include_lowest=False: '+value('bin')+' masuk '+(value('bin')===0?'NaN (batas 0 tidak termasuk)':value('bin')<=10?'(0,10]':'(10,20]')+'.');};
}else if(slug==='naive-bayes'){
 number('count','Hitungan kata',0,10,1,2);number('prior','Prior kelas positif',.01,.99,.01,.5);choice('duplicate','Fitur berkorelasi',[['no','Satu bukti'],['yes','Duplikasikan bukti yang sama']]);
 update=()=>{output.replaceChildren();const count=Math.round(value('count')),prior=value('prior'),repeats=inputs.duplicate.value==='yes'?2:1,logOdds=Math.log(prior/(1-prior))+repeats*count*Math.log(.6/.2);p('Contoh likelihood multinomial untuk satu kata (θ₊=0.6, θ₋=0.2), posterior positif = '+fmt(1/(1+Math.exp(-logOdds)))+'. Bukti duplikat dihitung dua kali oleh asumsi independensi, sehingga dapat terlalu yakin.');p('Multinomial memakai hitungan; Bernoulli memakai ada/tidak termasuk kontribusi fitur yang absen; Gaussian memakai densitas kontinu. Demo ini tidak menyamakan ketiga likelihood.');};
}else if(slug==='pemodelan-pencarian'){
 number('direct','Biaya S→G',1,20,1,10);number('via','Biaya S→A',1,20,1,2);number('remaining','Biaya A→G',1,20,1,3);number('heuristic','Heuristik h(A)',0,20,1,3);
 update=()=>{output.replaceChildren();const direct=value('direct'),via=value('via')+value('remaining'),h=value('heuristic');table(['Jalur','Ruas','Biaya'],[['S→G',1,direct],['S→A→G',2,via]]);p('BFS memilih S→G (satu ruas); UCS memilih '+(direct<=via?'S→G':'S→A→G')+'. Frontier A* setelah S: G dengan f='+direct+', A dengan f='+(value('via')+h)+'.');p('Dengan h(G)=0, h(A) '+(h<=value('remaining')?'admissible dan konsisten pada ruas A→G':'melebihkan biaya sisa dan melanggar konsistensi A→G')+'. A* yang berhenti saat G dikeluarkan dapat salah jika heuristik melebihkan biaya.');};
}else if(slug==='teknik-pemecahan'){
 choice('colors','Jumlah warna',[['2','2 warna'],['3','3 warna']]);choice('edge','Graf',[['triangle','Segitiga (A-B, B-C, A-C)'],['path','Lintasan (A-B, B-C)']]);
 update=()=>{output.replaceChildren();const k=+inputs.colors.value,triangle=inputs.edge.value==='triangle',solutions=[];let tested=0,pruned=0;for(let a=0;a<k;a++)for(let b=0;b<k;b++){if(a===b){pruned++;continue;}for(let c=0;c<k;c++){tested++;if(b!==c&&(!triangle||a!==c))solutions.push([a,b,c]);}}p('Penugasan lengkap diperiksa '+tested+'; pasangan A=B dipangkas '+pruned+'. Solusi '+solutions.length+'. Propagasi mengurangi domain; pencarian tetap diperlukan saat pilihan belum tunggal.');table(['A','B','C'],solutions);p('Backward chaining contoh terpisah: tujuan Kakek(A,C) memerlukan OrangTua(A,B) dan OrangTua(B,C) dengan B yang sama. Bukti harus mencatat kedua fakta, bukan hanya satu relasi.');};
}else if(slug==='kecerdasan-kawanan-fuzzy'){
 number('beta','ACO β (panjang jalur 10 dan 20)',0,5,.1,2);number('pheromone','Rasio feromon pendek/panjang',.1,5,.1,1);number('rule','Kekuatan aturan fuzzy 1',0,1,.1,.5);number('consequent','Konsekuen tegas aturan 1',0,100,1,20);number('capacity','Kapasitas produksi',0,100,1,60);
 update=()=>{output.replaceChildren();const a=value('pheromone')*(1/10)**value('beta'),b=(1/20)**value('beta'),rule=value('rule'),z=(rule*value('consequent')+(.5*80))/(rule+.5);p('ACO α=1: P(jalur pendek)='+fmt(a/(a+b))+'. Ini peluang sebelum sampling, bukan proporsi teramati sepuluh semut.');p('Contoh agregasi konsekuen tegas berbobot (bukan seluruh inferensi Mamdani): z=(μ₁z₁+0.5×80)/(μ₁+0.5)='+fmt(z)+'. Kapasitas '+value('capacity')+': '+(z<=value('capacity')?'layak':'tidak layak')+'. Kapasitas diuji terpisah; jangan otomatis menganggap defuzzifikasi memenuhi batas produksi.');};
}else if(slug==='transformer'){
 number('tokens','Jumlah token sumber',1,20,1,4);number('targets','Jumlah token target',1,20,1,3);number('heads','Jumlah head',1,8,1,2);number('dim','Dimensi setiap head',1,16,1,4);choice('decode','Decoding',[['greedy','Greedy'],['sampling','Sampling dengan u terpilih']]);number('u','u seragam [0,1)',0,.999,.001,.7);
 update=()=>{output.replaceChildren();const n=value('tokens'),m=value('targets'),heads=value('heads'),d=value('dim'),u=value('u'),probs=[.5,.3,.2],chosen=inputs.decode.value==='greedy'?0:u<.5?0:u<.8?1:2;table(['Tensor cross-attention (satu head)','Bentuk'],[['Q dari decoder',m+'×'+d],['K,V dari encoder',n+'×'+d],['QKᵀ',m+'×'+n],['Konteks',m+'×'+d],['Concatenation '+heads+' head',m+'×'+(heads*d)]]);p('Probabilitas [0.5,0.3,0.2] → token '+chosen+'. Sampling memakai inverse CDF untuk u yang dipilih; bukan mengubah distribusi model. Training target digeser: input [BOS,A,B], label [A,B,EOS]. Causal mask mencegah bocornya token label masa depan.');};
}else if(slug==='text-classification'){
 choice('negation','Teks',[['enak','makanan ini enak'],['tidak','makanan ini tidak enak']]);choice('remove','Preprocessing',[['keep','Pertahankan negasi'],['drop','Buang tidak sebagai stopword']]);
 update=()=>{output.replaceChildren();const text='makanan ini '+(inputs.negation.value==='tidak'?'tidak ':'')+'enak',processed=inputs.remove.value==='drop'?text.replace('tidak ',''):text;p('Teks: '+text+'. Setelah preprocessing: '+processed+'.');p('Aturan mainan “tidak enak → negatif, enak → positif” menghasilkan '+(processed.includes('tidak')?'negatif':'positif')+'. Ini demonstrasi hilangnya makna, bukan prediksi IndoBERT. Checkpoint indolem/indobert-base-uncased dan indobenchmark/indobert-base-p1 berbeda; pilih tokenizer berdasarkan identitas checkpoint, bukan nama keluarga saja.');};
 }else if(slug==='ner'){
 choice('tag','Tag untuk “Putri” dalam “Ayu Putri ke Solo”',[
  ['I-PER','I-PER · lanjutan nama'],['O','O · di luar entitas'],['B-PER','B-PER · nama baru']
 ]);
 update=()=>{
  output.replaceChildren();
  const tag=inputs.tag.value;
  const predicted=tag==='I-PER'?['Ayu Putri','Solo']:tag==='O'?['Ayu','Solo']:['Ayu','Putri','Solo'];
  const matches=predicted.filter(x=>['Ayu Putri','Solo'].includes(x)).length;
  table(['Token','Acuan','Prediksi'],[['Ayu','B-PER','B-PER'],['Putri','I-PER',tag],['ke','O','O'],['Solo','B-LOC','B-LOC']]);
  p('Entitas prediksi sesuai urutan teks · '+predicted.join(' / ')+'. Batas dan jenis entitas harus tepat.');
  table(['Akurasi token','Precision','Recall','F1 entitas'],[[tag==='I-PER'?1:0.75,fmt(matches/predicted.length),fmt(matches/2),fmt(2*matches/(2+predicted.length))]]);
  p('Ada dua entitas acuan. F1 = 2 × jumlah entitas tepat / (jumlah prediksi + 2). Bandingkan dua kesalahan satu tag. Mengapa F1 berbeda?');
 };
}else if(slug==='summarization'||slug==='question-answering'){
 const summary=slug==='summarization';
 const reference=summary?'perpustakaan membuka dua cabang baru':'kota Bandung';
 choice('candidate',summary?'Pilih ringkasan untuk dibandingkan':'Pilih jawaban untuk pertanyaan “Di mana perpustakaan dibuka?”',
  (summary?[reference,'perpustakaan membuka tiga cabang baru','dua cabang baru dibuka perpustakaan','perpustakaan membuka dua cabang']:
   [reference,'Bandung','kota Bogor','Jakarta']).map(x=>[x,x]));
 update=()=>{
  output.replaceChildren();
  const candidate=inputs.candidate.value;
  const a=reference.split(' '),b=candidate.split(' ');
  let count=0;
  if(summary){
   const row=Array(b.length+1).fill(0);
   for(const word of a){
    let diagonal=0;
    for(let j=1;j<=b.length;j++){
     const prev=row[j];
     row[j]=word===b[j-1]?diagonal+1:Math.max(prev,row[j-1]);
     diagonal=prev;
    }
   }
   count=row[b.length];
  }else{
   const rest=a.slice();
   for(const word of b){
    const i=rest.indexOf(word);
    if(i>=0){rest.splice(i,1);count++;}
   }
   p('Teks sumber · Perpustakaan dibuka di kota Bandung.');
  }
  p('Acuan · '+reference+'. Token dipisahkan berdasarkan spasi.');
  table([summary?'Panjang LCS':'Token cocok','Precision','Recall',summary?'ROUGE-L F1':'F1 token'],[[count,fmt(count/b.length),fmt(count/a.length),fmt(2*count/(a.length+b.length))]]);
  p(summary?'LCS menghitung subsekuens bersama terpanjang dengan urutan tetap. Bandingkan perubahan angka dengan perubahan susunan kata. Skor tinggi belum menjamin fakta tepat.':'Exact match = '+Number(candidate===reference)+'. Bandingkan jawaban singkat dan jawaban dengan kota yang keliru. Kecocokan token saja belum menentukan kebenaran jawaban.');
 };
}else if(slug==='object-detection'){
 number('threshold','IoU minimum untuk matching',0,1,.05,.5);choice('class','Kelas prediksi kedua',[['car','Mobil'],['truck','Truk']]);
 update=()=>{output.replaceChildren();const threshold=value('threshold'),predictions=[{score:.9,iou:.8,cls:'car'},{score:.8,iou:.9,cls:inputs.class.value}],rows=[];let matched=false;for(const [i,d]of predictions.entries()){const tp=!matched&&d.cls==='car'&&d.iou>=threshold;if(tp)matched=true;rows.push([i+1,d.score,d.cls,d.iou,tp?'TP':'FP']);}table(['Urutan skor','Skor','Kelas','IoU dengan satu GT mobil','Hasil'],rows);p('Contoh satu ground truth mobil. Matching dilakukan menurut skor menurun, kelas sama, IoU ≥ ambang, dan tiap ground truth hanya boleh dipakai sekali. Dua prediksi yang overlap dengan objek yang sama tidak menghasilkan dua TP. Objectness, probabilitas kelas, NMS, dan matching evaluasi adalah tahap berbeda.');};

}
update();
})();
