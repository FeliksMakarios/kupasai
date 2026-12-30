/* Deterministic binary classification in the browser. Row-major weights, bias last. */
(function(root){
  'use strict';
  const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const defaults={dataset:'XOR',depth:2,width:8,activation:'tanh',lr:0.03,batch:16,mode:'SGD + Adam',seed:41};
  const choices={
    dataset:['XOR','Lingkaran','Spiral','Buatan sendiri'],
    depth:[0,1,2,3],width:[4,8,12],activation:['tanh','ReLU'],
    lr:[.001,.003,.01,.03,.1],batch:[1,8,16,32,128],mode:['SGD + Adam','SGD','Adam']
  };
  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  function shuffle(points,seed){
    const out=points.slice(),draw=random(seed);
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(draw()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function sample(cfg){
    if(cfg.dataset==='Buatan sendiri')return [];
    const draw=random(cfg.seed);
    return list(160,i=>{
      const label=i%2,validation=i>=128;
      let x,y;
      if(cfg.dataset==='XOR'){
        const sign=draw()<.5?1:-1;
        x=sign*(.08+.85*draw());y=sign*(label?-1:1)*(.08+.85*draw());
      }else{
        const spiral=cfg.dataset==='Spiral';
        const t=draw(),r=spiral ? .12+.8*t : label ? .62+.3*t : .42*Math.sqrt(t);
        const angle=spiral?label*Math.PI+4.7*t+.35*(draw()-.5):2*Math.PI*draw();
        x=r*Math.cos(angle);y=r*Math.sin(angle);
      }
      return {x,y,label,validation};
    });
  }
  const sigmoid=z=>1/(1+Math.exp(-z));
  const bce=(z,y)=>Math.max(z,0)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
  function init(cfg,optimizer){
    const draw=random(cfg.seed+123),sizes=[2,...Array(cfg.depth).fill(cfg.width),1];
    const layers=sizes.slice(1).map((n,i)=>{
      const m=sizes[i],r=Math.sqrt(6/(m+n)),count=(m+1)*n;
      return {m,n,w:list(count,j=>j%(m+1)===m?0:(2*draw()-1)*r),u:Array(count).fill(0),v:Array(count).fill(0)};
    });
    return {layers,activation:cfg.activation,optimizer,step:0,history:[]};
  }
  function buffers(net){
    return [Array(2),...net.layers.map(l=>Array(l.n))];
  }
  // Reuse buffers for the dense decision surface and during training.
  function forward(net,x,y,a){
    a[0][0]=x;a[0][1]=y;
    let z;
    for(let l=0;l<net.layers.length;l++){
      const {m,n,w}=net.layers[l];
      for(let j=0;j<n;j++){
        const start=j*(m+1);
        z=w[start+m];
        for(let i=0;i<m;i++)z+=a[l][i]*w[start+i];
        a[l+1][j]=l===net.layers.length-1?sigmoid(z):net.activation==='tanh'?Math.tanh(z):Math.max(0,z);
      }
    }
    return z;
  }
  function backward(net,a,label,g){
    let delta=[a.at(-1)[0]-label];
    for(let l=net.layers.length-1;l>=0;l--){
      const {m,n,w}=net.layers[l],prev=Array(m).fill(0);
      for(let j=0;j<n;j++){
        const start=j*(m+1);
        g[l][start+m]+=delta[j];
        for(let i=0;i<m;i++){
          g[l][start+i]+=a[l][i]*delta[j];
          prev[i]+=w[start+i]*delta[j];
        }
      }
      if(l>0)delta=prev.map((v,i)=>v*(net.activation==='tanh'?1-a[l][i]**2:Number(a[l][i]>0)));
    }
  }
  const zeros=net=>net.layers.map(l=>Array(l.w.length).fill(0));
  function trace(net,p){
    const a=buffers(net),g=zeros(net),z=forward(net,p.x,p.y,a);
    backward(net,a,p.label,g);
    return {a,g,z,loss:bce(z,p.label)};
  }
  function metrics(net,points){
    const a=buffers(net);
    let loss=0,correct=0;
    for(const p of points){
      const z=forward(net,p.x,p.y,a);
      loss+=bce(z,p.label);
      correct+=Number(z>=0)===p.label?1:0;
    }
    return points.length?{loss:loss/points.length,acc:correct/points.length}:null;
  }
  function measure(net,points){
    net.history.push({train:metrics(net,points.filter(p=>!p.validation)),valid:metrics(net,points.filter(p=>p.validation))});
  }
  function epoch(net,train,cfg){
    const g=zeros(net),a=buffers(net);
    for(let k=0;k<train.length;k+=cfg.batch){
      const size=Math.min(cfg.batch,train.length-k);
      g.forEach(row=>row.fill(0));
      for(let j=k;j<k+size;j++){
        const p=train[j];
        forward(net,p.x,p.y,a);backward(net,a,p.label,g);
      }
      net.step++;
      const d1=1-.9**net.step,d2=1-.999**net.step;
      net.layers.forEach(({w,u,v},l)=>{
        for(let i=0;i<w.length;i++){
          const grad=g[l][i]/size;
          let update=grad;
          if(net.optimizer==='Adam'){
            u[i]=.9*u[i]+.1*grad;v[i]=.999*v[i]+.001*grad*grad;
            update=(u[i]/d1)/(Math.sqrt(v[i]/d2)+1e-8);
          }
          w[i]-=cfg.lr*update;
          if(!Number.isFinite(w[i])||Math.abs(w[i])>1e7)throw new RangeError('Divergen');
        }
      });
    }
  }
  function start(cfg,points){
    const nets=(cfg.mode==='SGD + Adam'?['SGD','Adam']:[cfg.mode]).map(method=>init(cfg,method));
    nets.forEach(n=>measure(n,points));
    return {cfg,points,nets,count:0};
  }
  function advance(session){
    const {cfg,points,nets,count}=session;
    const order=shuffle(points.filter(p=>!p.validation),cfg.seed+count+1);
    if(!order.length||count>=500)return;
    nets.forEach(net=>{epoch(net,order,cfg);measure(net,points);});
    session.count++;
  }
  function restore(data){
    const bad=()=>{throw new Error('Sesi tidak valid');};
    const {cfg,points,count,nets}=data;
    for(const [key,valid] of Object.entries(choices))if(!valid.includes(cfg[key]))bad();
    if(!Number.isInteger(cfg.seed)||!Number.isInteger(count)||count<0||count>500)bad();
    if(!Array.isArray(points)||points.length>200||!points.every(p=>[p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)&&[0,1].includes(p.label)&&typeof p.validation==='boolean'))bad();
    const template=start(cfg,points);
    if(!Array.isArray(nets)||nets.length!==template.nets.length)bad();
    nets.forEach((net,i)=>{
      const base=template.nets[i];
      if(net.optimizer!==base.optimizer||net.activation!==base.activation||!Number.isInteger(net.step)||net.step<0||net.step>100000)bad();
      if(net.layers.length!==base.layers.length||net.history.length!==count+1)bad();
      net.layers.forEach((l,j)=>{
        if(l.m!==base.layers[j].m||l.n!==base.layers[j].n)bad();
        for(const field of ['w','u','v'])if(l[field].length!==base.layers[j].w.length||!l[field].every(Number.isFinite))bad();
      });
      for(const h of net.history)for(const k of ['train','valid']){
        if(h[k]!==null&&(!Number.isFinite(h[k].loss)||!Number.isFinite(h[k].acc)))bad();
      }
    });
    return data;
  }
  if(typeof document==='undefined'){
    module.exports={defaults,sample,init,start,trace,advance,metrics,restore};
    return;
  }
  const fmt=(v,n=4)=>v.toLocaleString('id-ID',{maximumFractionDigits:n});
  function element(type,text,cls){
    const n=document.createElement(type);
    if(cls)n.className=cls;
    if(text!==undefined)n.textContent=text;
    return n;
  }
  function shape(parent,type,attrs){
    const node=document.createElementNS('http://www.w3.org/2000/svg',type);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    parent.append(node);return node;
  }
  function drawMap(svg,net,points){
    const paths=Array(8).fill(''),a=buffers(net);
    for(let i=0;i<40;i++)for(let j=0;j<40;j++){
      const prob=sigmoid(forward(net,(i+.5)/20-1,1-(j+.5)/20,a));
      paths[Math.min(7,Math.floor(prob*8))]+='M'+(8*i)+' '+(8*j)+'h8v8h-8Z';
    }
    svg.replaceChildren();
    paths.forEach((d,i)=>shape(svg,'path',{d,fill:i<4?'var(--viz-data)':'var(--accent-fill)',opacity:.08+.11*Math.floor(Math.abs(i-3.5))}));
    shape(svg,'path',{d:'M160 0V320 M0 160H320',stroke:'var(--text-muted)','stroke-dasharray':'4 4',opacity:.55});
    for(const p of points){
      const x=160+160*p.x,y=160-160*p.y;
      const fill=p.validation?'var(--bg-raised)':p.label?'var(--accent-fill)':'var(--viz-data)';
      shape(svg,p.label?'rect':'circle',{...(p.label?{x:x-3.5,y:y-3.5,width:7,height:7}:{cx:x,cy:y,r:3.5}),stroke:'var(--text-primary)','stroke-width':1.2,fill});
    }
  }
  function drawHistory(svg,history,scale){
    svg.replaceChildren();
    for(const key of ['train','valid']){
      const pts=history.map((h,i)=>h[key]?[4+312*i/Math.max(1,history.length-1),86-78*h[key].loss/scale]:null).filter(Boolean);
      if(!pts.length)continue;
      const color=key==='train'?'var(--viz-data)':'var(--viz-accent-text)';
      shape(svg,'polyline',{points:pts.join(' '),stroke:color,fill:'none','stroke-width':2.4,'stroke-dasharray':key==='train'?'none':'6 4'});
      shape(svg,'circle',{cx:pts.at(-1)[0],cy:pts.at(-1)[1],r:3,fill:color});
    }
  }
  root.mountPlayground=function(panel){
    const storageKey='naturalis-lingua.playground.v1';
    let session=start({...defaults},sample(defaults)),running=false,timer,panes=[];
    const title=element('h2','Neural Network Playground');
    panel.tabIndex=-1;
    const setup=element('div',undefined,'pg-setup'),actions=element('div',undefined,'pg-actions');
    const status=element('p','', 'pg-status'),indicator=element('strong','', 'pg-epoch');
    const board=element('div',undefined,'pg-board'),controls={},editor=element('div',undefined,'pg-editor');
    const readout=element('p','', 'pg-readout');
    const dataSummary=element('details',undefined,'pg-points'),pointList=element('ol');
    pointList.tabIndex=0;
    dataSummary.append(element('summary','Periksa koordinat titik dan pembagian data'),pointList);
    status.setAttribute('role','status');
    panel.hidden=false;
    panel.append(title,element('p','Latih jaringan saraf untuk membedakan dua kelas. Mulailah dengan XOR tanpa lapisan tersembunyi, lalu tambahkan satu lapisan dan bandingkan hasilnya. Setiap perubahan arsitektur, data, atau pengaturan pelatihan mengulang latihan dari awal.'),setup,editor,actions,indicator,status,readout,board);
    const link=element('a','Neural Network Playground ↓');link.href='#playground';
    document.querySelector('main .learning-objectives')?.append(' · ',link);
    function button(parent,text,fn){
      const b=element('button',text);b.type='button';b.onclick=fn;parent.append(b);return b;
    }
    function field(parent,label,node){
      const wrap=element('label',label);
      node.setAttribute('aria-label',label);wrap.append(node);parent.append(wrap);return node;
    }
    function dropdown(parent,label,options){
      const node=field(parent,label,element('select'));
      for(const opt of options)node.add(new Option(typeof opt==='number'?fmt(opt):opt,String(opt)));
      return node;
    }
    function stop(message=''){
      running=false;clearTimeout(timer);play.textContent='Latih';status.textContent=message;
    }
    function install(next,message=''){
      stop(message);
      session=next;
      for(const [key,node] of Object.entries(controls))node.value=String(session.cfg[key]);
      pointList.replaceChildren(...session.points.map(p=>element('li',
        (p.label?'B':'A')+' · ('+fmt(p.x,3)+' / '+fmt(p.y,3)+') · '+(p.validation?'validasi':'latih'))));
      dataSummary.hidden=session.points.length===0;
      editor.hidden=session.cfg.dataset!=='Buatan sendiri';
      controls.activation.disabled=controls.width.disabled=session.cfg.depth===0;
      board.replaceChildren();
      panes=session.nets.map(net=>{
        const card=element('section',undefined,'pg-model');
        const wrapper=element('div',undefined,'pg-plot');
        wrapper.setAttribute('aria-hidden','true');
        const map=shape(wrapper,'svg',{viewBox:'0 0 320 320',class:'pg-map'});
        map.addEventListener('click',event=>{
          if(editor.hidden)return;
          const r=map.getBoundingClientRect();
          addPoint(2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height);
        });
        const metricsText=element('p','', 'pg-metrics'),scaleText=element('p','', 'pg-scale');
        const chart=element('div');chart.setAttribute('aria-hidden','true');
        const graph=shape(chart,'svg',{viewBox:'0 0 320 92',class:'pg-loss'});
        const details=element('details'),traceList=element('ol');
        details.append(element('summary','Telusuri propagasi maju dan balik'),traceList);
        card.append(element('h3',net.optimizer),wrapper,metricsText,element('h4','Loss per epoch'),chart,scaleText,details);
        board.append(card);return {map,graph,metricsText,scaleText,traceList};
      });
      render();
    }
    function reset(cfg,points,message=''){install(start(cfg,points),message);}
    const labels={dataset:'Dataset',depth:'Lapisan tersembunyi',width:'Neuron per lapisan',activation:'Aktivasi',lr:'Laju belajar',batch:'Ukuran batch',mode:'Optimizer'};
    for(const [key,options] of Object.entries(choices)){
      const node=controls[key]=dropdown(setup,labels[key],options);
      node.onchange=()=>{
        const cfg={...session.cfg,[key]:typeof options[0]==='number'?+node.value:node.value};
        reset(cfg,key==='dataset'?sample(cfg):session.points);
      };
    }
    const cls=dropdown(editor,'Kelas titik',['A','B']),group=dropdown(editor,'Kelompok data',['Latih','Validasi']);
    const inputs=['x','y'].map(axis=>{
      const input=element('input');
      Object.assign(input,{type:'number',min:-1,max:1,step:'any',value:0});
      return field(editor,axis,input);
    });
    function addPoint(x,y){
      if(![x,y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1))return stop('Gunakan koordinat antara −1 dan 1.');
      if(session.points.length>=200)return stop('Batas 200 titik tercapai.');
      reset(session.cfg,[...session.points,{x,y,label:cls.selectedIndex,validation:group.selectedIndex===1}]);
    }
    button(editor,'Tambah titik',()=>addPoint(...inputs.map(n=>n.valueAsNumber)));
    button(editor,'Batalkan titik terakhir',()=>reset(session.cfg,session.points.slice(0,-1)));
    editor.append(element('p','Ketuk peta atau ketik koordinat −1 hingga 1. Titik tengah bernilai (0, 0), x bertambah ke kanan dan y ke atas. Tambahkan kedua kelas dan sisihkan contoh validasi sebelum melatih.'));
    function tick(){
      if(!panel.isConnected||document.hidden)return stop();
      try{advance(session);}catch{
        reset(session.cfg,session.points,'Pelatihan tidak stabil. Kurangi laju belajar lalu coba lagi.');return;
      }
      render();
      if(session.count>=500)return stop('Batas 500 epoch tercapai. Atur ulang untuk mencoba konfigurasi lain.');
      if(running)timer=setTimeout(tick,80);
    }
    const play=button(actions,'Latih',()=>{
      if(running)return stop('Pelatihan dijeda.');
      running=true;play.textContent='Jeda';status.textContent='';tick();
    });
    const step=button(actions,'+1 epoch',()=>{stop();tick();});
    button(actions,'Atur ulang',()=>reset(session.cfg,session.points));
    const change=button(actions,'Acak ulang',()=>{
      const cfg={...session.cfg,seed:session.cfg.seed+1};
      reset(cfg,sample(cfg),'Data dan bobot awal diacak ulang.');
    });
    button(actions,'Simpan sesi',()=>{
      stop();
      try{localStorage.setItem(storageKey,JSON.stringify(session));status.textContent='Sesi terakhir disimpan di peramban ini, termasuk titik, bobot, riwayat, dan keadaan optimizer.';}
      catch{status.textContent='Penyimpanan lokal tidak tersedia atau penuh.';}
    });
    button(actions,'Pulihkan sesi',()=>{
      stop();
      try{
        const saved=localStorage.getItem(storageKey);
        if(saved)install(restore(JSON.parse(saved)),'Sesi dipulihkan. Tekan Latih untuk melanjutkan.');
        else status.textContent='Belum ada sesi tersimpan di peramban ini.';
      }catch{status.textContent='Sesi tidak dapat dipulihkan.';}
    });
    button(actions,'Hapus sesi tersimpan',()=>{
      try{localStorage.removeItem(storageKey);status.textContent='Sesi tersimpan dihapus. Pelatihan aktif tetap tersedia.';}
      catch{stop('Penyimpanan lokal tidak tersedia.');}
    });
    function render(){
      const {cfg,points,nets,count}=session;
      const train=points.filter(p=>!p.validation);
      const ready=train.some(p=>p.label===1)&&train.some(p=>p.label===0);
      play.disabled=step.disabled=!ready||count>=500;
      change.disabled=!editor.hidden;
      indicator.textContent='Epoch '+count+' / 500 · '+train.length+' latih · '+(points.length-train.length)+' validasi';
      readout.textContent=(ready?'':'Tambahkan contoh latih A dan B. ')+
        'Lingkaran hijau = A, persegi amber = B. Titik berongga dipakai untuk validasi. Latar hijau menunjukkan prediksi A, amber menunjukkan B ketika peluangnya ≥ 0,5.';
      const scale=Math.max(1,...nets.flatMap(n=>n.history.flatMap(h=>[h.train?.loss||0,h.valid?.loss||0])));
      nets.forEach((net,i)=>{
        const {map,graph,metricsText,scaleText,traceList}=panes[i];
        drawMap(map,net,points);drawHistory(graph,net.history,scale);
        const latest=net.history.at(-1);
        const stats=h=>h?'loss '+fmt(h.loss)+' · akurasi '+fmt(h.acc*100,1)+'%':'belum ada data';
        metricsText.replaceChildren(element('span','Latih · '+stats(latest.train)),element('span','Validasi · '+stats(latest.valid)));
        scaleText.textContent='Epoch 0–'+count+' · sumbu y dari 0 hingga '+fmt(scale)+'. Garis utuh untuk latih dan putus-putus untuk validasi.';
        traceList.replaceChildren();
        if(!train.length)return;
        const p=train[0],t=trace(net,p),prob=t.a.at(-1)[0],delta=prob-p.label;
        const items=['Contoh latih pertama · x = '+fmt(p.x)+', y = '+fmt(p.y)+', target t = '+p.label+'.'];
        t.a.slice(1,-1).forEach((layer,j)=>items.push('Aktivasi '+cfg.activation+' lapisan '+(j+1)+' · '+layer.map(v=>fmt(v,3)).join(' / ')+'.'));
        items.push('Logit z = '+fmt(t.z)+'. Peluang B = sigmoid(z) = '+fmt(prob)+'. Entropi silang biner pada titik ini = '+fmt(t.loss)+'.',
          'Gradien keluaran ∂L/∂z = p − t = '+fmt(delta)+'.');
        for(let l=net.layers.length-1;l>=0;l--){
          const d=t.g[l][net.layers[l].m];
          items.push('Lapisan '+(l+1)+' · gradien bias neuron pertama = '+fmt(d)+'. Gradien bobot pertama = '+fmt(d)+' × '+fmt(t.a[l][0])+' = '+fmt(t.g[l][0])+'.');
        }
        items.push('Gradien di atas berlaku untuk satu contoh dengan bobot saat ini. Saat pelatihan, '+net.optimizer+' menggunakan rata-rata gradien tiap batch.');
        traceList.append(...items.map(t=>element('li',t)));
      });
    }
    const guide=element('details',undefined,'pg-guide');
    guide.append(element('summary','Cara membaca eksperimen'),
      element('p','Satu epoch memproses semua contoh latih sekali. Kedua model memakai bobot awal, urutan data, laju belajar dan batch yang sama. SGD mengurangi bobot sebesar laju belajar dikali gradien rata-rata. Adam memakai momen pertama dan kedua dengan koreksi bias (β₁ = 0,9 dan β₂ = 0,999, ε = 10⁻⁸). Laju belajar terbaik dapat berbeda antaroptimizer.'),
      element('p','Tanpa lapisan tersembunyi, model ini setara dengan regresi logistik. Setiap lapisan tersembunyi menerapkan aktivasi pada jumlah masukan berbobot ditambah bias. Keluaran sigmoid memberi peluang kelas B. Loss rata-rata memakai entropi silang biner dengan logaritma alami.'),
      element('p','Loss latih yang terus turun saat loss validasi naik dapat menandakan overfitting. Jika keduanya tetap tinggi, coba tambah kapasitas model atau ubah laju belajar. Data validasi tidak digunakan untuk memperbarui bobot. Gunakan data uji tersendiri untuk penilaian akhir.'));
    panel.append(dataSummary,guide);
    root.KupasState?.register('playground',{getState:()=>session,setState:data=>install(restore(data))});
    install(session);
    if(location.hash==='#playground' && !document.documentElement.hasAttribute('data-rerendering')){
      requestAnimationFrame(()=>panel.scrollIntoView?.({block:'start'}));
    }
  };
})(typeof window==='undefined'?globalThis:window);
