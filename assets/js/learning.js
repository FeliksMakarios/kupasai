/* Shared accessibility, navigation and input-state preservation. */
(function () {
  'use strict';
  var replaying = false;
  var history = [];
  var key = 'kupasai-theme-state:' + location.pathname;
  function selector(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    var parts = [];
    while (el && el !== document.body) {
      var parent = el.parentElement;
      if (!parent) return null;
      parts.unshift(el.localName + ':nth-child(' + (Array.prototype.indexOf.call(parent.children, el) + 1) + ')');
      el = parent;
    }
    return 'body>' + parts.join('>');
  }
  ['click','input','change'].forEach(function (type) {
    document.addEventListener(type, function (event) {
      if (replaying || (!event.isTrusted && !event.kupasKeyboard && !event.kupasPlayback)) return;
      var el = event.target.closest('button,input,select,textarea,[role="button"]');
      if (!el || el.id === 'theme-toggle' || (el.closest('.viz-tools,.motion,.explore,.nn-playground') && el.id !== 'lab-reset')) return;
      var entry = {type:type, selector:selector(el)};
      if (!entry.selector) return;
      if (type !== 'click') { entry.value=el.value; entry.checked=el.checked; }
      var last=history[history.length-1];
      if (last && type !== 'click' && last.type===type && last.selector===entry.selector) history[history.length-1]=entry;
      else history.push(entry);
    }, true);
  });
  window.KupasLearning = {saveForTheme: function () {
    try {sessionStorage.setItem(key,JSON.stringify({history:history,scroll:scrollY,focus:selector(document.activeElement)}));} catch(e) {}
  }};
  document.addEventListener('DOMContentLoaded',function () {
    // Diagram labels come from the tab and the nearest caption, not from element ids.
    function text(el){return el?el.textContent.replace(/\s+/g,' ').trim():'';}
    function describe(svg){
      var parts=[],panel=svg.closest('.tab-content'),tab=panel&&document.getElementById(panel.getAttribute('aria-labelledby'));
      if(tab)parts.push(text(tab));
      for(var el=svg.closest('.svg-scroll')||svg;el&&el!==panel&&el!==document.body;el=el.parentElement){
        var sib=el.previousElementSibling,found=null;
        while(sib&&!found){if(sib.matches('.section-label,h2,h3,h4'))found=sib;else if(sib.querySelector)found=sib.querySelector('.section-label,h2,h3,h4');sib=sib.previousElementSibling;}
        if(found){var t=text(found);if(t&&parts.indexOf(t)<0)parts.push(t);break;}
      }
      if(!parts.length)parts.push(text(document.querySelector('h1'))||'pembelajaran');
      return 'Diagram '+parts.join(': ');
    }
    // On phones, keep diagram text at a readable size and let the diagram scroll sideways.
    var MIN_TEXT=12,MAX_WIDTH=1200;
    function fitWidth(svg){
      var vb=svg.viewBox&&svg.viewBox.baseVal;if(!vb||!vb.width)return 0;
      var sizes=[];svg.querySelectorAll('text').forEach(function(t){if(t.textContent.trim())sizes.push(parseFloat(getComputedStyle(t).fontSize)||0);});
      sizes=sizes.filter(function(x){return x>0;}).sort(function(a,b){return a-b;});
      if(!sizes.length)return 0;
      var small=sizes[Math.floor(sizes.length*0.1)];
      return Math.round(Math.min(vb.width,MAX_WIDTH,vb.width*MIN_TEXT/small));
    }
    var hintObserver='ResizeObserver' in window?new ResizeObserver(function(entries){entries.forEach(function(e){updateHint(e.target);});}):null;
    function updateHint(wrap){
      var scrollable=wrap.scrollWidth>wrap.clientWidth+2;
      wrap.classList.toggle('is-scrollable',scrollable);
      if(scrollable){wrap.setAttribute('tabindex','0');wrap.setAttribute('role','region');wrap.setAttribute('aria-label',(wrap.firstElementChild&&wrap.firstElementChild.getAttribute('aria-label')||'Diagram')+', dapat digeser ke samping');}
      else{wrap.removeAttribute('tabindex');wrap.removeAttribute('role');wrap.removeAttribute('aria-label');}
    }
    function prepareSvg(svg){
      if(!svg.isConnected||svg.closest('.nn-playground,.explore,.theme-toggle,button,[aria-hidden="true"]'))return;
      var interactive=svg.querySelector('[tabindex],[role="button"],a');
      svg.setAttribute('role',interactive?'group':'img');
      if(!svg.getAttribute('aria-label')||svg.hasAttribute('data-auto-label')){svg.setAttribute('aria-label',describe(svg));svg.setAttribute('data-auto-label','');}
      var need=fitWidth(svg);
      var wrap=svg.parentElement&&svg.parentElement.classList.contains('svg-scroll')?svg.parentElement:null;
      if(!need){if(wrap)svg.style.removeProperty('--svg-min');return;}
      if(!wrap){wrap=document.createElement('div');wrap.className='svg-scroll';svg.before(wrap);wrap.appendChild(svg);if(hintObserver)hintObserver.observe(wrap);}
      svg.style.setProperty('--svg-min',need+'px');
      updateHint(wrap);
    }
    // Scrolling regions (wide or tall tables) must be reachable by keyboard.
    var scrollRegionCount=0; // numbered so that several regions on one page have distinct names
    function markScrollRegions(){
      document.querySelectorAll('main div,main table,main pre').forEach(function(el){
        if(el.classList.contains('svg-scroll'))return;
        var cs=getComputedStyle(el),can=function(v){return v==='auto'||v==='scroll';};
        var scrolls=((can(cs.overflowX)&&el.scrollWidth>el.clientWidth+2)||(can(cs.overflowY)&&el.scrollHeight>el.clientHeight+2))&&!el.querySelector('a,button,input,select,textarea,[tabindex]');
        if(scrolls&&!el.hasAttribute('tabindex')){
          el.setAttribute('tabindex','0');el.setAttribute('data-scroll-region','');
          if(el.localName==='div'&&!el.hasAttribute('role')){el.setAttribute('role','region');el.setAttribute('aria-label',(el.querySelector('table')?'Tabel':'Konten')+' '+(++scrollRegionCount)+' yang dapat digeser');}
        } else if(!scrolls&&el.hasAttribute('data-scroll-region')){
          el.removeAttribute('tabindex');el.removeAttribute('data-scroll-region');
          if(el.getAttribute('role')==='region'){el.removeAttribute('role');el.removeAttribute('aria-label');}
        }
      });
    }
    var scrollTimer;
    function scheduleScrollRegions(){clearTimeout(scrollTimer);scrollTimer=setTimeout(markScrollRegions,120);}
    window.addEventListener('resize',scheduleScrollRegions);
    document.addEventListener('click',scheduleScrollRegions);
    // Existing clickable SVG marks become keyboard-operable, including rebuilt marks.
    function accessible(root) {
      root.querySelectorAll('svg rect,svg circle,svg g,.token-chip,.pred-chip,.qa-token').forEach(function(el){
        var clickable=(el.__on || []).some(function(x){return x.type==='click';}) || el.matches('.token-chip,.pred-chip,.qa-token');
        if (!clickable || el.hasAttribute('tabindex')) return;
        el.setAttribute('tabindex','0');el.setAttribute('role','button');
        if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label',el.textContent.trim() || (el.__data__ && (el.__data__.word || el.__data__.label)) || ('Tampilkan detail '+describe(el.closest('svg'))+' pada x '+(el.getAttribute('x')||el.getAttribute('cx')||'?')+', y '+(el.getAttribute('y')||el.getAttribute('cy')||'?')));
        el.addEventListener('keydown',function(e){
          if(e.target!==el)return;
          var svg=el.closest('svg');
          if(svg&&['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].indexOf(e.key)>=0){
            e.preventDefault();var marks=Array.from(svg.querySelectorAll('[role="button"]')),index=marks.indexOf(el);
            var next=e.key==='Home'?0:e.key==='End'?marks.length-1:(index+(['ArrowLeft','ArrowUp'].indexOf(e.key)>=0?-1:1)+marks.length)%marks.length;
            marks.forEach(function(m,i){m.setAttribute('tabindex',i===next?'0':'-1');});marks[next].focus();return;
          }
          if(e.key==='Enter'||e.key===' '){e.preventDefault();var click=new MouseEvent('click',{bubbles:true});click.kupasKeyboard=true;el.dispatchEvent(click);}});
      });
      var svgs=Array.from(root.querySelectorAll('svg'));
      if(root.closest){var owner=root.closest('svg');if(owner)svgs.push(owner);}
      svgs.forEach(function(svg){var marks=Array.from(svg.querySelectorAll('[role="button"]'));var current=marks.find(function(m){return m===document.activeElement;})||marks.find(function(m){return m.getAttribute('tabindex')==='0';});marks.forEach(function(m,i){m.setAttribute('tabindex',m===(current||marks[0])?'0':'-1');});});
    }
    // Advance the existing renderer, so automatic and manual steps use the same math.
    let pauseActive = null;
    function pausePlayback() {
      if (pauseActive) pauseActive();
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) pausePlayback(); });
    window.addEventListener('pagehide', pausePlayback);
    for (const type of ['click', 'input', 'change']) {
      document.addEventListener(type, event => {
        if (!event.kupasPlayback && !event.target.closest('.viz-tools')) pausePlayback();
      }, true);
    }
    function command(name, label) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'viz-' + name;
      button.textContent = label;
      return button;
    }
    function tools(label) {
      const row = document.createElement('div');
      row.className = 'viz-tools';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', label);
      return row;
    }
    function trigger(element, type) {
      // Save the actual changes for theme replay, never the timer or fullscreen action.
      const event = type === 'click' ? new MouseEvent(type, {bubbles:true}) : new Event(type, {bubbles:true});
      event.kupasPlayback = true;
      element.dispatchEvent(event);
    }
    function player(row, adapter, interval) {
      const play = command('play', 'Putar');
      const speed = document.createElement('select');
      speed.setAttribute('aria-label', 'Kecepatan pemutaran');
      for (const rate of [0.5, 1, 1.5, 2]) {
        speed.add(new Option(rate.toLocaleString('id-ID') + '×', String(rate)));
      }
      speed.value = '1';
      let timer;
      function pause() {
        clearTimeout(timer);
        play.textContent = 'Putar';
        if (pauseActive === pause) pauseActive = null;
      }
      function schedule() {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (!row.isConnected || row.closest('[hidden]') || document.hidden) return pause();
          adapter.next();
          if (adapter.atEnd()) pause();
          else schedule();
        }, interval / Number(speed.value));
      }
      play.addEventListener('click', () => {
        const running = pauseActive === pause;
        pausePlayback();
        if (running) return;
        if (adapter.atEnd()) adapter.first();
        if (adapter.atEnd()) return;
        play.textContent = 'Jeda';
        pauseActive = pause;
        schedule();
      });
      speed.addEventListener('change', () => {
        if (pauseActive === pause) schedule();
      });
      row.append(play, speed);
      if (adapter.reset) {
        const reset = command('reset', 'Reset');
        reset.addEventListener('click', () => { pausePlayback(); adapter.reset(); });
        row.append(reset);
      }
    }
    function nativeSteps(steps) {
      const prev = steps.querySelector('[id$="-prev"]');
      const next = steps.querySelector('[id$="-next"]');
      if (!prev || !next) return;
      const row = tools('Pemutaran langkah');
      steps.after(row);
      steps.querySelector('span')?.setAttribute('aria-live', 'polite');
      function first() {
        // All current walkthroughs have fewer than 10 steps. Guard against a broken renderer.
        for (let i = 0; !prev.disabled && i < 50; i++) trigger(prev, 'click');
      }
      player(row, {next:()=>trigger(next,'click'), atEnd:()=>next.disabled, first, reset:first}, 3000);
    }
    function discreteSteps(row, count, draw, initial, nativeReset, interval) {
      const prev = command('prev', '← Mundur');
      const next = command('next', 'Maju →');
      let index;
      function sync(value) {
        index = value;
        prev.disabled = index <= 0;
        next.disabled = index >= (typeof count === 'function' ? count() : count) - 1;
      }
      function jump(value) {
        const length = typeof count === 'function' ? count() : count;
        sync(Math.max(0, Math.min(value, length - 1)));
        draw(index);
      }
      prev.addEventListener('click', () => { pausePlayback(); jump(index - 1); });
      next.addEventListener('click', () => { pausePlayback(); jump(index + 1); });
      row.append(prev);
      player(row, {
        next:()=>jump(index + 1), atEnd:()=>next.disabled, first:()=>jump(0),
        reset:nativeReset ? null : ()=>jump(initial)
      }, interval);
      row.querySelector('.viz-play').after(next);
      sync(initial);
      return {sync, jump, position:()=>index};
    }
    function sweep(panel, input) {
      // A sweep varies one parameter. Never move unrelated inputs in a multivariate model.
      const min = Number(input.min), step = Number(input.step || 1);
      const count = Math.round((Number(input.max) - min) / step) + 1;
      if (!input.min || !input.max || !(count >= 2 && count <= 101)) return;
      const row = tools('Perubahan nilai parameter');
      const reset = panel.querySelector('#lab-reset');
      if (reset) reset.before(row);
      else panel.querySelector('.viz-view').after(row);
      const current = () => Math.round((Number(input.value) - min) / step);
      const controls = discreteSteps(row, count, i => {
        input.value = String(Number((min + i * step).toFixed(10)));
        trigger(input, 'input');
      }, current(), reset, count <= 12 ? 1500 : 650);
      input.addEventListener('input', () => controls.sync(current()));
      // Keep key metrics beside the parameter during playback.
      if (panel.querySelector('#lab-variable')) {
        const progress=document.createElement('output');
        progress.className='series-readout';
        progress.setAttribute('aria-live','off');
        const update=()=>{
          const labels=panel.querySelectorAll('#lab-result th');
          const values=panel.querySelectorAll('#lab-result tbody tr:first-child td');
          progress.textContent=Array.from(values,(cell,i)=>(labels[i]?.textContent||'')+' '+cell.textContent.replace(' (pilihan)','')).join(' · ');
        };
        input.addEventListener('input',update);
        reset?.addEventListener('click',update);
        row.after(progress);update();
      }
      if (reset) {
        row.append(reset);
        reset.addEventListener('click', () => { pausePlayback(); controls.sync(current()); });
      }
    }
    function traceSteps(list, elements, label, diagram) {
      if (!elements.length) return;
      const row = tools(label);
      const status = document.createElement('span');
      status.setAttribute('aria-live','polite');
      row.append(status);
      (list.closest('.table-scroll') || list).before(row);
      function draw(index) {
        elements.forEach((el,i) => {
          el.classList.toggle('viz-current', i === index);
          if (i === index) el.setAttribute('aria-current', 'step');
          else el.removeAttribute('aria-current');
        });
        status.textContent = 'Langkah ' + (index + 1) + ' / ' + elements.length;
        if (diagram) diagram(index);
      }
      const state = discreteSteps(row, elements.length, draw, 0, null, 3000);
      state.jump(0);
      window.KupasState?.register('trace:' + list.id, {getState:state.position, setState:state.jump});
    }
    function tracePanel(panel) {
      const formulas = panel.querySelector('#step-trace-list');
      if (formulas) traceSteps(formulas, formulas.children.length ? Array.from(formulas.children) : [], 'Urutan rumus gradient descent');
      const robot = panel.querySelector('#robot-solution-table');
      if (robot) {
        const nodes = panel.querySelectorAll('#robot-graph .graph-node');
        traceSteps(robot, Array.from(robot.tBodies[0].rows), 'Langkah robot', index => {
          for (const node of nodes) {
            const name = Array.from(node.querySelectorAll('text'), text).join(' | ');
            node.classList.toggle('viz-current', name === text(robot.tBodies[0].rows[index].cells[2]));
          }
        });
      }
      const jug = panel.querySelector('#kendi-solution-table');
      if (jug) {
        const labels = panel.querySelectorAll('#kendi-grid text');
        traceSteps(jug, Array.from(jug.tBodies[0].rows), 'Langkah pengisian kendi', index => {
          for (const label of labels) {
            if (text(label).startsWith('#')) label.previousElementSibling.previousElementSibling
              .classList.toggle('viz-current', text(label) === '#' + (index + 1));
          }
        });
      }
    }

    // Native fullscreen keeps the original node, its input handlers and focus order intact.
    document.addEventListener('fullscreenchange', () => {
      pausePlayback();
      document.querySelectorAll('.viz-expand').forEach(button => {
        const expanded = document.fullscreenElement === button.closest('.viz-main');
        button.textContent = expanded ? 'Keluar layar penuh' : 'Layar penuh';
        button.setAttribute('aria-pressed', String(expanded));
      });
    });
    function preparePanel(panel) {
      if (panel.querySelector('.viz-view')) return;
      const view = tools('Tampilan visualisasi');
      view.classList.add('viz-view');
      panel.prepend(view);
      if (document.fullscreenEnabled && panel.requestFullscreen) {
        const expand = command('expand', 'Layar penuh');
        expand.setAttribute('aria-pressed', 'false');
        const status = document.createElement('span');
        status.setAttribute('role','status');
        expand.addEventListener('click', async () => {
          status.textContent = '';
          try {
            if (document.fullscreenElement === panel) await document.exitFullscreen();
            else await panel.requestFullscreen();
          } catch (_) {
            status.textContent = 'Peramban tidak mengizinkan layar penuh.';
          }
        });
        view.append(status, expand);
      } else view.hidden = true;
      if (panel.classList.contains('nn-playground') && window.mountPlayground) {
        window.mountPlayground(panel);
        return;
      }
      if (panel.dataset.explore && window.NaturalisExplore) {
        window.NaturalisExplore(panel);
        return;
      }
      if (panel.dataset.motion && window.NaturalisMotion) {
        const controls = tools('Langkah simulasi');
        window.NaturalisMotion.mount(panel, controls, discreteSteps, pausePlayback);
        return;
      }
      const steps = panel.querySelector('.step-controls');
      const ranges = panel.querySelectorAll('input[type=range]');
      if (steps) nativeSteps(steps);
      else if (ranges.length === 1) sweep(panel, ranges[0]);
      else tracePanel(panel);
    }
    // Everything below can run again after the main content is rebuilt for a theme switch.
    function enhance(){
      document.querySelectorAll('table').forEach(function(t){if(t.parentElement.classList.contains('table-scroll'))return;var wrap=document.createElement('div');wrap.className='table-scroll';t.before(wrap);wrap.appendChild(t);});
      accessible(document);
      document.querySelectorAll('svg').forEach(prepareSvg);
      document.querySelectorAll("main[data-topic] .viz-main").forEach(preparePanel);
      markScrollRegions();
      // On phones the course code moves from the navbar into the page header.
      var meta=document.querySelector('.navbar-meta'),head=document.querySelector('.page-header-content');
      if(meta&&head&&!head.querySelector('.page-meta-mobile')){var m=document.createElement('p');m.className='page-meta-mobile';m.textContent=meta.textContent;var back=head.querySelector('.back-link');(back||head.firstElementChild).after(m);}
      document.querySelectorAll('input,select,textarea').forEach(function(el){if(el.id && !document.querySelector('label[for="'+el.id+'"]')&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.id.replace(/-/g,' '));});
      bindNote();
    }
    var pending=new Set(),queued=false;
    function flush(){queued=false;pending.forEach(prepareSvg);pending.clear();scheduleScrollRegions();}
    new MutationObserver(function(records){records.forEach(function(r){
      if(r.target.closest?.('.nn-playground,.explore'))return;
      r.addedNodes.forEach(function(n){if(n.nodeType===1)accessible(n.parentElement || n);});
      var svg=r.target.closest && (r.target.localName==='svg'?r.target:r.target.closest('svg'));
      if(r.type==='childList') r.addedNodes.forEach(function(n){if(n.nodeType===1&&n.querySelectorAll)n.querySelectorAll('svg').forEach(function(x){pending.add(x);});if(n.localName==='svg')pending.add(n);});
      if(svg)pending.add(svg);
      if(pending.size&&!queued){queued=true;requestAnimationFrame(flush);}
      if(r.type==='childList')scheduleScrollRegions();
    });}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['viewBox']});
    // Learning notes persist per page in this browser only.
    function bindNote(){
      var note=document.getElementById('reflection'),topic=document.querySelector('main[data-topic]')?.dataset.topic,notePath=topic?'/kupasai/'+topic+'/':location.pathname,noteKey='kupasai-reflection:'+notePath,status=document.getElementById('reflection-status');
      if(!note||note.hasAttribute('data-bound'))return;
      note.setAttribute('data-bound','');
      try{var stored=localStorage.getItem(noteKey) || localStorage.getItem(noteKey+'index.html');if(stored&&!note.value)note.value=stored;}catch(e){}
      note.addEventListener('input',function(){
        try{if(note.value)localStorage.setItem(noteKey,note.value);else {localStorage.removeItem(noteKey);localStorage.removeItem(noteKey+'index.html');}
          if(status)status.textContent='Tersimpan di peramban ini pukul '+new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})+'.';}
        catch(e){if(status)status.textContent='Catatan tidak dapat disimpan di peramban ini.';}
      });
    }
    enhance();
    function replay(saved){
      replaying=true;
      saved.history.forEach(function(e){var el=document.querySelector(e.selector);if(!el)return;if(e.type==='click')el.dispatchEvent(new MouseEvent('click',{bubbles:true}));else{el.value=e.value;if(e.checked!==undefined)el.checked=e.checked;el.dispatchEvent(new Event(e.type,{bubbles:true}));}});
      history=saved.history;replaying=false;
      requestAnimationFrame(function(){window.scrollTo(0,saved.scroll);if(saved.focus){var focus=document.querySelector(saved.focus);if(focus)focus.focus({preventScroll:true});}});
    }
    var saved;
    try {saved=JSON.parse(sessionStorage.getItem(key));sessionStorage.removeItem(key);} catch(e) {}
    if(saved)replay(saved);
    // Theme switch without a reload: rebuild <main> from the page source, rerun its
    // scripts (data and the D3 bundle stay loaded), then replay the learner's inputs.
    window.KupasLearning.rerender=function(){
      var main=document.querySelector('main');
      if(!main||!window.fetch||!window.DOMParser||location.protocol==='file:')return Promise.reject(new Error('unsupported'));
      var state={history:history.slice(),scroll:scrollY,focus:selector(document.activeElement),modules:window.KupasState?window.KupasState.capture():{}};
      return fetch(location.pathname+location.search,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}).then(function(html){
        var doc=new DOMParser().parseFromString(html,'text/html'),fresh=doc.querySelector('main');
        if(!fresh)throw new Error('no main');
        var node=document.importNode(fresh,true);
        node.style.minHeight=main.offsetHeight+'px';
        main.replaceWith(node);
        // Imported <script> elements stay inert; page scripts run again as fresh copies.
        var sources=[].slice.call(doc.body.querySelectorAll('script[src]')).map(function(x){return x.getAttribute('src');})
          .concat(['/assets/js/experiments.js','/assets/js/catalog.js','/assets/js/offline.js'])
          .filter(function(src){return !/vendor\/|data\.js$|theme\.js$|learning\.js$/.test(src);});
        return sources.reduce(function(chain,src){return chain.then(function(){return new Promise(function(resolve,reject){
          var s=document.createElement('script');s.src=src;s.onload=function(){s.remove();resolve();};s.onerror=reject;document.body.appendChild(s);
        });});},Promise.resolve()).then(function(){
          enhance();replay(state);if(window.KupasState)window.KupasState.restore(state.modules);
          requestAnimationFrame(function(){node.style.minHeight='';});
        });
      });
    };
    var main=document.querySelector('main')||document.querySelector('.viz-container,.content-wrapper,.topic-table-wrap');
    if(main){main.id=main.id||'main-content';var skip=document.createElement('a');skip.className='skip-link';skip.href='#'+main.id;skip.textContent='Langsung ke materi';document.body.prepend(skip);main.setAttribute('tabindex','-1');}
  });
})();
