'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const script = fs.readFileSync(require.resolve('../assets/js/assessment.js'), 'utf8');
const lessons = require('../assets/lessons.json');
const slug = 'ml/pandas';
const key = 'nl-review:' + slug;
const now = new Date();
const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
function setup({lab = false, blocked = false, classroom = false} = {}) {
  const dom = new JSDOM('<main data-mode="' + (classroom ? 'class' : 'solo') + '">' +
    (lab ? '' : '<div id="assessment"></div>') + '</main>', {
    runScripts: 'outside-only', url: 'https://example.org/progres/'
  });
  const w = dom.window;
  const d = w.document;
  w.KupasCatalog = lessons;
  const storage = w.localStorage;
  if (blocked) Object.defineProperty(w, 'localStorage', {get(){ throw Error('blocked'); }});
  w.eval(script);
  const query = selector => d.querySelector(selector);
  const send = (type,detail) => d.dispatchEvent(new w.CustomEvent(type,{detail}));
  const mode = classroom => send('nl-mode', {classroom});
  const complete = () => send('nl-quiz-complete',{slug});
  function answer(index) {
    query('input[value="' + index + '"]').click();
    query('form button').click();
    assert.ok(query('.assessment-feedback'));
    query('form button').click();
  }
  return {storage, query, mode, complete, answer, close:() => w.close()};
}
{
  const {storage, mode, complete, close} = setup({lab:true});
  mode(true);
  complete();
  assert.equal(storage.length,0);
  mode(false);
  complete();
  complete();
  assert.deepEqual(JSON.parse(storage.getItem(key)), {day,stage:0});
  storage.setItem(key, JSON.stringify({day:day-1,stage:2}));
  complete();
  assert.deepEqual(JSON.parse(storage.getItem(key)), {day:day-1,stage:2});
  close();
}
{
  const {storage,query,mode,answer,close} = setup();
  for (const type of ['diagnostic','evaluation']) {
    query('#start-' + type).click();
    for(let i=0;i<10;i++) answer(0);
    const results = JSON.parse(storage.getItem('nl-assessment:' + type));
    assert.equal(results.length,10);
    assert.ok(results.every(([,ok]) => typeof ok === 'boolean'));
    assert.equal(new Set(results.map(([id]) => lessons.find(t=>t.slug===id).field)).size,5);
    for(const [id,ok] of results) {
      assert.equal(storage.getItem('kupasai-progress:' + id),null);
      if(!ok) assert.ok(query('a[href="/' + id + '/"]'));
    }
    query('#assessment > button').click();
    assert.ok(query('details'));
  }
  const before = JSON.stringify(storage);
  mode(true);
  assert.equal(query('details'),null);
  assert.doesNotMatch(query('main').textContent,/jatuh tempo/);
  query('#start-diagnostic').click();
  for(let i=0;i<10;i++) answer(1);
  assert.equal(JSON.stringify(storage), before);
  mode(false);
  assert.ok(query('details'));
  close();
}
{
  const {storage,query,mode,answer,close} = setup();
  storage.setItem('kupasai-progress:' + slug,'complete');
  storage.setItem(key, 'not json');
  mode(false);
  assert.ok(query('#start-review'));
  const question = lessons[0].questions;
  for (const [stage, delay] of [1,3,7,14,30].entries()) {
    storage.setItem(key,JSON.stringify({day:day-delay,stage}));
    mode(false);
    query('#start-review').click();
    answer(question[stage%2][1] ? 0 : 1);
    assert.deepEqual(JSON.parse(storage.getItem(key)),{day,stage:Math.min(4,stage+1)});
    mode(false);
    assert.equal(query('#start-review'),null);
  }
  storage.setItem(key,JSON.stringify({day:day-7,stage:2}));
  mode(false);
  query('#start-review').click();
  answer(question[0][1] ? 1 : 0);
  assert.deepEqual(JSON.parse(storage.getItem(key)),{day,stage:0});
  close();
}
{
  const {query,answer,close} = setup({blocked:true});
  assert.match(query('main').textContent,/tidak tersedia/);
  query('#start-evaluation').click();
  for(let i=0;i<10;i++) answer(1);
  assert.match(query('main').textContent,/gagal disimpan/);
  close();
}
console.log('Tes diagnostik, evaluasi, rekomendasi, mode kelas dan interval uji ulang lulus.');

