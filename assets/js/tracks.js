(function(){
'use strict';
function init(){
 const picker=document.querySelector('.audience-picker');if(!picker)return;
 const topics=window.KupasCatalog,course=document.getElementById('track-course'),plan=document.getElementById('track-plan'),list=document.getElementById('track-topics');
 const paths=window.NaturalisPaths;
 function show(write){
  const role=picker.querySelector('input:checked')?.value;if(!role)return;
  document.getElementById('course-picker').hidden=role!=='mahasiswa';
  const path=paths[role];const selected=role==='mahasiswa'?topics.filter(t=>t.field===course.value):path.slugs.map(slug=>topics.find(t=>t.slug===slug));
  document.getElementById('track-title').textContent=role==='mahasiswa'?''+course.selectedOptions[0].textContent:path.title;
  document.getElementById('track-description').textContent=role==='mahasiswa'?'Ikuti urutan konsep dari dasar hingga penerapan.':path.description;
  const minutes=selected.reduce((n,t)=>n+t.minutes,0),hours=Math.floor(minutes/60),remaining=minutes%60;
  document.getElementById('track-summary').textContent=selected.length+' topik · Estimasi total '+(hours?hours+' jam ':'')+(remaining?remaining+' menit':'')+'. Durasi mencakup visualisasi dan laboratorium; sesuaikan dengan kecepatan belajar Anda.';
  list.replaceChildren(...selected.map((t,i)=>window.KupasTopicCard(t,i)));plan.hidden=false;
  const context=new URLSearchParams({profil:role});
  if(role==='mahasiswa')context.set('kuliah',course.value);
  list.querySelectorAll('a').forEach(a=>a.search=context.toString());
  window.KupasProgress(document.getElementById('track-progress'),selected);
  if(write){const url=new URL(location.href);url.searchParams.set('profil',role);if(role==='mahasiswa')url.searchParams.set('kuliah',course.value);else url.searchParams.delete('kuliah');history.replaceState(null,'',url);
   try{localStorage.setItem('kupasai-track',JSON.stringify({profil:role,kuliah:course.value}));}catch(_){}}
 }
 // The address wins; otherwise restore the last choice made in this browser.
 const params=new URLSearchParams(location.search);
 if(!params.has('profil')){try{const saved=JSON.parse(localStorage.getItem('kupasai-track'));if(saved){params.set('profil',saved.profil);if(saved.kuliah)params.set('kuliah',saved.kuliah);}}catch(_){}}
 const profile=params.get('profil');
 if(['mahasiswa','pemula','praktisi'].includes(profile))picker.querySelector('input[value="'+profile+'"]').checked=true;
 if([...course.options].some(o=>o.value===params.get('kuliah')))course.value=params.get('kuliah');
 picker.addEventListener('change',()=>show(true));course.addEventListener('change',()=>show(true));show(false);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
