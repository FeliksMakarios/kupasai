const assert=require('node:assert/strict');
const {MLSeries}=require('../assets/js/ml-series');
const modules=require('../scripts/ml_modules.json');
const samples={
 statistika:[20,6,3],peluang:[4,20,20],'vektor-matriks':[4,10,10],
 'pembagian-data':[25,110,50,40],imputasi:[20,4,8],standardisasi:[6,-2,.3],
 encoding:[1,1,0,0],'galat-regresi':[4,7/3,Math.sqrt(7),7],knn:[4,2,2],
 'precision-recall':[2,.8,.8,.8],'validasi-silang':[80,80,74,86],
 'bias-varians':[8,0,8/3,8/3],jarak:[0,3,3],ridge:[4,3,1.5],
 lasso:[3,3,0,0],polinomial:[3,7,16],svm:[4,1,0],'kernel-rbf':[0,1,1,1],
 bagging:[15,11,10,1],adaboost:[20,Math.log(2),2,.5],
 'gradient-boosting':[50,7,5,12],pca:[0,900/13,100,100],
 'seleksi-fitur':[2,1,2],dbscan:[1,1,2,2],hierarkis:[9,3,6,9],
 gmm:[5,.5,.5],anomali:[9,3.5,3],'pencarian-parameter':[2,6,30,31],
 'kurva-belajar':[75,33,20],kalibrasi:[50,80,50,30],
 'biaya-kelas':[3,19,19],permutasi:[90,-5],pdp:[8,16,0,8],'validasi-waktu':[8,9,10,2]
};
assert.equal(Object.keys(modules).length,34);
for(const [slug,{bounds:[lo,hi]}] of Object.entries(modules)){
 const k=slug.split('/')[1],model=MLSeries[k];
 const [x,...expected]=samples[k],actual=Object.values(model(x));
 assert.equal(actual.length,expected.length);
 expected.forEach((v,i)=>assert(Math.abs(v-actual[i])<1e-9,k));
 for(let t=lo;t<=hi;t++){
  const values=Object.values(model(t));
  assert(values.every(Number.isFinite),k);
  if(k==='bias-varians')assert(Math.abs(values[0]+values[1]-values[2])<1e-9);
  if(k==='dbscan')assert.equal(values.reduce((a,b)=>a+b),5);
  if(k==='gmm')assert(Math.abs(values[0]+values[1]-1)<1e-9);
 }
}

// Compare each control position with definitions independent of the display model.
for (const [slug,{bounds:[lo,hi]}] of Object.entries(modules)) {
 const kind = slug.split('/')[1];
 for (let x=lo; x<=hi; x++) {
  const [a,b,c] = Object.values(MLSeries[kind](x));
  const close = (v,w) => assert(Math.abs(v-w)<1e-9,slug+' at '+x);
  switch(kind) {
   case 'precision-recall': close(c,2*a*b/(a+b)); break;
   case 'pembagian-data': close(a+b+c,200); break;
   case 'statistika': close(b,[1,2,3,4,x].sort((p,q)=>p-q)[2]); break;
   case 'galat-regresi': close(b*b,c); assert(b>=a-1e-9); break;
   case 'standardisasi': close(a*2+10,x); close(b*20,x); break;
   case 'adaboost': close(b*c,1); close(x*b,(100-x)*c); break;
   case 'gradient-boosting': close(a+b,c); break;
   case 'permutasi': close(a+x,85); break;
   case 'pdp': close(c,(a+b)/2); break;
   case 'pca': assert(a<=b && b<=c && c===100); break;
   case 'knn': close(a+b,x); break;
   case 'kernel-rbf': assert(1>=a && a>=b && b>=c && c>0); break;
   case 'kalibrasi': close(c,Math.abs(a-b)); break;
   case 'validasi-waktu': close(b-a+1,2); close(b+c,12); break;
  }
 }
}

