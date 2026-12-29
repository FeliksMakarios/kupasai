const assert=require('node:assert/strict');
const {attention,decode,beam,particles,ants,evolution}=require('../assets/js/motion.js');
const {KKSeries}=require('../assets/js/kk-series.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' vs '+b);
for(const causal of [false,true]){
  const rows=attention(['aku','baca','buku'],causal);
  for(const [i,row] of rows.entries()){
    close(row.weights.reduce((a,b)=>a+b),1);
    row.weights.forEach((p,j)=>assert.equal(p===0,causal&&j>i));
  }
  close(rows[0].scores[0],Math.sqrt(2));
  close(rows[2].scores[1],10/Math.sqrt(2));
}
for(const [mode,max] of [['top-k',5],['top-p',20],['temperatur',20]]){
  for(let x=1;x<=max;x++){
    const run=decode('saya membaca',mode,x,41);
    assert.deepEqual(run,decode('saya membaca',mode,x,41));
    for(const [i,f] of run.slice(1).entries()){
      close(f.probs.reduce((a,b)=>a+b),1);
      assert.equal(f.line.at(-1),f.words[f.choice]);
      assert.equal(f.line.length,i+3);
      if(mode==='top-k')assert.equal(f.probs.length,x);
      if(mode==='top-p')assert.equal(f.probs.length,x<=8?1:x<=14?2:x<=17?3:x<=19?4:5);
    }
  }
}
close(beam(6).at(-1)[0][1],.36);
for(let seed=1;seed<=50;seed++){
  const swarm=particles(3,seed);
  const paths=ants(4,seed);
  close(paths[0].p,.5);
  for(let i=1;i<paths.length;i++){
    const prior=paths[i-1];
    close(paths[i].a,.8*prior.a+prior.n/4);
    close(paths[i].b,.8*prior.b+(8-prior.n)/2);
  }
  for(let i=1;i<swarm.length;i++){
    assert.ok(swarm[i].swarm.every(p=>p.pos>=0&&p.pos<=12));
    assert.ok(Math.abs(swarm[i].best-8)<=Math.abs(swarm[i-1].best-8));
  }
  const gen=evolution(seed);
  for(const [i,f] of gen.entries()){
    assert.equal(f.pop.length,6);
    assert.ok(f.pop.every(g=>/^[01]{8}$/.test(g)));
    if(f.cuts)f.cuts.forEach((k,j)=>assert.equal(f.pop[j+2],f.pop[j%2].slice(0,k)+f.pop[1-j%2].slice(k)));
    if(f.previous)assert.deepEqual(f.pop.slice(0,2),gen[i-1].pop.slice(0,2));
  }
}
for(const kind of ['bfs','dfs','ucs','a-star','greedy-search']){
  for(let x=1;x<=10;x++){
    const {trace,metrics}=KKSeries[kind](x);
    assert.equal(trace.frames.length,metrics.Dikunjungi??metrics.Dikeluarkan);
    assert.equal(trace.frames.at(-1).node,trace.goal??'G');
    for(const [i,f] of trace.frames.slice(1).entries()){
      assert.equal(String(trace.frames[i].pending[0]).split(' ')[0],String(f.node));
    }
  }
}
console.log('Motion: attention, token selection, search and population traces passed.');
