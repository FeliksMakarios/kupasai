const assert=require('node:assert/strict');
const {ExtraNLP}=require('../assets/js/extra-nlp.js');
const records=require('../scripts/expansion_nlp.json');
const expected={
  'keragaman-leksikal':x=>{const n=[0,1,2,3,3,3,4,5,5][x];return [n,100*n/x];},
  'jendela-ngram':x=>[7-x,x===1?5:7-x],
  wordpiece:x=>[[3,2,2,1,1][x],+(x===3)],
  'interpolasi-ngram':x=>[.1+.05*x,.06*x],
  'emisi-hmm':x=>[.03*x,.1-.01*x,3*x/(10+2*x)],
  viterbi:x=>[Math.max(.03-.003*x,.008),Math.max(.018*x,.012)],
  'penalti-bleu':x=>{const p=x>=8?1:1/Math.exp(8/x-1);return [p,3*p/4];},
  'rouge-l':x=>{const l=[0,1,1,2,3,3,4][x];return [l,2*l/(4+x)];},
  wer:x=>[x+2,40+20*x],
  'recall-k':x=>{const count=x<3?1:x<7?2:3;return [count/3,count/x];},
  'average-precision':x=>[.25+1/x,.5],
  expectimax:x=>[1.2*x-2,4],
  'faktorisasi-bayes':x=>[.09*x,.054*x],
  marginalisasi:x=>[.2+.07*x,.09*x],
  'rantai-markov':x=>[.4+.6/2**x,.6-.6/2**x],
  'filter-hmm':x=>{const p=.2+.05*x;return [p,4*p/(1+3*p)];},
  diskonto:x=>[.08*x*x-1,3],
  'iterasi-nilai':x=>{const gap=x?2*.75**(x-1):4;return [4-gap,gap];},
  'perbaikan-kebijakan':x=>[10/(10-x),3],
  'model-transisi':x=>[x/10,.8*x-3],
  'q-learning':x=>[2+.3*x,5],
  'epsilon-greedy':x=>[1-.075*x,.025*x]
};
assert.deepEqual(Object.keys(ExtraNLP).sort(),Object.keys(expected).sort());
assert.deepEqual(Object.keys(ExtraNLP).sort(),Object.keys(records).map(k=>k.split('/')[1]).sort());
let count=0;
for(const [slug,{bounds:[lo,hi]}] of Object.entries(records)){
  const key=slug.split('/')[1];
  for(let x=lo;x<=hi;x++){
    const {metrics,detail,rows}=ExtraNLP[key](x);
    const values=Object.values(metrics),reference=expected[key](x);
    assert.equal(values.length,reference.length);
    reference.forEach((v,i)=>assert.ok(Math.abs(v-values[i])<1e-9,slug+' at '+x));
    assert.ok(rows.length&&detail&&!/NaN|undefined|Infinity/.test(JSON.stringify([detail,rows])));
    count++;
  }
}
assert.deepEqual(ExtraNLP.wordpiece(2).rows[1][1],['berma','##in']);
assert.deepEqual(ExtraNLP.wordpiece(3).rows[1][1],['[UNK]']);
assert.deepEqual(ExtraNLP['rouge-l'](6).rows[1][1],['banjir','menutup','jalan','utama']);
console.log('NLP and computational intelligence expansion: '+count+' settings passed.');
