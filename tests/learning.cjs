require('./playground.cjs');
require('./extra-ml.cjs');
require('./extra-nlp.cjs');
require('./explore.cjs');
require('./motion.cjs');
require('./nlp-series.cjs');
require('./kk-series.cjs');
require('./ml-series.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
function load(slug,query=''){
 const dom=new JSDOM(fs.readFileSync(path.join(root,slug,'index.html'),'utf8'),{runScripts:'outside-only',url:'https://example.org/'+slug+'/'+query,pretendToBeVisual:true}),w=dom.window,errors=[];
 w.matchMedia=()=>({matches:false});w.CSS={escape:s=>s};w.URL.createObjectURL=()=> 'blob:test';w.URL.revokeObjectURL=()=>{};
 w.addEventListener('error',e=>{errors.push(e.message);e.preventDefault();});
 // Defer scripts run after non-deferred scripts, matching browser ordering.
 const scripts=[...w.document.querySelectorAll('script')].sort((a,b)=>Number(a.defer)-Number(b.defer));
 for(const script of scripts){if(script.type&&script.type!=='text/javascript')continue;const src=script.getAttribute('src');if(src&&/theme\.js|learning\.js/.test(src))continue;const code=src?fs.readFileSync(src.startsWith('/')?path.join(root,src.slice(1)):path.join(root,slug,src),'utf8'):script.textContent;vm.runInContext(code,dom.getInternalVMContext(),{filename:src||'inline'});}
 return {dom,w,d:w.document,errors};
}
{
 const {dom,d,w}=load('ml/linear-regression/laboratorium');
 const panel=d.querySelector('#extra-experiment');
 assert(panel.textContent.includes('= -24.00000'));
 const x=d.getElementById('experiment-constant');
 x.value='2';x.dispatchEvent(new w.Event('input'));
 assert(panel.textContent.includes('= 0.00000'));
 const mode=d.getElementById('experiment-predictionMode');
 mode.value='exact';mode.dispatchEvent(new w.Event('change'));
 assert(x.disabled && panel.textContent.includes('= 1.00000'));
 dom.window.close();
}
{
 const {dom,d,w}=load('ml-lanjut/regularization/laboratorium');
 const x=d.getElementById('experiment-dropProbability');
 x.value='0.5';x.dispatchEvent(new w.Event('input'));
 assert(d.querySelector('#extra-experiment').textContent.includes('0.50000 × 12.00000 ≈ 6.00000'));
 dom.window.close();
}
{
 const {dom,d,w}=load('nlp/word-embeddings/laboratorium');
 const b=d.getElementById('experiment-b');
 b.value='raja';b.dispatchEvent(new w.Event('change'));
 const cells=d.querySelectorAll('#extra-experiment tbody td:last-child');
 assert.equal(cells.length,2);
 cells.forEach(c=>assert.equal(c.textContent,'1.00000'));
 dom.window.close();
}
{
 const {dom,d}=load('ml-lanjut/object-detection');const actual=[];
 for(const button of d.querySelectorAll('.iou-preset-btn')){button.click();actual.push(Number(d.querySelector('#iou-verdict').textContent.match(/IoU = ([\d.]+)/)[1]));}
 assert.deepEqual(actual,[.829,.354,0]);d.querySelector('[data-mode="after"]').click();assert(d.querySelector('#nms-steps').textContent.includes('2 kotak dipertahankan'));d.querySelector('#nms-mixed').click();assert(d.querySelector('#nms-steps').textContent.includes('3 kotak dipertahankan'));d.querySelector('#nms-class-aware').click();assert(d.querySelector('#nms-steps').textContent.includes('2 kotak dipertahankan'));dom.window.close();
}
{
 const {dom,d}=load('nlp/ner');assert(d.querySelector('#subword-row').textContent.includes('<s>'));assert(d.querySelector('#subword-row').textContent.includes('</s>'));assert.equal(d.querySelector('#subword-row s'),null);
 d.querySelector('#seq2-container .pred-chip').click();assert(d.activeElement.matches('.pred-chip'));assert(d.querySelector('#seq-metrics').textContent.includes('Token accuracy'));dom.window.close();
}
{
 const {dom,d,w}=load('ml/evaluasi-model/laboratorium');const m=w.KupasMath;
 assert.equal(JSON.stringify(m.confusion([0,1,1],[.1,.5,.2],.5)),JSON.stringify([[1,0],[1,1]]));
 assert.equal(m.rougeL('a b c','a c').lcs,2);assert.equal(m.rougeL('','').f1,0);assert.equal(m.rougeL('a b','a b').f1,1);
 assert.equal(m.bpe('makanan')[0][1].join(''),'makanan');assert.equal(m.unigram('makanan ini').join(''),'▁makanan▁ini');
 const full=m.batchRegression('gd',.05,4),stochastic=m.batchRegression('gd',.05,1);assert.equal(full.at(-1)[4],80);assert.equal(stochastic.at(-1)[4],20);assert(full.at(-1)[3]<full[0][3]);
 assert.equal(JSON.stringify(m.wordpiece('makanan tidak qwerty')),JSON.stringify([['makanan',['makan','##an']],['tidak',['tidak']],['qwerty',['[UNK]']]]));
 const stable=m.optimize('gd',.05,20),unstable=m.optimize('gd',.2,20);assert(stable.at(-1)[3]<stable[0][3]);assert(unstable.at(-1)[3]>unstable[0][3]);
 const first=m.optimize('adam',.1,20,1);assert(Math.abs(first[1][1]-1.9)<1e-7);assert(Math.abs(first[1][2]-1.9)<1e-7);
 assert.equal(w.localStorage.getItem('kupasai-progress:ml/evaluasi-model'),null);
 d.querySelector('input[name="concept-0"][value="false"]').click();d.querySelector('input[name="concept-1"][value="true"]').click();
 // Two true/false answers are not enough: the two multiple-choice questions must be right as well.
 assert.equal(w.localStorage.getItem('kupasai-progress:ml/evaluasi-model'),null);assert.equal(d.querySelectorAll('#concept-checks fieldset').length,8);
 const choices=w.KupasCatalog.find(t=>t.slug==='ml/evaluasi-model').choices;
 d.querySelector('input[name="concept-2"][value="'+((choices[0][2]+1)%choices[0][1].length)+'"]').click();d.querySelector('input[name="concept-3"][value="'+choices[1][2]+'"]').click();
 assert.equal(w.localStorage.getItem('kupasai-progress:ml/evaluasi-model'),null);assert(d.getElementById('quiz-status').textContent.includes('3/8'));
 d.querySelector('input[name="concept-2"][value="'+choices[0][2]+'"]').click();
 const topic=w.KupasCatalog.find(t=>t.slug==='ml/evaluasi-model');
 topic.cases.forEach((c,i)=>d.querySelector('input[name="concept-'+(i+4)+'"][value="'+c[2]+'"]').click());
 const forms=d.querySelectorAll('#concept-checks form');
 for(const value of ['', 'NaN', '0,7,5','0,75']){
  forms[0].querySelector('input').value=value;
  forms[0].querySelector('button').click();
  assert(d.getElementById('result-6').textContent.startsWith(value==='0,75'?'Benar':'Masukkan'));
 }
 assert.equal(w.localStorage.getItem('kupasai-progress:ml/evaluasi-model'),null);
 forms[1].querySelector('input').value='0.6';
 forms[1].querySelector('button').click();
 assert.equal(w.localStorage.getItem('kupasai-progress:ml/evaluasi-model'),'complete');dom.window.close();
}
{
 const {dom,d,errors}=load('nlp/evaluasi-generatif','?state='+encodeURIComponent(JSON.stringify([{id:'lab-candidate',value:'does-not-exist'}])));
 assert.equal(d.querySelector('#lab-candidate').value,'faithful');assert.deepEqual(errors,[]);dom.window.close();
}
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'assets/lessons.json'),'utf8'));
// Exercise each answer key, including zero and negative values, in a fresh lab.
for(const topic of catalogue){
 const {dom,d,w,errors}=load(topic.slug+'/laboratorium','?tab=uji');
 const key='kupasai-progress:'+topic.slug;
 const values=[...topic.questions.map(q=>q[1]),...topic.choices.concat(topic.cases).map(q=>q[2])];
 // Try every distractor first. Neither a wrong answer nor its explanation
 // should be silently accepted or mark a module as complete.
 const explanations=[...topic.questions,...topic.choices,...topic.cases].map(q=>q.at(-1));
 values.forEach((v,i)=>{
  const buttons=[...d.querySelectorAll('input[name="concept-'+i+'"]')];
  const feedback=buttons[0].closest('fieldset').querySelector('.quiz-feedback');
  const wrong=buttons.filter(button=>button.value!==String(v));
  assert(wrong.length>0,topic.slug);
  for(const button of wrong){
   button.click();
   assert.equal(feedback.textContent,'Belum tepat. '+explanations[i],topic.slug);
   assert(d.getElementById('quiz-status').textContent.includes(i+'/8'),topic.slug);
   assert.equal(w.localStorage.getItem(key),null,topic.slug);
  }
  buttons.find(button=>button.value===String(v)).click();
  assert.equal(feedback.textContent,'Benar. '+explanations[i],topic.slug);
 });
 const forms=d.querySelectorAll('#concept-checks form');
 assert.equal(forms.length,2);
 forms.forEach((form,i)=>{
  assert.equal(w.localStorage.getItem(key),null);
  const input=form.querySelector('input');
  input.value=String(topic.calculations[i][1]).replace('.',',').replace('-','−');
  form.querySelector('button').click();
  assert(d.getElementById('result-'+(6+i)).textContent.startsWith('Benar.'),topic.slug);
 });
 assert.equal(w.localStorage.getItem(key),'complete');
 forms[0].querySelector('input').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert(d.getElementById('quiz-status').textContent.includes('7/8'));
 assert.equal(w.localStorage.getItem(key),'complete');
 assert.deepEqual(errors,[],topic.slug);
 dom.window.close();
}
for(const {slug:topicSlug}of catalogue)for(const slug of [topicSlug,topicSlug+'/laboratorium']){const {dom,d,w,errors}=load(slug);for(const e of d.querySelectorAll('input[type=range],input[type=number]')){for(const value of [e.min,e.max]){e.value=value;e.dispatchEvent(new w.Event('input',{bubbles:true}));}}for(const select of d.querySelectorAll('select')){for(let i=0;i<select.options.length;i++){select.selectedIndex=i;select.dispatchEvent(new w.Event('change',{bubbles:true}));}}assert.deepEqual(errors,[],slug);assert.equal(d.querySelectorAll('#concept-checks fieldset').length,slug.endsWith('/laboratorium')?8:0,slug);if(!slug.endsWith('/laboratorium'))assert.equal(d.querySelector('#reflection'),null,slug);dom.window.close();}
console.log('All visualizations and companion labs: control boundaries, IoU DOM presets, NER literal tokens, quizzes, and lab numerical invariants passed.');

