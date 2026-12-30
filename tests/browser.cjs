/* Full-site regression checks, served under the real GitHub Pages base path. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright':'playwright');
const root=path.resolve(__dirname,'..');
const AxeBuilder=require('@axe-core/playwright').default;
const reports=path.join(root,'test-results');fs.mkdirSync(reports,{recursive:true});const accessibility=[];
const visual=require('./visual-audit.cjs').create(reports);
function pages(p){return fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||e.name==='node_modules'?[]:e.isDirectory()?pages(path.join(p,e.name)):e.name==='index.html'?[path.relative(root,path.join(p,e.name))]:[])}
(async()=>{
 const server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'');
  let file=path.resolve(root,relative||'index.html');
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)){res.writeHead(404,{'Content-Type':'text/html'});fs.createReadStream(path.join(root,'404.html')).pipe(res);return;}
  res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.png')?'image/png':file.endsWith('.json')?'application/json':'application/octet-stream');fs.createReadStream(file).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']}).catch(error=>{server.close();throw error;});
 const context=await browser.newContext();
 const page=await context.newPage();
 // Theme switches must not reload the page: a marker on window survives only without a reload.
 async function toggleTheme(){
  const before=await page.locator('html').getAttribute('data-theme');
  await page.evaluate(()=>{window.__sameDocument=true;});
  await page.locator('#theme-toggle').click();
  await page.waitForFunction(b=>document.documentElement.getAttribute('data-theme')!==b&&!document.documentElement.hasAttribute('data-rerendering'),before);
  assert.equal(await page.evaluate(()=>window.__sameDocument===true),true,`Theme switch reloaded ${current}`);
  return before;
 }const errors=[];let current='',checks=0;
 page.on('pageerror',e=>errors.push(`${current}: ${e.message}`));
 page.on('console',e=>{if(e.type()==='error')errors.push(`${current}: ${e.text()}`);});
 try {
  for(const file of pages(root)){
   current=file;await page.setViewportSize({width:1280,height:900});await page.goto(base+file);
   await page.evaluate(async()=>{
     await Promise.all([500,600,800].map(w=>document.fonts.load(w+' 16px "Inter Display"')));
     await document.fonts.ready;
   });
   assert(await page.evaluate(()=>getComputedStyle(document.body).fontFamily.includes('Inter Display') &&
     [500,600,800].every(weight=>document.fonts.check(weight+' 16px "Inter Display"'))),file);
   for(const width of [1280,768,390,320]){
    await page.setViewportSize({width,height:844});
    const tabs=await page.locator('.tab-btn').all();
    if(!tabs.length)await visual.scan(page,file,width);
    for(const tab of tabs){await tab.click({force:true});assert.equal(await tab.getAttribute('aria-selected'),'true',file);checks++;await visual.scan(page,file,width);if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)) errors.push(`Overflow: ${file} / ${await tab.getAttribute('data-tab')} / ${width}`);}
    if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)) errors.push(`Horizontal page overflow: ${file} at ${width}`);
   }
   const reflection=page.locator('#reflection');if(await reflection.count()){await page.locator('[data-tab="eksperimen"]').click();await reflection.fill('Catatan uji tema');}
   const active=(await page.locator('.tab-btn.active').count())?await page.locator('.tab-btn.active').getAttribute('data-tab'):null;
   const before=await toggleTheme();
   assert.notEqual(await page.locator('html').getAttribute('data-theme'),before,file);
   if(active)assert.equal(await page.locator('.tab-btn.active').getAttribute('data-tab'),active,file);
   if(await reflection.count())assert.equal(await reflection.inputValue(),'Catatan uji tema',file);
  }
  visual.check();
  current='Fondasi';
  await page.goto(base+'fondasi/#gradien');
  assert.equal(await page.locator('#unit').inputValue(),'gradien');
  const startValue=await page.locator('#parameter').inputValue();
  await page.locator('#parameter').press('End');
  await page.locator('#restore').click();
  assert.equal(await page.locator('#parameter').inputValue(),startValue);
  await page.locator('#forward').click();
  await page.waitForFunction(()=>document.querySelector('#unit').value==='rantai');
  current='glossary and citations';
  await page.goto(base+'glosarium/');
  assert.equal(await page.locator('#terms article:visible').count(),Math.min(10,require('../scripts/glossary.json').filter(x=>x.term.startsWith('A')).length));
  await page.setViewportSize({width:1280,height:800});
  const brand=page.locator('.navbar-brand');
  const colors=()=>brand.evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el.querySelector('span')).color]);
  await page.mouse.move(900,350);
  const original=await colors();
  await brand.hover();
  await page.waitForFunction(expected=>getComputedStyle(document.querySelector('.navbar-brand')).color===expected,original[1]);
  assert.deepEqual(await colors(),original.reverse());
  await page.locator('#initials button[value=""]').click();
  assert.equal(await page.locator('#terms article:visible').count(),10);
  assert.equal(await page.locator('#terms').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2);
  await page.locator('#term-pages button').last().click();
  assert.equal(await page.locator('#term-pages [aria-current]').innerText(),String(Math.ceil(require('../scripts/glossary.json').length/10)));
  await page.locator('#term-search').fill('precision');
  assert.equal(await page.locator('#terms article:visible').count(),2);
  await page.locator('#terms article:visible a').first().click();
  await page.locator('a.citation').first().click();
  assert(await page.locator('.reading-list li:target').isVisible());
  current='Neural Network Playground';
  await page.goto(base+'ml-lanjut/optimizer/');
  const pg=page.locator('#playground');
  assert.equal(await pg.locator('.pg-model').count(),2);
  await pg.getByLabel('Dataset',{exact:true}).selectOption('Spiral');
  await pg.getByRole('button',{name:'+1 epoch'}).click();
  await pg.getByRole('button',{name:'Simpan sesi'}).click();
  await page.reload();
  await pg.getByRole('button',{name:'Pulihkan sesi'}).click();
  assert.equal(await pg.getByLabel('Dataset',{exact:true}).inputValue(),'Spiral');
  assert.match(await pg.locator('.pg-epoch').innerText(),/Epoch 1 /);
  await pg.getByRole('button',{name:'+1 epoch'}).click();
  assert.match(await pg.locator('.pg-epoch').innerText(),/Epoch 2 /);
  await pg.getByLabel('Dataset',{exact:true}).selectOption('Buatan sendiri');
  await pg.getByRole('button',{name:'Tambah titik'}).click();
  await pg.getByLabel('Kelas titik').selectOption('B');
  await pg.locator('.pg-map').first().click({position:{x:64,y:60}});
  await pg.getByRole('button',{name:'+1 epoch'}).click();
  assert.match(await pg.locator('.pg-epoch').innerText(),/Epoch 1 .*2 latih/);
  await page.goto(base+'nlp/viterbi/');
  const sliderAB=page.locator('#lab-variable');
  await sliderAB.fill('7');
  await page.getByRole('button',{name:'Simpan konfigurasi'}).click();
  await page.reload();
  await page.getByRole('button',{name:'Pulihkan konfigurasi'}).click();
  assert.equal(await sliderAB.inputValue(),'7');
  await page.getByRole('button',{name:'Hapus konfigurasi'}).click();
  current='Eksplorasi langsung';
  await page.goto(base+'ml/linear-regression/');
  const panel=page.locator('#eksplorasi');
  const plot=panel.locator('svg').first();
  const readFit=()=>panel.locator('.ex-plot p').first().innerText();
  const initialFit=await readFit();
  await plot.scrollIntoViewIfNeeded();
  const point=await plot.locator('[data-point="0"]').boundingBox();
  await page.mouse.move(point.x+point.width/2,point.y+point.height/2);
  await page.mouse.down();
  await page.mouse.move(point.x+30,point.y-65,{steps:4});
  await page.mouse.up();
  assert.notEqual(await readFit(),initialFit);
  const moved=await readFit();
  await toggleTheme();
  assert.equal(await readFit(),moved);
  await plot.press('ArrowRight');
  assert.notEqual(await readFit(),moved);
  await panel.getByText('Kosongkan',{exact:true}).click();
  assert.equal(await plot.locator('[data-point]').count(),0);
  await plot.click({position:{x:65,y:45}});
  assert.equal(await plot.locator('[data-point]').count(),1);
  await page.goto(base+'ml/knn/');
  await panel.getByText('Ganti kelas',{exact:true}).click();
  assert.equal(await panel.locator('rect[data-point="0"]').count(),2);
  await page.goto(base+'ml/clustering/');
  await panel.getByLabel('Kelompok K-Means').selectOption('3');
  assert.equal(await panel.locator('.ex-plus').count(),3);
  await page.goto(base+'ml-lanjut/forward-propagation/');
  await panel.getByLabel('Lapisan tersembunyi').selectOption('3');
  await panel.getByLabel('Neuron per lapisan').selectOption('5');
  assert.equal(await panel.locator('svg rect').count(),18);
  for (const width of [320,1280]) {
    await page.setViewportSize({width,height:844});
    const gap = await plot.evaluate(svg=>{
      const headings = [...svg.querySelectorAll('text')].filter(node=>/^(X|Y|H[1-3])$/.test(node.textContent));
      const boxes = [...svg.querySelectorAll('rect')];
      return Math.min(...boxes.map(node=>node.getBoundingClientRect().top)) -
        Math.max(...headings.map(node=>node.getBoundingClientRect().bottom));
    });
    assert(Number.isFinite(gap) && gap>=4,'Judul lapisan terlalu dekat dengan neuron pada lebar '+width);
  }
  await panel.getByLabel('Koneksi').selectOption('4/-1/0');
  const beforeWeight=await readFit();
  await panel.getByLabel('Bobot atau bias').fill('-3');
  assert.notEqual(await readFit(),beforeWeight);
  await page.goto(base+'kecerdasan-komputasional/a-star/');
  const pathSummary=panel.locator('.ex-selected');
  assert.match(await pathSummary.innerText(),/biaya 6/);
  await panel.getByLabel('Ujung kedua').selectOption('4');
  await panel.getByLabel('Biaya sisi').fill('1');
  await panel.getByText('Tambah sisi',{exact:true}).click();
  assert.match(await pathSummary.innerText(),/biaya 1 /);
  await panel.getByText('Hapus sisi',{exact:true}).click();
  assert.match(await pathSummary.innerText(),/biaya 6/);
  current='Simulasi bertahap';
  await page.goto(base+'nlp/transformer/');
  const sentence=page.locator('.motion input[type=text]');
  await sentence.fill('Saya melihat bulan');
  await page.locator('.motion input[type=checkbox]').check();
  await page.locator('.motion-grid button').nth(1).click();
  await toggleTheme();
  assert.equal(await sentence.inputValue(),'Saya melihat bulan');
  assert.equal(await page.locator('.motion-grid button[aria-pressed=true]').innerText(),'2 · melihat');
  assert.equal(await page.locator('.motion-grid .is-row').last().innerText(),'×');
  await sentence.fill('  ');
  assert(await page.locator('.motion .viz-play').isDisabled());
  await page.goto(base+'nlp/rag-berbukti/');
  await page.locator('#lab-evidence').uncheck();
  for(let j=0;j<4;j++)await page.locator('.motion .viz-next').click();
  assert((await page.locator('.motion-note').innerText()).includes('Tidak ada bukti'));
  await page.locator('#lab-evidence').check();
  assert(await page.locator('.motion .viz-prev').isDisabled());
  current='NLP series';
  await page.goto(base+'nlp/top-p/');
  await page.locator('#lab-variable').fill('14');
  assert.equal(await page.locator('.nlp-steps .chip-row:last-child .chip').count(),2);
  await page.locator('#lab-variable').fill('15');
  assert.equal(await page.locator('.nlp-steps .chip-row:last-child .chip').count(),3);
  current='ML series';
  await page.goto(base+'ml/statistika/');
  await page.locator('#lab-variable').fill('20');
  assert((await page.locator('#lab-result').innerText()).includes('6'));
  await page.locator('#lab-reset').click();
  assert.equal(await page.locator('#lab-variable').inputValue(),'12');
  assert.equal(await page.locator('#lab-figure svg').count(),1);
  assert.equal(await page.locator('#lab-figure circle').count(),42);
  current='audit regressions';await page.goto(base+'ml-lanjut/object-detection/');
  const expectedIoU=['0.829','0.354','0.000'];
  for(let i=0;i<3;i++){await page.locator('.iou-preset-btn').nth(i).click();assert((await page.locator('#iou-verdict').innerText()).includes(expectedIoU[i]));}
  await page.goto(base+'nlp/ner/');assert((await page.locator('#subword-row').innerText()).includes('<s>'));
  await page.goto(base+'nlp/transformer/');const block=page.locator('#full-plot rect[role="button"]').nth(2);await block.focus();await page.keyboard.press('Enter');
  const hint=await page.locator('#full-hint').innerText();await toggleTheme();assert.equal(await page.locator('#full-hint').innerText(),hint);
  assert.equal(await page.locator('#concept-checks fieldset').count(),0);
  await page.goto(base+'ml-lanjut/regularization/');await page.locator('[data-tab="dropout"]').click();await page.locator('#dropout-regenerate').click();
  const mask=await page.locator('#dropout-mask-demo circle').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('stroke-dasharray')));await toggleTheme();assert.deepEqual(await page.locator('#dropout-mask-demo circle').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('stroke-dasharray'))),mask);
  await page.goto(base+'ml/evaluasi-model/laboratorium/?tab=uji');await page.locator('input[name="concept-0"][value="false"]').check();await page.locator('input[name="concept-1"][value="true"]').check();
  for(const [index,choice] of (await page.evaluate(()=>{const t=window.KupasCatalog.find(t=>t.slug==='ml/evaluasi-model');return t.choices.concat(t.cases)})).entries())await page.locator('input[name="concept-'+(index+2)+'"][value="'+choice[2]+'"]').check();
  for(const [i,value] of ['0,75','0.6'].entries()){
   const form=page.locator('#concept-checks form').nth(i);
   await form.locator('input').fill(value);
   await form.locator('button').click();
  }
  assert((await page.locator('#quiz-status').innerText()).includes('selesai'));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('nl-review:ml/evaluasi-model')).stage),0);
  await page.locator('#bookmark-topic').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('nl-bookmark:ml/evaluasi-model')),'1');
  await page.goto(base+'nlp/rag-berbukti/');await page.locator('#lab-evidence').uncheck();assert((await page.locator('#lab-result').innerText()).includes('tidak dapat menjawab'));
  // Empty and object-key strings must be finite, never a perfect empty BLEU score.
  await page.goto(base+'nlp/summarization/');
  await page.locator('[data-tab="metrics"]').click();
  await page.locator('#bleu-candidate').fill('');await page.locator('#bleu-reference').fill('');
  await page.locator('#smooth-toggle-btn').click();
  assert.equal(await page.locator('#bleu-metrics strong').last().innerText(),'0.000');
  await page.locator('#bleu-candidate').fill('constructor constructor');await page.locator('#bleu-reference').fill('constructor constructor');
  assert(!/NaN|Infinity/.test(await page.locator('#bleu-metrics').innerText()));
  current='RNN playback';
  await page.goto(base+'nlp/rnn/');
  const playback=page.locator('#tab-forward .viz-play');
  const firstStep=await page.locator('#step-indicator').innerText();
  await playback.click();
  await page.waitForFunction(first=>document.querySelector('#step-indicator').innerText!==first,firstStep);
  await playback.click();
  assert.equal(await playback.innerText(),'Putar');
  await page.locator('#tab-forward .viz-reset').click();
  assert.equal(await page.locator('#step-indicator').innerText(),firstStep);
  if(await page.evaluate(()=>document.fullscreenEnabled)){
    const expand=page.locator('#tab-forward .viz-expand');
    await expand.click();
    await page.waitForFunction(()=>!!document.fullscreenElement);
    await expand.click();
    await page.waitForFunction(()=>!document.fullscreenElement);
  }
  await page.locator('#step-next').click();await page.locator('#step-next').click();
  const step=await page.locator('#step-indicator').innerText();
  current='rnn theme';await toggleTheme();
  assert.equal(await page.locator('#step-indicator').innerText(),step);
  // Switching back rebuilds again from the same inputs.
  await toggleTheme();assert.equal(await page.locator('#step-indicator').innerText(),step);
  await page.goto(base+'nlp/question-answering/');await page.locator('#qa-best-span').click();
  assert((await page.locator('#qa-answer-box').innerText()).includes('6000 hours'));
  await page.locator('#qa-no-answer').click();assert((await page.locator('#qa-answer-box').innerText()).includes('Who manufactured'));
  // Learning notes survive a fresh visit, not only a theme switch.
  current='ml/pandas';await page.goto(base+'ml/pandas/laboratorium/?tab=panduan');await page.locator('#reflection').fill('Catatan tersimpan');
  await page.goto(base+'ml/pandas/laboratorium/?tab=panduan');assert.equal(await page.locator('#reflection').inputValue(),'Catatan tersimpan');
  await page.locator('#reflection').fill('');
  // Notes from the previous single-page URLs remain available in the new companion space.
  await page.evaluate(()=>{localStorage.removeItem('kupasai-reflection:/kupasai/nlp/ner/');localStorage.setItem('kupasai-reflection:/kupasai/nlp/ner/index.html','Catatan sebelum pemisahan');});
  await page.goto(base+'nlp/ner/laboratorium/?tab=panduan');assert.equal(await page.locator('#reflection').inputValue(),'Catatan sebelum pemisahan');
  await page.setViewportSize({width:320,height:844});
  assert.equal(await page.locator('#reflection').evaluate(el=>getComputedStyle(el).resize),'vertical');
  await page.locator('#reflection').evaluate(el=>{el.style.width='2000px';el.style.height='2000px';});
  assert(await page.locator('#reflection').evaluate(el=>{const box=el.getBoundingClientRect(),panel=el.closest('.learning-aid').getBoundingClientRect();return box.right<=panel.right&&box.bottom<=panel.bottom&&box.height<=384;}));
  await page.setViewportSize({width:1280,height:900});
  await page.goto(base+'trek-belajar/');assert.equal(await page.locator('#track-plan').isVisible(),false);
  await page.screenshot({animations:'disabled',path:path.join(reports,'trek-belajar-pilih-profil.png'),fullPage:true});
  for(const role of ['mahasiswa','pemula','praktisi']){
   await page.locator('input[value="'+role+'"]').check();assert(await page.locator('#track-plan').isVisible());
   assert((await page.locator('#track-topics .topic-entry').count())>0);
   assert.equal(await page.locator('#course-picker').isVisible(),role==='mahasiswa');
   await toggleTheme();assert(await page.locator('input[value="'+role+'"]').isChecked());
  }
  await page.locator('input[value="mahasiswa"]').check();await page.locator('#track-course').selectOption('nlp');
  assert.equal(await page.locator('#track-topics .topic-entry').count(),require('../scripts/fields.json').nlp.length);
  await page.reload();assert.equal(await page.locator('#track-course').inputValue(),'nlp');
  await page.locator('#topic-search').fill('tidak-ada-topik-ini');assert.equal(await page.locator('#topic-results .topic-entry').count(),0);
  await page.locator('#topic-search').fill('attention');assert((await page.locator('#topic-results .topic-entry').count())>0);
  await page.goto(base+'nlp/');await page.getByRole('link',{name:'Laboratorium Pendamping',exact:true}).first().click();assert(page.url().includes('/laboratorium/'));
  await page.getByRole('link',{name:'Kembali ke Materi Belajar'}).click();assert(!page.url().includes('/laboratorium/'));assert.equal(await page.locator('#reflection').count(),0);
  // The gradient grows from a dash into a vector as backpropagation progresses.
  current='Autograd gradients';await page.goto(base+'nlp/autograd/');
  for(let step=1;step<=6;step++){
    await page.locator('#step-next').click();
    if(step<2)continue;
    const fit=await page.locator('#graph-plot .node-grad').evaluateAll(nodes=>
      nodes.some(n=>n.textContent.includes('[')) && nodes.every(n=>{
        const box=n.parentElement.querySelector('.node-box').getBoundingClientRect();
        const label=n.getBoundingClientRect();
        return label.left>=box.left+2 && label.right<=box.right-2;
      }));
    assert(fit,'Vektor gradien keluar dari kotak pada langkah '+step);
  }
  // Phone-width diagrams keep their text readable and scroll inside their own box.
  await page.setViewportSize({width:390,height:844});current='pemodelan-pencarian mobile';
  await page.goto(base+'kecerdasan-komputasional/pemodelan-pencarian/');
  const routes=await page.locator('#robot-graph').evaluate(svg=>{
    const nodes=Array.from(svg.querySelectorAll('.graph-node'), n=>n.transform.baseVal.getItem(0).matrix);
    const edges=Array.from(svg.querySelectorAll('.graph-edge'));
    return edges.length && edges.some(e=>e.hasAttribute('marker-end')) && edges.every(edge=>{
      for(let k=0;k<=edge.getTotalLength();k++){
        const p=edge.getPointAtLength(k);
        if(nodes.some(n=>Math.hypot(p.x-n.e,p.y-n.f)<32))return false;
      }
      return true;
    });
  });
  assert(routes,'Garis dan panah harus berhenti di luar simpul robot');
  await page.locator('[data-tab="peta"]').click();
  const smallest=await page.evaluate(()=>{const svg=document.querySelector('.tab-content.active svg');const k=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;return Math.min(...[...svg.querySelectorAll('text')].filter(t=>t.textContent.trim()).map(t=>parseFloat(getComputedStyle(t).fontSize)*k));});
  assert(smallest>=7.5,`Diagram text too small on phones: ${smallest}px`);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  // Numbers in lab tables are never split across lines on phones; a wide table scrolls in its own box.
  current='lab table mobile';await page.goto(base+'nlp/rnn/laboratorium/');
  const split=await page.evaluate(()=>[...document.querySelectorAll('main td,main th')].filter(c=>{const t=c.textContent.trim();if(!t||/\s/.test(t))return false;const r=document.createRange();r.selectNodeContents(c);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size>1;}).map(c=>c.textContent.trim()));
  assert.deepEqual(split,[]);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  // Enrichment topics draw a diagram that fits the phone without sideways scrolling.
  for(const slug of ['ml/evaluasi-model','ml-lanjut/optimizer','nlp/tokenisasi-indonesia','nlp/rag-berbukti','nlp/evaluasi-generatif']){
   current=slug+' figure';await page.goto(base+slug+'/');
   const fig=await page.evaluate(()=>{const f=document.getElementById('lab-figure'),svg=f.querySelector('svg');return {marks:f.querySelectorAll('svg circle,svg polyline,.chip,.bar-row').length,caption:!!f.querySelector('figcaption').textContent.trim(),fits:!svg||svg.getBoundingClientRect().width<=f.clientWidth+1};});
   assert(fig.marks>0&&fig.caption&&fig.fits,`${slug}: ${JSON.stringify(fig)}`);
  }
  current='evaluasi-model figure follows the threshold';await page.goto(base+'ml/evaluasi-model/');
  const wrongBefore=await page.locator('#lab-figure .fig-wrong').count();await page.locator('#lab-threshold').fill('0.9');
  assert.equal(wrongBefore,3);assert.equal(await page.locator('#lab-figure .fig-wrong').count(),2);
  // Transformer encoder and decoder diagrams keep labels at a readable size on desktop.
  await page.setViewportSize({width:1280,height:900});current='transformer diagrams';await page.goto(base+'nlp/transformer/');
  for(const [tab,id,next] of [['encoder','encoder-plot','enc-next'],['decoder','decoder-plot','dec-next']]){
   await page.locator('[data-tab="'+tab+'"]').click();
   for(let step=0;step<5;step++){
    const fit=await page.evaluate(id=>{const svg=document.getElementById(id),vb=svg.viewBox.baseVal,k=svg.getBoundingClientRect().width/vb.width,b=svg.getBBox();
     return {smallest:Math.min(...[...svg.querySelectorAll('text')].filter(t=>t.textContent.trim()).map(t=>parseFloat(getComputedStyle(t).fontSize)*k)),inside:b.x>=vb.x&&b.y>=vb.y&&b.x+b.width<=vb.x+vb.width&&b.y+b.height<=vb.y+vb.height};},id);
    assert(fit.smallest>=10,`${id} step ${step+1}: labels ${fit.smallest}px`);assert(fit.inside,`${id} step ${step+1}: drawing outside its frame`);
    if(await page.locator('#'+next).isDisabled())break;await page.locator('#'+next).click();
   }
  }
  // The NMS diagram keeps its full size beside its controls on desktop.
  await page.setViewportSize({width:1280,height:900});current='object-detection nms';
  await page.goto(base+'ml-lanjut/object-detection/');await page.locator('[data-tab="nms"]').click();
  assert((await page.locator('#nms-canvas').boundingBox()).width>=500);await page.locator('[data-tab="iou"]').click();
  assert((await page.locator('#iou-canvas').boundingBox()).width>=450);await page.setViewportSize({width:390,height:844});
  // Home: search hands over to the learning tracks, topic counts are shown, and the resume card follows progress.
  current='about disclosure';
  await page.goto(base+'tentang/');
  assert.equal(await page.locator('.about-topics details:not([open])').count(),5);
  const summary = page.locator('#pengguna summary');
  await summary.focus();await page.keyboard.press('Enter');
  assert(await page.locator('#pengguna dl').isVisible());
  await summary.click();assert(!(await page.locator('#pengguna dl').isVisible()));
  await page.goto(base+'tentang/#peninjauan');
  assert(await page.locator('#peninjauan p').first().isVisible());
  await page.locator('.navbar-links a[href="/"]').click();
  await page.locator('.welcome-actions a.secondary').click();
  await page.waitForURL(/progres\/\?tes=diagnostik#assessment$/);
  await page.locator('#assessment form').waitFor({state:'visible',timeout:5000});
  current='home discovery';await page.goto(base);assert.equal(await page.locator('.course-count').count(),5);
  assert((await page.locator('.course-count[data-course="nlp"]').innerText()).startsWith(require('../scripts/fields.json').nlp.length+' '));
  const rail=page.locator('#course-list');
  const waitCard=async index=>page.waitForFunction(i=>{
    const box=document.querySelector('#course-list');
    return Math.abs(box.children[i].getBoundingClientRect().left-box.getBoundingClientRect().left)<2;
  },index);
  for(const [width,visible] of [[390,1],[1280,2]]){
    await page.setViewportSize({width,height:844});
    await rail.evaluate(el=>el.scrollLeft=0);await waitCard(0);
    const cards=await rail.locator('a').evaluateAll(links=>links.map(link=>link.getBoundingClientRect().top));
    assert.equal(new Set(cards).size,1);
    await page.locator('.course-arrow.next').click();await waitCard(1);
    await page.locator('.course-arrow.prev').click();await waitCard(0);
    await rail.locator('a').first().focus();await page.keyboard.press('End');
    await waitCard(cards.length-visible);
    await page.locator('.course-arrow.next[aria-disabled="true"]').waitFor({timeout:3000});
    assert(await rail.locator('a').last().evaluate(el=>document.activeElement===el));
    await page.keyboard.press('Home');await waitCard(0);
  }
  await page.setViewportSize({width:390,height:844});
  assert(await page.locator('#home-continue').isVisible());assert((await page.locator('#home-continue').innerText()).includes('topik selesai'));
  await page.locator('#home-search').fill('attention');await page.locator('.home-search button').click();await page.waitForURL(/trek-belajar\/\?cari=attention/);
  assert.equal(await page.locator('#topic-search').inputValue(),'attention');assert((await page.locator('#topic-results .topic-entry').count())>0);
  // Course lists show one sentence, the rest on demand, and mark finished topics.
  current='course list';await page.goto(base+'ml/');
  assert.equal(await page.locator('.topic-more[open]').count(),0);await page.locator('.topic-more summary').first().click();assert.equal(await page.locator('.topic-more[open]').count(),1);
  assert((await page.locator('.progress-summary[data-progress="ml"]').innerText()).includes('1 dari '+require('../scripts/fields.json').ml.length));
  assert.equal(await page.locator('.topic-entry[data-slug="ml/evaluasi-model"] .topic-complete').count(),1);
  // The chosen track is remembered without the address.
  current='track memory';await page.goto(base+'trek-belajar/');assert(await page.locator('input[value="mahasiswa"]').isChecked());assert.equal(await page.locator('#track-course').inputValue(),'nlp');
  assert(await page.locator('#track-progress').isVisible());
  // Guides typeset formulas and navbar labels are Indonesian.
  current='formula';await page.goto(base+'nlp/rnn/laboratorium/?tab=panduan');assert((await page.locator('.math sub').count())>=4);
  await page.setViewportSize({width:1280,height:900});await page.goto(base+'nlp/rnn/');assert.equal((await page.locator('.navbar-meta').innerText()).trim(),'Menengah · 30 menit');await page.setViewportSize({width:390,height:844});
  // The navbar stays on one row on phones; the course code moves into the page header.
  current='navbar mobile';await page.goto(base+'kecerdasan-komputasional/pemodelan-pencarian/');
  assert((await page.evaluate(()=>document.querySelector('.navbar').getBoundingClientRect().height))<=64);
  assert(await page.locator('.page-meta-mobile').isVisible());
  for(const topic of ['','progres/','progres/?mode=kelas','glosarium/', 'fondasi/#gradien','kecerdasan-komputasional/bfs/','ml/linear-regression/','ml-lanjut/forward-propagation/','nlp/masker-kausal/','ml-lanjut/optimizer/','nlp/viterbi/','ml/statistika/','ml-lanjut/dbscan/laboratorium/','nlp/','trek-belajar/?profil=mahasiswa&kuliah=nlp','nlp/transformer/','nlp/transformer/laboratorium/','tentang/','ml/evaluasi-model/','ml-lanjut/object-detection/']){
   current='accessibility '+topic;await page.goto(base+topic);
   const name=topic.replace(/[^a-z0-9-]/gi,'-')||'home';
   for(const theme of ['light','dark']){
    if(await page.locator('html').getAttribute('data-theme')!==theme)await toggleTheme();
    await page.setViewportSize({width:1280,height:900});
    await page.screenshot({animations:'disabled',path:path.join(reports,name+'-'+theme+'-desktop.png'),fullPage:true});
    assert(await page.locator('img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>0)),`Broken image: ${topic}`);
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    accessibility.push({topic,theme,violations:result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
    await page.setViewportSize({width:320,height:844});await page.screenshot({animations:'disabled',path:path.join(reports,name+'-'+theme+'-mobile.png'),fullPage:true});
   }
  }
  fs.writeFileSync(path.join(reports,'accessibility.json'),JSON.stringify(accessibility,null,2));
  for(const report of accessibility)assert.deepEqual(report.violations,[],`WCAG findings: ${report.topic}`);
  current='offline persistence';await page.goto(base+'ml/evaluasi-model/laboratorium/');
  await page.getByRole('button',{name:'Simpan halaman untuk offline'}).click();
  await page.waitForFunction(()=>document.getElementById('learning-status').textContent.includes('siap dibuka offline'));
  await context.setOffline(true);await page.reload();assert(await page.locator('#lab-result').isVisible());
  await page.locator('#lab-threshold').fill('0.9');assert((await page.locator('#lab-result').innerText()).includes('0.9'));
  await page.locator('#theme-toggle').click();assert(await page.locator('#lab-result').isVisible());
  await page.goto(base+'ml/evaluasi-model/');assert(await page.locator('#lab-figure').isVisible());await page.goto(base+'ml/');assert((await page.locator('.topic-entry').count())===require('../scripts/fields.json').ml.length);
  await page.goto(base);assert(await page.locator('.course-grid').isVisible());
  await page.goto(base+'progres/');assert(await page.locator('#start-diagnostic').isVisible());
  const unsaved=await page.goto(base+'nlp/ner/');assert.equal(unsaved.status(),503);assert((await page.locator('h1').innerText()).includes('belum disimpan'));
  errors.splice(0,errors.length,...errors.filter(e=>!(e.startsWith('offline persistence:')&&e.includes('503'))));await context.setOffline(false);
  current='expected-404';const missing=await page.goto(base+'halaman-yang-tidak-ada/');assert.equal(missing.status(),404);
  assert((await page.locator('h1').innerText()).includes('tidak ditemukan'));
  errors.splice(0,errors.length,...errors.filter(e=>!e.startsWith('expected-404:')));
  current='404';await page.goto(base+'404.html');assert((await page.locator('h1').innerText()).includes('tidak ditemukan'));
  if(process.env.REVIEW_SCREENSHOT){await page.goto(base+'nlp/transformer/');await page.setViewportSize({width:1280,height:1000});await page.screenshot({animations:'disabled',path:process.env.REVIEW_SCREENSHOT});}
  console.log(`Visited ${pages(root).length} pages, ${checks} tab transitions, desktop/mobile and theme restoration.`);
  if(errors.length)console.error(errors.join('\n'));assert.deepEqual(errors,[]);
 } catch(error) {visual.save();console.error('Failed page:',current);if(errors.length)console.error(errors.join('\n'));await page.screenshot({animations:'disabled',path:path.join(reports,'failure.png'),fullPage:true}).catch(()=>{});throw error;} finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
