(function () {
  'use strict';
  const root = document.getElementById('dashboard');
  if (!root) return;
  const main = root.closest('main');
  const topics = window.KupasCatalog || [];
  if (!topics.length) {
    root.textContent = 'Katalog belum dapat dimuat. Coba muat ulang halaman.';
    return;
  }
  const fields = {
    ml: 'Pengantar Pemelajaran Mesin',
    'ml-lanjut': 'Pemelajaran Mesin Lanjut',
    'kecerdasan-komputasional': 'Kecerdasan Komputasional',
    'deep-learning': 'Pemelajaran Mendalam',
    nlp: 'Pemrosesan Bahasa Alami'
  };
  const bySlug = new Map(topics.map(t => [t.slug, t]));
  const size = 6;
  let classroom = new URL(location.href).searchParams.get('mode') === 'kelas';
  let records = [], page = 1;
  let unavailable = false;

  function el(tag, text, style) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (style) node.className = style;
    return node;
  }
  function button(label, action) {
    const b = el('button', label);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }
  function link(label, href) {
    const a = el('a', label);
    a.href = href;
    return a;
  }
  function select(label, pairs) {
    const node = el('select');
    node.setAttribute('aria-label', label);
    for (const [value, name] of pairs) node.add(new Option(name, value));
    return node;
  }
  function get(key) {
    if (classroom || unavailable) return null;
    try { return localStorage.getItem(key); }
    catch (_) { unavailable = true; return null; }
  }
  function record(topic) {
    const key = 'kupasai-reflection:/kupasai/' + topic.slug + '/';
    return {
      topic,
      done: get('kupasai-progress:' + topic.slug) === 'complete',
      saved: get('nl-bookmark:' + topic.slug) === '1',
      note: get(key) || get(key + 'index.html') || ''
    };
  }
  function lastTopic() {
    try {
      const last = JSON.parse(get('kupasai-last'));
      const topic = bySlug.get(last?.slug);
      if (!topic) return;
      const params = new URLSearchParams(last.track || '');
      const role = params.get('profil');
      const track = new URLSearchParams();
      if (role === 'mahasiswa' && params.get('kuliah') === topic.field) {
        track.set('profil', role);
        track.set('kuliah', topic.field);
      } else if (window.NaturalisPaths?.[role]?.slugs?.includes(topic.slug)) {
        track.set('profil', role);
      }
      return { topic, lab: last.lab === true, query: track.toString() ? '?' + track : '' };
    } catch (_) { /* Ignore invalid resume data. */ }
  }

  const header = el('div', null, 'db-row');
  const mode = button('', () => {
    classroom = !classroom;
    const url = new URL(location.href);
    if (classroom) url.searchParams.set('mode', 'kelas');
    else url.searchParams.delete('mode');
    history.replaceState(history.state, '', url);
    init();
    mode.focus();
  });
  const title = el('h1');
  header.append(title, mode);
  const intro = el('p');
  const summary = el('section', null, 'db-panel');
  const map = el('section', null, 'db-panel');
  map.id = 'peta-topik';
  const picker = select('Pilih topik pada peta', topics.map(t => [t.slug, t.title]));
  picker.addEventListener('change', () => drawMap(bySlug.get(picker.value)));
  const path = el('div', null, 'db-path');
  path.setAttribute('aria-live', 'polite');
  map.append(el('h2', 'Peta prasyarat'), el('p', 'Pilih topik atau ikuti salah satu cabang untuk menjelajahi kaitannya.'), picker, path);
  function branch(title, adjacent, empty) {
    const box = el('div');
    box.append(el('h3', title));
    if (!adjacent.length) box.append(el('p', empty));
    for (const t of adjacent) box.append(button(t.title, () => {
      drawMap(t);
      picker.focus();
    }));
    return box;
  }
  function drawMap(t) {
    picker.value = t.slug;
    const center = el('div', null, 'db-current');
    center.append(el('h3', t.title), el('p', t.outcome));
    if (!classroom) center.append(link('Materi Belajar →', '/' + t.slug + '/'));
    path.replaceChildren(
      branch('Prasyarat', t.requires.map(s => bySlug.get(s)).filter(Boolean), 'Bekal awal · ' + t.prerequisite),
      center,
      branch('Topik lanjutan', topics.filter(next => next.requires.includes(t.slug)), 'Tidak ada penerus langsung.')
    );
    if (classroom) {
      center.append(link('Ke asesmen ↓', '#assessment'));
      const [question, options, answer, explanation] = t.cases[0];
      const reveal = el('details');
      reveal.append(el('summary', 'Bahas jawaban'), el('p', options[answer] + ' — ' + explanation));
      const discussion = el('div', null, 'db-discussion');
      discussion.append(el('h3', 'Diskusi kelas'), el('p', question));
      const choices = el('ol');
      options.forEach(option => choices.append(el('li', option)));
      discussion.append(choices, reveal);
      path.append(discussion);
    }
  }

  const library = el('section', null, 'db-panel');
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Cari judul atau isi catatan';
  search.setAttribute('aria-label', search.placeholder);
  const field = select('Bidang', [['', 'Semua bidang'], ...Object.entries(fields)]);
  const filter = select('Status', [['', 'Semua topik'], ['done', 'Selesai'], ['todo', 'Belum selesai'], ['saved', 'Ditandai'], ['note', 'Ada catatan']]);
  const controls = el('div', null, 'db-controls');
  controls.append(search, field, filter);
  const count = el('p');
  count.setAttribute('role', 'status');
  count.tabIndex = -1;
  const list = el('div');
  const pager = el('div', null, 'db-row');
  library.append(el('h2', 'Topik dan catatan saya'), controls, count, list, pager);
  search.addEventListener('input', () => showPage(1));
  for (const control of [field, filter]) control.addEventListener('change', () => showPage(1));

  function row({ topic: t, note, done, saved }) {
    const article = el('article');
    const target = '/' + t.slug + '/';
    const actions = el('div', null, 'db-row');
    const mark = button(saved ? 'Hapus penanda' : 'Tandai', () => {
      if (classroom) return;
      try {
        if (saved) localStorage.removeItem('nl-bookmark:' + t.slug);
        else localStorage.setItem('nl-bookmark:' + t.slug, '1');
      } catch (_) {
        count.textContent = 'Penanda tidak dapat disimpan di peramban ini.';
        return;
      }
      refresh();
      (list.querySelector('[data-mark="' + t.slug + '"]') || count).focus();
    });
    mark.dataset.mark = t.slug;
    mark.setAttribute('aria-label', mark.textContent + ' · ' + t.title);
    actions.append(link('Materi Belajar', target), link('Laboratorium Pendamping', target + 'laboratorium/'),
      button('Lihat peta', () => { drawMap(t); picker.focus(); }), mark);
    article.append(el('h3', t.title), el('p', fields[t.field] + ' · ' + t.minutes + ' menit · ' + (done ? 'Selesai' : 'Belum selesai')), actions);
    if (note.trim()) {
      const details = el('details');
      details.append(el('summary', 'Catatan saya'), el('p', note, 'db-note'), link('Edit di laboratorium', target + 'laboratorium/#panduan'));
      article.append(details);
    }
    return article;
  }
  function showPage(n) {
    const q = search.value.trim().toLowerCase();
    const matches = records.filter(r =>
      (!field.value || r.topic.field === field.value) &&
      (!filter.value || (filter.value === 'todo' ? !r.done : filter.value === 'note' ? r.note.trim() : r[filter.value])) &&
      (!q || (r.topic.title + ' ' + r.note).toLowerCase().includes(q)));
    const pages = Math.ceil(matches.length / size);
    page = Math.max(1, Math.min(n, pages));
    count.textContent = matches.length ? matches.length + ' topik · Halaman ' + page + ' dari ' + pages : 'Tidak ada topik yang cocok. Coba ubah filter.';
    list.replaceChildren(...matches.slice((page - 1) * size, page * size).map(row));
    pager.replaceChildren();
    if (pages > 1) {
      const jump = i => { showPage(i); count.focus(); };
      const prev = button('← Sebelumnya', () => jump(page - 1));
      const next = button('Berikutnya →', () => jump(page + 1));
      prev.disabled = page === 1;
      next.disabled = page === pages;
      pager.append(prev, next);
    }
  }

  // Only catalog metadata and completion flags belong in shared reports.
  function report() {
    return [['Bidang', 'Topik', 'Estimasi (menit)', 'Uji pemahaman'],
      ...records.map(r => [fields[r.topic.field], r.topic.title, r.topic.minutes, r.done ? 'Selesai' : 'Belum selesai'])];
  }
  function csvCell(value) {
    const text = String(value);
    const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safe.replace(/"/g, '""') + '"';
  }
  function download() {
    if (classroom || unavailable) return;
    const csv = report().map(row => row.map(csvCell).join(',')).join('\r\n');
    const href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const a = link('CSV', href);
    a.download = 'progres-naturalis-lingua.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  const printOnly = el('section', null, 'db-print');
  window.addEventListener('beforeprint', () => {
    if (classroom || unavailable || !root.isConnected) return;
    const table = el('table');
    report().forEach((cells, index) => {
      const tr = (index === 0 ? table.createTHead() : table.tBodies[0] || table.createTBody()).insertRow();
      cells.forEach(value => tr.append(el(index ? 'td' : 'th', value)));
    });
    printOnly.replaceChildren(el('h1', 'Naturalis Lingua · Progres Belajar'), table);
  });
  window.addEventListener('afterprint', () => printOnly.replaceChildren());

  function refresh() {
    if (classroom || !root.isConnected) return;
    unavailable = false;
    records = topics.map(record);
    summary.replaceChildren();
    if (unavailable) {
      summary.append(el('p', 'Penyimpanan peramban tidak tersedia. Progres dan catatan tidak dapat dibaca.'));
      library.hidden = true;
      return;
    }
    library.hidden = false;
    const complete = records.filter(r => r.done).length;
    const stats = el('div', null, 'db-stats');
    for (const [id, title] of Object.entries(fields)) {
      const group = records.filter(r => r.topic.field === id);
      if (!group.length) continue;
      const meter = el('progress');
      meter.max = group.length;
      meter.value = group.filter(r => r.done).length;
      meter.setAttribute('aria-label', title);
      const box = el('div');
      box.append(el('strong', title), meter, el('span', meter.value + ' dari ' + meter.max));
      stats.append(box);
    }
    summary.append(el('h2', complete + ' dari ' + topics.length + ' topik selesai'),
      el('p', records.filter(r => r.saved).length + ' ditandai · ' + records.filter(r => r.note.trim()).length + ' dengan catatan'), stats);
    const last = lastTopic();
    if (last) summary.append(link('Lanjutkan · ' + last.topic.title, '/' + last.topic.slug + '/' + (last.lab ? 'laboratorium/' : '') + last.query));
    const actions = el('div', null, 'db-row');
    actions.append(button('Unduh CSV', download), button('Cetak laporan', () => window.print()), link('Ke asesmen ↓', '#assessment'));
    summary.append(actions, el('p', 'Laporan mencakup semua topik tanpa isi catatan dan penanda.'));
    showPage(page);
  }
  function init() {
    main.dataset.mode = classroom ? 'class' : 'solo';
    title.textContent = 'Progres Belajar - Mode ' + (classroom ? 'Kelas' : 'Mandiri');
    document.title = title.textContent + ' — Naturalis Lingua';
    mode.textContent = classroom ? 'Ubah ke Mode Mandiri' : 'Ubah ke Mode Kelas';
    intro.textContent = classroom ? 'Mode kelas hanya berlaku di halaman ini. Progres dan catatan pribadi disembunyikan. Hentikan berbagi layar sebelum membuka halaman lain.' :
      'Progres tersimpan di peramban ini. Topik selesai setelah semua soal uji pemahaman dijawab benar.';
    search.value = field.value = filter.value = '';
    page = 1;
    records = [];
    for (const box of [summary, list, count, pager, printOnly]) box.replaceChildren();
    root.replaceChildren(header, intro, ...(classroom ? [map] : [summary, map, library, printOnly]));
    drawMap(classroom ? topics[0] : lastTopic()?.topic || topics[0]);
    refresh();
    document.dispatchEvent(new CustomEvent('nl-mode', { detail: { classroom } }));
  }
  window.addEventListener('storage', refresh);
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  init();
})();
