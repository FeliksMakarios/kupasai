/* Small deterministic experiments. All costs, decisions and traces use the same inputs. */
(function (global) {
  'use strict';
  function result(metrics, detail, trace) { return {metrics, detail, trace}; }
  const fmt = n => n.toLocaleString('id-ID',{maximumFractionDigits:4});
  // Visit a complete binary tree in left-first order, stopping on removal.
  function walk(goal, depthFirst) {
    const frontier = [1], order = [], frames = [];
    let peak = 1;
    while (frontier.length) {
      const n = depthFirst ? frontier.pop() : frontier.shift();
      order.push(n);
      frames.push({node:n, pending:depthFirst?frontier.slice().reverse():frontier.slice()});
      if (n === goal) break;
      if (n < 8) frontier.push(...(depthFirst ? [2*n+1,2*n] : [2*n,2*n+1]));
      frames[frames.length-1].pending=depthFirst?frontier.slice().reverse():frontier.slice();
      peak = Math.max(peak, frontier.length);
    }
    return result({'Dikunjungi':order.length,'Puncak frontier':peak},
      'Urutan kunjungan sampai tujuan '+goal+' · '+order.join(' → '),{order,goal,frames});
  }
  // Directed acyclic graph. Equal priorities keep insertion order.
  function search(x, mode) {
    const edges = {S:[['A',1],['B',3]], A:[['G',x]], B:[['G',2]], G:[]};
    const h = {A:1,B:2,G:0};
    const open = [{id:'S',cost:0,score:0,path:'S'}], seen = [],frames=[];
    while (open.length) {
      open.sort((a,b)=>a.score-b.score);
      const current=open.shift();
      seen.push(current.id);
      const frame={node:current.id, pending:open.map(v=>v.id+' ('+v.score+')'),path:current.path};
      frames.push(frame);
      if(current.id==='G') return result({'Biaya solusi':current.cost,'Dikeluarkan':seen.length},
        'Urutan simpul saat keluar · '+seen.join(' → ')+'. Rute '+current.path+' dengan biaya '+current.cost+
        '. Dua alternatif berbiaya '+(1+x)+' dan 5.',{edges,path:current.path,frames});
      for(const [id,w] of edges[current.id]) {
        const cost=current.cost+w;
        const score=mode==='ucs'?cost:mode==='greedy'?h[id]:cost+h[id];
        open.push({id,cost,score,path:current.path+' → '+id});
      }
      frame.pending=open.slice().sort((a,b)=>a.score-b.score).map(v=>v.id+' ('+v.score+')');
    }
  }
  function minimax(x, prune) {
    const left=Math.min(4,7), cut=prune && x<=left;
    const value=cut?left:Math.max(left,Math.min(x,8));
    return result({'Nilai akar':value,'Daun dibaca':cut?3:4},'MIN kiri = 4. '+
      (cut?'MIN kanan paling tinggi '+x+'. Daun 8 dilewati.':'MIN kanan = '+Math.min(x,8)+'.')+
      ' MAX memilih '+(x>4?'kanan':'kiri')+' (kiri jika seri).');
  }
  const models={
    bfs:x=>walk(x,false),
    dfs:x=>walk(x,true),
    ucs:x=>search(x,'ucs'),
    'greedy-search':x=>search(x,'greedy'),
    'a-star':x=>search(x,'astar'),
    'hill-climbing':x=>{
      const heights=[1,4,6,3,5,8,9,7], path=[x];
      let pos=x;
      while(true){
        const next=[pos,pos-1,pos+1].filter(i=>i>=0&&i<heights.length).sort((a,b)=>heights[b]-heights[a])[0];
        if(next===pos)break;
        path.push(next);pos=next;
      }
      return result({'Skor akhir':heights[pos],'Langkah':path.length-1},
        'Indeks yang dilalui · '+path.join(' → ')+'. '+(pos===6?'Puncak global tercapai.':'Terhenti di puncak lokal pada indeks 2.'));
    },
    'simulated-annealing':t=>{
      const p=Math.exp(-4/t);
      return result({'Peluang terima (%)':100*p},'exp(−4/'+t+') = '+fmt(p)+'. Dengan undian 0,4, langkah '+(p>0.4?'diterima.':'ditolak.'));
    },
    minimax:x=>minimax(x,false),
    'alpha-beta':x=>minimax(x,true),
    'pewarnaan-graf':k=>{
      const solutions=[];
      for(let a=1;a<=k;a++)for(let b=1;b<=k;b++)for(let c=1;c<=k;c++)
        if(a!==b&&b!==c&&a!==c)solutions.push([a,b,c]);
      return result({'Penugasan':k**3,'Solusi':solutions.length},
        solutions.length?'Contoh urutan warna A, B, C · '+solutions[0].join(', ')+'. Semua simpul bertetangga.':'Segitiga memerlukan sedikitnya tiga warna.');
    },
    'konsistensi-busur':n=>{
      const X=[1,2,3,4,5],Y=X.slice(0,n);
      const keep=X.filter(x=>Y.some(y=>x<y));
      return result({'X tersisa':keep.length,'X terhapus':X.length-keep.length},'Sesudah revisi X terhadap Y · X = {'+keep.join(', ')+'}. '+(keep.length?'Nilai terbesar di Y adalah '+n+'.':'Domain kosong menandakan kegagalan.'));
    },
    'pembaruan-bayes':p=>{
      const a=9*p,b=100-p;
      return result({'Posterior (%)':100*a/(a+b),'Positif benar':a,'Positif palsu':b},
        'Di antara '+(a+b)+' hasil positif, '+a+' berasal dari pesan spam. Peluang spam = '+a+' / '+(a+b)+'.');
    },
    'seleksi-roulette':x=>result({'Peluang A (%)':100*x/(x+6),'Peluang B (%)':400/(x+6)},
      'Jumlah bobot = '+(x+6)+'. Peluang C = 2 / '+(x+6)+' = '+fmt(2/(x+6))+'.'),
    'pindah-silang':k=>{
      const a='11110000',b='00001111';
      const child=(left,right)=>left.slice(0,k)+right.slice(k);
      const count=bits=>[...bits].filter(bit=>bit==='1').length;
      return result({'Satu di anak A':count(child(a,b)),'Satu di anak B':count(child(b,a))},
        'Anak A = '+child(a,b)+'. Anak B = '+child(b,a)+'. Potongan setelah posisi '+k+'.');
    },
    'mutasi-bit':x=>{
      const p=x/100;
      return result({'Rerata bit berubah':8*p,'Tanpa perubahan (%)':100*(1-p)**8},
        'Peluang tidak satu pun bit berubah = (1 − '+fmt(p)+')⁸. Peluang minimal satu berubah = '+fmt(1-(1-p)**8)+'.');
    },
    pso:x=>{
      const v=0.5*2+0.5*(4-x)+0.25*(8-x);
      return result({'Kecepatan baru':v,'Posisi baru':x+v},'v baru = 1 + '+fmt(.5*(4-x))+' + '+fmt(.25*(8-x))+'. Posisi baru = '+x+' + ('+fmt(v)+').');
    },
    aco:x=>{
      const a=x/4,b=2/2;
      return result({'Peluang A (%)':100*a/(a+b),'Peluang B (%)':100*b/(a+b)},
        'Daya tarik A = '+fmt(a)+' dan B = 1. Bagi masing-masing dengan '+fmt(a+b)+' untuk memperoleh peluang.');
    },
    abc:x=>{
      const v=6+(x/10)*(6-2), loss=(v-3)**2;
      return result({'Kandidat':v,'Galat terpilih':Math.min(9,loss)},
        'Galat kandidat = '+fmt(loss)+'. '+(loss<9?'Terima posisi '+fmt(v)+'.':'Pertahankan posisi 6 karena tidak ada perbaikan.'));
    },
    'himpunan-kabur':x=>{
      const warm=Math.max(0,1-Math.abs(x-25)/10);
      return result({'Hangat':warm,'Komplemen':1-warm},'μ = maks(0, 1 − |'+x+' − 25| / 10) = '+fmt(warm)+'.');
    },
    mamdani:x=>{
      const strength=Math.min(x/10,.6);
      return result({'Kekuatan aturan':strength,'Output terpotong':Math.min(strength,.8)},
        'Minimum dari '+fmt(x/10)+' dan 0,6 adalah '+fmt(strength)+'. Potong derajat keluaran 0,8 pada tinggi tersebut.');
    },
    defuzzifikasi:x=>{
      const mass=2+4+x,moment=20*2+50*4+80*x;
      return result({'Titik pusat':moment/mass},'Jumlah momen = '+moment+'/10. Jumlah bobot = '+mass+'/10. Rasio = '+fmt(moment/mass)+'.');
    }
  };
  global.KKSeries=models;
})(typeof window==='undefined'?module.exports:window);
