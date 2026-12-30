'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const catalog = require('../assets/lessons.json');
const source = fs.readFileSync(require.resolve('../assets/js/dashboard.js'), 'utf8');

function setup(query, prepare) {
  const { window: w } = new JSDOM('<main class="dashboard"><div id="dashboard"></div><div id="assessment"></div></main>', {
    url: 'https://example.org/progres/' + query, runScripts: 'outside-only'
  });
  w.KupasCatalog = JSON.parse(JSON.stringify(catalog));
  prepare(w);
  w.eval(source);
  return w;
}

const first = catalog[0].slug;
const note = '<img src=x>catatan pribadi';
const w = setup('', win => {
  const store = win.localStorage;
  store.setItem('kupasai-reflection:/kupasai/' + first + '/index.html', note);
  store.setItem('kupasai-progress:' + first, 'complete');
  store.setItem('kupasai-last', JSON.stringify({ slug: first, lab: true, track: '?profil=mahasiswa&kuliah=ml&ignore=1' }));
  win.KupasCatalog.at(-1).title = ' =1+2,"abc"';
});
const $ = sel => w.document.querySelector(sel);
const click = text => [...w.document.querySelectorAll('button')].find(b => b.textContent === text).click();
const change = (sel, value, type = 'change') => {
  $(sel).value = value;
  $(sel).dispatchEvent(new w.Event(type));
};
assert.equal($('main').dataset.mode, 'solo');
assert.equal($('progress').value, 1);
assert.equal($('.db-panel a').pathname, '/' + first + '/laboratorium/');
assert.equal($('.db-panel a').search, '?profil=mahasiswa&kuliah=ml');
assert.equal($('.db-note').textContent, note);
assert.equal($('img'), null);
click('Tandai');
assert.equal(w.localStorage.getItem('nl-bookmark:' + first), '1');
change('select[aria-label="Status"]', 'saved');
assert.equal(w.document.querySelectorAll('article').length, 1);
click('Hapus penanda');
assert.equal($('article'), null);
change('select[aria-label="Status"]', '');
click('Berikutnya →');
assert.equal($('article h3').textContent, catalog[6].title);
change('input', 'PRIBADI', 'input');
assert.equal($('article h3').textContent, catalog[0].title);
const child = catalog.find(t => t.requires.includes(first));
change('#peta-topik select', child.slug);
click(catalog[0].title);
assert.equal($('.db-current h3').textContent, catalog[0].title);
click(child.title);
assert.equal($('.db-current h3').textContent, child.title);
let csv;
w.URL.createObjectURL = blob => { csv = blob.parts.join(''); return 'blob:report'; };
w.Blob = class { constructor(parts) { this.parts = parts; } };
w.HTMLAnchorElement.prototype.click = () => {};
click('Unduh CSV');
assert.equal(csv.split('\r\n').length, catalog.length + 1);
assert.ok(csv.includes("' =1+2," + '""abc""'));
assert.ok(!csv.includes(note));
w.dispatchEvent(new w.Event('beforeprint'));
assert.equal(w.document.querySelectorAll('tbody tr').length, catalog.length);
assert.ok(!$('table').textContent.includes(note));
let active;
w.document.addEventListener('nl-mode', e => { active = e.detail.classroom; });
assert.equal($('h1').textContent,'Progres Belajar - Mode Mandiri');
click('Ubah ke Mode Kelas');
assert.equal($('h1').textContent,'Progres Belajar - Mode Kelas');
assert.equal(active, true);
assert.equal(w.location.search, '?mode=kelas');
assert.equal($('main').dataset.mode, 'class');
assert.ok($('.db-discussion'));
assert.equal($('.db-note,table,input,article'), null);
w.dispatchEvent(new w.Event('storage'));
assert.ok(!$('#dashboard').textContent.includes(note));
click('Ubah ke Mode Mandiri');
assert.equal($('h1').textContent,'Progres Belajar - Mode Mandiri');
assert.equal(active, false);
assert.equal($('.db-note').textContent, note);
w.close();

for (const query of ['', '?mode=kelas']) {
  let reads = 0;
  const win = setup(query, view => Object.defineProperty(view, 'localStorage', {
    get() { reads++; throw Error('blocked'); }
  }));
  if (query) assert.equal(reads, 0);
  else assert.ok(win.document.body.textContent.includes('tidak tersedia'));
  assert.ok(win.document.querySelector('.db-current'));
  win.close();
}
console.log('Progres, catatan, penanda, peta, laporan dan privasi kelas lulus.');