// Lab links share state independently of visualization tabs.
{
 const {dom,d}=load('nlp/ner/laboratorium','?tab=panduan');
 assert.equal(d.querySelector('.tab-btn.active').dataset.tab,'eksperimen');assert.equal(d.querySelector('#tab-uji').hidden,true);
 assert(d.querySelector('#tab-eksperimen #panduan #reflection'));
 d.querySelector('#tabbtn-eksperimen').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'End',bubbles:true}));
 assert.equal(d.activeElement.id,'tabbtn-uji');assert.equal(d.querySelector('#tab-uji').hidden,false);dom.window.close();
}

{
 const {dom,d}=load('ml/logistic-regression/laboratorium','?profil=pemula');
 assert.equal(d.querySelector('.lesson-sequence a:last-child').getAttribute('href'),'/ml/evaluasi-model/?profil=pemula');
 assert.match(d.querySelector('.companion-header a:nth-of-type(2)').href,/profil=pemula/);
 dom.window.close();
}
for(const [slug,index,expected] of [['ner',2,'0.40000'],['summarization',1,'0.80000'],['question-answering',1,'0.66667']]){
 const {dom,d,w}=load('nlp/'+slug+'/laboratorium');
 const select=d.querySelector('#extra-experiment select');
 select.selectedIndex=index;
 select.dispatchEvent(new w.Event('change'));
 assert(d.querySelector('#extra-experiment table:last-of-type tbody') || d.querySelector('#extra-experiment table'));
 assert(d.querySelector('#extra-experiment').textContent.includes(expected),slug);
 dom.window.close();
}

