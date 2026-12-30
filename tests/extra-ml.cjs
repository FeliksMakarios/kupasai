const assert=require('node:assert/strict');
const {ExtraML}=require('../assets/js/extra-ml.js');
const records=require('../scripts/expansion_ml.json');
// Independent closed forms in display order.
const reference={
  korelasi:x=>[Math.sqrt(3)*x/(2*Math.sqrt(x*x-x+1))],
  minmax:x=>[x/30-1/3,x<10?0:x>40?1:(x-10)/30],
  'skala-robust':x=>[x/16-1.25],
  'baseline-mayoritas':x=>[5*x,20-x],
  spesifisitas:x=>[100-5*x,5*x],
  'f-beta':x=>[.8*(16+x*x)/(16+2*x*x),8/15],
  'r-kuadrat':x=>[-3.5+1.5*x-x*x/8],
  'log-loss':x=>[Math.log(10/x),Math.log(10/(10-x))],
  'knn-berbobot':x=>[12/(12+5*x),1/3],
  silhouette:x=>[x<3?x/3-1:1-3/x],
  'elastic-net':x=>[.4*x,5-x/2,5-x/10],
  huber:x=>[.5*x*x-.5*Math.max(0,Math.abs(x)-2)**2,x*x/2],
  kuantil:x=>[Math.abs(x-6)/2+.4*(6-x),Math.abs(x-6)/2],
  brier:x=>[.75-.15*x+x*x/100,.25],
  voting:x=>[x>=5?1:2/3,(13+x)/30],
  stacking:x=>[4+x/4,2+x/2],
  'validasi-kelompok':x=>[50,700/(10+x)],
  'batch-normalization':x=>{
    const z=2*(x-3)/Math.sqrt(2*(x-3)**2+6.09);
    return [z,1+2*z];
  },
  pooling:x=>[x>6?x:6,2+x/4],
  'residual-network':x=>[2-x/2,2+x/2],
  'gradient-clipping':x=>x>=5?[3,4,5]:[.6*x,.8*x,x],
  'embedding-lookup':x=>[100*x,3*x]
};
assert.deepEqual(Object.keys(reference).sort(),Object.keys(ExtraML).sort());
assert.deepEqual(Object.keys(reference).sort(),Object.keys(records).map(k=>k.split('/')[1]).sort());
let count=0;
for(const [slug,{bounds:[lo,hi]}] of Object.entries(records)){
  const id=slug.split('/')[1];
  for(let x=lo;x<=hi;x++){
    const {metrics,detail,rows}=ExtraML[id](x);
    const expected=reference[id](x),actual=Object.values(metrics);
    assert.equal(expected.length,actual.length);
    expected.forEach((v,i)=>assert.ok(Math.abs(actual[i]-v)<1e-9,slug+' input '+x+' metric '+i));
    assert.ok(detail&&rows.length&&rows.every(([label,values])=>label&&values.length));
    count++;
  }
}
console.log('Additional ML and neural network lessons: '+count+' settings passed.');
