// Independent reference values for every selectable input.
const assert = require('node:assert/strict');
const {KKSeries} = require('../assets/js/kk-series.js');
const modules = require('../scripts/kk_modules.json');
const preorder = [1,2,4,8,9,5,10,11,3,6,12,13,7,14,15];
const expected = {
  bfs:x=>[x,Math.min(x,8)],
  dfs:x=>[preorder.indexOf(x)+1,Math.min(preorder.indexOf(x)+1,4)],
  ucs:x=>[Math.min(1+x,5),x<2?3:4],
  'greedy-search':x=>[1+x,3],
  'a-star':x=>[Math.min(1+x,5),x<4?3:4],
  'hill-climbing':x=>[x<4?6:9,Math.abs(x-(x<4?2:6))],
  'simulated-annealing':x=>[100/Math.exp(4/x)],
  minimax:x=>[Math.max(4,Math.min(x,8)),4],
  'alpha-beta':x=>[Math.max(4,Math.min(x,8)),x<=4?3:4],
  'pewarnaan-graf':k=>[k**3,k*(k-1)*(k-2)],
  'konsistensi-busur':x=>[x-1,6-x],
  'pembaruan-bayes':x=>[900*x/(8*x+100),9*x,100-x],
  'seleksi-roulette':x=>[100-600/(6+x),400/(6+x)],
  'pindah-silang':x=>[8-Math.abs(4-x),Math.abs(4-x)],
  'mutasi-bit':x=>[.08*x,(100-x)**8/1e14],
  pso:x=>[5-.75*x,5+.25*x],
  aco:x=>[100-400/(x+4),400/(x+4)],
  abc:x=>[6+.4*x,Math.min(9,(3+.4*x)**2)],
  'himpunan-kabur':x=>{const d=Math.min(1,Math.abs(25-x)/10);return [1-d,d];},
  mamdani:x=>Array(2).fill(Math.min(x,6)/10),
  defuzzifikasi:x=>[80-240/(6+x)]
};
const keys = obj=>Object.keys(obj).sort();
assert.deepEqual(keys(expected),keys(KKSeries));
assert.deepEqual(keys(expected),keys(modules).map(s=>s.split('/')[1]));
let count=0;
for(const [id,reference] of Object.entries(expected)){
  const [lo,hi]=modules['kecerdasan-komputasional/'+id].bounds;
  for(let x=lo;x<=hi;x++){
    const {metrics,detail}=KKSeries[id](x);
    const values=Object.values(metrics), wanted=reference(x);
    assert.equal(values.length,wanted.length);
    values.forEach((v,i)=>assert.ok(Math.abs(v-wanted[i])<1e-9,id+' at '+x+' got '+v+' expected '+wanted[i]));
    assert.ok(detail && !/NaN|undefined|Infinity/.test(detail));
    count++;
  }
}
console.log('KK: '+count+' control settings passed.');
