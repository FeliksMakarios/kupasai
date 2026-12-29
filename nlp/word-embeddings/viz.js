/*
 * KupasAI - Word Embeddings Visualization
 * NLP INF20161 - Week 1: Neural Network & Language
 *
 * Three interactive panels:
 *   1. Vector Space scatter plot (PCA projection)
 *   2. Word Analogy Explorer (A - B + C = ?)
 *   3. Cosine Similarity Explorer
 */

(function () {
  'use strict';

  // ============================================================
  // CONFIG
  // ============================================================

  var DATA = EMBEDDING_DATA;
  var WORDS = DATA.words;

  var IS_DARK = document.documentElement.getAttribute('data-theme') === 'dark';
  var P = KupasPalette();
  var UI = {
    grid: P.grid,
    axis: P.axis,
    text_muted: P.muted,
    viz_bg: P.raised,
    pos: P.data,
    warn: P.data2,
    neg: P.accentText,
  };

  // Delapan kategori dibedakan dengan pasangan warna (dari tiga warna dasar)
  // dan bentuk penanda, sehingga tetap terbaca tanpa warna tambahan.
  var CATEGORY_STYLE = {
    kerajaan: [P.accentLine, d3.symbolStar],
    keluarga: [P.data, d3.symbolSquare],
    gender: [P.data2, d3.symbolDiamond],
    profesi: [P.accentLine, d3.symbolTriangle],
    emosi: [P.data, d3.symbolWye],
    institusi: [P.data2, d3.symbolCross],
    aksi: [P.accentLine, d3.symbolDiamond],
    lainnya: [P.muted, d3.symbolCircle],
  };
  var CATEGORY_COLORS = {};
  Object.keys(CATEGORY_STYLE).forEach(function (k) { CATEGORY_COLORS[k] = CATEGORY_STYLE[k][0]; });

  function categorySymbol(cat, size) {
    var st = CATEGORY_STYLE[cat] || CATEGORY_STYLE.lainnya;
    return d3.symbol().type(st[1]).size(size)();
  }

  function categoryIcon(cat) {
    return '<svg class="legend-symbol" width="12" height="12" viewBox="-6 -6 12 12" aria-hidden="true">' +
      '<path d="' + categorySymbol(cat, 60) + '" fill="' + (CATEGORY_COLORS[cat] || CATEGORY_COLORS.lainnya) + '"/></svg>';
  }

  var CATEGORY_LABELS = {
    kerajaan: 'Kerajaan',
    keluarga: 'Keluarga',
    gender: 'Gender',
    profesi: 'Profesi',
    emosi: 'Emosi',
    institusi: 'Institusi',
    aksi: 'Aksi',
    lainnya: 'Lainnya',
  };

  // Vector helpers
  function dot(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  }

  function norm(a) {
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i] * a[i];
    return Math.sqrt(s);
  }

  function cosineSim(a, b) {
    return dot(a, b) / (norm(a) * norm(b) + 1e-8);
  }

  function vecSub(a, b) {
    return a.map(function (v, i) { return v - b[i]; });
  }

  function vecAdd(a, b) {
    return a.map(function (v, i) { return v + b[i]; });
  }

  function getWordData(word) {
    for (var i = 0; i < WORDS.length; i++) {
      if (WORDS[i].word === word) return WORDS[i];
    }
    return null;
  }

  function findNearest(targetVec, exclude) {
    var best = null;
    var bestSim = -2;
    for (var i = 0; i < WORDS.length; i++) {
      if (exclude.indexOf(WORDS[i].word) >= 0) continue;
      var sim = cosineSim(targetVec, WORDS[i].vector);
      if (sim > bestSim) {
        bestSim = sim;
        best = WORDS[i];
      }
    }
    return { word: best, similarity: bestSim };
  }

  // ============================================================
  // TOOLTIP
  // ============================================================

  var tooltip = document.createElement('div');
  tooltip.className = 'tooltip';
  document.body.appendChild(tooltip);

  function showTooltip(html, x, y) {
    tooltip.innerHTML = html;
    tooltip.style.left = (x + 12) + 'px';
    tooltip.style.top = (y - 10) + 'px';
    tooltip.classList.add('visible');
  }

  function hideTooltip() {
    tooltip.classList.remove('visible');
  }

  // ============================================================
  // TAB 1: SCATTER PLOT (PCA projection)
  // ============================================================

  // Plan labels in plot coordinates even when a tab is initially hidden.
  function placeLabels(group, selector, points, x, y, width, height, fontSize) {
    var occupied = points.map(function (d) { return [x(d.x)-10, y(d.y)-10, x(d.x)+10, y(d.y)+10]; });
    var canvas = document.createElement('canvas');
    var ctx = window.CanvasRenderingContext2D && canvas.getContext('2d');
    if (ctx) ctx.font = '700 ' + fontSize + 'px sans-serif';
    group.selectAll(selector).each(function (d) {
      var px = x(d.x), py = y(d.y);
      var w = Math.ceil(ctx ? ctx.measureText(this.textContent).width : this.textContent.length * fontSize * .7) + 6;
      var h = fontSize + 5;
      for (var row = 0; row < 24; row++) {
        var cy = py + (row % 2 ? -1 : 1) * Math.ceil(row / 2) * h;
        if (cy < h/2 || cy > height - h/2) continue;
        for (var left of [px + 12, px - w - 12, px - w/2]) {
          if (left < 0 || left + w > width) continue;
          if (occupied.some(function (b) {
            return left < b[2] && left+w > b[0] && cy-h/2 < b[3] && cy+h/2 > b[1];
          })) continue;
          occupied.push([left, cy-h/2, left+w, cy+h/2]);
          var local = selector === '.dot-label';
          var parent = d3.select(this.parentNode);
          if (row > 2) parent.insert('line', 'text')
            .attr('x1', local ? 0 : px).attr('y1', local ? 0 : py)
            .attr('x2', Math.max(left, Math.min(px,left+w)) - (local ? px : 0))
            .attr('y2', cy - (local ? py : 0)).attr('stroke', UI.axis).attr('pointer-events','none');
          d3.select(this).attr('x', left+3 - (local ? px : 0)).attr('y', cy+fontSize*.34 - (local ? py : 0));
          return;
        }
      }
    });
  }

  function initScatter() {
    var svg = d3.select('#scatter-plot');
    var W = 700, H = 500;
    var margin = { top: 20, right: 20, bottom: 50, left: 50 };
    var innerW = W - margin.left - margin.right;
    var innerH = H - margin.top - margin.bottom;

    var g = svg.append('g')
      .attr('transform', 'translate(' + margin.left + ',' + margin.top + ')');

    // Scales: data is in [-1, 1]
    var x = d3.scaleLinear().domain([-1.1, 1.1]).range([0, innerW]);
    var y = d3.scaleLinear().domain([-1.1, 1.1]).range([innerH, 0]);

    // Grid
    g.append('g')
      .attr('class', 'grid')
      .selectAll('line')
      .data([-1, -0.5, 0, 0.5, 1])
      .enter().append('line')
      .attr('x1', function (d) { return x(d); })
      .attr('x2', function (d) { return x(d); })
      .attr('y1', 0)
      .attr('y2', innerH)
      .attr('stroke', UI.grid)
      .attr('stroke-width', 1);

    g.append('g')
      .selectAll('line')
      .data([-1, -0.5, 0, 0.5, 1])
      .enter().append('line')
      .attr('y1', function (d) { return y(d); })
      .attr('y2', function (d) { return y(d); })
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('stroke', UI.grid)
      .attr('stroke-width', 1);

    // Axes
    g.append('g')
      .attr('transform', 'translate(0,' + innerH + ')')
      .call(d3.axisBottom(x).tickValues([-1, -0.5, 0, 0.5, 1]).tickFormat(function (d) { return d; }))
      .selectAll('text')
      .style('fill', UI.text_muted);

    g.append('g')
      .call(d3.axisLeft(y).tickValues([-1, -0.5, 0, 0.5, 1]).tickFormat(function (d) { return d; }))
      .selectAll('text')
      .style('fill', UI.text_muted);

    // Axis labels
    g.append('text')
      .attr('x', innerW / 2)
      .attr('y', innerH + 35)
      .attr('text-anchor', 'middle')
      .style('fill', UI.text_muted)
      .style('font-size', '11px')
      .text('PC1 (' + DATA.pca_info.pc1_explained + '% varians)');

    g.append('text')
      .attr('x', -innerH / 2)
      .attr('y', -38)
      .attr('text-anchor', 'middle')
      .attr('transform', 'rotate(-90)')
      .style('fill', UI.text_muted)
      .style('font-size', '11px')
      .text('PC2 (' + DATA.pca_info.pc2_explained + '% varians)');

    // Zero axes emphasis
    g.append('line')
      .attr('x1', x(0)).attr('x2', x(0))
      .attr('y1', 0).attr('y2', innerH)
      .attr('stroke', UI.axis)
      .attr('stroke-width', 1.5);

    g.append('line')
      .attr('x1', 0).attr('x2', innerW)
      .attr('y1', y(0)).attr('y2', y(0))
      .attr('stroke', UI.axis)
      .attr('stroke-width', 1.5);

    // Active categories for filtering
    var activeCats = {};
    Object.keys(CATEGORY_COLORS).forEach(function (c) { activeCats[c] = true; });

    // Data join
    var dots = g.selectAll('.dot-group')
      .data(WORDS)
      .enter().append('g')
      .attr('class', 'dot-group')
      .attr('transform', function (d) { return 'translate(' + x(d.x) + ',' + y(d.y) + ')'; });

    dots.append('path')
      .attr('class', 'dot')
      .attr('d', function (d) { return categorySymbol(d.category, 110); })
      .attr('fill', function (d) { return CATEGORY_COLORS[d.category] || CATEGORY_COLORS.lainnya; })
      .attr('opacity', 0.85)
      .attr('stroke', UI.viz_bg)
      .attr('stroke-width', 1.5)
      .on('mouseover', function (event, d) {
        d3.select(this).attr('transform', 'scale(1.45)').attr('opacity', 1);
        var html = '<div class="tt-word">' + d.word + '</div>';
        html += '<div class="tt-cat">Kategori: ' + (CATEGORY_LABELS[d.category] || d.category) + '</div>';
        showTooltip(html, event.pageX, event.pageY);
      })
      .on('mousemove', function (event) {
        tooltip.style.left = (event.pageX + 12) + 'px';
        tooltip.style.top = (event.pageY - 10) + 'px';
      })
      .on('mouseout', function () {
        d3.select(this).attr('transform', null).attr('opacity', 0.85);
        hideTooltip();
      })
      .on('click', function (event, d) {
        var html = '<div class="tt-word" style="font-size:1rem">' + d.word + '</div>';
        html += '<div class="tt-cat">Kategori: ' + (CATEGORY_LABELS[d.category] || d.category) + '</div>';
        html += '<div style="margin-top:6px;font-size:0.75rem;opacity:0.85">Vektor (' + d.vector.length + ' dimensi):</div>';
        html += '<div style="font-family:monospace;font-size:0.72rem;margin-top:2px">';
        html += '[' + d.vector.join(', ') + ']';
        html += '</div>';
        showTooltip(html, event.pageX, event.pageY);
      });

    dots.append('text')
      .attr('class', 'dot-label')
      .attr('x', 9)
      .attr('y', 4)
      .text(function (d) { return d.word; });

    placeLabels(g, '.dot-label', WORDS, x, y, innerW, innerH, 11);

    // Legend
    var legendEl = document.getElementById('scatter-legend');
    var cats = Object.keys(CATEGORY_COLORS);
    cats.forEach(function (cat) {
      var item = document.createElement('div');
      item.className = 'legend-item';
      item.innerHTML = categoryIcon(cat) + ' ' +
        (CATEGORY_LABELS[cat] || cat);
      legendEl.appendChild(item);
    });

    // Category filter chips
    var filterEl = document.getElementById('category-filters');
    cats.forEach(function (cat) {
      var chip = document.createElement('label');
      chip.className = 'filter-chip';
      chip.innerHTML = '<input type="checkbox" checked data-cat="' + cat + '">' +
        categoryIcon(cat) + ' ' +
        (CATEGORY_LABELS[cat] || cat);
      chip.querySelector('input').addEventListener('change', function () {
        activeCats[cat] = this.checked;
        updateVisibility();
        chip.classList.toggle('inactive', !this.checked);
      });
      filterEl.appendChild(chip);
    });

    function updateVisibility() {
      g.selectAll('.dot-group')
        .style('display', function (d) {
          return activeCats[d.category] ? null : 'none';
        });
    }
  }

  // ============================================================
  // TAB 2: WORD ANALOGY EXPLORER
  // ============================================================

  function initAnalogy() {
    var selectA = document.getElementById('analogy-a');
    var selectB = document.getElementById('analogy-b');
    var selectC = document.getElementById('analogy-c');
    var resultEl = document.getElementById('analogy-result-word');
    var explanationEl = document.getElementById('analogy-explanation');

    // Populate selects
    var sortedWords = WORDS.map(function (w) { return w.word; }).sort();
    [selectA, selectB, selectC].forEach(function (sel) {
      sortedWords.forEach(function (w) {
        var opt = document.createElement('option');
        opt.value = w;
        opt.textContent = w;
        sel.appendChild(opt);
      });
    });

    selectA.value = 'raja';
    selectB.value = 'pria';
    selectC.value = 'wanita';

    // Preset buttons
    var presetEl = document.getElementById('analogy-presets');
    DATA.preset_analogies.forEach(function (preset, i) {
      var btn = document.createElement('button');
      btn.className = 'preset-btn';
      btn.textContent = preset.label;
      btn.addEventListener('click', function () {
        selectA.value = preset.a;
        selectB.value = preset.b;
        selectC.value = preset.c;
        updateAnalogy();
      });
      presetEl.appendChild(btn);
    });

    function updateAnalogy() {
      var aWord = selectA.value;
      var bWord = selectB.value;
      var cWord = selectC.value;

      var aData = getWordData(aWord);
      var bData = getWordData(bWord);
      var cData = getWordData(cWord);

      if (!aData || !bData || !cData) return;

      // Compute: A - B + C
      var target = vecAdd(vecSub(aData.vector, bData.vector), cData.vector);
      var result = findNearest(target, [aWord, bWord, cWord]);

      resultEl.textContent = result.word.word;
      resultEl.style.opacity = '0';
      setTimeout(function () { resultEl.style.transition = 'opacity 0.3s'; resultEl.style.opacity = '1'; }, 50);

      // Explanation
      explanationEl.classList.add('visible');
      explanationEl.innerHTML =
        '<div class="formula-line">' +
        aWord + ' - ' + bWord + ' + ' + cWord + ' = ' + result.word.word +
        '</div>' +
        '<p>Cosine similarity dengan hasil: <strong>' + result.similarity.toFixed(3) + '</strong></p>' +
        '<p>Vektor <code>' + aWord + '</code> dikurangi vektor <code>' + bWord +
        '</code> menghasilkan arah semantik "raja minus maskulin" (yaitu kekuasaan/kerajaan). ' +
        'Arah ini ditambahkan ke <code>' + cWord + '</code> untuk mendapatkan kata yang memiliki ' +
        'sifat kerajaan/kekuasaan tapi dengan gender ' + cWord + '.</p>';

      drawAnalogyPlot(aData, bData, cData, result.word);
    }

    function drawAnalogyPlot(aData, bData, cData, resultData) {
      var svg = d3.select('#analogy-plot');
      svg.selectAll('*').remove();

      var W = 700, H = 400;
      var margin = { top: 20, right: 20, bottom: 40, left: 50 };
      var innerW = W - margin.left - margin.right;
      var innerH = H - margin.top - margin.bottom;

      var g = svg.append('g')
        .attr('transform', 'translate(' + margin.left + ',' + margin.top + ')');

      var x = d3.scaleLinear().domain([-1.1, 1.1]).range([0, innerW]);
      var y = d3.scaleLinear().domain([-1.1, 1.1]).range([innerH, 0]);

      // Faint background dots (all words)
      g.selectAll('.bg-dot')
        .data(WORDS)
        .enter().append('circle')
        .attr('class', 'bg-dot')
        .attr('cx', function (d) { return x(d.x); })
        .attr('cy', function (d) { return y(d.y); })
        .attr('r', 3)
        .attr('fill', UI.axis)
        .attr('opacity', 0.5);

      // The 4 key words
      var keyData = [aData, cData, bData, resultData];
      var keyLabels = { };
      keyLabels[aData.word] = 'A';
      keyLabels[bData.word] = 'B';
      keyLabels[cData.word] = 'C';
      keyLabels[resultData.word] = 'Hasil';

      var colors = {
        A: P.data,
        B: P.data2,
        C: P.text,
        Hasil: P.accentText,
      };

      // Draw parallelogram: A -> B -> result -> C -> A
      // Visualizes the vector arithmetic
      var paraPoints = [
        { x: x(aData.x), y: y(aData.y) },
        { x: x(cData.x), y: y(cData.y) },
        { x: x(resultData.x), y: y(resultData.y) },
        { x: x(bData.x), y: y(bData.y) },
      ];

      g.append('polygon')
        .data([paraPoints])
        .attr('points', function (d) { return d.map(function (p) { return p.x + ',' + p.y; }).join(' '); })
        .attr('fill', KupasPalette.alpha(P.data, 0.06))
        .attr('stroke', KupasPalette.alpha(P.data, 0.35))
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '4 4');

      // Key dots
      keyData.forEach(function (d) {
        var role = keyLabels[d.word];
        g.append('circle')
          .attr('cx', x(d.x))
          .attr('cy', y(d.y))
          .attr('r', 8)
          .attr('fill', colors[role])
          .attr('opacity', 0.9)
          .attr('stroke', UI.viz_bg)
          .attr('stroke-width', 2);

        g.append('text')
          .datum(d).attr('class','analogy-label').attr('x', x(d.x) + 12)
          .attr('y', y(d.y) + 4)
          .attr('fill', colors[role])
          .attr('font-size', '13px')
          .attr('font-weight', '700')
          .text(d.word + ' (' + role + ')');
      });

      // Axes
      g.append('line')
        .attr('x1', x(0)).attr('x2', x(0))
        .attr('y1', 0).attr('y2', innerH)
        .attr('stroke', UI.axis);

      g.append('line')
        .attr('x1', 0).attr('x2', innerW)
        .attr('y1', y(0)).attr('y2', y(0))
        .attr('stroke', UI.axis);
      placeLabels(g, '.analogy-label', keyData, x, y, innerW, innerH, 13);
      g.selectAll('.analogy-label').raise();
    }

    [selectA, selectB, selectC].forEach(function (sel) {
      sel.addEventListener('change', updateAnalogy);
    });

    updateAnalogy();
  }

  // ============================================================
  // TAB 3: COSINE SIMILARITY EXPLORER
  // ============================================================

  function initSimilarity() {
    var selectA = document.getElementById('sim-a');
    var selectB = document.getElementById('sim-b');
    var resultEl = document.getElementById('sim-result');
    var svg = d3.select('#sim-plot');

    var sortedWords = WORDS.map(function (w) { return w.word; }).sort();
    [selectA, selectB].forEach(function (sel) {
      sortedWords.forEach(function (w) {
        var opt = document.createElement('option');
        opt.value = w;
        opt.textContent = w;
        sel.appendChild(opt);
      });
    });

    selectA.value = 'raja';
    selectB.value = 'ratu';

    function updateSim() {
      var aData = getWordData(selectA.value);
      var bData = getWordData(selectB.value);
      if (!aData || !bData) return;

      var sim = cosineSim(aData.vector, bData.vector);
      var angle = Math.acos(Math.max(-1, Math.min(1, sim))) * 180 / Math.PI;

      // Result display
      var barColor = sim > 0.7 ? UI.pos : sim > 0.3 ? UI.warn : sim > -0.3 ? UI.text_muted : UI.neg;
      resultEl.innerHTML =
        '<div class="sim-value" style="color:' + barColor + '">' + sim.toFixed(3) + '</div>' +
        '<div class="sim-label">Cosine similarity &middot; Sudut: ' + angle.toFixed(1) + '&deg;</div>' +
        '<div class="sim-bar-container">' +
        '<div class="sim-bar" style="width:' + ((sim + 1) / 2 * 100) + '%;background:' + barColor + '"></div>' +
        '</div>' +
        '<div style="font-size:0.75rem;color:var(--text-secondary);margin-top:0.5rem">' +
        'Skala: -1 (berlawanan) &larr; 0 (tidak terkait) &rarr; +1 (sama arah)' +
        '</div>';

      // Draw vectors
      svg.selectAll('*').remove();
      var W = 600, H = 300;
      var cx = W / 2, cy = H / 2;
      var maxLen = Math.min(W, H) * 0.38;

      // Origin
      var g = svg.append('g');

      // Grid circles
      [0.33, 0.66, 1.0].forEach(function (r) {
        g.append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', maxLen * r)
          .attr('fill', 'none')
          .attr('stroke', UI.grid)
          .attr('stroke-width', 1);
      });

      // Angle arc
      var aNorm = norm(aData.vector);
      var bNorm = norm(bData.vector);
      // Use PCA coords for direction visualization
      var aAngle = Math.atan2(aData.y, aData.x);
      var bAngle = Math.atan2(bData.y, bData.x);

      // Draw angle arc
      var arcStart = aAngle;
      var arcEnd = bAngle;
      // Ensure we draw the shorter arc
      var arcGen = d3.arc()
        .innerRadius(maxLen * 0.2)
        .outerRadius(maxLen * 0.25)
        .startAngle(arcStart)
        .endAngle(arcEnd);

      // Vector A dan B -- diberi sisi (side) berlawanan supaya jika kedua
      // vektor kebetulan nyaris searah (proyeksi 2D-nya berhimpit), label
      // keduanya tetap terpisah, tidak saling menimpa garis/panah.
      drawVector(g, cx, cy, aData.x * maxLen, aData.y * maxLen, P.data, selectA.value, -1, UI.viz_bg);
      drawVector(g, cx, cy, bData.x * maxLen, bData.y * maxLen, P.accentText, selectB.value, 1, UI.viz_bg);

      // Angle label -- didorong sedikit lebih jauh dari pusat + diberi latar
      // (halo) putih/gelap supaya tetap terbaca walau berada di atas garis.
      var midAngle = (aAngle + bAngle) / 2;
      var labelR = maxLen * 0.32;
      g.append('text')
        .attr('x', cx + Math.cos(midAngle) * labelR)
        .attr('y', cy + Math.sin(midAngle) * labelR)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', UI.text_muted)
        .attr('font-size', '12px')
        .style('paint-order', 'stroke')
        .style('stroke', UI.viz_bg).style('stroke-width', '4px')
        .text(angle.toFixed(0) + '\u00B0');
    }

    function drawVector(g, x1, y1, dx, dy, color, label, side, bg) {
      var x2 = x1 + dx;
      var y2 = y1 + dy;

      // Line
      g.append('line')
        .attr('x1', x1)
        .attr('y1', y1)
        .attr('x2', x2)
        .attr('y2', y2)
        .attr('stroke', color)
        .attr('stroke-width', 2.5);

      // Arrowhead
      var angle = Math.atan2(dy, dx);
      var arrowLen = 10;
      g.append('polygon')
        .attr('points', function () {
          var ax = x2 - arrowLen * Math.cos(angle - 0.4);
          var ay = y2 - arrowLen * Math.sin(angle - 0.4);
          var bx = x2 - arrowLen * Math.cos(angle + 0.4);
          var by = y2 - arrowLen * Math.sin(angle + 0.4);
          return x2 + ',' + y2 + ' ' + ax + ',' + ay + ' ' + bx + ',' + by;
        })
        .attr('fill', color);

      // Label -- digeser menjauhi ujung panah SEKALIGUS tegak lurus garis
      // (arah "side") supaya tidak menimpa garis vektor lain yang searah.
      var perp = angle + Math.PI / 2;
      var labelX = x2 + Math.cos(angle) * 14 + Math.cos(perp) * 11 * side;
      var labelY = y2 + Math.sin(angle) * 14 + Math.sin(perp) * 11 * side;
      g.append('text')
        .attr('x', labelX)
        .attr('y', labelY)
        .attr('fill', color)
        .attr('font-size', '13px')
        .attr('font-weight', '700')
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .style('paint-order', 'stroke')
        .style('stroke', bg).style('stroke-width', '4px')
        .text(label);
    }

    [selectA, selectB].forEach(function (sel) {
      sel.addEventListener('change', updateSim);
    });

    updateSim();
  }

  // ============================================================
  // INIT
  // ============================================================

  initScatter();
  initAnalogy();
  initSimilarity();

})();
