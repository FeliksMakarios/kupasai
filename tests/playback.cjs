// Exercise actual renderers; only the fullscreen host and the playback clock are simulated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname, '..');

async function load(slug) {
  const html = fs.readFileSync(path.join(root, slug, 'index.html'), 'utf8');
  const dom = new JSDOM(html, {url:'https://example.org/' + slug + '/', runScripts:'outside-only', pretendToBeVisual:true});
  const w = dom.window, d = w.document, errors = [];
  w.CSS = {escape:s=>s};
  w.matchMedia = () => ({matches:false});
  w.addEventListener('error', e => { errors.push(e.message); e.preventDefault(); });
  d.fullscreenEnabled = true;
  function change(element) {
    d.fullscreenElement = element;
    d.dispatchEvent(new w.Event('fullscreenchange'));
  }
  w.HTMLElement.prototype.requestFullscreen = function () { change(this); };
  d.exitFullscreen = () => change(null);
  const scripts = [...d.scripts].sort((a,b)=>Number(a.defer)-Number(b.defer));
  for (const script of scripts) {
    if (script.type && script.type !== 'text/javascript') continue;
    const src = script.getAttribute('src');
    const code = src ? fs.readFileSync(src.startsWith('/') ? path.resolve(root,src.slice(1)) : path.resolve(root,slug,src),'utf8') : script.textContent;
    vm.runInContext(code, dom.getInternalVMContext(), {filename:src||'inline'});
  }
  await new Promise(resolve => d.addEventListener('DOMContentLoaded', resolve, {once:true}));
  let timer;
  const set = w.setTimeout.bind(w), cancel = w.clearTimeout.bind(w);
  w.setTimeout = (cb,ms) => {
    if (ms < 300) return set(cb,ms);
    timer = {cb,ms};
    return timer;
  };
  w.clearTimeout = id => {
    if (timer && id === timer) timer = null;
    else cancel(id);
  };
  return {
    d,w, timer:()=>timer,
    tick() { assert(timer,slug); const {cb} = timer; timer = null; cb(); },
    close() { w.close(); assert.deepEqual(errors,[],slug); }
  };
}
let panelsChecked = 0, playersChecked = 0;
async function test(slug) {
  const page = await load(slug);
  const {d,w} = page;
  const panels = d.querySelectorAll('.viz-main');
  assert(panels.length || slug.endsWith("laboratorium"));
  panelsChecked += panels.length;
  for (const panel of panels) {
    const tab = panel.closest('[role="tabpanel"]');
    if (tab) d.getElementById(tab.getAttribute('aria-labelledby')).click();
    const fullscreen = panel.querySelector('.viz-expand');
    fullscreen.click();
    assert.equal(d.fullscreenElement,panel);
    assert.equal(fullscreen.getAttribute('aria-pressed'),'true');
    fullscreen.click();
    assert.equal(d.fullscreenElement,null);
    for (const play of panel.querySelectorAll('.viz-play')) {
      playersChecked++;
      const row = play.parentElement;
      const indicator = panel.querySelector('.step-controls span');
      const slider = panel.querySelector('input[type=range]');
      const read = () => indicator?.textContent ?? slider?.value ?? row.querySelector('span').textContent;
      const before = read();
      play.click();
      assert.equal(play.textContent,'Jeda',slug);
      const speed = row.querySelector('select');
      const delay = page.timer().ms;
      speed.value = '2';
      speed.dispatchEvent(new w.Event('change',{bubbles:true}));
      assert.equal(page.timer().ms,delay/2);
      page.tick();
      assert.notEqual(read(),before,slug);
      if (page.timer()) play.click();
      assert.equal(play.textContent,'Putar',slug);
      assert(!page.timer());
      const reset = row.querySelector('.viz-reset,#lab-reset');
      reset.click();
      assert.equal(read(),before,slug);
      play.click();
      for (let i=0; i<101 && page.timer(); i++) page.tick();
      assert(!page.timer(),slug);
      assert.equal(play.textContent,'Putar',slug);
      const prev = row.querySelector('.viz-prev') || panel.querySelector('[id$="-prev"]');
      const last = read();
      prev.click();
      assert.notEqual(read(),last,slug);
      reset.click();
      play.click();
      w.dispatchEvent(new w.Event('pagehide'));
      assert(!page.timer());
      if (tab) {
        play.click();
        d.querySelector('.tab-btn:not(.active)').click();
        assert(!page.timer());
        d.getElementById(tab.getAttribute('aria-labelledby')).click();
      }
    }
  }
  if (slug.endsWith('pemodelan-pencarian')) {
    assert.equal(d.querySelectorAll('#robot-graph .viz-current').length,1);
    assert.equal(d.querySelectorAll('#kendi-grid rect.viz-current').length,1);
  }
  if (slug.endsWith('laboratorium')) assert(!d.querySelector('.viz-tools'));
  page.close();
}

(async () => {
  for (const slug of Object.values(require('../scripts/fields.json')).flat()) await test(slug);
  await test('ml/knn/laboratorium');
  assert(panelsChecked >= 256 && playersChecked >= 157);
  console.log(panelsChecked + ' panels and ' + playersChecked + ' players passed fullscreen and playback checks.');
})().catch(err=>{console.error(err);process.exitCode=1;});
