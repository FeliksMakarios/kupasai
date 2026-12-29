const assert=require('node:assert/strict');
const {NLPSeries}=require('../assets/js/nlp-series.js');
const modules=require('../scripts/nlp_modules.json');
const sample=k=>{const mass=[0,40,70,85,95,100][k];return [k,mass,4000/mass];};
const expected={
  normalisasi:x=>[[6,6,5,5,4][x],+(x<4)],
  'jarak-edit':x=>[[4,3,2,2,1][x]],
  bpe:x=>[7-x,[1,2,3,3,3][x]],
  'bag-of-words':x=>[1+(x>=4),Number(x>=2)+(x>=5),+(x>=3)],
  'tf-idf':x=>[3-Math.log2(x),9-3*Math.log2(x)],
  bigram:x=>[x*.1,1-x*.1],
  laplace:x=>[1-(x-1)/(x+6),1/(x+6)],
  perpleksitas:x=>[Math.log2(20/x)/2,Math.sqrt(20/x)],
  'kosinus-teks':x=>[2+x,Math.cos(Math.PI/4-Math.atan(x/2))],
  'sentimen-indonesia':x=>[[2,2,0,0,-2][x],x<2?2:0],
  'kelas-kata':x=>[5+Math.abs(x-5),5-Math.abs(x-5)],
  dependensi:x=>[x===2?0:1,[0,1,0,1,2][x]],
  masking:x=>[Math.log2(10/x)],
  'masker-kausal':x=>[x,6-x],
  temperatur:x=>{const b=2**(-10/x);return [1,b,b*b].map(v=>100*v/(1+b+b*b));},
  'top-k':sample,
  'top-p':x=>sample(x<=8?1:x<=14?2:x<=17?3:x<=19?4:5),
  'beam-search':x=>[x<5?90-9*x:5*x,x<7?90-9*x:5*x],
  'bleu-unigram':x=>[100,100*3/(x+2)],
  'potongan-rag':x=>[[3,3,4,5,8][x],[12,14,18,24,40][x]],
  mrr:x=>{const r=[0,1,.5,1/3,.25,.2][x];return [r,.5+r/3];},
  'evaluasi-indonlu':x=>[81+x,45+5*x]
};
assert.deepEqual(Object.keys(expected).sort(),Object.keys(NLPSeries).sort());
let count=0;
for(const [slug,{bounds:[lo,hi]}] of Object.entries(modules)){
  const key=slug.split('/')[1];
  for(let x=lo;x<=hi;x++){
    const {metrics,rows,detail}=NLPSeries[key](x),values=Object.values(metrics),ref=expected[key](x);
    assert.equal(ref.length,values.length);
    ref.forEach((v,i)=>assert.ok(Math.abs(v-values[i])<1e-9,slug+' '+x+' '+i));
    assert.ok(rows.length&&detail&&!/NaN|undefined|Infinity/.test(JSON.stringify([rows,detail])));
    count++;
  }
}
assert.deepEqual(NLPSeries.bpe(4).rows.at(-1)[1],['mem','bac','a']);
assert.deepEqual(NLPSeries.dependensi(4).rows[0][1],['baru','buku','membaca']);
assert.deepEqual(NLPSeries['masker-kausal'](2).rows[1][1],[1,2,'×','×','×','×']);
assert.equal(NLPSeries.normalisasi(4).rows[0][1].join(' '),'aku bisa ke solo');
console.log('NLP: '+count+' control settings passed.');