// Reconstruct the numerical examples from the data in the lesson prompts.
// These checks cover every integer control value, including both endpoints.
const average=xs=>xs.reduce((a,b)=>a+b)/xs.length;
const sq=x=>x*x;
const references={
 statistika(x){const xs=[1,2,3,4,x];return [average(xs),xs.sort((a,b)=>a-b)[2]];},
 peluang:x=>[100*(x/20),100*(x/(x+16))],
 'vektor-matriks':x=>[[3,1],[1,2]].map(row=>row[0]*2+row[1]*x),
 'pembagian-data'(x){const test=200*.2,valid=200*x/100;return [200-test-valid,valid,test];},
 imputasi:x=>[average([2,4,6]),average([2,4,6,x])],
 standardisasi:x=>[(x-10)/2,(x-0)/(20-0)],
 encoding:x=>[1,2,3].map(j=>Number(x===j)),
 'galat-regresi'(x){
  const errors=[1,-2,x], mse=average(errors.map(sq));
  return [average(errors.map(Math.abs)),Math.sqrt(mse),mse];
 },
 knn(x){const labels='ABBAABA'.slice(0,x);return ['A','B'].map(c=>labels.split(c).length-1);},
 'precision-recall'(x){
  const precision=8/(8+x), recall=8/10;
  return [precision,recall,2/(1/precision+1/recall)];
 },
 'validasi-silang'(x){const scores=[80,86,74,x];return [average(scores),Math.min(...scores),Math.max(...scores)];},
 'bias-varians'(x){
  const predictions=[4,6,x],mu=average(predictions);
  return [sq(mu-6),average(predictions.map(sq))-sq(mu),average(predictions.map(y=>sq(y-6)))];
 },
 jarak:x=>[Math.sqrt(sq(3)+sq(x)),Math.abs(3)+Math.abs(x)],
 ridge(x){
  // One observation (2,6) has the specified sufficient statistics.
  const slope=w=>2*2*(w*2-6)+2*x*w;
  return [6/2,-slope(0)/(slope(1)-slope(0))];
 },
 lasso(x){
  // For integral x and integral initial coefficients the optimum is integral.
  return [6,3,1].map(w=>{
   const loss=t=>sq(w-t)/2+x*Math.abs(t);
   return Array.from({length:13},(_,n)=>n-6).reduce((a,b)=>loss(a)<loss(b)?a:b);
  });
 },
 polinomial:x=>[1+2*x,sq(x+1)],
 svm:x=>[x-3,x>=4?0:1-(x-3)],
 'kernel-rbf':x=>[.1,.5,1].map(gamma=>Math.exp(-gamma)**sq(x)),
 bagging(x){const pred=average([8,10,x]);return [pred,10,Math.abs(pred-10)];},
 adaboost(x){
  const error=x/100, factor=Math.sqrt((1-error)/error);
  return [Math.log(factor),factor,1/factor];
 },
 'gradient-boosting'(x){const update=6*(x/100);return [4+update,12-(4+update),12];},
 pca(x){const v=[9,4,x];return [1,2,3].map(k=>100*v.slice(0,k).reduce((a,b)=>a+b)/(9+4+x));},
 'seleksi-fitur'(x){const excluded=[0,2,5].filter(v=>v<=x).length;return [3-excluded,excluded];},
 dbscan(x){
  // For points [0,1,2,6,10], neighborhoods use closed balls including the centre.
  if(x===1)return [1,2,2];
  if(x<4)return [3,0,2];
  return [4,1,0];
 },
 hierarkis(x){
  const distances=[0,2].flatMap(a=>[5,x].map(b=>Math.abs(b-a)));
  return [Math.min(...distances),average(distances),Math.max(...distances)];
 },
 gmm(x){
  // Equal priors and common variance 4 give log posterior odds (5 - x).
  const p=1/(1+Math.exp(x-5));
  return [p,1-p];
 },
 anomali(x){
  const d=[2,3,5,6].map(v=>Math.abs(v-x));
  return [Math.min(...d.slice(1).map((v,i)=>(d[i]+v)/2)),3];
 },
 'pencarian-parameter':x=>[x*3,x*3*5,x*3*5+1],
 'kurva-belajar':x=>[98-65,95-x],
 kalibrasi:x=>[.8*100,x,100*Math.abs(x/100-.8)],
 'biaya-kelas':x=>[4+5*x,16+1*x],
 permutasi:x=>[100*(.85-x/100)],
 pdp:x=>[2*x,16-2*x,average([2*x,16-2*x])],
 'validasi-waktu'(x){
  const remaining=Array.from({length:12},(_,i)=>i+1).slice(x);
  return [remaining[0],remaining[1],remaining.slice(2).length];
 }
};
let checkedSettings=0;
for(const [slug,{bounds:[lo,hi]}] of Object.entries(modules)){
 const key=slug.split('/').at(-1);
 for(let x=lo;x<=hi;x++){
  const actual=Object.values(MLSeries[key](x)),expected=references[key](x);
  assert.equal(actual.length,expected.length,slug);
  expected.forEach((v,i)=>assert(Math.abs(actual[i]-v)<=1e-10*Math.max(Math.abs(v),Number.MIN_VALUE),
    slug+' at '+x+', output '+i+': expected '+v+', got '+actual[i]));
  checkedSettings++;
 }
}
console.log('Reference checks passed for '+checkedSettings+' control settings across '+Object.keys(modules).length+' modules.');
