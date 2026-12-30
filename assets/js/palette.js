/*
 * Naturalis Lingua - Palet visualisasi
 * Satu sumber warna untuk semua viz.js. Nilai dibaca dari token CSS di
 * main.css (--viz-*, --text-*, --bg-*), sehingga mode terang dan gelap
 * otomatis mengikuti. Nilai cadangan dipakai bila CSS belum termuat.
 *
 * Aturan tiga warna: hijau (warna kedua) untuk data, amber (aksen) untuk
 * kategori lawan atau sorotan, gradasi abu kehijauan untuk unsur netral.
 */
(function () {
  'use strict';

  var FALLBACK = {
    light: {
      text: '#202022', muted: '#626c64', heading: '#2a5535', border: '#d6dcce',
      page: '#f7f5ec', card: '#ffffff', raised: '#ffffff', tint: '#e2ebe0',
      data: '#2a5535', data2: '#4e8058', accent: '#d69628', accentText: '#79500c', accentLine: '#976415',
      danger: '#b04034', axis: '#718375', grid: '#d6dcce', onData: '#ffffff', onAccent: '#202022'
    },
    dark: {
      text: '#f0f2ea', muted: '#b4c3b5', heading: '#dcebd9', border: '#384d3d',
      page: '#131c16', card: '#1c2a20', raised: '#1c2a20', tint: '#26392b',
      data: '#91c89b', data2: '#72ab84', accent: '#edb957', accentText: '#edb957', accentLine: '#edb957',
      danger: '#ef8d80', axis: '#74927c', grid: '#26392b', onData: '#131c16', onAccent: '#131c16'
    }
  };

  var TOKENS = {
    text: '--text-primary', muted: '--text-muted', heading: '--heading', border: '--border',
    page: '--bg-primary', card: '--bg-secondary', raised: '--bg-raised', tint: '--bg-tertiary',
    data: '--viz-data', data2: '--viz-data-2', accent: '--viz-accent', accentText: '--viz-accent-text', accentLine: '--accent-line',
    danger: '--viz-danger', axis: '--viz-axis', grid: '--viz-grid', onData: '--on-data', onAccent: '--on-accent'
  };

  function isDark() {
    var root = document.documentElement;
    var theme = root.getAttribute('data-theme');
    if (theme) return theme === 'dark';
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function palette() {
    var dark = isDark();
    var fallback = FALLBACK[dark ? 'dark' : 'light'];
    var style = null;
    try { style = window.getComputedStyle(document.documentElement); } catch (e) { style = null; }
    var out = { dark: dark };
    Object.keys(TOKENS).forEach(function (key) {
      var value = style ? String(style.getPropertyValue(TOKENS[key]) || '').trim() : '';
      out[key] = /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback[key];
    });
    return out;
  }

  // Warna dengan transparansi, misalnya untuk latar area keputusan.
  palette.alpha = function (hex, a) {
    var h = String(hex).replace('#', '');
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  };

  // Warna teks (putih atau gelap) dengan kontras tertinggi terhadap warna latar.
  palette.textOn = function (bg) {
    var m = String(bg).match(/^#([0-9a-f]{6})$/i), c;
    if (m) c = [0, 2, 4].map(function (i) { return parseInt(m[1].slice(i, i + 2), 16); });
    else {
      m = String(bg).match(/rgba?\(([^)]+)\)/);
      if (!m) return '#202022';
      c = m[1].split(',').slice(0, 3).map(function (v) { return parseFloat(v); });
    }
    var L = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    var dark = 0.2126 * lin(32) + 0.7152 * lin(32) + 0.0722 * lin(34);
    return (1.05 / (L + 0.05)) >= ((L + 0.05) / (dark + 0.05)) ? '#ffffff' : '#202022';
  };

  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }

  // Warna kategori (maks. 6) dari tiga warna dasar beserta gradasinya.
  // Untuk lebih dari empat kategori, bedakan juga dengan bentuk atau label.
  palette.categorical = function (p) {
    p = p || palette();
    return p.dark
      ? [p.data, p.accent, '#74cfcb', '#cfb0ef', '#f0f2ea', '#ef8d80']
      : [p.data, p.accentLine, '#176f74', '#75539a', p.muted, '#b04034'];
  };

  // Skala berurutan dari permukaan kartu ke hijau data (pengganti interpolateBlues).
  palette.sequential = function (p) {
    p = p || palette();
    return d3InterpolateRgb(p.tint, p.data);
  };

  // Skala berurutan amber (pengganti interpolateOrRd).
  palette.sequentialAccent = function (p) {
    p = p || palette();
    return d3InterpolateRgb(p.dark ? '#403215' : '#faedcb', p.dark ? p.accent : p.accentText);
  };

  // Skala divergen: amber (negatif) - permukaan - hijau (positif).
  palette.diverging = function (p) {
    p = p || palette();
    var neg = d3InterpolateRgb(p.accent, p.raised), pos = d3InterpolateRgb(p.raised, p.data);
    return function (t) { return t < 0.5 ? neg(t * 2) : pos((t - 0.5) * 2); };
  };

  function d3InterpolateRgb(a, b) {
    if (window.d3 && window.d3.interpolateRgb) return window.d3.interpolateRgb(a, b);
    var pa = [1, 3, 5].map(function (i) { return parseInt(a.slice(i, i + 2), 16); });
    var pb = [1, 3, 5].map(function (i) { return parseInt(b.slice(i, i + 2), 16); });
    return function (t) {
      return 'rgb(' + pa.map(function (v, k) { return Math.round(v + (pb[k] - v) * t); }).join(',') + ')';
    };
  }

  window.KupasPalette = palette;
})();
