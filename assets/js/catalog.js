(function(){
'use strict';
const topics=window.KupasCatalog||[],prefix='kupasai-progress:',notePrefix='kupasai-reflection:';
const get=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},put=(k,v)=>{try{localStorage.setItem(k,v);return true;}catch(_){return false;}};
const storageAvailable=(()=>{try{localStorage.getItem(prefix);return true;}catch(_){return false;}})();
const isComplete=slug=>get(prefix+slug)==='complete';
const element=(name,className,text)=>{const e=document.createElement(name);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;};
function completeMark(){return element('p','topic-complete','✓ Uji pemahaman selesai');}
// Same markup as the static course lists: lead sentence, the rest behind "Selengkapnya".
function topicCard(t,index){
 const li=element('li','topic-entry'),article=document.createElement('article'),actions=element('div','topic-actions');li.dataset.slug=t.slug;
 if(index!==undefined){const number=element('span','topic-number',String(index+1).padStart(2,'0'));number.setAttribute('aria-hidden','true');li.append(number);}
 for(const [label,suffix]of [['Materi Belajar',''],['Laboratorium Pendamping','laboratorium/']]){const a=element('a','topic-button'+(suffix?' secondary':''),label);a.href='/'+t.slug+'/'+suffix;actions.append(a);}
 const cut=t.description.indexOf('. '),lead=cut<0?t.description:t.description.slice(0,cut+1),rest=cut<0?'':t.description.slice(cut+2);
 article.append(element('h2','',t.title),element('p','topic-meta',t.level+' · Estimasi '+t.minutes+' menit'),element('p','topic-description',lead));
 if(rest){const more=element('details','topic-more'),summary=element('summary','','Selengkapnya');summary.append(element('span','visually-hidden',' tentang '+t.title));more.append(summary,element('p','topic-description',rest));article.append(more);}
 article.append(actions);if(isComplete(t.slug))article.append(completeMark());
 li.append(article);return li;
}
window.KupasTopicCard=topicCard;
// Progress summaries: "3 dari 13 topik selesai" with a bar. Slots stay hidden without storage.
function showProgress(slot,list,compact){
 const done=list.filter(t=>isComplete(t.slug)).length;
 if(!storageAvailable){slot.hidden=true;return;}
 if(compact&&!done){slot.hidden=true;return;}
 const bar=document.createElement('progress');bar.max=list.length;bar.value=done;bar.setAttribute('aria-label','Progres belajar');
 slot.replaceChildren(element('span','',done?done+' dari '+list.length+' topik selesai':'Belum ada topik yang selesai. Topik ditandai selesai setelah Uji Pemahaman dijawab benar semua.'),bar);slot.hidden=false;
}
window.KupasProgress=showProgress;
document.querySelectorAll('[data-progress]').forEach(slot=>showProgress(slot,topics.filter(t=>t.field===slot.dataset.progress),slot.classList.contains('compact')));
document.querySelectorAll('.topic-list-wrap .topic-entry[data-slug]').forEach(entry=>{if(isComplete(entry.dataset.slug))entry.querySelector('article').append(completeMark());});
 const paths={
  pemula:{title:'AI dari nol',description:'Mulai dari mengolah data, memahami model sederhana, lalu menilai hasilnya sebelum masuk ke jaringan saraf.',slugs:['ml/pandas','ml/statistika','ml/peluang','ml/pembagian-data','ml/linear-regression','ml/logistic-regression','ml/evaluasi-model','ml/decision-tree','ml/random-forest','ml/clustering','ml-lanjut/forward-propagation','ml-lanjut/nonlinearity-activation','ml-lanjut/gradient-descent','ml-lanjut/backprop-visualizer']},
  praktisi:{title:'Penerapan AI',description:'Mulai dari evaluasi dan risiko kebocoran data, lanjutkan ke kasus terapan serta NLP berbasis bukti. Diasumsikan sudah memahami dasar Python dan pemelajaran mesin.',slugs:['ml/evaluasi-model','ml/validasi-silang','ml-lanjut/biaya-kelas','ml-lanjut/kalibrasi','ml/churn-prediction','ml-lanjut/regularization','ml-lanjut/optimizer','nlp/tokenisasi-indonesia','nlp/word-embeddings','nlp/self-attention','nlp/transformer','nlp/rag-berbukti','nlp/evaluasi-generatif']}
 };
window.NaturalisPaths=paths;
function trackContext(params,topic){
 const role=params.get('profil'),field=params.get('kuliah');
 const path=Object.hasOwn(paths,role)?paths[role]:null;
 const list=path?path.slugs.map(slug=>topics.find(t=>t.slug===slug)):role==='mahasiswa'?topics.filter(t=>t.field===field):[];
 const index=list.indexOf(topic);
 if(index<0)return null;
 const query=new URLSearchParams({profil:role});
 if(!path)query.set('kuliah',field);
 return {list,index,query:'?'+query.toString()};
}
// Home: pick up where the learner left off.
const resume=document.getElementById('home-continue');
if(resume){
 let last=null;try{last=JSON.parse(get('kupasai-last'));}catch(_){}
 const t=last&&topics.find(x=>x.slug===last.slug),done=topics.filter(x=>isComplete(x.slug)).length;
 if(t||done){
  resume.append(element('h2','','Lanjutkan belajar'));
  if(t){const link=element('a','topic-button',t.title+(last.lab?' · Laboratorium Pendamping':' · Materi Belajar')+' →');link.href='/'+t.slug+'/'+(last.lab?'laboratorium/':'')+(trackContext(new URLSearchParams(last.track||''),t)?.query||'');resume.append(element('p','','Terakhir Anda membuka:'),link);}
  const total=element('p','progress-summary');showProgress(total,topics);resume.append(total);resume.hidden=false;
 }
}
const search=document.getElementById('topic-search');
if(search){
 const list=document.getElementById('topic-results'),searchStatus=document.getElementById('search-status');
 function show(){
  const q=search.value.trim().toLocaleLowerCase('id-ID');list.replaceChildren();
  if(!q){searchStatus.textContent='Ketik untuk mencari di '+topics.length+' topik.';return;}
  const found=topics.filter(t=>(t.title+' '+t.slug+' '+t.prerequisite+' '+t.description).toLocaleLowerCase('id-ID').includes(q));
  found.forEach(t=>list.append(topicCard(t)));searchStatus.textContent=found.length+' topik ditemukan.';
 }
 search.addEventListener('input',show);
 // The home page search form lands here with ?cari=...
 const asked=new URLSearchParams(location.search).get('cari');
 if(asked){search.value=asked.slice(0,100);requestAnimationFrame(()=>search.scrollIntoView({block:'center'}));}
 show();
}
const panel=document.querySelector('main[data-topic]');if(!panel)return;
const topic=topics.find(t=>t.slug===panel.dataset.topic);if(!topic)return;
const context=trackContext(new URLSearchParams(location.search),topic);
if(context){
 const {list,index,query}=context;
 const back='/trek-belajar/'+query+'#track-plan';
 const label=element('a','back-link','← Kembali ke trek saya · Langkah '+(index+1)+' dari '+list.length);
 label.href=back;
 if(panel.dataset.space==='laboratorium')panel.querySelector('.companion-header').prepend(label,document.createElement('br'));
 else panel.querySelector('.back-link')?.replaceWith(label);
 document.querySelector('.navbar-links a[href="/trek-belajar/"]').href=back;
 for(const link of panel.querySelectorAll('.lesson-next a.topic-button,.companion-header a[href="/'+topic.slug+'/"]'))link.search=query;
 const nav=panel.querySelector('.lesson-sequence');
 if(nav){
  nav.replaceChildren();
  for(const i of [index-1,index+1]){
   if(i<0)continue;
   const next=list[i];
   const link=element('a','',next?(i<index?'← Sebelumnya · ':'Berikutnya → ')+next.title:'Lihat progres trek →');
   link.href=next?'/'+next.slug+'/'+query:back;
   nav.append(link);
  }
 }
}
put('kupasai-last',JSON.stringify({slug:topic.slug,track:context?.query,lab:panel.dataset.space==='laboratorium'}));
const checks=document.getElementById('concept-checks'),status=document.getElementById('quiz-status'),answers=new Map();
const quiz=checks?[
 ...topic.questions.map(([question,correct,explanation])=>({question,explanation,options:['Benar','Salah'],correct:String(correct),values:['true','false']})),
 ...topic.choices.concat(topic.cases).map(([question,options,correct,explanation])=>({question,options,correct:String(correct),explanation})),
 ...topic.calculations.map(([question,correct,explanation])=>({question,correct,explanation}))
]:[];
function score(){
 const right=[...answers.values()].filter(Boolean).length;
 if(right===quiz.length){
  document.dispatchEvent(new CustomEvent('nl-quiz-complete',{detail:{slug:topic.slug}}));
  status.textContent=put(prefix+topic.slug,'complete')?'Latihan selesai. Progres tersimpan di peramban ini.':'Latihan selesai. Penyimpanan peramban tidak tersedia.';
 } else status.textContent='Latihan berjalan · '+right+'/'+quiz.length+' benar.';
}
quiz.forEach((item,i)=>{
 const field=document.createElement('fieldset'),feedback=element('p','quiz-feedback');
 feedback.setAttribute('aria-live','polite');
 field.appendChild(element('legend','',(i+1)+'. '+item.question));
 function record(ok,detail){
  answers.set(i,ok);
  feedback.textContent=(ok?'Benar. ':'Belum tepat. ')+detail;
  score();
 }
 if(item.options){
  item.options.forEach((text,index)=>{
   const label=document.createElement('label'),radio=document.createElement('input');
   radio.type='radio';radio.name='concept-'+i;radio.value=item.values?.[index]??String(index);
   radio.addEventListener('change',()=>record(radio.value===item.correct,item.explanation));
   label.append(radio,document.createTextNode(text));field.appendChild(label);
  });
  if(!item.values)field.classList.add('choice');
 }else{
  const form=document.createElement('form'),input=document.createElement('input');
  input.type='text';input.inputMode=item.correct<0?'text':'decimal';input.autocomplete='off';
  input.setAttribute('aria-label','Jawaban angka soal '+(i+1));
  input.placeholder='Contoh 0,5 atau 0.5';
  feedback.id='result-'+i;
  input.setAttribute('aria-describedby',feedback.id);
  input.addEventListener('input',()=>{
   feedback.textContent='';
   if(answers.delete(i))score();
  });
  form.addEventListener('submit',event=>{
   event.preventDefault();
   const raw=input.value.trim().replace(',','.').replace('−','-');
   if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw)||!Number.isFinite(Number(raw))){
    feedback.textContent='Masukkan angka dengan koma atau titik sebagai pemisah desimal.';
    return;
   }
   record(Math.abs(Number(raw)-item.correct)<=Number.EPSILON*Math.max(1,Math.abs(item.correct))*4,'Jawaban '+String(item.correct).replace('.',',')+'. '+item.explanation+'.');
  });
  form.append(input,element('button','','Periksa jawaban'));
  field.append(form);
 }
 field.appendChild(feedback);checks.appendChild(field);
});
if(status&&isComplete(topic.slug))status.textContent='Progres sebelumnya tetap tersimpan. Coba delapan soal ini untuk menguji kembali pemahaman Anda.';
const msg=document.getElementById('backup-status')||document.getElementById('learning-status');
const noteKey=notePrefix+'/kupasai/'+topic.slug+'/';
function backupRules(){
 const rules=new Map();
 for(const {slug} of topics){
  const note=notePrefix+'/kupasai/'+slug+'/';
  rules.set(note,()=>true);
  rules.set(note+'index.html',()=>true);
  rules.set(prefix+slug,v=>v==='complete');
  rules.set('nl-bookmark:'+slug,v=>v==='1');
  rules.set('nl-review:'+slug,window.nlValidAssessmentEntry);
 }
 for(const type of ['diagnostic','evaluation'])rules.set('nl-assessment:'+type,window.nlValidAssessmentEntry);
 return (key,value)=>typeof value==='string'&&value.length<=50000&&rules.get(key)?.(value,key);
}
document.getElementById('export-notes')?.addEventListener('click',()=>{
 if(panel.dataset.mode==='class')return;
 const entries={},valid=backupRules();
 try{
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i),v=localStorage.getItem(k);
   if(k.startsWith(notePrefix)&&v.length>50000){msg.textContent='Catatan melebihi 50.000 karakter. Ringkas sebelum mengekspor.';return;}
   if(valid(k,v))entries[k]=v;
  }
 }catch(_){msg.textContent='Penyimpanan tidak tersedia.';return;}
 const blob=new Blob([JSON.stringify({format:'kupasai-learning',version:1,entries})],{type:'application/json'});
 if(blob.size>1000000){msg.textContent='Cadangan melebihi batas impor 1 MB. Ringkas catatan sebelum mengekspor.';return;}
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='kupasai-catatan.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 msg.textContent='Cadangan siap diunduh. Simpan sebelum menghapus data peramban.';
});
document.getElementById('import-notes')?.addEventListener('change',async e=>{
 const file=e.target.files[0];
 if(!file||panel.dataset.mode==='class')return;
 try{
  if(file.size>1000000)throw Error('File terlalu besar (maksimum 1 MB).');
  const data=JSON.parse(await file.text());
  if(panel.dataset.mode==='class')return;
  if(data?.format!=='kupasai-learning'||data.version!==1||!data.entries||
     typeof data.entries!=='object'||Array.isArray(data.entries))throw Error('Format cadangan tidak dikenali.');
  const entries=Object.entries(data.entries),valid=backupRules();
  if(!entries.every(([key,value])=>valid(key,value)))throw Error('Entri cadangan tidak valid.');
  let count=0;
  for(const [k,v] of entries){
   const old=get(k);
   if(old&&old!==v)continue;
   if(!put(k,v))throw Error('Penyimpanan penuh atau tidak tersedia.');
   count++;
  }
  const reflection=document.getElementById('reflection');
  if(reflection)reflection.value=get(noteKey)||get(noteKey+'index.html')||reflection.value;
  msg.textContent=count+' entri dipulihkan. Data lokal yang berbeda dipertahankan. Muat ulang untuk memperbarui progres.';
 }catch(error){msg.textContent=error.message;}
 finally{e.target.value='';}
});
// Share only experiment controls, never reflection notes or quiz answers.
const controlList=()=>[...document.querySelectorAll('main input[id],main select[id]')].filter(e=>!e.closest('.topic-tools,.note-backup')&&e.type!=='file'&&!['password','hidden'].includes(e.type));
function readState(){return controlList().map(e=>({id:e.id,value:e.value,checked:e.checked}));}
const defaults=readState();
function apply(entries){const allowed=new Map(controlList().map(e=>[e.id,e]));for(const v of entries){const e=allowed.get(v.id);if(!e||typeof v.value!=='string'||v.value.length>500)continue;if(e.tagName==='SELECT'&&![...e.options].some(o=>o.value===v.value))continue;if(['number','range'].includes(e.type)&&(!Number.isFinite(Number(v.value))||(e.min!==''&&Number(v.value)<Number(e.min))||(e.max!==''&&Number(v.value)>Number(e.max))))continue;e.value=e.maxLength>0?v.value.slice(0,e.maxLength):v.value;if(e.type==='checkbox')e.checked=v.checked===true;e.dispatchEvent(new Event(e.tagName==='SELECT'||e.type==='checkbox'?'change':'input',{bubbles:true}));}}
try{const raw=new URLSearchParams(location.search).get('state');if(raw&&raw.length<12000){const data=JSON.parse(raw);if(Array.isArray(data)&&data.length<100)apply(data);}}catch(_){document.getElementById('learning-status').textContent='Parameter tautan tidak valid; kontrol awal dipakai.';}
// Separate local slots for a topic and its laboratory. Never store quiz responses.
const slot='naturalis-lingua.controls.v1:'+location.pathname.replace(/index\.html$/,'');
const share=document.getElementById('share-controls');
const info=document.getElementById('learning-status');
function localButton(title,fn){
 const btn=element('button','',title);btn.type='button';btn.onclick=fn;
 share.before(btn);
}
if(share && !document.getElementById('bookmark-topic')){
 const key='nl-bookmark:'+topic.slug;
 const mark=element('button','','Tandai topik');
 mark.type='button';mark.id='bookmark-topic';
 const sync=()=>mark.setAttribute('aria-pressed',String(get(key)==='1'));
 sync();
 mark.onclick=()=>{
  try{
   if(get(key)==='1')localStorage.removeItem(key);
   else localStorage.setItem(key,'1');
   sync();
   info.textContent=get(key)==='1'?'Topik ditandai. Lihat di menu Progres.':'Penanda dihapus.';
  }catch(_){info.textContent='Penyimpanan tidak tersedia atau penuh.';}
 };
 window.addEventListener('pageshow',sync);
 window.addEventListener('storage',sync);
 share.before(mark);
 if(navigator.share) localButton('Bagikan topik',async()=>{
  try{await navigator.share({title:topic.title,url:new URL('/'+topic.slug+'/',location.origin).href});}
  catch(e){if(e.name!=='AbortError')info.textContent='Tautan belum dibagikan.';}
 });
}
function modulesForSave(){
 const snapshot=window.KupasState?.capture()||{};
 delete snapshot.playground; // training sessions have their own save/restore controls
 return snapshot;
}
if(controlList().length||panel.querySelector('.explore,.motion,.step-controls,[data-theme-aware]')){
 localButton('Simpan konfigurasi',()=>{
   const data={controls:readState(),modules:modulesForSave()};
   info.textContent=put(slot,JSON.stringify(data))?'Konfigurasi dan masukan eksperimen disimpan di peramban ini. Sesi Playground disimpan terpisah.':'Penyimpanan lokal tidak tersedia atau penuh.';
 });
 localButton('Pulihkan konfigurasi',()=>{
   const saved=get(slot);
   if(!saved){info.textContent='Belum ada konfigurasi tersimpan di peramban ini.';return;}
   const previous={controls:readState(),modules:modulesForSave()};
   try{
     const data=JSON.parse(saved);
     if(!Array.isArray(data.controls)||!data.modules||typeof data.modules!=='object')throw Error();
     delete data.modules.playground;
     apply(data.controls);
     window.KupasState?.restore(data.modules);
     info.textContent='Konfigurasi eksperimen dipulihkan.';
   }catch{
     apply(previous.controls);window.KupasState?.restore(previous.modules);
     info.textContent='Konfigurasi tidak cocok dengan versi materi ini.';
   }
 });
 localButton('Hapus konfigurasi',()=>{
   try{localStorage.removeItem(slot);info.textContent='Konfigurasi tersimpan dihapus. Eksperimen aktif tetap tersedia.';}
   catch{info.textContent='Penyimpanan tidak tersedia.';}
 });
}
document.getElementById('share-controls').addEventListener('click',async()=>{const url=new URL(location.href);url.searchParams.set('state',JSON.stringify(readState()));try{await navigator.clipboard.writeText(url.href);document.getElementById('learning-status').textContent='Tautan tab dan kontrol tersalin. Catatan pribadi tidak disertakan.';}catch(_){const a=document.createElement('a');a.href=url.href;a.textContent='Buka tautan eksperimen, lalu salin alamatnya';document.getElementById('learning-status').replaceChildren(a);}});
document.getElementById('reset-controls').addEventListener('click',()=>{apply(defaults);const url=new URL(location.href);url.searchParams.delete('state');history.replaceState(null,'',url);document.getElementById('learning-status').textContent='Kontrol dikembalikan ke nilai awal. Catatan dan progres tetap tersimpan.';});
})();
