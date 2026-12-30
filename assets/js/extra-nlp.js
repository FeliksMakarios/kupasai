/* Small corpus and decision models. All displayed values are derived locally. */
(function(root){
  'use strict';
  const fmt=x=>x.toLocaleString('id-ID',{maximumFractionDigits:4});
  const row=(metrics,detail,rows)=>({metrics,detail,rows});
  const words=s=>s.split(' ');
  const pct=x=>fmt(100*x)+'%';
  function policy(a,b){
    return a>b?'Pilih aksi pertama.':a===b?'Keduanya setara.':'Pilih aksi kedua.';
  }
  root.ExtraNLP={
    'keragaman-leksikal':x=>{
      const text=words('ibu beli nasi ibu beli teh dan nasi').slice(0,x),types=[...new Set(text)];
      return row({'Jenis':types.length,'TTR (%)':100*types.length/x},'TTR = '+types.length+' / '+x+'.',[['Token',text],['Bentuk unik',types]]);
    },
    'jendela-ngram':x=>{
      const text=words('tidak baik tetapi tidak terlalu buruk');
      const grams=text.slice(x-1).map((_,i)=>text.slice(i,i+x).join(' '));
      return row({'Kemunculan':grams.length,'Unik':new Set(grams).size},'Posisi awal terakhir adalah '+grams.length+'.',[['Jendela',grams]]);
    },
    wordpiece:x=>{
      const vocab=['ber','##ma','##in',...['##main','berma','bermai','bermain'].slice(0,x)];
      const tokens=[];let left='bermain';
      while(left){
        let match='';
        for(let j=left.length;j>0;j--){
          const part=(tokens.length?'##':'')+left.slice(0,j);
          if(vocab.includes(part)){match=part;left=left.slice(j);break;}
        }
        if(!match)break;
        tokens.push(match);
      }
      return row({'Token keluaran':left?1:tokens.length,'Kegagalan':Number(!!left)},left?'Setelah '+tokens.join(' ')+' tersisa '+left+' tanpa lanjutan yang cocok.':'Semua huruf tercakup.',[['Kosakata',vocab],['Hasil',left?['[UNK]']:tokens]]);
    },
    'interpolasi-ngram':x=>{
      const a=.6*x/10,b=.1*(10-x)/10;
      return row({'Campuran':a+b,'Bagian bigram':a},'P(hujan) = '+fmt(a)+' + '+fmt(b)+'.',[['Bigram',[fmt(a)]],['Unigram',[fmt(b)]]]);
    },
    'emisi-hmm':x=>{
      const a=.3*x/10,b=.1*(10-x)/10;
      return row({'Skor nomina':a,'Skor modal':b,'Posterior N':a/(a+b)},'P(bisa) = '+fmt(a+b)+'. Bagi skor nomina dengan angka ini.',[['Label',['Nomina '+pct(a/(a+b)),'Modal '+pct(b/(a+b))]]]);
    },
    viterbi:x=>{
      const nn=.3*(10-x)/10*.1,vn=.1*.8*.1,nv=.3*x/10*.6,vv=.1*.2*.6;
      const n=Math.max(nn,vn),v=Math.max(nv,vv);
      return row({'Terbaik ke N':n,'Terbaik ke V':v},'Jalur terpilih · '+(n>=v?(nn>=vn?'N → N':'V → N'):(nv>=vv?'N → V':'V → V'))+'.',[['Akhir N',['NN '+fmt(nn),'VN '+fmt(vn)]],['Akhir V',['NV '+fmt(nv),'VV '+fmt(vv)]]]);
    },
    'penalti-bleu':x=>{
      const p=Math.min(1,Math.exp(1-8/x));
      return row({'Faktor':p,'Skor':.75*p},'Faktor = min(1, exp('+fmt(1-8/x)+')).',[['Panjang',['Acuan 8','Kandidat '+x]]]);
    },
    'rouge-l':x=>{
      const candidate=words('banjir besar menutup jalan desa utama').slice(0,x);
      const ref=words('banjir menutup jalan utama');
      let dp=ref.map(()=>[]);dp.unshift([]);
      for(const word of candidate){
        const prev=dp;dp=[[]];
        ref.forEach((r,i)=>dp.push(word===r?[...prev[i],word]:prev[i+1].length>dp[i].length?prev[i+1]:dp[i]));
      }
      const seq=dp.at(-1);
      return row({'LCS':seq.length,'F1':2*seq.length/(ref.length+x)},'F1 = '+2*seq.length+' / '+(ref.length+x)+'.',[['Kandidat',candidate],['LCS',seq]]);
    },
    wer:x=>row({'Edit':2+x,'WER (%)':100*(2+x)/5},'Panjang hipotesis = '+(4+x)+' kata.',[['Operasi',['1 ganti','1 hapus',x+' sisip']]]),
    'recall-k':x=>{
      const items=Array.from({length:x},(_,i)=>[1,3,7].includes(i+1));
      const hits=items.filter(Boolean).length;
      return row({'Recall':hits/3,'Presisi':hits/x},'Ditemukan '+hits+' dari tiga bukti.',[['Peringkat',items.map((v,i)=>(i+1)+(v?' ✓':' –'))]]);
    },
    'average-precision':x=>row({'AP':(.5+2/x)/2,'RR':.5},'AP = (0,5 + '+fmt(2/x)+') / 2.',[['Bukti',['2 · 1/2',x+' · 2/'+x]]]),
    expectimax:x=>{
      const score=x-2*(10-x)/10;
      return row({'Jalan pintas':score,'Biasa':4},score>4?'Pilih jalan pintas.':'Pilih rute biasa.',[['Peluang',['Sukses '+x*10+'%','Gagal '+(10-x)*10+'%']]]);
    },
    'faktorisasi-bayes':x=>{
      const wet=.9*x/10;
      return row({'Hujan dan basah':wet,'Ketiganya':wet*.6},'Kalikan peluang hujan dan basah dengan 0,6.',[['Faktor',[fmt(x/10),'× 0,9','× 0,6']]]);
    },
    marginalisasi:x=>{
      const a=.9*x/10,b=.2*(10-x)/10;
      return row({'Basah':a+b,'Hujan dan basah':a},'P(basah) = '+fmt(a)+' + '+fmt(b)+'.',[['Cabang',['Hujan '+fmt(a),'Cerah '+fmt(b)]]]);
    },
    'rantai-markov':x=>{
      const p=[1];
      for(let i=0;i<x;i++)p.push(.7*p[i]+.2*(1-p[i]));
      return row({'Hujan':p[x],'Cerah':1-p[x]},'Hari '+x+' · peluang hujan '+pct(p[x])+'.',[['Sejak hari nol',p.map(pct)]]);
    },
    'filter-hmm':x=>{
      const q=.7*x/10+.2*(10-x)/10,a=.8*q,b=.2*(1-q);
      return row({'Prediksi':q,'Koreksi':a/(a+b)},'P(positif) = '+fmt(a+b)+'.',[['Skor positif',['Hujan '+fmt(a),'Cerah '+fmt(b)]]]);
    },
    diskonto:x=>{
      const value=-1+8*(x/10)**2;
      return row({'Paket':value,'Berhenti':3},value>3?'Ambil paket.':'Berhenti.',[['Imbalan kini',['−1','0',fmt(value+1)]]]);
    },
    'iterasi-nilai':x=>{
      const values=[0];
      for(let i=0;i<x;i++)values.push(Math.max(2,1+.75*values[i]));
      return row({'Nilai':values[x],'Jarak ke optimum':4-values[x]},'V sesudah '+x+' putaran = '+fmt(values[x])+'.',[['Riwayat',values.map(fmt)]]);
    },
    'perbaikan-kebijakan':x=>{
      const value=1/(1-x/10);
      return row({'Bekerja':value,'Berhenti':3},policy(value,3),[['Urutan aksi',['Bekerja '+fmt(value),'Berhenti 3']]]);
    },
    'model-transisi':x=>row({'Sukses':x/10,'Imbalan harapan':5*x/10-3*(10-x)/10},'Bobot sukses '+pct(x/10)+' dan gagal '+pct((10-x)/10)+'.',[['Hitungan',[x+' sukses',(10-x)+' gagal']]]),
    'q-learning':x=>{
      const target=1+.8*Math.max(3,5),delta=target-2;
      return row({'Q baru':2+x*delta/10,'Target':target},'Koreksi = '+fmt(x/10)+' × '+delta+'.',[['Langkah',['Q lama 2','Target '+target,'Galat '+delta]]]);
    },
    'epsilon-greedy':x=>{
      const p=x/40,q=(10-x)/10;
      return row({'Arah unggul':p+q,'Satu arah lain':p},'Peluang gabungan ketiga alternatif = '+pct(3*p)+'.',[['Arah',[pct(p+q),pct(p),pct(p),pct(p)]]]);
    }
  };
})(typeof window==='undefined'?module.exports:window);