async function testBackup() {
  const dom = new JSDOM('<main data-topic="ml/pandas" data-space="laboratorium">' +
    '<button id="share-controls"></button><button id="reset-controls"></button>' +
    '<button id="export-notes"></button><input type="file" id="import-notes">' +
    '<textarea id="reflection"></textarea><p id="backup-status"></p></main>',
    {runScripts:'outside-only',url:'https://example.org/ml/pandas/laboratorium/'});
  const w = dom.window;
  const storage = w.localStorage;
  const byId = id => w.document.getElementById(id);
  w.KupasCatalog = lessons;
  w.eval(fs.readFileSync(require.resolve('../assets/js/catalog.js'),'utf8'));
  w.eval(script);
  const note = 'kupasai-reflection:/kupasai/ml/pandas/';
  const bookmark = 'nl-bookmark:' + slug;
  const progress = 'kupasai-progress:' + slug;
  const diagnostic = 'nl-assessment:diagnostic';
  const evaluation = 'nl-assessment:evaluation';
  const session = setup();
  for (const type of ['diagnostic','evaluation']) {
    session.query('#start-' + type).click();
    for(let i=0;i<10;i++) session.answer(0);
    session.query('#assessment > button').click();
  }
  const expected = {
    [note]:'catatan lama', [progress]:'complete', [bookmark]:'1',
    [key]:JSON.stringify({day,stage:1}),
    [diagnostic]:session.storage.getItem(diagnostic),
    [evaluation]:session.storage.getItem(evaluation)
  };
  session.close();
  for(const [k,v] of Object.entries(expected)) storage.setItem(k,v);
  storage.setItem('nl-bookmark:unknown','1');
  storage.setItem('nl-review:ml/statistika','invalid');
  storage.setItem('unrelated','private');
  let blob;
  w.URL.createObjectURL = value => {blob=value;return 'blob:backup';};
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = () => {};
  byId('export-notes').click();
  const reader = new w.FileReader();
  const payload = await new Promise(resolve=>{
    reader.onload=()=>resolve(JSON.parse(reader.result));
    reader.readAsText(blob);
  });
  assert.deepEqual(payload.entries,expected);
  const input = byId('import-notes');
  async function restore(entries) {
    const text = JSON.stringify({...payload,entries});
    Object.defineProperty(input,'files',{configurable:true,value:[{size:text.length,text:async()=>text}]});
    input.dispatchEvent(new w.Event('change'));
    await new Promise(resolve=>setImmediate(resolve));
    return byId('backup-status').textContent;
  }
  storage.clear();
  assert.match(await restore(payload.entries), /6 entri dipulihkan/);
  for(const [k,v] of Object.entries(expected)) assert.equal(storage.getItem(k),v);
  assert.equal(byId('reflection').value,expected[note]);
  storage.clear();
  storage.setItem(note,'catatan lokal');
  assert.match(await restore({[note]:'arsip',[progress]:'complete'}),/1 entri dipulihkan/);
  assert.equal(storage.getItem(note),'catatan lokal');
  assert.equal(storage.getItem(progress),'complete');
  storage.clear();
  const scores = JSON.parse(expected[diagnostic]);
  for(const [k,v] of [
    [bookmark,1],[bookmark,'0'],['nl-bookmark:unknown','1'],
    [key,'invalid'],[key,JSON.stringify({day,stage:5})],[key,JSON.stringify({day:day+1,stage:0})],
    [key,JSON.stringify({day,stage:0,extra:true})],['nl-review:unknown',expected[key]],
    [diagnostic,'[]'],[diagnostic,expected[evaluation]],[diagnostic,JSON.stringify(scores.map(([id])=>[id,1]))],
    [evaluation,JSON.stringify(scores.reverse())],['nl-assessment:other',expected[diagnostic]]
  ]) {
    assert.match(await restore({[note]:'should not write',[k]:v}),/tidak valid/);
    assert.equal(storage.length,0);
  }
  w.close();
}
testBackup().then(()=>console.log('Cadangan lama, pemulihan lengkap dan penolakan entri tidak valid lulus.'))
  .catch(error=>{console.error(error);process.exitCode=1;});
