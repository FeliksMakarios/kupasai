/* Replayable traces. No network requests or model weights are required. */
(function(global){
  'use strict';
  const fmt=x=>x.toLocaleString('id-ID',{maximumFractionDigits:3});
  const total=a=>a.reduce((s,v)=>s+v,0);
  const norm=a=>a.map(v=>v/total(a));
  const range=n=>Array.from({length:n},(_,i)=>i);
  const tokenize=s=>s.normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu)||[];
  function rng(seed){
    let state=seed;
    return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  }
  function attention(tokens,causal){
    // Two hand-designed features for each query and key, not semantic embeddings.
    const vectors=tokens.map((t,i)=>[1+(Array.from(t).length%3),1+i%3]);
    return vectors.map(([a,b],i)=>{
      const scores=vectors.map(([c,d],j)=>causal&&j>i?-Infinity:(a*c+b*d)/Math.SQRT2);
      const weights=norm(scores.map(s=>Math.exp(s-Math.max(...scores))));
      return {scores,weights,vectors};
    });
  }
  const lexicon={
    saya:['membaca','menulis','melihat','membeli','mencari'],
    kami:['mencari','melihat','membeli','membaca','menulis'],
    membaca:['buku','berita','pesan','komik','puisi'],
    menulis:['puisi','cerita','pesan','berita','buku'],
    melihat:['bintang','awan','burung','laut','pohon'],
    membeli:['buku','kopi','roti','teh','buah'],
    mencari:['kunci','jalan','teman','buku','alamat'],
    di:['rumah','sekolah','taman','perpustakaan','pasar']
  };
  function decode(text,mode,x,seed){
    const random=rng(seed),prefix=tokenize(text).slice(-10);
    const frames=[{line:prefix.slice(),note:'Awalan siap. Setiap langkah menambahkan satu token.'}];
    for(let i=0;i<6;i++){
      const last=prefix.at(-1).toLowerCase(),known=Object.hasOwn(lexicon,last),words=known?lexicon[last]:['di','baru','itu','ini','.'];
      const base=mode==='temperatur'?[4,2,1]:[40,30,15,10,5];
      const size=mode==='top-k'?x:mode==='top-p'?1+[40,70,85,95,100].findIndex(v=>v>=x*5):3;
      const probs=norm(base.slice(0,size).map(v=>mode==='temperatur'?v**(10/x):v));
      let r=random(),choice=0;
      while(choice<size-1&&r>=probs[choice])r-=probs[choice++];
      prefix.push(words[choice]);
      frames.push({line:prefix.slice(),words:words.slice(0,base.length),probs,choice,
        note:(known?'Konteks “'+last+'”. ':'Konteks di luar kamus. Gunakan daftar cadangan. ')+
          'Terpilih “'+words[choice]+'” dengan peluang '+fmt(100*probs[choice])+'%.'});
      if(words[choice]==='.')break;
    }
    return frames;
  }
  function beam(x){
    const first=[['saya membaca',x/10],['saya menulis',1-x/10]];
    const second=first.flatMap(([s,p],i)=>[['buku',i?.9:.5],['puisi',i?.1:.5]].map(([t,q])=>[s+' '+t,p*q]));
    return [ [['saya',1]], first, second, second.slice().sort((a,b)=>b[1]-a[1]).slice(0,2) ];
  }
  function particles(x,seed){
    const random=rng(seed),loss=v=>(v-8)**2;
    let swarm=[x,1,4,10,12].map((pos,i)=>({pos,v:i%2?-1:1,best:pos}));
    const frames=[];
    for(let t=0;t<=12;t++){
      const best=swarm.map(p=>p.best).reduce((a,b)=>loss(a)<=loss(b)?a:b);
      frames.push({swarm,best});
      swarm=swarm.map(p=>{
        const v=.5*p.v+1.4*random()*(p.best-p.pos)+1.4*random()*(best-p.pos);
        const pos=Math.max(0,Math.min(12,p.pos+v));
        return {pos,v,best:loss(pos)<loss(p.best)?pos:p.best};
      });
    }
    return frames;
  }
  function ants(x,seed){
    const random=rng(seed),frames=[];
    let a=x,b=2;
    for(let t=0;t<10;t++){
      const p=(a/4)/(a/4+b/2);
      const routes=range(8).map(()=>random()<p?'A':'B');
      const n=routes.filter(v=>v==='A').length;
      frames.push({a,b,p,routes,n});
      a=.8*a+n/4;b=.8*b+(8-n)/2;
    }
    return frames;
  }
  const fitness=s=>[...s].filter(c=>c==='1').length;
  function evolution(seed){
    const random=rng(seed),frames=[];
    let pop=['10011010','00110011','11010101','01001110','10101010','01010101'];
    for(let t=0;t<10;t++){
      pop.sort((a,b)=>fitness(b)-fitness(a));
      frames.push({pop,note:'Generasi '+t+'. Dua individu terbaik menjadi induk dan tetap dipertahankan.'});
      if(t===9||fitness(pop[0])===8)break;
      const cuts=range(4).map(()=>1+Math.floor(random()*7));
      const children=cuts.map((cut,i)=>pop[i%2].slice(0,cut)+pop[1-i%2].slice(cut));
      frames.push({pop:pop.slice(0,2).concat(children),cuts,note:'Empat anak hasil pindah silang. Titik potong berturut-turut '+cuts.join(', ')+'.'});
      const mutated=children.map(s=>[...s].map(c=>random()<.1?String(1-Number(c)):c).join(''));
      pop=pop.slice(0,2).concat(mutated);
      frames.push({pop:pop.slice(),previous:children,note:'Mutasi independen dengan peluang 10% per bit anak. Tanda * menunjukkan bit yang berubah.'});
    }
    return frames;
  }
  const models={attention,decode,beam,particles,ants,evolution};
  if(typeof document==='undefined'){module.exports=models;return;}
  function el(tag,text,cls){
    const e=document.createElement(tag);
    if(text!==undefined)e.textContent=text;
    if(cls)e.className=cls;
    return e;
  }
  function mount(panel,controls,discreteSteps,pause){
    const kind=panel.dataset.motion,lab=document.querySelector('[data-lab]'),mode=lab?.dataset.lab;
    const att=kind==='attention'||kind==='causal',sampling=kind==='decode'&&mode!=='beam-search';
    const variable=document.getElementById('lab-variable'),value=()=>Number(variable?.value);
    const title=el('h2'),intro=el('p'),options=el('div',undefined,'motion-options');
    const stage=el('div',undefined,'motion-stage'),note=el('p',undefined,'motion-note'),count=el('span');
    note.setAttribute('aria-live','polite');
    const text=el('input'),mask=el('input'),redraw=el('button','Ulangi dengan undian baru');
    let seed=41,frames=[],runner;
    function field(label,input){
      const wrapper=el('label',label);
      wrapper.append(input);options.append(wrapper);
    }
    if(att||sampling){
      text.type='text';text.maxLength=120;text.autocomplete='off';
      text.value=att?'Rina membaca buku baru':'saya membaca';
      field(att?'Kalimat sendiri (maksimal 8 token)':'Awalan sendiri (10 token terakhir)',text);
      text.addEventListener('input',()=>refresh());
    }
    if(att){
      mask.type='checkbox';mask.checked=kind==='causal';
      field('Gunakan masker kausal ',mask);
      mask.addEventListener('change',()=>refresh());
    }
    if(sampling||['pso','aco','algoritma-genetika'].includes(kind)){
      redraw.type='button';redraw.onclick=()=>{seed++;refresh();};options.append(redraw);
    }
    panel.append(title,intro,options,controls,stage,note);
    panel.hidden=false;
    panel.id='simulasi-bertahap';
    const start=document.querySelector('main .learning-objectives');
    if(start){
      const link=el('a','Simulasi bertahap ↓');
      link.href='#'+panel.id;start.append(' · ',link);
    }
    function heading(name,description){
      title.textContent=name;intro.textContent=description;
    }
    function line(label,items,active=-1){
      const row=el('div',undefined,'motion-line');row.append(el('strong',label));
      items.forEach((v,j)=>row.append(el('span',v,j===active?'is-current':'')));
      stage.append(row);
    }
    function bar(label,fraction,caption,selected=false){
      const row=el('div',undefined,'motion-bar'),track=el('div'),fill=el('i');
      fill.style.width=(100*fraction)+'%';track.append(fill);
      if(selected)row.classList.add('is-current');
      row.append(el('span',label),track,el('strong',caption));stage.append(row);
    }
    function matrix(i){
      const tokens=frames.map(f=>f.token),f=frames[i];
      const grid=el('div',undefined,'motion-grid');
      grid.style.setProperty('--columns',tokens.length);
      grid.append(el('span','Q ↓ K →'));
      tokens.forEach((t,j)=>grid.append(el('strong',(j+1)+' · '+t)));
      frames.forEach((row,r)=>{
        const btn=el('button',(r+1)+' · '+row.token);
        btn.type='button';btn.setAttribute('aria-pressed',String(i===r));
        btn.onclick=()=>{pause();runner.jump(r);stage.querySelectorAll('button')[r].focus({preventScroll:true});};
        grid.append(btn);
        row.weights.forEach((v,j)=>{
          const cell=el('span',row.scores[j]===-Infinity?'×':fmt(v),r===i?'is-row':'');
          cell.style.setProperty('--intensity',Math.round(25*v)+'%');
          grid.append(cell);
        });
      });
      const wrap=el('div',undefined,'motion-scroll');wrap.tabIndex=0;wrap.setAttribute('role','region');
      wrap.setAttribute('aria-label','Bobot perhatian menurut kueri dan kunci');wrap.append(grid);stage.append(wrap);
      line('Kueri', [f.token,'Q = ('+f.vectors[i].join(', ')+')']);
      line('Skor sebelum softmax',f.scores.map(s=>Number.isFinite(s)?fmt(s):'−∞'));
      return 'Baris '+(i+1)+' · '+tokens[i]+'. Jumlah bobot sebelum pembulatan = 1. Tanda × menutup akses ke token berikutnya.';
    }
    function draw(i){
      const oldPositions=Array.from(stage.querySelectorAll('.motion-track i'),dot=>dot.style.left);
      const oldScroll=stage.querySelector('.motion-scroll')?.scrollLeft||0;
      stage.replaceChildren();
      count.textContent='Langkah '+(i+1)+' dari '+frames.length;
      if(!frames.length){count.textContent='Belum ada token';note.textContent='Masukkan setidaknya satu kata atau angka.';return;}
      const f=frames[i];
      let message=f.note;
      if(att){
        message=matrix(i);
        stage.querySelector('.motion-scroll').scrollLeft=oldScroll;
      }
      else if(sampling){
        line('Teks',f.line,f.line.length-1);
        f.words?.forEach((w,j)=>bar(w,f.probs[j]||0,j<f.probs.length?fmt(f.probs[j]*100)+'%':'Disisihkan',j===f.choice));
      }else if(kind==='decode'){
        f.forEach(([s,p])=>bar(s,p,fmt(p*100)+'%'));
        message=['Mulai dari satu awalan.','Simpan kedua cabang A dan B.','Kalikan peluang awalan dan kelanjutannya.','Pertahankan dua urutan dengan skor terbesar.'][i];
      }else if(kind==='pso'){
        f.swarm.forEach(({pos},j)=>{
          const row=el('div',undefined,'motion-bar'),track=el('div',undefined,'motion-track'),dot=el('i');
          dot.style.left=(100*pos/12)+'%';track.append(dot);
          if(oldPositions[j]&&dot.animate&&!global.matchMedia('(prefers-reduced-motion: reduce)').matches){
            dot.animate([{left:oldPositions[j]},{left:dot.style.left}],{duration:550,easing:'ease-out'});
          }
          row.append(el('span','Partikel '+(j+1)),track,el('strong',fmt(pos)));stage.append(row);
        });
        message='Iterasi '+i+' · Posisi terbaik sejauh ini '+fmt(f.best)+'. Galat kuadrat '+fmt((f.best-8)**2)+'. Garis tegak menandai target 8.';
      }else if(kind==='aco'){
        line('Semut',f.routes);
        bar('Jalur A',f.p,fmt(f.p*100)+'%');bar('Jalur B',1-f.p,fmt(100*(1-f.p))+'%');
        message='Feromon awal putaran ini · A '+fmt(f.a)+', B '+fmt(f.b)+'. '+f.n+' semut memilih A, '+(8-f.n)+' memilih B.';
      }else if(kind==='algoritma-genetika'){
        f.pop.forEach((s,j)=>line((j<2?'Induk ':'Anak ')+(j<2?j+1:j-1)+' · '+fitness(s),[...s].map((b,k)=>b+(j>=2&&f.previous&&f.previous[j-2][k]!==b?'*':'')),j>=2&&f.cuts?f.cuts[j-2]-1:-1));
      }else if(kind==='rag'){
        const {query,scored,ranked,answer}=lab.retrievalTrace;
        line('Kueri',query.length?query:['∅']);
        if(i>0)(i<3?scored:ranked).forEach(d=>{
          const score=i===1?d.score:d.rerank;
          bar(d.id,score/Math.max(1,...scored.map(v=>v.rerank)),String(score),i===4&&answer?.id===d.id);
          stage.append(el('p',d.text));
        });
        message=['Pisahkan pertanyaan menjadi kata unik.','Hitung jumlah kata unik yang juga ada di dokumen.','Periksa bonus maksud pertanyaan sesuai pengaturan di atas.','Urutkan skor menurun dan ambil '+ranked.length+' teratas. Jika seri, dahulukan kode alfabetis.',answer?'Kutipan terpilih ['+answer.id+'] '+answer.text:'Tidak ada bukti yang lolos aturan jawaban.'][i];
      }else{
        line('Dikunjungi',frames.slice(1,i+1).map(v=>v.node),i-1);
        line('Menunggu',f.pending.length?f.pending:['∅'],0);
        message=i===0?'Struktur aktif dimulai dari akar.':'Keluarkan '+f.node+'. '+(f.path?'Jalur saat ini '+f.path+'. ':'')+(i===frames.length-1?'Tujuan tercapai.':'Berikutnya '+frames[i+1].node+'.');
      }
      note.textContent=message;
    }
    function refresh(index=0){
      if(controls.querySelector('.viz-play')?.textContent==='Jeda')pause();
      const x=value();
      if(att){
        heading('Jelajahi matriks perhatian','Pilih baris kueri untuk melihat skornya. Vektor Q dan K ilustratif memakai 1 + sisa panjang token dibagi 3 serta 1 + sisa indeks berbasis nol dibagi 3. Skor = Q · K / √2. Bobot berasal dari softmax per baris, tanpa model terlatih.');
        const tokens=tokenize(text.value).slice(0,8);
        frames=attention(tokens,mask.checked).map((f,j)=>({...f,token:tokens[j]}));
      }else if(sampling){
        const parameter=mode==='top-k'?'k = '+x:mode==='top-p'?'p = '+fmt(x/20):'T = '+fmt(x/10);
        heading('Bangun kalimat token demi token',parameter+' mengikuti penggeser di atas. Simulasi memakai kamus kecil dengan bobot buatan yang sama seperti eksperimen. Hanya kata terakhir yang menentukan daftar kandidat. Proses berhenti pada titik atau setelah enam token baru. Ini ilustrasi decoding, tanpa menjalankan LLM.');
        frames=tokenize(text.value).length?decode(text.value,mode,x,seed):[];
      }else if(kind==='decode'){
        heading('Ikuti dua cabang pencarian','A adalah membaca, B adalah menulis. Peluang awal A = '+fmt(x/10)+'. Peluang buku setelah A dan B masing-masing 0,5 dan 0,9. Sisa peluang diberikan kepada puisi.');
        frames=beam(x);
      }else if(kind==='pso'){
        heading('Gerak lima partikel','Simulasi lanjutan ini meminimalkan (x − 8)² pada rentang 0–12. Partikel pertama mulai di '+x+'. Kecepatan awal bergantian +1 dan −1. Inersia 0,5 dan kedua koefisien tarikan 1,4 dikalikan undian terpisah pada setiap langkah.');
        frames=particles(x,seed);
      }else if(kind==='aco'){
        heading('Jejak delapan semut','Semut memilih jalur A sepanjang 4 atau B sepanjang 2. Feromon mula-mula '+x+' dan 2. Tiap putaran, 20% feromon menguap lalu setiap semut menambahkan satu dibagi panjang jalur pilihannya.');
        frames=ants(x,seed);
      }else if(kind==='algoritma-genetika'){
        heading('Evolusi populasi biner','Skor adalah jumlah bit satu. Pilih dua induk terbaik, silangkan di satu titik setelah bit yang disorot, lalu mutasikan anak. Simulasi berhenti saat skor mencapai delapan atau setelah sembilan putaran.');
        frames=evolution(seed);
      }else if(kind==='rag'){
        heading('Dari kueri ke kutipan','Ubah pertanyaan, jumlah dokumen atau opsi pemeringkatan di atas. Telusuri kecocokan kata, penyesuaian skor, pemilihan dokumen dan bukti akhir.');
        frames=range(5);
      }else{
        const trace=global.KKSeries[kind](x).trace;
        heading('Telusuri pencarian', (kind==='dfs'?'Tumpukan, bagian atas di kiri. ':kind==='bfs'?'Antrean, bagian depan di kiri. ':'Angka dalam kurung menunjukkan prioritas. Nilai terkecil keluar lebih dahulu. ')+
          'Gunakan penggeser di atas untuk mengubah '+(trace.order?'tujuan menjadi ':'biaya A ke G menjadi ')+x+'.');
        frames=[{pending:[trace.order?1:'S']},...trace.frames];
      }
      if(!runner){
        runner=discreteSteps(controls,()=>frames.length,draw,0,false,1500);
        controls.append(count);
      }
      controls.querySelector('.viz-play').disabled=frames.length<2;
      runner.jump(index);
    }
    document.getElementById('reset-controls')?.addEventListener('click',()=>{
      seed=41;text.value=att?'Rina membaca buku baru':'saya membaca';mask.checked=kind==='causal';refresh();
    });
    if(kind==='rag')lab.addEventListener('retrieval',()=>refresh());
    else if(!att&&variable){
      variable.addEventListener('input',()=>refresh());
      document.getElementById('lab-reset').addEventListener('click',()=>refresh());
    }
    global.KupasState?.register('motion',{
      getState:()=>({text:text.value,masked:mask.checked,seed,index:runner.position()}),
      setState:s=>{text.value=s.text;mask.checked=s.masked;seed=s.seed;refresh(s.index);}
    });
    refresh();
  }
  global.NaturalisMotion={mount};
})(typeof window==='undefined'?globalThis:window);
