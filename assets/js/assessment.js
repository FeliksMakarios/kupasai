/* Tes dan jadwal lokal. Hanya kuis lengkap di lab yang menandai topik selesai. */
(function () {
  'use strict';
  const topics = new Map((window.KupasCatalog || []).map(t => [t.slug, t]));
  if (!topics.size || window.nlAssessmentLoaded) return;
  window.nlAssessmentLoaded = true;
  const main = document.querySelector('main');
  const root = document.getElementById('assessment');
  let classroom = main?.dataset.mode === 'class';
  let unavailable = false;
  const intervals = [1, 3, 7, 14, 30];
  const reviewKey = slug => 'nl-review:' + slug;
  const resultKey = type => 'nl-assessment:' + type;
  function read(key) {
    if (classroom) return null;
    try { return localStorage.getItem(key); }
    catch (_) { unavailable = true; return null; }
  }
  function load(key) {
    try { return JSON.parse(read(key)); }
    catch (_) { return null; }
  }
  function save(key, data) {
    if (classroom) return;
    try { localStorage.setItem(key, JSON.stringify(data)); }
    catch (_) { unavailable = true; }
  }
  // Count calendar days in the learner's timezone, including across DST.
  function today() {
    const date = new Date();
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  }
  function dateLabel(day) {
    return new Date(day * 86400000).toLocaleDateString('id-ID', {timeZone:'UTC', dateStyle:'medium'});
  }
  function validSchedule(item) {
    return item && !Array.isArray(item) && Object.keys(item).length === 2 &&
      Number.isInteger(item.day) && item.day >= 0 && item.day <= today() &&
      Number.isInteger(item.stage) && item.stage >= 0 && item.stage < intervals.length;
  }
  function schedule(slug) {
    const item = load(reviewKey(slug));
    if (validSchedule(item)) {
      return {...item, due:item.day + intervals[item.stage]};
    }
    // Completed before review tracking was introduced.
    if (read('kupasai-progress:' + slug) === 'complete') return {stage:-1, due:today()};
    return null;
  }
  function record(slug, correct) {
    if (classroom || !topics.has(slug)) return;
    const day = today();
    const item = schedule(slug);
    if (item?.day === day || (correct && item?.due > day)) return;
    const stage = correct && item ? Math.min(item.stage + 1, intervals.length - 1) : 0;
    save(reviewKey(slug), {day, stage});
  }
  document.addEventListener('nl-quiz-complete', e => record(e.detail?.slug, true));
  document.addEventListener('nl-mode', e => {
    classroom = !!e.detail?.classroom;
    if (root) home();
  });


  const fields = {
    ml:'Pengantar Pemelajaran Mesin',
    'ml-lanjut':'Pemelajaran Mesin Lanjut',
    'kecerdasan-komputasional':'Kecerdasan Komputasional',
    'deep-learning':'Pemelajaran Mendalam',
    nlp:'Pemrosesan Bahasa Alami'
  };
  // Curated standalone questions, two per field. Never infer field from URL.
  const sets = {
    diagnostic:[
      ['ml/statistika'], ['ml/pembagian-data'],
      ['ml-lanjut/ridge','cases'], ['ml-lanjut/bagging','cases'],
      ['kecerdasan-komputasional/bfs'], ['kecerdasan-komputasional/himpunan-kabur','cases'],
      ['ml-lanjut/forward-propagation','cases'], ['ml-lanjut/gradient-descent'],
      ['nlp/tokenisasi-indonesia','cases'], ['nlp/bag-of-words','cases']
    ],
    evaluation:[
      ['ml/precision-recall'], ['ml-lanjut/validasi-waktu','cases'],
      ['kecerdasan-komputasional/ucs','cases'], ['deep-learning/pooling','cases'], ['nlp/ner'],
      ['ml/galat-regresi'], ['ml-lanjut/stacking','cases'],
      ['kecerdasan-komputasional/epsilon-greedy','cases'], ['deep-learning/gradient-clipping','cases'], ['nlp/jarak-edit']
    ]
  };
  function validAnswers(set, answers) {
    return Array.isArray(answers) && answers.length === set.length &&
      answers.every((pair,i) => Array.isArray(pair) && pair.length === 2 &&
        pair[0] === set[i][0] && topics.has(pair[0]) && typeof pair[1] === 'boolean');
  }
  window.nlValidAssessmentEntry = (raw, key) => {
    try {
      const value = JSON.parse(raw);
      if (key.startsWith('nl-review:')) return topics.has(key.slice('nl-review:'.length)) && validSchedule(value);
      return Object.entries(sets).some(([type,set]) => key === resultKey(type) && validAnswers(set, value));
    } catch (_) { return false; }
  };
  if (!root) return;

  function refreshSchedule() {
    if (!classroom && root.querySelector('#start-diagnostic')) home();
  }
  window.addEventListener('pageshow', e => { if (e.persisted) refreshSchedule(); });
  window.addEventListener('storage', e => {
    if (!e.key || /^(nl-review:|nl-assessment:|kupasai-progress:)/.test(e.key)) refreshSchedule();
  });

  const names = {diagnostic:'Tes diagnostik', evaluation:'Evaluasi lintas bidang', review:'Uji ulang'};
  function add(parent, tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  function button(parent, text, action) {
    const node = add(parent, 'button', text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function link(parent, topic) {
    add(parent, 'a', topic.title).href = '/' + topic.slug + '/';
  }
  function focus(node) {
    node.tabIndex = -1;
    node.focus();
  }
  function summary(parent, answers) {
    const missed = answers.filter(([,ok]) => !ok).map(([slug]) => topics.get(slug));
    add(parent, 'h4', (answers.length - missed.length) + ' dari ' + answers.length + ' jawaban benar');
    const list = add(parent, 'ul');
    for (const [id, name] of Object.entries(fields)) {
      const group = answers.filter(([slug]) => topics.get(slug).field === id);
      if (group.length) add(list, 'li', name + ' · ' + group.filter(([,ok]) => ok).length + '/' + group.length);
    }
    if (!missed.length) {
      add(parent, 'p', 'Semua jawaban tepat. Coba terapkan konsep yang sama pada data lain di laboratorium.');
      return;
    }
    add(parent, 'h4', 'Topik yang perlu ditinjau');
    const suggestions = add(parent, 'ol');
    for (const topic of missed) {
      const item = add(suggestions, 'li');
      link(item, topic);
      add(item, 'p', topic.outcome);
      const prerequisite = topic.requires.find(s => topics.has(s) && read('kupasai-progress:' + s) !== 'complete');
      if (prerequisite) {
        item.append('Bekal awal · ');
        link(item, topics.get(prerequisite));
      }
    }
  }
  function home() {
    root.replaceChildren();
    add(root, 'h2', 'Latihan dan evaluasi');
    add(root, 'p', classroom ? 'Latihan kelas tidak menyimpan hasil atau mengubah jadwal pribadi.' :
      'Hasil tersimpan di peramban ini. Skor memberi gambaran awal dari sampel soal, bukan nilai akhir.');
    const grid = add(root, 'div');
    grid.className = 'assessment-grid';
    for (const [type, set] of Object.entries(sets)) {
      const panel = add(grid, 'section');
      add(panel, 'h3', names[type]);
      add(panel, 'p', type === 'diagnostic' ? 'Jawab 10 soal untuk memilih topik dan prasyarat yang perlu dipelajari.' :
        'Uji kembali lima bidang dengan 10 soal berbeda setelah mempelajari materi.');
      button(panel, 'Mulai ' + names[type].toLowerCase(), () => {
        start(type, set.map(([slug, bank = 'choices']) => [slug, topics.get(slug)[bank][0]]));
      }).id = 'start-' + type;
      const previous = load(resultKey(type));
      if (validAnswers(set, previous)) {
        const details = add(panel, 'details');
        add(details, 'summary', 'Hasil terakhir dan rekomendasi');
        summary(details, previous);
      }
    }
    if (classroom) return;
    const panel = add(root, 'section');
    add(panel, 'h3', 'Pengulangan berkala');
    add(panel, 'p', 'Selesaikan kuis laboratorium atau tinjau jawaban yang keliru. Jika benar saat uji ulang, jarak latihan bertambah dari 1 ke 3, 7, 14, lalu 30 hari. Jika keliru, coba lagi besok.');
    const scheduled = [];
    for (const topic of topics.values()) {
      const item = schedule(topic.slug);
      if (item) scheduled.push({topic, ...item});
    }
    if (unavailable) add(panel, 'p', 'Penyimpanan peramban tidak tersedia. Hasil dan jadwal mungkin tidak tersimpan.');
    scheduled.sort((a,b) => a.due - b.due);
    const due = scheduled.filter(item => item.due <= today());
    add(panel, 'strong', due.length + ' topik jatuh tempo');
    if (scheduled.length) {
      const list = add(panel, 'ol');
      for (const item of scheduled.slice(0,5)) {
        const row = add(list, 'li');
        link(row, item.topic);
        row.append(' · ' + dateLabel(item.due));
      }
    }
    if (due.length) {
      const batch = due.slice(0,5);
      button(panel, 'Uji ulang ' + batch.length + ' topik', () => start('review', batch.map(({topic,stage}) => {
        // Some lab statements depend on a particular slider or illustration.
        const bank = topic.questions.filter(([q]) => !/ilustrasi ini|di sini/i.test(q));
        const [text, answer, reason] = bank[Math.max(0, stage) % bank.length];
        return [topic.slug, [text, ['Benar','Salah'], answer ? 0 : 1, reason]];
      }))).id = 'start-review';
    }
  }
  function back() {
    home();
    focus(root.firstChild);
  }
  function start(type, questions) {
    const answers = [];
    function next() {
      root.replaceChildren();
      const heading = add(root, 'h2', names[type]);
      const index = answers.length;
      if (index === questions.length) {
        if (!classroom && type !== 'review') {
          save(resultKey(type), answers);
          for (const [slug,ok] of answers) if (!ok) record(slug, false);
        }
        summary(root, answers);
        if (!classroom && unavailable) add(root, 'p', 'Hasil atau jadwal gagal disimpan.');
        button(root, 'Kembali ke latihan', back);
        focus(heading);
        return;
      }
      const [slug, [prompt, options, correct, explanation]] = questions[index];
      const topic = topics.get(slug);
      add(root, 'p', 'Soal ' + (index+1) + ' dari ' + questions.length + ' · ' + topic.title);
      const form = add(root, 'form');
      const group = add(form, 'fieldset');
      add(group, 'legend', prompt);
      options.forEach((text,i) => {
        const label = add(group, 'label');
        const radio = add(label, 'input');
        radio.type = 'radio';
        radio.name = 'answer';
        radio.value = i;
        radio.required = true;
        label.append(text);
      });
      const submit = add(form, 'button', 'Periksa jawaban');
      submit.type = 'submit';
      const exit = button(root, 'Keluar dari latihan', back);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const chosen = group.querySelector(':checked');
        if (!chosen || group.disabled) return;
        group.disabled = true;
        submit.remove();
        const ok = Number(chosen.value) === correct;
        answers.push([slug, ok]);
        if (type === 'review') record(slug, ok);
        const feedback = add(form, 'div');
        feedback.className = 'assessment-feedback';
        add(feedback, 'strong', ok ? 'Tepat!' : 'Jawaban yang tepat adalah “' + options[correct] + '”.');
        add(feedback, 'p', explanation);
        if (type === 'review') {
          const item = schedule(slug);
          if (item && !unavailable) add(feedback, 'p', 'Uji ulang berikutnya · ' + dateLabel(item.due));
        }
        button(form, answers.length === questions.length ? 'Lihat hasil' : 'Soal berikutnya', next);
        if (answers.length === questions.length) exit.remove();
        focus(feedback);
      });
      focus(heading);
    }
    next();
  }
  home();
  if (new URLSearchParams(location.search).get('tes') === 'diagnostik') {
    document.getElementById('start-diagnostic').click();
  }
})();
