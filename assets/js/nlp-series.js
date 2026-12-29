/* Each experiment returns computed metrics and the intermediate tokens used to obtain them. */
(function(global){
  'use strict';
  const result=(metrics,detail,rows=[])=>({metrics,detail,rows});
  const fmt=x=>x.toLocaleString('id-ID',{maximumFractionDigits:4});
  const sum=a=>a.reduce((s,n)=>s+n,0);
  const words='buku berita pesan komik puisi'.split(' ');
  function candidates(k){
    const weights=[40,30,15,10,5],mass=sum(weights.slice(0,k));
    return result({'Kandidat':k,'Massa (%)':mass,'Peluang buku (%)':4000/mass},
      'Peluang buku setelah normalisasi = 40 / '+mass+'.',
      [['Sebelum',weights.map((w,i)=>words[i]+' '+w+'%')],
       ['Sesudah',weights.slice(0,k).map((w,i)=>words[i]+' '+fmt(100*w/mass)+'%')]]);
  }
  global.NLPSeries={
    normalisasi:x=>{
      let text='Aku gak bisa ke Solo nih';
      for(const change of [s=>s.replace('gak','tidak'),s=>s.replace(' nih',''),s=>s.toLowerCase(),s=>s.replace('tidak ','')].slice(0,x))text=change(text);
      const tokens=text.split(' ');
      return result({'Token':tokens.length,'Negasi':+tokens.some(t=>['gak','tidak'].includes(t))},
        x===4?'Negasi hilang. Pesan kini menyatakan kemampuan.':x===3?'Kapital pada Solo hilang.':'Negasi dan kapital pada Solo masih ada.',[['Hasil',tokens]]);
    },
    'jarak-edit':x=>{
      const a='baku',b='buku'.slice(0,x),d=[[0,1,2,3,4]];
      for(let j=1;j<=x;j++){
        const row=[j],prev=d[j-1];
        for(let i=1;i<=4;i++)row.push(Math.min(row[i-1]+1,prev[i]+1,prev[i-1]+Number(a[i-1]!==b[j-1])));
        d.push(row);
      }
      return result({'Jarak minimum':d[x][4]},'Baris mewakili awalan sasaran. Kolom terakhir membandingkannya dengan baku.',
        [['Kolom',['∅',...a]],...d.map((r,j)=>[b.slice(0,j)||'∅',r])]);
    },
    bpe:x=>{
      const parts=[...'membaca'],rows=[['Awal',parts.slice()]];
      for(const [a,b] of [['m','e'],['me','m'],['b','a'],['ba','c']].slice(0,x)){
        const i=parts.findIndex((v,j)=>v===a&&parts[j+1]===b);
        parts.splice(i,2,a+b);rows.push([a+' + '+b,parts.slice()]);
      }
      return result({'Unit':parts.length,'Terpanjang':Math.max(...parts.map(t=>t.length))},'Segmentasi saat ini · '+parts.join(' · '),rows);
    },
    'bag-of-words':x=>{
      const t='saya suka buku saya suka puisi'.split(' ').slice(0,x);
      const counts=['saya','suka','buku','puisi'].map(w=>t.filter(s=>s===w).length);
      return result({'saya':counts[0],'suka':counts[1],'buku':counts[2]},'Vektor lengkap dalam urutan saya, suka, buku, puisi · ('+counts.join(', ')+').',[['Dibaca',t]]);
    },
    'tf-idf':x=>{
      const idf=Math.log2(8/x);
      return result({IDF:idf,'TF-IDF':3*idf},'Bobot = 3 × log₂(8 / '+x+').',[['Koleksi',Array.from({length:8},(_,i)=>'D'+(i+1)+(i<x?' batik':' —'))]]);
    },
    bigram:x=>result({Makan:x/10,Tidur:(10-x)/10},'Hitungan kedua pasangan berjumlah sepuluh.',[['saya →',Array.from({length:10},(_,i)=>i<x?'makan':'tidur')]]),
    laplace:x=>result({'Kata lama':7/(6+x),'Satu kata baru':1/(6+x)},'Total baru = '+(6+x)+'. Ada '+(x-1)+' kata baru.',[['Hitungan',[7,...Array(x-1).fill(1)]]]),
    perpleksitas:x=>{
      const loss=(1-Math.log2(x/10))/2;
      return result({'Bit per token':loss,Perpleksitas:2**loss},'Rata-rata dua kerugian = '+fmt(loss)+' bit.',[['Bit',[1,fmt(-Math.log2(x/10))]]]);
    },
    'kosinus-teks':x=>result({'Hasil kali titik':2+x,Kosinus:(2+x)/(Math.SQRT2*Math.hypot(2,x))},'Panjang dokumen = √(4 + '+x+'²).',[['Kueri',[1,1]],['Dokumen',[2,x]]]),
    'sentimen-indonesia':x=>{
      const good=x>=2?-1:1,cheap=x>=4?-1:1;
      return result({'Tanpa batas klausa':good+cheap,'Dengan batas':good+1},'Dengan batas klausa, murah tetap +1.',[['Tanpa batas',['bagus '+good,'murah '+cheap]],['Berbatas',['bagus '+good,'murah +1']]]);
    },
    'kelas-kata':x=>result({'Benar':Math.max(x,10-x),'Salah':Math.min(x,10-x)},'Prediksi untuk semua contoh · '+(x>=5?'nomina':'modal')+'.',[['Acuan',Array.from({length:10},(_,i)=>i<x?'N':'Modal')]]),
    dependensi:x=>{
      const t=['AKAR','Rina','membaca','buku','baru'],head=[0,2,0,2,3],path=[];
      for(let i=x;i;i=head[i])path.push(t[i]);
      return result({'Jarak posisi':head[x]?Math.abs(x-head[x]):0,Kedalaman:path.length-1},'Relasi '+['','nsubj','root','obj','amod'][x]+' dengan kepala '+t[head[x]]+'.',[['Ke akar',path]]);
    },
    masking:x=>result({'Kerugian (bit)':-Math.log2(x/10)},'Pilihan model · '+(x>=5?'buku':'jalan')+'.',[['Rina membaca',['buku '+x*10+'%','jalan '+(10-x)*10+'%']],['Acuan',['Rina','membaca','buku','baru']]]),
    'masker-kausal':x=>{
      const tokens='hari ini kami belajar bahasa Indonesia'.split(' ');
      return result({Terbuka:x,Tertutup:6-x},'Kueri “'+tokens[x-1]+'” dapat melihat '+tokens.slice(0,x).join(' ')+'.',tokens.map((t,i)=>[(x===i+1?'→ ':'')+t,tokens.map((_,j)=>j<=i?j+1:'×')]));
    },
    temperatur:x=>{
      const w=[4,2,1].map(v=>v**(10/x)),p=w.map(v=>100*v/sum(w));
      return result({'Buku (%)':p[0],'Berita (%)':p[1],'Pesan (%)':p[2]},'T = '+fmt(x/10)+'. Normalisasi dengan jumlah bobot '+fmt(sum(w))+'.',[['Bobot',w.map((v,i)=>words[i]+' '+fmt(v))]]);
    },
    'top-k':candidates,
    'top-p':x=>candidates(1+[40,70,85,95,100].findIndex(v=>v>=5*x)),
    'beam-search':x=>{
      const a=x*5,b=(10-x)*9;
      return result({'Lebar satu (%)':x>=5?a:b,'Lebar dua (%)':Math.max(a,b)},'Lebar dua memilih '+(a>=b?'A':'B')+'.',[['Jalur A',[x*10+'%','× 50%','→ '+a+'%']],['Jalur B',[(10-x)*10+'%','× 90%','→ '+b+'%']]]);
    },
    'bleu-unigram':x=>result({'Kehadiran (%)':100,'Dibatasi (%)':300/(2+x)},'Tiga kecocokan dari '+(x+2)+' token.',[['Kandidat',['saya','baca',...Array(x).fill('buku')]],['Dikreditkan',['saya','baca','buku']]]),
    'potongan-rag':x=>{
      const t='kami berangkat pagi menuju Danau Toba lalu kembali ke Medan malam itu'.split(' '),rows=[];
      for(let i=0;i<t.length;i+=5-x){
        rows.push(['Mulai '+(i+1),t.slice(i,i+5)]);
        if(i+5>=t.length)break;
      }
      const hits=rows.filter(([,s])=>s.join(' ').includes('Danau Toba')).length;
      return result({'Potongan':rows.length,'Token diproses':sum(rows.map(r=>r[1].length))},'Potongan dengan frasa utuh “Danau Toba” berjumlah '+hits+'.',rows);
    },
    mrr:x=>result({'RR ketiga':x?1/x:0,MRR:(1.5+(x?1/x:0))/3},'Bagi jumlah ketiga skor dengan tiga.',[['Skor',[1,'0,5',x?'1/'+x:'0']]]),
    'evaluasi-indonlu':x=>result({'Akurasi (%)':81+x,'Recall makro (%)':(90+10*x)/2},'Keluhan terlewat · '+(10-x)+'.',[['Benar',['Pujian 81/90','Keluhan '+x+'/10']]])
  };
})(typeof window==='undefined'?module.exports:window);
