'use strict';
{
  const input = document.getElementById('term-search');
  const articles = Array.from(document.querySelectorAll('#terms article'));
  const entries = articles.map(article => [article, Array.from(article.querySelectorAll("h2,p"), item => item.textContent).join(" ").toLowerCase()]);
  function filterTerms() {
    const words = input.value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (const [article, content] of entries) {
      article.hidden = !words.every(word => content.includes(word));
      if (!article.hidden) count++;
    }
    document.getElementById('term-count').textContent = count
      ? count + ' dari ' + entries.length + ' istilah'
      : 'Istilah belum ditemukan. Coba kata lain atau hapus pencarian.';
  }
  document.getElementById('glossary-search').hidden = false;
  input.addEventListener('input', filterTerms);
  filterTerms();
}
