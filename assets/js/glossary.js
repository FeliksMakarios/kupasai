'use strict';
{
  const input = document.getElementById('term-search');
  const letters = document.getElementById('initials');
  const pages = document.getElementById('term-pages');
  const status = document.getElementById('term-count');
  const size = 10;
  const entries = Array.from(document.querySelectorAll('#terms article'), article => ({
    article,
    initial: article.querySelector('h2').textContent.trim()[0].toUpperCase(),
    content: Array.from(article.querySelectorAll('h2,p'), item => item.textContent).join(' ').toLowerCase()
  }));
  let initial = 'A';

  function button(label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.addEventListener('click', action);
    return el;
  }

  function render(page = 1) {
    const query = input.value.toLowerCase().trim();
    const words = query.split(/\s+/);
    for (const el of letters.children) {
      el.setAttribute('aria-pressed', String(!query && el.value === initial));
    }
    const start = (page - 1) * size;
    let count = 0;
    for (const entry of entries) {
      const match = query ? words.every(w => entry.content.includes(w))
                          : !initial || entry.initial === initial;
      entry.article.hidden = !match || count < start || count >= start + size;
      if (match) count++;
    }
    const total = Math.ceil(count / size);
    status.textContent = !count ? 'Istilah belum ditemukan. Coba kata lain atau pilih huruf.'
      : (query ? 'Hasil pencarian' : initial || 'Semua') + ' · ' +
        (total > 1 ? (start + 1) + '–' + Math.min(start + size, count) + ' dari ' : '') + count + ' istilah';
    pages.replaceChildren();
    pages.hidden = total <= 1;
    if (pages.hidden) return;
    const first = Math.max(1, Math.min(page - 1, total - 2));
    let previous = 0;
    for (let i = 1; i <= total; i++) {
      if (i !== 1 && i !== total && (i < first || i >= first + 3)) continue;
      if (i > previous + 1) pages.append('…');
      const el = button(String(i), () => {
        render(i);
        status.focus({preventScroll:true});
        status.scrollIntoView?.({block:'start'});
      });
      el.setAttribute('aria-label', 'Halaman ' + i);
      if (i === page) el.setAttribute('aria-current', 'page');
      pages.append(el);
      previous = i;
    }
  }

  for (const value of ['', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']) {
    const el = button(value || 'Semua', () => {
      initial = value;
      input.value = '';
      render();
    });
    el.value = value;
    el.disabled = !!value && !entries.some(entry => entry.initial === value);
    letters.append(el);
  }
  document.getElementById('glossary-search').hidden = false;
  input.addEventListener('input', () => render());
  render();
}