{
 const {dom,d,w,errors}=load('glosarium');
 const input=d.querySelector('#term-search');
 const visible=()=>[...d.querySelectorAll('#terms article:not([hidden]) h2')];
 assert.equal(d.querySelectorAll('#initials button').length,27);
 assert(visible().every(el=>el.textContent.startsWith('A')));
 d.querySelector('#initials [value="B"]').click();
 const terms=require('../scripts/glossary.json');
 assert(terms.length>=200);
 assert.equal(visible().length,Math.min(10,terms.filter(x=>x.term.startsWith('B')).length));
 d.querySelector('#initials [value=""]').click();
 assert.equal(visible().length,10);
 const lastPage=Math.ceil(require('../scripts/glossary.json').length/10);
 assert.equal(d.querySelector('#term-pages').textContent,'123…'+lastPage);
 d.querySelector('#term-pages button:last-child').click();
 assert.equal(visible().at(-1),d.querySelector('#terms article:last-child h2'));
 d.querySelector('#initials [value="A"]').click();
 for(const [value,n] of [['precision',2],['Gradien',null],['tidak-ada-istilah-ini',0],['',Math.min(10,terms.filter(x=>x.term.startsWith('A')).length)]]){
  input.value=value;
  input.dispatchEvent(new w.Event('input'));
  const matches=d.querySelectorAll('#terms article:not([hidden])').length;
  if(n===null)assert(matches>=1);else assert.equal(matches,n,value);
 }
 assert.deepEqual(errors,[]);
 dom.window.close();
}
for(const suffix of ['', '/laboratorium']){
 const {dom,d,w,errors}=load('nlp/rag-berbukti'+suffix);
 const result=()=>d.getElementById('lab-result').textContent;
 assert(result().includes('Recall@2 = 1 / 1'));
 d.getElementById('lab-evidence').click();
 assert(result().includes('Recall@2 = 0 / 1'));
 const query=d.getElementById('lab-query');
 query.value='Apa jenis teleskopnya?';
 query.dispatchEvent(new w.Event('input'));
 assert(result().includes('tidak dihitung'));
 assert(!result().includes('Recall@2 ='));
 d.getElementById('lab-reset').click();
 assert(result().includes('Recall@2 = 1 / 1'));
 assert.deepEqual(errors,[]);
 dom.window.close();
}
{
 const {dom,d,w}=load('ml-lanjut/kalibrasi/laboratorium','?tab=uji');
 d.querySelector('input[name="concept-1"][value="true"]').click();
 assert(d.getElementById('quiz-status').textContent.includes('1/8'));
 const rows=w.KupasMath.optimize('gd',.1,20,2);
 assert.deepEqual([...rows].map(row=>row[2]),[2,-2,2]);
 dom.window.close();
}

