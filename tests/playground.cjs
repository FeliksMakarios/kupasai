/* Independent finite differences, optimizer updates, holdout isolation and UI. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const M=require('../assets/js/playground.js');
function close(a,b,eps=1e-6){assert.ok(Math.abs(a-b)<eps,a+' vs '+b);}
for(const depth of [0,1,2,3])for(const activation of ['tanh','ReLU']){
  const model=M.init({...M.defaults,depth,width:4,activation},'SGD');
  const point={x:.35,y:-.92,label:0},raw=M.trace(model,point);
  for(const [j,layer] of model.layers.entries())for(let i=0;i<layer.w.length;i++){
    const old=layer.w[i],h=1e-5;
    layer.w[i]=old+h;const plus=M.trace(model,point).loss;
    layer.w[i]=old-h;const minus=M.trace(model,point).loss;
    layer.w[i]=old;
    close(raw.g[j][i],(plus-minus)/(2*h));
  }
}
{
  const train=[{x:.5,y:1,label:1,validation:false}],cfg={...M.defaults,depth:0};
  const session=M.start(cfg,train);
  for(const net of session.nets)net.layers[0].w.fill(0);
  M.advance(session);
  const [sgd,adam]=session.nets;
  close(sgd.layers[0].w[0],.25*cfg.lr);
  close(adam.layers[0].w[0],cfg.lr*.25/(.25+1e-8));
}
for(const dataset of ['XOR','Lingkaran','Spiral']){
  const cfg={...M.defaults,dataset},data=M.sample(cfg);
  assert.equal(data.filter(p=>p.validation).length,32);
  const changed=data.map(p=>p.validation?{...p,label:1-p.label}:p);
  const a=M.start(cfg,data),b=M.start(cfg,changed);
  assert.deepEqual(a.nets[0].layers,a.nets[1].layers);
  M.advance(a);M.advance(b);
  assert.deepEqual(a.nets.map(n=>n.layers),b.nets.map(n=>n.layers));
  for(let j=1;j<40;j++)M.advance(a);
  for(const n of a.nets){
    assert(n.history.at(-1).train.loss<n.history[0].train.loss);
    assert.equal(n.history.length,41);
    assert.equal(n.step,320);
  }
  const saved=M.restore(JSON.parse(JSON.stringify(a)));
  M.advance(saved);M.advance(a);assert.deepEqual(saved,a);
  assert.throws(()=>M.restore({...saved,count:501}));
}
{
  const dom=new JSDOM('<main><section id="playground" hidden></section></main>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://example.org/'});
  const w=dom.window,p=w.document.querySelector('section');
  w.eval(fs.readFileSync(require.resolve('../assets/js/playground.js'),'utf8'));
  w.mountPlayground(p);
  const click=name=>[...p.querySelectorAll('button')].find(b=>b.textContent===name).click();
  const select=(name,value)=>{
    const node=p.querySelector('select[aria-label="'+name+'"]');
    node.value=value;node.dispatchEvent(new w.Event('change'));
  };
  click('+1 epoch');click('Simpan sesi');click('Atur ulang');
  assert.match(p.querySelector('.pg-epoch').textContent,/Epoch 0 /);
  click('Pulihkan sesi');
  assert.match(p.querySelector('.pg-epoch').textContent,/Epoch 1 /);
  select('Dataset','Buatan sendiri');
  click('Tambah titik');select('Kelas titik','B');click('Tambah titik');
  click('+1 epoch');
  assert.match(p.querySelector('.pg-epoch').textContent,/Epoch 1 .*2 latih/);
  select('Optimizer','Adam');
  assert.equal(p.querySelectorAll('.pg-model').length,1);
  w.close();
}
console.log('Playground: gradients, holdout isolation, optimizer updates, training and session restore passed.');
