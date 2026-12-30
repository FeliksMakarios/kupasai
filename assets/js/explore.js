(function(){
  'use strict';
  const M=window.ExploreModels;
  const fmt=v=>v.toLocaleString('id-ID',{maximumFractionDigits:3});
  const name=i=>String.fromCharCode(65+i);
  const clamp=n=>Math.min(10,Math.max(0,Math.round(n*10)/10));
  const X=x=>18+30*x,Y=y=>218-20*y;
  const ink='var(--text-primary)',blue='var(--viz-data)',gold='var(--accent-fill)';
  const colors=[blue,gold,'var(--text-secondary)','var(--bg-raised)'];
  function tag(type,text,cls){
    const n=document.createElement(type);
    if(text!==null)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  }
  function button(text,fn){
    const b=tag('button',text);b.type='button';b.onclick=fn;return b;
  }
  function svgNode(parent,type,attrs,text){
    const n=document.createElementNS('http://www.w3.org/2000/svg',type);
    for(const [key,v] of Object.entries(attrs))n.setAttribute(key,v);
    if(text!=null)n.textContent=text;
    parent.append(n);return n;
  }
  function segment(svg,x1,y1,x2,y2,stroke,width=1){
    svgNode(svg,'line',{x1,y1,x2,y2,stroke,'stroke-width':width});
  }
  const words={regression:'Geser titik, amati garis regresi',classification:'Bandingkan dua batas keputusan',
    clusters:'Temukan kelompok pada data sendiri',graph:'Rancang graf dan bandingkan rute',network:'Rancang jaringan saraf'};
  const descriptions={
    regression:'Garis kuadrat terkecil meminimalkan rata-rata kuadrat residual (MSE). Bandingkan dengan prediksi tetap berupa rata-rata y. Garis tipis menunjukkan residual.',
    classification:'Pilih kelas lalu tambahkan titik. Warna latar menunjukkan prediksi kelas. Lingkaran biru adalah A, persegi kuning adalah B. Regresi logistik memakai 160 langkah gradien pada fitur berskala. KNN memakai jarak Euclidean, dengan urutan input sebagai pemutus seri jarak. Peluang 0,5 masuk kelas B.',
    clusters:'K-Means dimulai dari titik pertama lalu titik terjauh dari pusat yang ada. Tanda + menunjukkan pusat. DBSCAN membutuhkan tiga titik termasuk dirinya dalam radius ε. Tanda × menunjukkan derau. Nomor kelompok hanya berlaku dalam tiap diagram.',
    graph:'Pilih dua simpul dan tentukan biaya untuk membuat atau mengubah sisi dua arah. Pilih algoritma untuk menyorot rutenya. A* dan Greedy memakai jarak lurus dikalikan rasio biaya per jarak terkecil. Posisi memengaruhi perkiraan, sedangkan biaya sisi tetap.',
    network:'Atur masukan dan lapisan tersembunyi, lalu pilih koneksi untuk mengubah bobot atau bias. Setiap neuron menjumlahkan masukan berbobot dan bias sebelum aktivasi. Keluaran sigmoid berada di antara 0 dan 1. Bobot awal ilustratif dan tidak dilatih.'
  };
  const demo={
    regression:[[1,1],[2,3],[3,2],[4,5],[6,5],[7,8],[9,8]],
    classification:[[1,2],[2,4],[3,2],[2,7],[4,4],[6,6,1],[7,8,1],[8,4,1],[9,7,1],[7,2,1]],
    clusters:[[1,3],[1.7,3.8],[2,2.7],[2.5,4.3],[6,7],[7,6.7],[7.6,7.6],[8,6],[9,2]],
    graph:[[1,5],[4,8],[3,2],[7,2],[9,5]]
  };
  const methods=['BFS','DFS','UCS','Greedy','A*'];
  function initial(kind){
    const key=document.querySelector('main').dataset.topic.split('/').pop();
    return {points:(demo[kind]||[]).map(([x,y,label=0])=>({x,y,label})),pick:0,label:0,k:kind==='clusters'?2:3,eps:1.6,
      edges:[[0,1,2],[1,4,8],[0,2,2],[2,3,2],[3,4,2]],start:0,goal:4,a:0,b:1,cost:2,
      method:({dfs:'DFS',ucs:'UCS','a-star':'A*','greedy-search':'Greedy'})[key]||'BFS',
      inputs:[.6,.9],layers:1,width:3,activation:'tanh',params:{},edge:'1/0/0'};
  }
  window.NaturalisExplore=function(panel){
    const kind=panel.dataset.explore,graph=kind==='graph',net=kind==='network';
    let s=initial(kind),drag=null;
    const tools=tag('div',null,'ex-tools'),edit=tag('div',null,'ex-tools'),charts=tag('div',null,'ex-charts');
    const summary=tag('div',null,'ex-summary'),notice=tag('p','', 'ex-notice');
    notice.setAttribute('role','status');
    const reset=button('Pulihkan contoh',()=>{s=initial(kind);refresh();});
    const heading=tag('div',null,'ex-heading');
    heading.append(tag('h2',words[kind]),reset);
    panel.append(heading,tag('p',descriptions[kind]),tools);
    if(!net)panel.append(tag('p','Ketuk bidang kosong untuk menambah '+(graph?'simpul':'titik')+' atau seret untuk memindahkan. Gunakan tombol panah saat diagram aktif untuk menggeser pilihan. Rentang x dan y dari 0 hingga 10.', 'ex-help'));
    panel.append(charts,edit,notice,summary);
    panel.hidden=false;
    const jump=tag('a','Eksplorasi langsung ↓');jump.href='#eksplorasi';
    document.querySelector('main .learning-objectives')?.append(' · ',jump);
    function field(parent,title,control){
      const label=tag('label',title);label.append(control);parent.append(label);
      control.setAttribute('aria-label',title);
    }
    function select(parent,title,entries,selected,onchange){
      const node=tag('select',null);
      for(const [value,text] of entries)node.add(new Option(text,value));
      node.value=selected;
      node.onchange=()=>{onchange(node.value);const prev=Array.from(panel.querySelectorAll('select')).indexOf(node);refresh();panel.querySelectorAll('select')[prev]?.focus({preventScroll:true});};
      field(parent,title,node);
    }
    function slider(parent,title,v,min,max,step,oninput){
      const n=tag('input',null),out=tag('output',fmt(v));
      Object.assign(n,{type:'range',min,max,step,value:v});
      n.oninput=()=>{const actual=oninput(+n.value);if(typeof actual==='number')n.value=actual;out.textContent=fmt(+n.value);render();};
      field(parent,title,n);n.parentNode.append(out);
    }
    const entries=arr=>arr.map(v=>[v,v]);
    function netControls(){
      select(tools,'Lapisan tersembunyi',entries([1,2,3]),s.layers,v=>{s.layers=+v;s.params={};s.edge='1/0/0';});
      select(tools,'Neuron per lapisan',entries([1,2,3,4,5]),s.width,v=>{s.width=+v;s.params={};s.edge='1/0/0';});
      select(tools,'Aktivasi',[['tanh','tanh'],['relu','ReLU']],s.activation,v=>s.activation=v);
      s.inputs.forEach((v,j)=>slider(tools,'Masukan '+(j+1),v,-2,2,.1,x=>s.inputs[j]=x));
      const edges=M.network(s).edges;
      select(edit,'Koneksi',edges.map(e=>[e.id,(e.i<0?'Bias':e.l===1?'X'+(e.i+1):'H'+(e.l-1)+'.'+(e.i+1))+' → '+(e.l>s.layers?'Y':'H'+e.l+'.'+(e.j+1))]),s.edge,v=>s.edge=v);
      slider(edit,'Bobot atau bias',edges.find(e=>e.id===s.edge).weight,-3,3,.1,x=>s.params[s.edge]=x);
      notice.textContent='Mengubah jumlah lapisan atau neuron mengembalikan bobot awal.';
    }
    function graphControls(){
      const nodes=s.points.map((_,i)=>[i,name(i)]);
      select(tools,'Awal',nodes,s.start,v=>s.start=+v);
      select(tools,'Tujuan',nodes,s.goal,v=>s.goal=+v);
      select(tools,'Sorot rute',entries(methods),s.method,v=>s.method=v);
      const controls=tag('div',null,'ex-tools');edit.append(controls);
      const edge=()=>s.edges.findIndex(([a,b])=>(a===s.a&&b===s.b)||(a===s.b&&b===s.a));
      for(const [id,title] of [['a','Ujung pertama'],['b','Ujung kedua']]){
        select(controls,title,nodes,s[id],v=>{s[id]=+v;s.cost=s.edges[edge()]?.[2]??1;});
      }
      slider(controls,'Biaya sisi',s.cost,1,20,1,v=>s.cost=v);
      const save=button(edge()<0?'Tambah sisi':'Simpan biaya',()=>{
        const i=edge();
        if(i<0)s.edges.push([s.a,s.b,s.cost]);else s.edges[i][2]=s.cost;
        refresh();
      });
      const remove=button('Hapus sisi',()=>{s.edges.splice(edge(),1);refresh();});
      save.disabled=s.a===s.b||nodes.length<2;remove.disabled=edge()<0;
      controls.append(save,remove);
    }
    function pointControls(){
      if(kind==='classification'){
        select(tools,'Kelas titik baru',[[0,'A · lingkaran'],[1,'B · persegi']],s.label,v=>s.label=+v);
        select(tools,'Tetangga k',entries([1,3,5,7]),s.k,v=>s.k=+v);
      }
      if(kind==='clusters'){
        select(tools,'Kelompok K-Means',entries([2,3,4]),s.k,v=>s.k=+v);
        slider(tools,'Radius ε',s.eps,.2,4,.1,v=>s.eps=v);
      }
      const point=s.points[s.pick];
      if(point){
        select(edit,graph?'Simpul aktif':'Titik aktif',s.points.map((p,i)=>[i,graph?name(i):String(i+1)]),s.pick,v=>s.pick=+v);
        for(const axis of ['x','y'])slider(edit,axis,point[axis],0,10,.1,v=>{place(point,axis==='x'?v:point.x,axis==='y'?v:point.y);return point[axis];});
        if(kind==='classification')edit.append(button('Ganti kelas',()=>{point.label=1-point.label;refresh();}));
        edit.append(button(graph?'Hapus simpul':'Hapus titik',()=>{
          const i=s.pick;s.points.splice(i,1);
          if(graph){
            const reindex=j=>j>i?j-1:j===i?0:j;
            s.edges=s.edges.filter(([a,b])=>a!==i&&b!==i).map(([a,b,w])=>[reindex(a),reindex(b),w]);
            for(const k of ['start','goal','a','b'])s[k]=reindex(s[k]);
            s.cost=s.edges.find(([a,b])=>(a===s.a&&b===s.b)||(a===s.b&&b===s.a))?.[2]??1;
          }
          s.pick=0;refresh();
        }));
      }
      edit.append(button(graph?'Tambah simpul':'Tambah titik',()=>add(5,5)),button('Kosongkan',()=>{
        s.points=[];s.edges=[];s.start=s.goal=s.a=s.b=s.pick=0;refresh();
      }));
      if(graph&&point)graphControls();
    }
    function free(x,y,except=-1){
      return s.points.every((p,i)=>i===except||Math.hypot(X(p.x)-X(x),Y(p.y)-Y(y))>=32);
    }
    function place(p,x,y){
      if(graph&&!free(x,y,s.pick)){
        notice.textContent='Beri jarak antarsimpul agar nama tetap terbaca.';
        return;
      }
      notice.textContent='';p.x=x;p.y=y;
    }
    function add(x,y){
      if(s.points.length>=(graph?10:60)){notice.textContent='Batas '+(graph?10:60)+' objek tercapai. Hapus satu sebelum menambah.';return false;}
      if(graph&&!free(x,y)){
        const slots=[];
        for(let a=0;a<=10;a++)for(let b=0;b<=10;b++)if(free(a,b))slots.push([a,b]);
        [x,y]=slots.sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y))[0];
      }
      s.pick=s.points.length;s.points.push({x,y,label:s.label});
      if(graph&&s.points.length===2)s.goal=s.b=1;
      refresh();return true;
    }
    function bind(svg){
      const coords=e=>{
        const r=svg.getBoundingClientRect();
        return {x:clamp(((e.clientX-r.left)*336/r.width-18)/30),y:clamp((218-(e.clientY-r.top)*236/r.height)/20)};
      };
      svg.onpointerdown=e=>{
        if(e.button!==0||drag)return;
        const node=e.target.closest('[data-point]');
        if(node)s.pick=+node.dataset.point;
        else{
          const {x,y}=coords(e);
          if(!add(x,y))return;
        }
        drag=e.pointerId;svg.setPointerCapture(drag);svg.focus({preventScroll:true});refresh();
      };
      svg.onpointermove=e=>{
        if(drag!==e.pointerId)return;
        const {x,y}=coords(e);place(s.points[s.pick],x,y);
        for(const n of edit.querySelectorAll(':scope > label input')){
          n.value=s.points[s.pick][n.getAttribute('aria-label')];n.nextSibling.textContent=fmt(+n.value);
        }
        render();
      };
      svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=e=>{if(drag===e.pointerId)drag=null;};
      svg.onkeydown=e=>{
        const p=s.points[s.pick],delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,-1],ArrowUp:[0,1]}[e.key];
        if(!p||!delta)return;
        e.preventDefault();place(p,clamp(p.x+.1*delta[0]),clamp(p.y+.1*delta[1]));refresh();
      };
    }
    const labels={regression:['Regresi linear','Rata-rata y'],classification:['KNN','Regresi logistik'],clusters:['K-Means','DBSCAN'],network:['Aliran nilai'],graph:['Graf berbobot']}[kind];
    const plots=labels.map(title=>{
      const box=tag('div',null,'ex-plot'),caption=tag('p','');charts.append(box);box.append(tag('h3',title));
      const svg=svgNode(box,'svg',{viewBox:'0 0 336 236',role:'img','aria-label':title+(net?'':' · gunakan tombol panah untuk memindahkan pilihan')});
      if(!net){svg.setAttribute('tabindex','0');bind(svg);}
      box.append(caption);return {svg,caption};
    });
    function drawNetwork(svg,caption){
      const {values,edges,output}=M.network(s);
      // Reserve the top strip for the layer names even with all five neurons.
      const cx=l=>26+284*l/(values.length-1),cy=(l,i)=>126+(i-(values[l].length-1)/2)*42;
      const selected=edges.find(e=>e.id===s.edge);
      for(const e of edges.filter(e=>e.i>=0).sort((a,b)=>Number(a===selected)-Number(b===selected))){
        segment(svg,cx(e.l-1),cy(e.l-1,e.i),cx(e.l),cy(e.l,e.j),e===selected?gold:'var(--border)',e===selected?4:1.5);
      }
      values.forEach((layer,l)=>{
        svgNode(svg,'text',{x:cx(l),y:15},l===0?'X':l===values.length-1?'Y':'H'+l);
        layer.forEach((v,i)=>{
          const x=cx(l),y=cy(l,i),active=selected.l===l&&selected.j===i;
          svgNode(svg,'rect',{x:x-25,y:y-14,width:50,height:28,rx:9,fill:active?'var(--accent-tint)':'var(--bg-raised)',stroke:active?'var(--accent-line)':blue});
          svgNode(svg,'text',{x,y:y+4},fmt(v));
        });
      });
      caption.textContent='Keluaran Y = '+fmt(output)+' · '+edges.length+' parameter termasuk bias.';
      summary.textContent='Kontribusi terpilih = '+fmt(selected.input)+' × '+fmt(selected.weight)+' = '+fmt(selected.input*selected.weight)+'. Angka dalam kotak menunjukkan nilai setelah aktivasi, kecuali masukan.';
    }
    function dot(svg,p,i,color,square=false,label=''){
      const x=X(p.x),y=Y(p.y),r=graph?12:6;
      if(i===s.pick)svgNode(svg,'circle',{cx:x,cy:y,r:r+3,fill:'none',stroke:ink,'stroke-width':1.8});
      svgNode(svg,square?'rect':'circle',{...(square?{x:x-r,y:y-r,width:2*r,height:2*r}:{cx:x,cy:y,r}),fill:color,stroke:ink,'data-point':i});
      if(label)svgNode(svg,'text',{x,y:y+4,style:'fill:var(--on-data)'},label);
    }
    function drawGraph(svg,caption){
      const answers=methods.map(m=>M.search(s.points,s.edges,s.start,s.goal,m));
      const active=answers[methods.indexOf(s.method)],path=active.path;
      const ids=s.edges.map((_,i)=>i).sort((i,j)=>Number(path.includes(s.edges[i][0])&&path.includes(s.edges[i][1]))-Number(path.includes(s.edges[j][0])&&path.includes(s.edges[j][1])));
      const links=ids.map(i=>s.edges[i]).map(([a,b,w])=>{
        const p=s.points[a],q=s.points[b];
        const hit=path.some((v,i)=>v===a&&path[i+1]===b||v===b&&path[i+1]===a);
        segment(svg,X(p.x),Y(p.y),X(q.x),Y(q.y),hit?'var(--accent-line)':'var(--text-muted)',hit?4:1.4);
        return name(a)+'–'+name(b)+' = '+w;
      });
      s.points.forEach((p,i)=>dot(svg,p,i,blue,false,name(i)));
      caption.textContent=links.length?'Biaya · '+links.join('  /  '):'Graf belum memiliki sisi.';
      methods.forEach((m,i)=>{
        const {visited,path,cost}=answers[i],row=tag('p','',m===s.method?'ex-selected':'');
        row.append(tag('strong',m+' · '),document.createTextNode((path.length?path.map(name).join(' → ')+' · '+(path.length-1)+' sisi · biaya '+cost:'Tidak terhubung')+' · Kunjungan '+visited.map(name).join(' → ')));
        summary.append(row);
      });
    }
    function render(){
      const points=s.points;
      summary.replaceChildren();
      const fit=kind==='regression'&&M.regression(points);
      const models=kind==='classification'&&M.classify(points,s.k);
      plots.forEach(({svg,caption},index)=>{
        svg.replaceChildren();
        if(net)return drawNetwork(svg,caption);
        if(!points.length){caption.textContent='Tambahkan titik pertama atau pulihkan contoh.';return;}
        if(graph)return drawGraph(svg,caption);
        const predict=models&&(index?models.logistic:models.knn);
        if(predict){
          // Combine same-colour cells into two SVG paths for fast dragging.
          const areas=['',''];
          for(let i=0;i<30;i++)for(let j=0;j<20;j++){
            const cls=Number(predict({x:(i+.5)/3,y:(j+.5)/2})>=.5);
            areas[cls]+='M'+(18+10*i)+' '+(208-10*j)+'h10v10h-10Z';
          }
          areas.forEach((d,j)=>svgNode(svg,'path',{fill:colors[j],opacity:.25,d}));
        }
        for(let t=0;t<=10;t+=2){
          segment(svg,X(t),18,X(t),218,'var(--border)');
          segment(svg,18,Y(t),318,Y(t),'var(--border)');
          svgNode(svg,'text',{x:X(t),y:233},t);
          svgNode(svg,'text',{x:8,y:Y(t)+3},t);
        }
        if(fit){
          const slope=index?0:fit.slope,b=index?fit.y:fit.intercept;
          const estimate=x=>slope*x+b;
          const ends=slope?[-b/slope,(10-b)/slope].map(v=>Math.max(0,Math.min(v,10))):[0,10];
          points.forEach(p=>segment(svg,X(p.x),Y(p.y),X(p.x),Y(Math.max(0,Math.min(10,estimate(p.x)))),'var(--text-muted)'));
          segment(svg,...ends.flatMap(x=>[X(x),Y(estimate(x))]),blue,2.5);
          caption.textContent=(index?'ŷ = '+fmt(b):fit.unique?'ŷ = '+fmt(slope)+'x '+(b<0?'− ':'+ ')+fmt(Math.abs(b)):'Kemiringan tidak unik. Gunakan rata-rata y.')+' · MSE '+fmt(index?fit.baseline:fit.mse);
        }
        if(predict){
          const correct=points.filter(p=>Number(predict(p)>=.5)===p.label).length;
          caption.textContent=(index?'Ambang 0,5':'k efektif '+models.count)+' · Benar pada data latih '+correct+'/'+points.length;
        }
        const cluster=kind==='clusters'&&(index?M.dbscan(points,s.eps):M.kmeans(points,s.k));
        points.forEach((p,i)=>{
          const id=cluster?cluster.labels[i]:predict?p.label:0;
          if(id===-1){
            svgNode(svg,'circle',{cx:X(p.x),cy:Y(p.y),r:8,fill:'var(--bg-raised)',stroke:i===s.pick?ink:'none','data-point':i});
            svgNode(svg,'text',{x:X(p.x),y:Y(p.y)+4},'×');
          }else dot(svg,p,i,colors[id%4],predict?id===1:!!(cluster&&id%2));
        });
        if(cluster){
          if(index)caption.textContent=cluster.n+' kelompok · '+cluster.labels.filter(l=>l<0).length+' titik derau';
          else{
            cluster.centers.forEach(p=>svgNode(svg,'text',{x:X(p.x),y:Y(p.y)+5,class:'ex-plus'},'+'));
            caption.textContent=cluster.centers.length+' pusat · '+(cluster.centers.length<s.k?'Koordinat unik kurang dari k.':'Jarak Euclidean');
          }
          caption.textContent+=' · Kelompok tiap titik sesuai urutan input · '+cluster.labels.map(l=>l<0?'×':l+1).join(', ');
        }
      });
      if(!net&&!graph&&points.length){
        summary.textContent=points.length+' titik · '+(models?'Nilai latih mencakup titik itu sendiri. Tambahkan kedua kelas untuk membandingkan batas.':'Koordinat pilihan ('+fmt(points[s.pick].x)+', '+fmt(points[s.pick].y)+').');
      }
    }
    function refresh(){
      tools.replaceChildren();edit.replaceChildren();notice.textContent='';
      if(net)netControls();else pointControls();
      render();
    }
    window.KupasState.register('explore',{getState:()=>s,setState:v=>{s=v;refresh();}});
    document.getElementById('reset-controls')?.addEventListener('click',reset.onclick);
    refresh();
  };
})();
