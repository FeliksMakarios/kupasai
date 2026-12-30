'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const topics = new Set(Object.values(require('../scripts/fields.json')).flat());

// Executed in Chromium. All coordinates are CSS pixels, including nested transforms.
function inspect() {
  const findings = [];
  let diagrams = 0, labels = 0, arrows = 0;
  const visible = node => {
    if (getComputedStyle(node).visibility !== 'visible') return false;
    for (let cursor=node; cursor; cursor=cursor.parentElement) {
      if (getComputedStyle(cursor).opacity === '0') return false;
    }
    return true;
  };
  const overlap = (a,b) => Math.min(a.right,b.right) - Math.max(a.left,b.left);
  for (const svg of document.querySelectorAll('main svg')) {
    const frame = svg.getBoundingClientRect();
    if (!frame.width || !frame.height || !visible(svg)) continue;
    const diagram = svg.id || 'svg-' + (diagrams + 1);
    diagrams++;
    const boxes = [];
    for (const node of svg.querySelectorAll('text')) {
      const name = node.textContent.trim().slice(0,80);
      if (!name || node.ownerSVGElement !== svg || !visible(node)) continue;
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      labels++;
      if (getComputedStyle(svg).overflow !== 'visible' &&
          Math.max(frame.left-box.left, frame.top-box.top, box.right-frame.right, box.bottom-frame.bottom) > 2)
        findings.push({diagram, type:'outside', name});
      for (const other of boxes) {
        const x = overlap(box,other.box);
        const y = Math.min(box.bottom,other.box.bottom) - Math.max(box.top,other.box.top);
        if (x > 2 && y > Math.max(2,Math.min(box.height,other.box.height)*0.22))
          findings.push({diagram,type:'pair',name,other:other.name,px:[Math.round(x),Math.round(y)]});
      }
      boxes.push({box,name});
    }
    for (const edge of svg.querySelectorAll('path,line,polyline')) {
      if (!boxes.length || edge.ownerSVGElement !== svg) continue;
      const style = getComputedStyle(edge);
      if (style.markerEnd === 'none' && style.markerStart === 'none') continue;
      if (!visible(edge)) continue;
      const matrix = edge.getScreenCTM(), length = edge.getTotalLength();
      if (!matrix || !length) continue;
      arrows++;
      const bounds = edge.getBoundingClientRect();
      const candidates = boxes.filter(({box})=>overlap(box,bounds)>=0 &&
        box.top<=bounds.bottom && box.bottom>=bounds.top);
      if (!candidates.length) continue;
      const steps = Math.max(1,Math.min(512,Math.ceil(length*Math.hypot(matrix.a,matrix.b)/3)));
      for (let k=0; k<=steps && candidates.length; k++) {
        const point = edge.getPointAtLength(k*length/steps).matrixTransform(matrix);
        for (let i=candidates.length-1; i>=0; i--) {
          const {box,name} = candidates[i];
          if (point.x>box.left+1 && point.x<box.right-1 && point.y>box.top+2 && point.y<box.bottom-2) {
            findings.push({diagram,type:'arrow',name,edge:edge.id || edge.tagName});
            candidates.splice(i,1);
          }
        }
      }
    }
  }
  return {tab:document.querySelector('.tab-btn[aria-selected=true]')?.dataset.tab || null,
    diagrams,labels,arrows,findings};
}

function create(reports) {
  const runs = [];
  const widths = [1280,320];
  return {
    async scan(page,file,width) {
      const slug = file.split(path.sep).slice(0,-1).join('/');
      if (!topics.has(slug) || !widths.includes(width)) return;
      runs.push({slug,width,...await page.evaluate(inspect)});
    },
    save() {
      fs.writeFileSync(path.join(reports,'visual-audit.json'),JSON.stringify(runs,null,2));
    },
    check() {
      this.save();
      for (const width of widths) {
        const rows = runs.filter(row=>row.width===width);
        const visited = new Set(rows.map(row=>row.slug));
        assert.deepEqual(visited,topics,'Audit SVG tidak lengkap pada lebar '+width);
        const sum = key => rows.reduce((s,r)=>s+r[key],0);
        assert(sum('labels')>0 && sum('arrows')>0,'Audit SVG tidak menemukan label atau panah');
        const full = rows.find(row=>row.slug==='nlp/transformer' && row.tab==='full');
        assert(full && full.arrows>0 && !full.findings.some(f=>f.diagram==='full-plot' && f.type==='arrow' && f.name==='Q ↓'),
          'Periksa posisi Q dan panah pada Transformer');
        for (const row of rows) {
          const clipped = row.findings.filter(f=>f.type==='outside' && ['ga-chart','bp-net-plot'].includes(f.diagram));
          assert.deepEqual(clipped,[], 'Label terpotong pada '+row.slug+' di lebar '+width);
        }
        const hits = rows.flatMap(r=>r.findings.map(f=>[r.slug,r.tab,f.diagram,f.type,f.name,f.other]));
        console.log('[SVG]',width,visited.size,'topik',rows.length,'tampilan',sum('diagrams'),'diagram',sum('labels'),'label',sum('arrows'),'panah',hits.length,'indikasi');
        if (hits.length) console.log('[SVG] Sampel',JSON.stringify(hits.slice(0,12)));
      }
    }
  };
}
module.exports = {create,inspect};
