/*
 * KupasAI - Shared utilities
 */

(function () {
  'use strict';

  // Active nav link highlighting based on current path
  document.addEventListener('DOMContentLoaded', function () {
    var path = window.location.pathname;
    var links = document.querySelectorAll('.navbar-links a');
    links.forEach(function (link) {
      var href = link.getAttribute('href');
      if (href && href !== '/' && path.startsWith(href)) {
        link.classList.add('active');
      }
    });
  });
})();

(function () {
  'use strict';
  const slider = document.querySelector('.course-slider');
  if (!slider) return;
  const list = slider.querySelector('.course-grid');
  const cards = Array.from(list.children);
  const prev = slider.querySelector('.prev');
  const next = slider.querySelector('.next');
  const position = slider.querySelector('.course-position');
  if (cards.length < 2) return;

  function step() {
    return cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
  }
  function update() {
    const stride = step();
    if (!stride) return;
    const first = Math.round(list.scrollLeft / stride);
    const count = Math.round(list.clientWidth / stride);
    const last = Math.min(cards.length, first + count);
    const range = count === 1 ? first + 1 : (first + 1) + '–' + last;
    const label = 'Bidang ' + range + ' dari ' + cards.length;
    if (position.textContent !== label) position.textContent = label;
    prev.setAttribute('aria-disabled', String(first === 0));
    next.setAttribute('aria-disabled', String(last === cards.length));
  }
  function move(direction) {
    const stride = step();
    const index = Math.round(list.scrollLeft / stride) + direction;
    list.scrollTo({left:index * stride, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  list.addEventListener('scroll', update, {passive:true});
  list.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = cards.indexOf(event.target);
    if (index < 0) return;
    const destinations = {ArrowRight:index + 1, ArrowLeft:index - 1, Home:0, End:cards.length - 1};
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const target = cards[destinations[event.key]];
    if (!target) return;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
    update();
  });
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', update);
  slider.classList.add('ready');
  prev.hidden = next.hidden = false;
  update();
})();
