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