// Every displayed ML chart and lab must report the same selected result.
for (const [slug,{bounds:[lo,hi,start]}] of Object.entries({...require('../scripts/ml_modules.json'), ...require('../scripts/kk_modules.json'), ...require('../scripts/nlp_modules.json'), ...require('../scripts/expansion_ml.json'), ...require('../scripts/expansion_nlp.json')})) {
 const page=load(slug),lab=load(slug+'/laboratorium');
 for (const x of [lo,start,hi]) {
  for (const {d,w} of [page,lab]) {
   const input=d.querySelector('#lab-variable');
   input.value=x;
   input.dispatchEvent(new w.Event('input'));
  }
  const selected=d=>[...d.querySelectorAll('#lab-result tbody tr')]
   .find(row=>row.cells[0].textContent.includes('(pilihan)'));
  const row=selected(page.d);
  assert.equal(row.textContent,selected(lab.d).textContent,slug);
  const labels=[...page.d.querySelectorAll('#lab-figure svg text.fig-strong[text-anchor=end]')];
  assert(labels.length>0,slug);
  assert.deepEqual(labels.map(e=>e.textContent),[...row.cells].slice(1).map(e=>e.textContent),slug);
 }
 page.dom.window.close();
 lab.dom.window.close();
}
console.log('Glossary, calibration, retrieval, GD boundary and all series chart/table pairs passed.');
