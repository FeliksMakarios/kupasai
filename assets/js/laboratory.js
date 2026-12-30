/* Small, deterministic teaching algorithms. No model/API inference is implied. */
(function () {
  'use strict';
  const tokens = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  function confusion(labels, probabilities, threshold) {
    const m = [[0, 0], [0, 0]];
    labels.forEach((y, i) => m[y][Number(probabilities[i] >= threshold)]++);
    return m;
  }
  function rougeL(reference, candidate) {
    const a=tokens(reference),b=tokens(candidate),row=Array(b.length+1).fill(0);
    for(const x of a){let prev=0;for(let j=1;j<=b.length;j++){const old=row[j];row[j]=x===b[j-1]?prev+1:Math.max(row[j],row[j-1]);prev=old;}}
    const lcs=row[b.length],p=b.length?lcs/b.length:0,r=a.length?lcs/a.length:0;
    return {lcs,precision:p,recall:r,f1:p+r?2*p*r/(p+r):0};
  }
  function optimize(method, alpha, k, count=40) {
    let w=[2,2],v=[0,0],m=[0,0];const rows=[[0,...w,(w[0]**2+k*w[1]**2)/2]];
    for(let t=1;t<=count;t++){
      const g=[w[0],k*w[1]];
      for(let j=0;j<2;j++){
        if(method==='adam'){m[j]=.9*m[j]+.1*g[j];v[j]=.999*v[j]+.001*g[j]**2;w[j]-=alpha*(m[j]/(1-.9**t))/(Math.sqrt(v[j]/(1-.999**t))+1e-8);}
        else if(method==='momentum'){v[j]=.9*v[j]+g[j];w[j]-=alpha*v[j];}
        else w[j]-=alpha*g[j];
      }
      const loss=(w[0]**2+k*w[1]**2)/2;rows.push([t,...w,loss]);
      if(!Number.isFinite(loss)||loss>1e20)break;
    }return rows;
  }
  const vocab=new Set(['makan','##an','makan','##kan','me','##makan','enak','tidak','ini','saya','suka','baik','bagus','nggak','di','##beli','beli','##nya','buku']);
  function wordpiece(text){return tokens(text).map(word=>{let start=0,pieces=[];while(start<word.length){let end=word.length,found=null;while(end>start){const p=(start?'##':'')+word.slice(start,end);if(vocab.has(p)){found=p;break;}end--;}if(!found)return [word,['[UNK]']];pieces.push(found);start=end;}return [word,pieces];});}
  const merges=[['m','a'],['ma','k'],['mak','a'],['maka','n'],['a','n'],['t','i'],['ti','d'],['tid','a'],['tida','k'],['e','n'],['en','a'],['ena','k']];
  function bpe(text){return tokens(text).map(word=>{let parts=Array.from(word);for(const[a,b]of merges){const next=[];for(let i=0;i<parts.length;i++){if(parts[i]===a&&parts[i+1]===b){next.push(a+b);i++;}else next.push(parts[i]);}parts=next;}return[word,parts];});}
  function unigram(text){const vocabulary={'▁':8,'makan':9,'an':3,'makanan':1,'tidak':7,'enak':7,'ini':5,'saya':4,'bagus':4,'buku':3,'nya':2},total=Object.values(vocabulary).reduce((a,b)=>a+b,0),input='▁'+text.trim().toLowerCase().replace(/\s+/g,'▁'),best=Array(input.length+1).fill(-Infinity),paths=Array(input.length+1);best[0]=0;paths[0]=[];for(let i=0;i<input.length;i++){if(!paths[i])continue;const candidates=Object.keys(vocabulary).filter(w=>input.startsWith(w,i));candidates.push(input[i]);for(const piece of new Set(candidates)){const score=best[i]+(vocabulary[piece]?Math.log(vocabulary[piece]/total):-12),j=i+piece.length;if(score>best[j]){best[j]=score;paths[j]=paths[i].concat(piece);}}}return paths[input.length]||[];}
  function batchRegression(method,alpha,batch){let w=0,m=0,v=0,velocity=0,seed=42;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};const x=[-2,-1,1,2],target=[-3.5,-2.5,2.5,3.5],rows=[];for(let t=1;t<=20;t++){let g=0;for(let j=0;j<batch;j++){const i=batch===4?j:Math.floor(random()*4);g+=(w*x[i]-target[i])*x[i]/batch;}if(method==='adam'){m=.9*m+.1*g;v=.999*v+.001*g*g;w-=alpha*(m/(1-.9**t))/(Math.sqrt(v/(1-.999**t))+1e-8);}else if(method==='momentum'){velocity=.9*velocity+g;w-=alpha*velocity;}else w-=alpha*g;const loss=x.reduce((s,value,i)=>s+.5*(w*value-target[i])**2,0)/x.length;rows.push([t,w,g,loss,t*batch]);}return rows;}
  // Exposed pure functions allow independent numerical tests, not DOM snapshots.
  window.KupasMath={confusion,rougeL,optimize,wordpiece,bpe,unigram,batchRegression};
  const root=document.querySelector('[data-lab]');if(!root)return;
  const result=document.getElementById('lab-result'),kind=root.dataset.lab;
  function paragraph(text){const p=document.createElement('p');p.textContent=text;result.appendChild(p);}
  function table(headers,rows){const wrap=document.createElement('div');wrap.className='lab-table';const t=document.createElement('table');const head=t.createTHead().insertRow();headers.forEach(x=>{const th=document.createElement('th');th.scope='col';th.textContent=x;if(!/\s/.test(String(x)))th.className='nowrap';head.appendChild(th);});const body=t.createTBody();rows.forEach(row=>{const tr=body.insertRow();row.forEach(x=>{const cell=tr.insertCell();cell.textContent=x;if(!/\s/.test(String(x)))cell.className='nowrap';});});wrap.appendChild(t);result.appendChild(wrap);}
  const el=id=>document.getElementById('lab-'+id);
  const fmt=x=>Number.isFinite(x)?(Math.abs(x)>1e5?x.toExponential(3):x.toFixed(4)):'divergen';
  // Diagrams exist only on the topic page (#lab-figure); the companion lab keeps the tables.
  const figure=document.getElementById('lab-figure'),NS='http://www.w3.org/2000/svg';
  function svgEl(name,attrs,text){const e=document.createElementNS(NS,name);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!==undefined)e.textContent=text;return e;}
  // One persistent <svg> per page, so wrappers added by learning.js stay attached between renders.
  function canvas(width,height,label){
    let svg=figure.querySelector('svg');
    if(!svg){svg=svgEl('svg',{role:'img'});figure.prepend(svg);}
    svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('aria-label',label);svg.replaceChildren();
    return svg;
  }
  function caption(text){let c=figure.querySelector('figcaption');if(!c){c=document.createElement('figcaption');figure.appendChild(c);}c.textContent=text;}
  function chipRow(label,items){
    const row=document.createElement('div');row.className='chip-row';
    const name=document.createElement('span');name.className='chip-label';name.textContent=label;row.appendChild(name);
    items.forEach(([text,kind])=>{const chip=document.createElement('span');chip.className='chip'+(kind?' '+kind:'');chip.textContent=text;row.appendChild(chip);});
    return row;
  }
  // Indices of one longest common subsequence, for highlighting what ROUGE-L counts.
  function lcsMarks(a,b){
    const dp=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=a[i-1]===b[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);
    const inA=new Set(),inB=new Set();let i=a.length,j=b.length;
    while(i&&j){if(a[i-1]===b[j-1]){inA.add(--i);inB.add(--j);}else if(dp[i-1][j]>=dp[i][j-1])i--;else j--;}
    return [inA,inB];
  }
  const superscript=n=>String(n).replace(/[-0-9]/g,c=>'⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
  // SVG diagrams are drawn at the figure's own pixel width, so 13px labels never shrink on phones.
  const figureWidth=()=>Math.round(Math.min(540,Math.max(280,figure.clientWidth||440)));
  let redraw=null;
  function drawThreshold(y,p,threshold,m){
    const [[tn,fp],[fn,tp]]=m,W=figureWidth(),left=66,right=W-14,x=v=>left+v*(right-left),r=W<400?5:6;
    const svg=canvas(W,186,'Sebaran 10 probabilitas prediksi dengan ambang '+threshold+': '+tp+' positif benar, '+fp+' positif palsu, '+fn+' negatif palsu, '+tn+' negatif benar.');
    svg.appendChild(svgEl('rect',{class:'fig-zone',x:x(threshold),y:30,width:right-x(threshold),height:106}));
    svg.appendChild(svgEl('line',{class:'fig-axis',x1:left,x2:right,y1:136,y2:136}));
    [0,.25,.5,.75,1].forEach(v=>{svg.appendChild(svgEl('line',{class:'fig-axis',x1:x(v),x2:x(v),y1:136,y2:142}));svg.appendChild(svgEl('text',{x:x(v),y:157,'text-anchor':v===1?'end':'middle'},String(v)));});
    svg.appendChild(svgEl('text',{x:(left+right)/2,y:180,'text-anchor':'middle'},'Probabilitas prediksi'));
    svg.appendChild(svgEl('text',{x:2,y:64},'Negatif'));svg.appendChild(svgEl('text',{x:2,y:110},'Positif'));
    y.forEach((actual,i)=>{
      const cx=x(p[i]),cy=actual?106:60,wrong=Number(p[i]>=threshold)!==actual;
      svg.appendChild(actual?svgEl('rect',{class:'fig-pos',x:cx-r+.5,y:cy-r+.5,width:2*r-1,height:2*r-1}):svgEl('circle',{class:'fig-neg',cx,cy,r}));
      if(wrong)svg.appendChild(svgEl('circle',{class:'fig-wrong',cx,cy,r:r+4}));
    });
    svg.appendChild(svgEl('line',{class:'fig-threshold',x1:x(threshold),x2:x(threshold),y1:24,y2:136}));
    svg.appendChild(svgEl('text',{class:'fig-strong',x:Math.min(Math.max(x(threshold),left+42),right-42),y:16,'text-anchor':'middle'},'Ambang '+threshold.toFixed(2)));
    caption('Baris menunjukkan kelas aktual: lingkaran untuk negatif, persegi untuk positif. Daerah berlatar di kanan ambang diprediksi positif; cincin menandai prediksi yang salah.');
  }
  function drawLoss(rows,method){
    const points=rows.filter(r=>Number.isFinite(r[3])).map(r=>[r[0],Math.log10(Math.max(r[3],1e-12))]);
    let low=Math.floor(Math.min(...points.map(q=>q[1]))),high=Math.ceil(Math.max(...points.map(q=>q[1])));if(high===low)high=low+1;
    const W=figureWidth(),left=68,right=W-12,top=14,bottom=190,x=t=>left+t/40*(right-left),yy=v=>bottom-(v-low)/(high-low)*(bottom-top),step=Math.ceil((high-low)/5);
    const names={gd:'gradient descent',momentum:'momentum',adam:'Adam'};
    const svg=canvas(W,236,'Kurva loss '+names[method]+' selama '+(rows.length-1)+' langkah: dari '+fmt(rows[0][3])+' menjadi '+fmt(rows.at(-1)[3])+'.');
    for(let v=low;v<=high;v+=step){svg.appendChild(svgEl('line',{class:'fig-grid',x1:left,x2:right,y1:yy(v),y2:yy(v)}));svg.appendChild(svgEl('text',{x:left-6,y:yy(v)+4.5,'text-anchor':'end'},'10'+superscript(v)));}
    [0,10,20,30,40].forEach(t=>svg.appendChild(svgEl('text',{x:x(t),y:bottom+18,'text-anchor':t===40?'end':'middle'},String(t))));
    svg.appendChild(svgEl('line',{class:'fig-axis',x1:left,x2:right,y1:bottom,y2:bottom}));svg.appendChild(svgEl('line',{class:'fig-axis',x1:left,x2:left,y1:top,y2:bottom}));
    svg.appendChild(svgEl('polyline',{class:'fig-line',points:points.map(q=>x(q[0]).toFixed(1)+','+yy(q[1]).toFixed(1)).join(' ')}));
    const last=points.at(-1);svg.appendChild(svgEl('circle',{class:'fig-neg',cx:x(last[0]),cy:yy(last[1]),r:4.5}));
    svg.appendChild(svgEl('text',{x:(left+right)/2,y:230,'text-anchor':'middle'},'Langkah'));
    svg.appendChild(svgEl('text',{x:18,y:(top+bottom)/2,'text-anchor':'middle',transform:'rotate(-90 18 '+(top+bottom)/2+')'},'Loss (skala log)'));
    caption('Loss fungsi kuadratik pada tiap langkah, dengan sumbu tegak berskala logaritmik. Kenaikan sesaat dapat terjadi saat berosilasi. Periksa tren beberapa langkah. Nilai di bawah 10⁻¹² digambar pada batas 10⁻¹².');
  }
  // HTML bars: they reflow on phones without shrinking the labels.
  function drawRetrieval(docs,scored,ranked,answer){
    const top=Math.max(3,...scored.map(d=>d.rerank));
    figure.replaceChildren(...docs.map(d=>{
      const s=scored.find(c=>c.id===d.id),taken=ranked.some(r=>r.id===d.id),row=document.createElement('div');row.className='bar-row'+(taken?' taken':'');
      const add=(className,text)=>{const e=document.createElement('span');e.className=className;if(text!==undefined)e.textContent=text;row.appendChild(e);return e;};
      add('bar-name','Chunk '+d.id);
      const track=add('bar-track');
      if(s){const bar=document.createElement('span');bar.className='bar';bar.style.width=s.score/top*100+'%';track.appendChild(bar);
        if(s.rerank>s.score){const bonus=document.createElement('span');bonus.className='bar bonus';bonus.style.width=(s.rerank-s.score)/top*100+'%';track.appendChild(bonus);}}
      add('bar-value',s?'skor '+s.rerank:'');
      add('bar-state',s?(taken?'diambil':'tidak diambil')+(answer&&answer.id===d.id?' · jawaban':''):'tidak disertakan');
      return row;
    }));
    caption('Batang utama: jumlah kata pertanyaan yang muncul di chunk. Sambungan di ujung batang: tambahan skor dari rerank. Hanya chunk berstatus diambil yang diteruskan ke penyusun jawaban.');
  }
  // Use the trace computed by the model, including tie-breaking and early stops.
  function searchDiagram(add, trace){
    const node=(x,y,label,active,goal)=>{
      add('circle',{cx:x,cy:y,r:16,fill:active?'var(--bg-secondary)':'var(--bg-primary)',
        stroke:active?'var(--viz-data)':'var(--text-muted)','stroke-width':active?3:1});
      if(goal)add('circle',{cx:x,cy:y,r:20,fill:'none',stroke:'var(--text-primary)'});
      add('text',{x,y:y+4,'text-anchor':'middle',class:'fig-strong'},label);
    };
    const line=(a,b,active)=>add('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],
      stroke:active?'var(--viz-data)':'var(--border)','stroke-width':active?3:1});
    if(trace.order){
      const positions=[null];
      for(let i=1;i<=15;i++){
        const level=Math.floor(Math.log2(i)), count=2**level;
        positions.push([350*(i-count+.5)/count,24+level*50]);
        if(i>1)line(positions[i>>1],positions[i],trace.order.includes(i));
      }
      for(let i=1;i<=15;i++)node(...positions[i],i,trace.order.includes(i),i===trace.goal);
    }else{
      const coords={S:[30,98],A:[175,26],B:[175,170],G:[320,98]};
      for(const [start,links] of Object.entries(trace.edges)){
        for(const [end,cost] of links){
          const a=coords[start],b=coords[end];
          line(a,b,trace.path.includes(start+' → '+end));
          add('text',{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2+(a[1]+b[1]<196?-10:20),'text-anchor':'middle'},cost);
        }
      }
      for(const [id,pos] of Object.entries(coords))node(...pos,id,trace.path.includes(id),id==='G');
    }
  }
  const detailed=window.NLPSeries||window.ExtraML||window.ExtraNLP;
  function exploreSeries(model,trace){
    const control=el('variable'),x=Number(control.value),lo=Number(control.min),hi=Number(control.max);
    const points=Array.from({length:hi-lo+1},(_,i)=>model(lo+i));
    const keys=Object.keys(points[0]),selected=points[x-lo];
    const number=v=>v!==0&&Math.abs(v)<.001?v.toExponential(2):v.toLocaleString('id-ID',{maximumFractionDigits:4});
    el('current').textContent=number(x);
    const name=control.labels[0].textContent;
    if(figure){
      const offset=trace?204:0;
      const hint=trace?(trace.order?'Garis tebal menunjukkan simpul yang dikunjungi. ':'Baca dari kiri ke kanan. Garis tebal menunjukkan rute terpilih dan angka menunjukkan biaya sisi. ')+'Lingkaran ganda menandai tujuan. ':'';
      const svg=canvas(350,keys.length*121+12+offset,hint+'Perubahan hasil menurut '+name+'. Nilai terpilih tersedia dalam tabel.');
      const add=(tag,attrs,text)=>svg.appendChild(svgEl(tag,attrs,text));
      if(trace)searchDiagram(add,trace);
      const horizontal=i=>76+256*i/(hi-lo);
      keys.forEach((key,j)=>{
        const values=points.map(p=>p[key]),top=offset+34+121*j;
        const min=Math.min(0,...values),max=Math.max(0,...values);
        const y=v=>top+60*(max-v)/(max-min||1);
        add('text',{x:4,y:top-13,class:'fig-strong'},key);
        add('text',{x:344,y:top-13,'text-anchor':'end',class:'fig-strong'},number(selected[key]));
        add('line',{x1:76,x2:332,y1:y(0),y2:y(0),class:'fig-axis'});
        for(const v of new Set([min,max]))add('text',{x:69,y:y(v)+4,'text-anchor':'end'},number(v));
        const pos=horizontal(x-lo);
        add('line',{x1:pos,x2:pos,y1:top,y2:top+60,stroke:'currentColor','stroke-dasharray':'3 3'});
        if(!detailed && !window.KKSeries && !['encoding','dbscan','knn','seleksi-fitur'].includes(kind)){
          add('polyline',{points:values.map((v,i)=>horizontal(i)+','+y(v)).join(' '),stroke:'var(--viz-data)',fill:'none','stroke-width':2});
        }
        values.forEach((v,i)=>{
          if(detailed || window.KKSeries || values.length<=25||i===x-lo)add('circle',{cx:horizontal(i),cy:y(v),r:i===x-lo?5:2.6,fill:i===x-lo?'var(--text-primary)':'var(--viz-data)'});
        });
        for(const n of [lo,hi])add('text',{x:horizontal(n-lo),y:top+79,'text-anchor':'middle'},number(n));
      });
      caption(hint+'Sumbu mendatar mengikuti kontrol di atas. Titik besar menandai pilihan Anda. Perhatikan skala vertikal setiap grafik.');
    }
    const summarize=v=>keys.map(k=>number(v[k]));
    const indices=figure?[x]:[...new Set([lo,Math.max(lo,x-1),x,Math.min(hi,x+1),hi])];
    table([name,...keys],indices.map(i=>[i===x?i+' (pilihan)':i,...summarize(points[i-lo])]));
    if(kind==='knn')paragraph(selected['Suara A']===selected['Suara B']?'Suara seri. Keputusan ditahan.':'Mayoritas memilih kelas '+(selected['Suara A']>selected['Suara B']?'A':'B')+'.');
    if(kind==='anomali')paragraph(selected['Skor jarak']>3?'Ditandai untuk diperiksa.':'Skor tidak melewati ambang.');
    if(kind==='biaya-kelas')paragraph(selected['Biaya A']===selected['Biaya B']?'Biaya sama.':'Biaya lebih rendah pada kebijakan '+(selected['Biaya A']<selected['Biaya B']?'A':'B')+'.');
    if(kind==='seleksi-fitur'&&!selected.Lolos)paragraph('Tidak ada fitur yang lolos. Turunkan ambang sebelum melatih model.');
  }
  function render(){result.replaceChildren();
    if(detailed?.[kind]){
      const model=detailed[kind],current=model(+el('variable').value);
      exploreSeries(x=>model(x).metrics);
      const steps=document.createElement('div');
      steps.className='nlp-steps';
      steps.setAttribute('aria-label','Langkah perhitungan');
      for(const [label,items] of current.rows)steps.appendChild(chipRow(label,items.map(t=>[String(t),''])));
      if(figure){
        root.querySelector('.nlp-steps')?.remove();
        figure.before(steps);
      }else result.prepend(steps);
      paragraph(current.detail);
      return;
    }
    if(window.KKSeries?.[kind]){
      const control=el('variable');
      const model=window.KKSeries[kind];
      const current=model(+control.value);
      exploreSeries(x=>model(x).metrics,current.trace);
      paragraph(current.detail);
      return;
    }
    if(window.MLSeries?.[kind])return exploreSeries(window.MLSeries[kind]);
    if(kind==='evaluation'){
      const y=[0,0,0,0,0,0,0,0,1,1],p=[.05,.15,.2,.25,.3,.4,.55,.7,.45,.8],threshold=+el('threshold').value;
      const m=confusion(y,p,threshold),[[tn,fp],[fn,tp]]=m;
      if(figure){redraw=()=>drawThreshold(y,p,threshold,m);redraw();}
      paragraph('Data sintetis: 8 negatif, 2 positif. Ambang '+threshold+'. Baseline selalu negatif: accuracy 0.8000, recall 0.');
      table(['Aktual / Prediksi','Negatif','Positif'],[['Negatif',tn,fp],['Positif',fn,tp]]);
      paragraph('Accuracy '+fmt((tp+tn)/y.length)+' · precision '+fmt(tp/(tp+fp)||0)+' · recall '+fmt(tp/(tp+fn)||0)+'. Penyebut nol ditampilkan sebagai 0 untuk latihan ini.');
      table(['Kasus','Aktual','Probabilitas','Prediksi'],y.map((v,i)=>[i+1,v,p[i],Number(p[i]>=threshold)]));
      const train=[1,2,3],test=[100,200],values=el('leak').value==='all'?train.concat(test):train,mean=values.reduce((a,b)=>a+b,0)/values.length;
      paragraph('Latih [1,2,3], uji [100,200]. Rata-rata imputasi = '+fmt(mean)+'. '+(values.length===3?'Data uji tidak menentukan parameter imputasi.':'Bocor: nilai uji ikut mengubah parameter sebelum evaluasi.'));
      paragraph('Brier score = '+fmt(y.reduce((s,v,i)=>s+(p[i]-v)**2,0)/y.length)+'. Ini ukuran galat probabilitas; 10 contoh belum cukup untuk menyimpulkan kalibrasi.');
    }else if(kind==='tokenization'){
      let text=el('text').value;if(el('negation').checked)text=text.replace(/\btidak\b/gi,'');
      const algorithm=el('tokenizer').value;
      if(figure){
        const kind=part=>part==='[UNK]'?'unk':'';
        figure.replaceChildren(...(algorithm==='unigram'?[chipRow('Potongan',unigram(text).map(part=>[part,'']))]:(algorithm==='bpe'?bpe(text):wordpiece(text)).map(([word,parts])=>chipRow(word,parts.map(part=>[part,kind(part)])))));
        caption('Setiap kotak adalah satu token; label di kiri adalah kata asalnya. Kotak bergaris putus menandai kata yang tidak dapat dipecah dengan kosakata demo.');
      }
      if(algorithm==='unigram'){paragraph('Segmentasi unigram: '+unigram(text).join(' | '));paragraph('Dynamic programming memaksimalkan jumlah log probabilitas kosakata mini; karakter tak dikenal diberi penalti fallback. Tanda ▁ mewakili batas spasi. Ini bukan checkpoint SentencePiece.');}
      else table(['Kata','Subkata'],(algorithm==='bpe'?bpe(text):wordpiece(text)).map(([w,parts])=>[w,parts.join(' | ')]));
      if(algorithm==='bpe')paragraph('Urutan merge buatan: '+merges.map(pair=>pair.join('+')).join(', ')+'. Encoding mengikuti urutan merge ini; tidak menghitung ulang pasangan terpopuler dari satu kalimat.');
      if(algorithm==='wordpiece')paragraph('Kosakata WordPiece demo: '+[...vocab].join(', ')+'. Kata yang tidak dapat disegmentasi seluruhnya menjadi [UNK].');
      paragraph(el('negation').checked?'Kata “tidak” dihapus. Contohnya, “tidak enak” menjadi “enak”. Tokenisasi tidak membenarkan perubahan makna ini.':'Negasi dipertahankan. Jumlah token bukan jumlah kata.');
    }else if(kind==='optimizer'){
      const k=+el('condition').value,alpha=+el('alpha').value,rows=optimize(el('method').value,alpha,k);
      if(figure){const method=el('method').value;redraw=()=>drawLoss(rows,method);redraw();}
      paragraph('α='+alpha+', k='+k+'. Untuk gradient descent pada kuadratik ini, konvergensi membutuhkan 0 < α < 2/k = '+fmt(2/k)+'. Batas ini bukan rumus umum semua jaringan.');
      paragraph('Loss awal '+fmt(rows[0][3])+' → loss akhir '+fmt(rows.at(-1)[3])+'. '+(rows.at(-1)[3]>1e20?'Simulasi dihentikan karena divergensi.':''));
      table(['Langkah','w₁','w₂','Loss'],rows.map(r=>[r[0],...r.slice(1).map(fmt)]));
      paragraph('Eksperimen regresi pendamping: x=[−2,−1,1,2], target=[−3.5,−2.5,2.5,3.5]. Batch penuh memakai semua contoh; minibatch diambil pseudoacak dengan pengembalian dan seed tetap 42 agar dapat direproduksi. Gradien memakai rata-rata batch; loss dilaporkan pada seluruh empat contoh setelah update. Bandingkan juga jumlah evaluasi, bukan langkah saja.');
      table(['Langkah','Bobot','Gradien batch','Loss seluruh data','Evaluasi contoh'],batchRegression(el('method').value,alpha,+el('batch').value).map(r=>[r[0],fmt(r[1]),fmt(r[2]),fmt(r[3]),r[4]]));
    }else if(kind==='rag'){
      const docs=[{id:'A',text:'Observatorium Aruna membuka kunjungan setiap Sabtu pukul 19.00.',answers:['kapan','jam','buka','kunjungan']},{id:'B',text:'Observatorium Aruna memakai teleskop reflektor untuk melihat bintang.',answers:['alat','teleskop']},{id:'C',text:'Perpustakaan Aruna menyediakan buku astronomi pada hari Senin.',answers:['perpustakaan','buku']}];
      const query=tokens(el('query').value),q=new Set(query),available=docs.filter(d=>d.id!=='A'||el('evidence').checked);
      const candidates=available.map(d=>({...d,score:[...new Set(tokens(d.text))].filter(t=>q.has(t)).length}));
      const scored=candidates.map(d=>({...d,rerank:d.score+(el('rerank').checked&&d.answers.some(t=>q.has(t))?2:0)}));
      const ranked=[...scored].sort((a,b)=>b.rerank-a.rerank||a.id.localeCompare(b.id)).slice(0,+el('topk').value);
      table(['Chunk','Overlap','Skor rerank','Bukti (korpus fiktif)'],ranked.map(d=>[d.id,d.score,d.rerank,d.text]));
      paragraph('Satu kalimat menjadi satu chunk pada korpus ini. Reranking opsional menambah 2 jika kata maksud pertanyaan cocok dengan daftar aturan per chunk. Ini heuristik transparan, bukan reranker neural; tidak menjamin relevansi.');
      const answer=ranked.find(d=>d.score>0&&d.answers.some(t=>q.has(t)));
      if(figure){
        drawRetrieval(docs,scored,ranked,answer);
        root.retrievalTrace={query:[...q],scored,ranked,answer};
        root.dispatchEvent(new Event('retrieval'));
      }
      paragraph(answer?'Jawaban ekstraktif ['+answer.id+']: '+answer.text:'Bukti cukup tidak ditemukan oleh aturan demo; saya tidak dapat menjawab dari korpus ini.');
      const original=tokens(el('query').defaultValue).join(' ');
      if(query.join(' ')===original){
        const hits=Number(ranked.some(d=>d.id==='A'));
        paragraph('Recall@'+el('topk').value+' = '+hits+' / 1 = '+hits+'. Acuan tetap adalah A dalam korpus lengkap, termasuk saat A disembunyikan dari pencarian.');
      }else{
        paragraph('Recall@k tidak dihitung karena pertanyaan ini belum memiliki anotasi relevansi. Gunakan Reset untuk memulihkan pertanyaan contoh.');
      }
      paragraph('Aturan kata kunci dapat melewatkan bukti atau memilih kutipan yang tidak menjawab pertanyaan. Periksa isi kutipannya.');
    }else if(kind==='generation'){
      const source='Rina menanam 10 pohon pada hari Senin.',examples={faithful:[source,'Seluruh proposisi didukung sumber.'],false:['Rina menanam 100 pohon pada hari Senin.','Angka 100 bertentangan dengan sumber 10 meskipun overlap tinggi.'],paraphrase:['Pada Senin Rina menanam sepuluh pohon.','Makna jumlah dan waktu tetap sama; ejaan angka dan urutan kata menurunkan skor.'],abstain:['','Tidak menjawab: tidak menambahkan fakta, tetapi cakupan nol.']};
      const [candidate,assessment]=examples[el('candidate').value],score=rougeL(source,candidate);
      if(figure){
        const a=tokens(source),b=tokens(candidate),[inA,inB]=lcsMarks(a,b);
        figure.replaceChildren(chipRow('Acuan',a.map((t,i)=>[t,inA.has(i)?'match':''])),chipRow('Kandidat',b.length?b.map((t,i)=>[t,inB.has(i)?'match':'']):[['(kosong)','unk']]));
        caption('Kotak yang disorot termasuk subsekuens bersama terpanjang (LCS) yang dihitung ROUGE-L. Urutan kata ikut menentukan, dan kata yang cocok belum tentu benar secara fakta.');
      }
      paragraph('Sumber/acuan: '+source);paragraph('Kandidat: '+(candidate||'(kosong)'));
      table(['LCS','Precision','Recall','ROUGE-L F1'],[[score.lcs,fmt(score.precision),fmt(score.recall),fmt(score.f1)]]);paragraph('Penilaian manual contoh: '+assessment);
    }
  }
  const controls=[...root.querySelectorAll('input,select')],initial=controls.map(c=>({value:c.value,checked:c.checked}));
  controls.forEach(c=>c.addEventListener(c.tagName==='SELECT'||c.type==='checkbox'?'change':'input',render));
  // Rotating the phone or resizing the window redraws the diagram only, not the results.
  if(figure&&'ResizeObserver' in window){let width=figure.clientWidth;new ResizeObserver(()=>{if(redraw&&figure.clientWidth!==width){width=figure.clientWidth;redraw();}}).observe(figure);}
  el('reset').addEventListener('click',()=>{controls.forEach((c,i)=>{c.value=initial[i].value;c.checked=initial[i].checked;});render();});render();
})();
