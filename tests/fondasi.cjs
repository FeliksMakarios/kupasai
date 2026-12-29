'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname,'..');
const html = fs.readFileSync(path.join(root,'fondasi/index.html'),'utf8');
const code = fs.readFileSync(path.join(root,'assets/js/fondasi.js'),'utf8');
const {window} = new JSDOM(html,{runScripts:'outside-only',url:'https://naturalis-lingua.github.io/fondasi/#vektor'});
window.eval(code);
const get = id=>window.document.getElementById(id);
const input = get('parameter');
function visit(name) {
  window.history.replaceState({},'', '#'+name);
  window.dispatchEvent(new window.Event('hashchange'));
}
const expected = {
  vektor:5, matriks:1, 'produk-titik':-2, transformasi:4, eigen:3, svd:2, fungsi:14, turunan:-4,
  parsial:12, gradien:6.25, rantai:12, distribusi:.2646, bersyarat:.75, bayes:.5, ekspektasi:2.4,
  varians:6, kovarians:1, korelasi:0.654654, sampel:4, interval:9.8, entropi:.811278,
  'entropi-silang':1, kl:.961079, informasi:.278072, python:6, numpy:12, pandas:3, tensor:12
};
assert.equal(get('area').options.length,6);
// Compare every displayed sample with an alternative calculation, including
// numerical derivatives, centered moments and direct enumeration of outcomes.
const mean = a=>a.reduce((s,x)=>s+x,0)/a.length;
const centered = a=>a.map(v=>v-mean(a));
const covariance = (x,y)=>mean(centered(x).map((v,i)=>v*centered(y)[i]));
const variance = x=>covariance(x,x);
const derivative = (f,x)=>(f(x+1e-4)-f(x-1e-4))/2e-4;
const info = (p,q=p)=>[p,1-p].reduce((s,v,i)=>s-(v?v*Math.log(i?1-q:q)/Math.LN2:0),0);
const reference = {
  vektor:x=>Math.sqrt(x*x+9), matriks:x=>(2*x+6)-(x+8), 'produk-titik':x=>2*x-4,
  transformasi:x=>Math.abs(x)*2, eigen:x=>2+x, svd:x=>Math.sqrt(16+x*x-Math.max(x*x,16)),
  fungsi:x=>3*x+2, turunan:x=>derivative(v=>(v-3)**2,x),
  parsial:y=>derivative(v=>v*v*y+y*y,2), gradien:a=>(3-6*a)**2+(4-8*a)**2,
  rantai:x=>derivative(v=>(2*v+1)**2,x),
  distribusi:p=>Array.from({length:16},(_,i)=>i.toString(2).padStart(4,'0'))
    .filter(bits=>bits.split('1').length===3)
    .reduce((sum,bits)=>sum+[...bits].reduce((acc,b)=>acc*(b==='1'?p:1-p),1),0),
  bersyarat:k=>k/20, bayes:k=>.9*k/(.9*k+.1*(100-k)), ekspektasi:p=>8*p+1-p,
  varians:d=>variance([5-d,5,5+d]), kovarians:y=>covariance([-1,0,1],[2,4,y]),
  korelasi:y=>covariance([-1,0,1],[-1,y,1])/Math.sqrt(variance([-1,0,1])*variance([-1,y,1])),
  sampel:n=>Math.sqrt(144/n), interval:n=>(50+19.6/Math.sqrt(n))-(50-19.6/Math.sqrt(n)),
  entropi:p=>info(p), 'entropi-silang':q=>info(.8,q),
  kl:q=>.8*Math.log2(.8/q)+.2*Math.log2(.2/(1-q)),
  informasi:p=>[p/2,(1-p)/2,p/2,(1-p)/2].reduce((sum,v)=>sum+(v?v*Math.log2(v/.25):0),0),
  python:k=>2**(k+1)-2, numpy:k=>k+2*k+3*k, pandas:k=>k<=50?4:k<=70?3:k<=90?1:0,
  tensor:i=>i
};
const names=Object.keys(expected);
let count=0;
for (const [i,name] of names.entries()) {
  visit(name);
  assert.equal(get('unit').value,name);
  assert.equal(get('forward').getAttribute('href'),names[i+1]?'#'+names[i+1]:'/trek-belajar/');
  assert.equal(get('back').getAttribute('href'),i?'#'+names[i-1]:null);
  assert.match(get('reading').href,/^https:\/\//);
  assert(fs.existsSync(path.join(root,get('application').pathname,'index.html')));
  const answer = get('answer').textContent;
  assert(Math.abs(Number(answer.replace(',','.'))-expected[name])<.00001,name+' '+answer);
  const bars = get('plot').children;
  assert.equal(bars.length,Math.round((input.max-input.min)/input.step)+1);
  for (let j=0;j<bars.length;j++) {
    input.value=(Number(input.min)+j*Number(input.step)).toFixed(3);
    input.dispatchEvent(new window.Event('input'));
    assert(bars[j].classList.contains('selected'),name+'/'+j);
    assert.equal(get('plot').querySelectorAll('.selected').length,1);
    const value=Number(input.value);
    const actual=Number(get('answer').textContent.replace(',','.'));
    assert(Math.abs(actual-reference[name](value))<.00001,name+'/'+value+' returned '+actual);
    if(name==='tensor'){
      const indices=get('expression').textContent.match(/t\[(\d+), (\d+), (\d+)\]/);
      const [a,b,c]=indices.slice(1).map(Number);
      assert(a<2 && b<3 && c<4 && (a*3+b)*4+c===value);
    }
    assert.doesNotMatch(get('expression').textContent,/NaN|undefined|Infinity/);
    count++;
  }
  get('restore').click();
  assert.equal(get('answer').textContent,answer);
}
visit('no-such-id');
assert.equal(get('unit').value,'vektor');
window.close();
console.log('Fondasi:',names.length,'units and',count,'slider settings passed.');
