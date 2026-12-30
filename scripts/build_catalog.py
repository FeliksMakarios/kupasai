"""Build topic lists, dedicated companion labs, and audience learning tracks."""
from pathlib import Path
from html import escape, unescape
import json, re
from lessons import LESSONS
from introductions import introduce
from glossary import render as render_glossary
from academic import PLAN, citations, objectives, reading_list, references, validate
from foundations import PRACTICE
from modules import model_script
from new_lessons import NEW, MODULES
from quizzes import CHECKS, CHOICES
from topic_descriptions import DESCRIPTIONS
from build_lessons import learning_aid
from site_parts import footer, ensure_footer
ROOT=Path(__file__).resolve().parents[1]
COURSES={'ml': 'Pengantar Pemelajaran Mesin', 'ml-lanjut': 'Pemelajaran Mesin Lanjut', 'kecerdasan-komputasional': 'Kecerdasan Komputasional', 'deep-learning': 'Pemelajaran Mendalam', 'nlp': 'Pemrosesan Bahasa Alami'}
paths=json.loads((ROOT/'scripts/fields.json').read_text())
order=[slug for group in paths.values() for slug in group]
assert len(order)==len(LESSONS) and set(order)==set(LESSONS)
validate(order)
areas={slug:key for key,group in paths.items() for slug in group}
items=[]
for slug,d in LESSONS.items():
    page=(ROOT/slug/'index.html').read_text()
    title=unescape(re.sub('<[^>]+>','',re.search(r'<h1[^>]*>([\s\S]*?)</h1>',page)[1])).strip()
    items.append(dict(slug=slug,title=title,prerequisite=d[0],minutes=d[1],provenance=d[2],limits=d[3],source=d[6],field=areas[slug],level=('Dasar' if areas[slug]=='ml' or slug in ['nlp/tokenisasi-indonesia','nlp/normalisasi','nlp/bag-of-words','nlp/bigram','kecerdasan-komputasional/pemodelan-pencarian'] else 'Lanjut' if slug.split('/')[-1] in ['masker-kausal','masking','beam-search','top-p','top-k','temperatur','transformer','self-attention','rag-berbukti','evaluasi-generatif','object-detection','lstm-attention'] else 'Menengah'),description=DESCRIPTIONS[slug]))
items.sort(key=lambda d:order.index(d['slug']))
def rotate(question,options,explanation):
    shift=sum(map(ord,question))%len(options)
    return [question,options[shift:]+options[:shift],(len(options)-shift)%len(options),explanation]
titles = {item['slug']: item['title'] for item in items}
for order,d in enumerate(items):
    key=d['slug'].split('/')[-1]
    d.update(order=order,outcome=PLAN[d['slug']]['outcome'],requires=PLAN[d['slug']]['requires'],references=list(references(d['slug'])),questions=CHECKS[key],cases=[rotate(*c) for c in PRACTICE[key]["cases"]],calculations=PRACTICE[key]["calculations"],choices=[rotate(*c) for c in CHOICES[key]])
(ROOT/'assets/lessons.json').write_text(json.dumps(items,ensure_ascii=False,indent=2)+'\n')
(ROOT/'assets/js/catalog-data.js').write_text('window.KupasCatalog='+json.dumps(items,ensure_ascii=False)+';\n')

def strip_block(s,name):
    return re.sub(r'<!-- '+name+r':start -->[\s\S]*?<!-- '+name+r':end -->\n?','',s)

def actions(d):
    url='/'+d['slug']+'/'
    return f'<div class="topic-actions"><a class="topic-button" href="{url}">Materi Belajar</a><a class="topic-button secondary" href="{url}laboratorium/">Laboratorium Pendamping</a></div>'

def card(d,number=None):
    level=escape(d['level'])
    number=f'<span class="topic-number" aria-hidden="true">{number:02d}</span>' if number else ''
    lead,_,rest=d['description'].partition('. ')
    more=f'<details class="topic-more"><summary>Selengkapnya<span class="visually-hidden"> tentang {escape(d["title"])}</span></summary><p class="topic-description">{escape(rest)}</p></details>' if rest else ''
    return f'<li class="topic-entry" data-slug="{d["slug"]}">{number}<article><h2>{escape(d["title"])}</h2><p class="topic-meta">{level} <span aria-hidden="true">·</span> Estimasi {d["minutes"]} menit</p><p class="topic-description">{escape(lead)}.</p>{more}{actions(d)}</article></li>'

def utilities():
    return '<div class="learning-actions"><button id="share-controls" type="button">Salin tautan eksperimen</button><button id="reset-controls" type="button">Reset kontrol</button></div><p id="learning-status" role="status"></p>'

# Reuse the site's navigation and theme bootstrap, without lesson-specific code.
home=(ROOT/'index.html').read_text()
nav=re.search(r'<nav class="navbar">[\s\S]*?</nav>',home)[0]
if '/trek-belajar/' not in nav:nav=nav.replace('<ul class="navbar-links">','<ul class="navbar-links">\n    <li><a href="/trek-belajar/">Trek Belajar</a></li>')
bootstrap=re.search(r'<script>[\s\S]*?</script>',home)[0]
def shell(title,description,content,head_extra='',body_extra='',rel=''):
    return f'''<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{escape(title)} — Naturalis Lingua</title><meta name="description" content="{escape(description)}">
<link rel="stylesheet" href="/assets/css/main.css"><link rel="stylesheet" href="/assets/css/learning.css"><link rel="stylesheet" href="/assets/css/catalog.css">
<link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg">
{bootstrap}
<script src="/assets/js/state.js"></script><script src="/assets/js/palette.js"></script><script src="/assets/js/learning.js" defer></script>
{head_extra}
<script src="/assets/js/experiments.js" defer></script><script src="/assets/js/catalog-data.js" defer></script><script src="/assets/js/catalog.js" defer></script><script src="/assets/js/offline.js" defer></script>
</head><body>{nav}
{content}

{footer(rel)}
{body_extra}<script src="/assets/js/theme.js"></script></body></html>\n'''

progress = ROOT / 'progres'
progress.mkdir(exist_ok=True)
(progress / 'index.html').write_text(shell(
    'Progres Belajar',
    'Telusuri peta prasyarat, ikuti tes diagnostik dan evaluasi lintas bidang, lalu jadwalkan pengulangan materi di Naturalis Lingua.',
    '''<main id="main-content" tabindex="-1" class="dashboard">
<noscript><h1>Progres Belajar</h1><p>Aktifkan JavaScript untuk membaca progres yang tersimpan di peramban ini.</p></noscript>
<div id="dashboard"></div><div id="assessment"></div>
<div class="learning-actions"></div><p id="learning-status" role="status"></p></main>''',
    head_extra='<link rel="stylesheet" href="/assets/css/dashboard.css"><link rel="stylesheet" href="/assets/css/assessment.css">',
    body_extra='<script src="/assets/js/dashboard.js" defer></script><script src="/assets/js/assessment.js" defer></script>',
    rel='progres').replace('<script src="/assets/js/experiments.js" defer></script>', ''))

glossary = ROOT / 'glosarium'
glossary.mkdir(exist_ok=True)
(glossary / 'index.html').write_text(shell(
    'Glosarium',
    'Cari istilah AI dan Data Science dalam bahasa Indonesia dan Inggris, baca definisinya, lalu jelajahi materi terkait.',
    render_glossary(titles), body_extra='<script src="/assets/js/glossary.js" defer></script>',
    rel='glosarium'))

explorers = {
    'ml/linear-regression':'regression', 'ml/galat-regresi':'regression',
    'ml/logistic-regression':'classification', 'ml/knn':'classification',
    'ml/clustering':'clusters', 'ml-lanjut/dbscan':'clusters',
    **{slug:'network' for slug in ('kecerdasan-komputasional/jaringan-syaraf-tiruan',
       'ml-lanjut/forward-propagation','ml-lanjut/nonlinearity-activation')},
    **{'kecerdasan-komputasional/'+key:'graph' for key in
       ('pemodelan-pencarian','bfs','dfs','ucs','greedy-search','a-star')}
}

playgrounds = {'ml-lanjut/gradient-descent','ml-lanjut/optimizer','ml-lanjut/regularization',
               'ml-lanjut/backprop-visualizer','ml-lanjut/forward-propagation',
               'kecerdasan-komputasional/jaringan-syaraf-tiruan','ml/bias-varians'}
walkthroughs = {
    'nlp/transformer': 'attention', 'nlp/self-attention': 'attention',
    'nlp/masker-kausal': 'causal', 'nlp/rag-berbukti': 'rag',
    **{'nlp/'+key: 'decode' for key in ('temperatur','top-k','top-p','beam-search')},
    **{'kecerdasan-komputasional/'+key: key for key in
       ('pso','aco','algoritma-genetika','bfs','dfs','ucs','greedy-search','a-star')}
}

for d in items:
    slug=d['slug'];p=ROOT/slug/'index.html';s=p.read_text()
    for block in ['learning-aid','catalog','lesson-links']:s=strip_block(s,block)
    s=re.sub(r'<span class="navbar-meta">[^<]*</span>',f'<span class="navbar-meta">{d["level"]} · {d["minutes"]} menit</span>',s,count=1)
    s=re.sub(r'href="[^"]+" class="back-link"',f'href="/{d["field"]}/" class="back-link"',s,count=1)
    s=re.sub(r'(<main\b[^>]*?)(?: data-topic="[^"]*")?(>)',lambda m: re.sub(r' data-topic="[^"]*"','',m[1])+f' data-topic="{slug}"'+m[2],s,count=1)
    s, count = re.subn(r'<div class="learning-objectives">.*?</div>',
                       lambda _: objectives(slug, titles), s, flags=re.S)
    if count != 1:
        raise ValueError(f'{slug}: diperlukan satu blok tujuan belajar')
    links=f'''<!-- lesson-links:start --><section class="lesson-next" aria-label="Lanjutkan belajar"><h2>Lanjutkan eksplorasi</h2><p>Hitung hasilnya, tulis refleksi, lalu uji pemahaman Anda.</p><a class="topic-button" href="/{slug}/laboratorium/">Ke Laboratorium Pendamping →</a>{utilities()}{reading_list(slug)}</section><!-- lesson-links:end -->'''
    if slug in walkthroughs:
        s=strip_block(strip_block(s,'walkthrough'),'motion-assets')
        assets = ('<!-- motion-assets:start --><link rel="stylesheet" href="/assets/css/motion.css">'
                  '<script src="/assets/js/motion.js" defer></script><!-- motion-assets:end -->')
        s=s.replace('</head>',assets+'</head>')
        links=(f'<!-- walkthrough:start --><section class="viz-main motion" data-motion="{walkthroughs[slug]}" '
               'aria-label="Simulasi bertahap" hidden></section><!-- walkthrough:end -->'+links)
    if slug in playgrounds:
        s=strip_block(strip_block(s,'playground'),'playground-assets')
        assets = ('<!-- playground-assets:start --><link rel="stylesheet" href="/assets/css/playground.css">'
                  '<script src="/assets/js/playground.js" defer></script><!-- playground-assets:end -->')
        s=s.replace('</head>',assets+'</head>')
        links=('<!-- playground:start --><section id="playground" class="viz-main nn-playground" '
               'aria-label="Neural Network Playground" hidden></section><!-- playground:end -->'+links)
    if slug in explorers:
        s=strip_block(strip_block(s,'explore'),'explore-assets')
        assets = ('<!-- explore-assets:start --><link rel="stylesheet" href="/assets/css/explore.css">'
                  '<script src="/assets/js/explore-models.js" defer></script>'
                  '<script src="/assets/js/explore.js" defer></script><!-- explore-assets:end -->')
        s=s.replace('</head>',assets+'</head>')
        links=(f'<!-- explore:start --><section id="eksplorasi" class="viz-main explore" data-explore="{explorers[slug]}" '
               'aria-label="Eksplorasi langsung" hidden></section><!-- explore:end -->'+links)
    s=s.replace('</main>',links+'\n</main>');p.write_text(introduce(s,slug,citations(slug)))
    siblings=[x for x in items if x['field']==d['field']];i=siblings.index(d)
    sequence=' '.join(f'<a href="/{siblings[ix]["slug"]}/laboratorium/">{before}{escape(siblings[ix]["title"])}{after}</a>' for before,after,ix in [('← Sebelumnya: ','',i-1),('Berikutnya: ',' →',i+1)] if 0<=ix<len(siblings))
    guide=learning_aid(slug)
    quiz='<section class="learning-aid topic-tools"><h2>Uji Pemahaman</h2><p>Delapan latihan mencakup dua pernyataan benar atau salah, dua pilihan ganda, dua studi kasus, dan dua hitungan. Jawab semuanya dengan benar untuk menyelesaikan topik. Anda dapat mencoba lagi setelah membaca pembahasan.</p><div id="concept-checks"></div><p id="quiz-status" role="status"></p></section>'
    head_extra='';body_extra='<script src="/assets/js/tabs.js"></script>'
    # Companion calculations use the same source data, without loading the visualization renderer.
    for filename in ['data.js','companion.js']:
        if (ROOT/slug/filename).exists():head_extra+=f'<script src="/{slug}/{filename}"></script>\n'
    experiment='<div id="companion-experiment"></div>'
    if slug in NEW:
        n=NEW[slug]
        head_extra+='<link rel="stylesheet" href="/assets/css/laboratory.css">'
        experiment=f'<section class="learning-aid laboratory" data-lab="{n["kind"]}"><h2>Eksperimen Perhitungan</h2><p>{escape(n["intro"])}</p>{n["controls"]}<button id="lab-reset" type="button">Reset eksperimen</button><div id="lab-result" aria-live="polite"></div><p>{escape(n["note"])}</p></section>'
        body_extra+=model_script(slug)
        body_extra+='<script src="/assets/js/laboratory.js"></script>'
    tabs=''.join(f'<button class="tab-btn{" active" if ix==0 else ""}" role="tab" id="tabbtn-{key}" aria-controls="tab-{key}" aria-selected="{"true" if ix==0 else "false"}" tabindex="{0 if ix==0 else -1}" data-tab="{key}">{label}</button>' for ix,(key,label) in enumerate([('eksperimen','Eksperimen Perhitungan'),('uji','Uji Pemahaman')]))
    panels=''.join(f'<div class="tab-content{" active" if ix==0 else ""}" id="tab-{key}" role="tabpanel" aria-labelledby="tabbtn-{key}" tabindex="0">{content}</div>' for ix,(key,content) in enumerate([('eksperimen',experiment+guide),('uji',quiz)]))
    content=f'''<main id="main-content" tabindex="-1" data-topic="{slug}" data-space="laboratorium"><div class="companion-layout">
<header class="companion-header"><a class="back-link" href="/{slug}/">← Kembali ke Materi Belajar</a><p class="eyebrow">Laboratorium Pendamping</p><h1>{escape(d['title'])}</h1><p class="topic-meta">{escape(d['level'])} · Estimasi seluruh topik {d['minutes']} menit</p></header>
<noscript><p class="noscript-note">Aktifkan JavaScript untuk eksperimen dan kuis. Panduan belajar tetap dapat dibaca di bawah.</p></noscript>
<div class="companion-tabs" role="tablist" aria-label="Bagian laboratorium">{tabs}</div>{panels}
<div class="companion-utilities">{utilities()}</div><nav class="lesson-sequence" aria-label="Urutan belajar">{sequence}</nav>
</div></main>'''
    lab=ROOT/slug/'laboratorium';lab.mkdir(exist_ok=True)
    (lab/'index.html').write_text(shell('Laboratorium: '+d['title'],'Latihan perhitungan, panduan belajar mandiri, dan uji pemahaman untuk '+d['title']+'.',content,head_extra,body_extra+'<script src="/assets/js/assessment.js" defer></script>',rel=slug))

for course in COURSES:
    p=ROOT/course/'index.html';s=strip_block(p.read_text(),'extras')
    content='<!-- topic-list:start --><section class="topic-list-wrap" aria-label="Daftar topik"><p class="list-intro">Pilih Materi Belajar untuk memahami konsep dan mencoba simulasi, atau Laboratorium Pendamping untuk berlatih. Durasi merupakan estimasi untuk kedua bagian.</p><p class="progress-summary" data-progress="'+course+'" hidden></p><ol class="topic-list">'+''.join(card(d,i+1) for i,d in enumerate([x for x in items if x['field']==course]))+'</ol></section><!-- topic-list:end -->'
    if '<!-- topic-list:start -->' in s:s=re.sub(r'<!-- topic-list:start -->[\s\S]*?<!-- topic-list:end -->',lambda _:content,s)
    else:s=re.sub(r'<div class="topic-table-wrap">[\s\S]*?</table>\s*</div>',lambda _:content,s,count=1)
    p.write_text(s)

home=strip_block(home,'discovery')
for course in COURSES:
    count=sum(d['field']==course for d in items)
    minutes=sum(d['minutes'] for d in items if d['field']==course)
    duration=f'{minutes//60} jam' + (f' {minutes%60} menit' if minutes%60 else '')
    page=ROOT/course/'index.html'
    page.write_text(re.sub(r'(<span class="course-code">)[^<]+',lambda m:m[1]+duration,page.read_text()))
    home=re.sub(r'(<span class="course-code">)[^<]+(?=</span> <span class="course-count" data-course="'+course+'")',lambda m:m[1]+duration,home)
    home,found=re.subn(r'(<span class="course-count" data-course="'+course+r'">)[^<]*(</span>)',lambda m:m[1]+str(count)+' topik'+m[2],home)
    assert found==1,'course-count slot missing for '+course
minutes = sum(t['minutes'] for t in items)
exercises = sum(len(t[key]) for t in items for key in ('questions','choices','cases','calculations'))
hours, remainder = divmod(minutes, 60)
duration = f'{hours} jam' + (f' {remainder} menit' if remainder else '')
stats = [('Topik pembelajaran', len(items)), ('Bidang pembelajaran', len(COURSES)),
         ('Soal latihan', f'{exercises:,}'.replace(',', '.')), ('Estimasi belajar', duration)]
cells = ''.join(f'<div><dt>{label}</dt><dd>{value}</dd></div>' for label, value in stats)
home, found = re.subn('<!-- stats:start -->.*?<!-- stats:end -->', '<!-- stats:start -->'+cells+'<!-- stats:end -->', home, flags=re.S)
assert found == 1
(ROOT/'index.html').write_text(home)
roles=[('mahasiswa','Satu bidang','Pilih satu bidang dan ikuti urutan konsepnya.'),('pemula','AI dari nol','Bangun pemahaman dari data hingga model.'),('praktisi','Penerapan AI','Perkuat evaluasi model dan penerapan NLP.')]
role_html=''.join(f'<label class="audience-option"><input type="radio" name="audience" value="{key}"><span><strong>{title}</strong><span>{desc}</span></span></label>' for key,title,desc in roles)
content=f'''<main id="main-content" tabindex="-1"><div class="track-layout"><header class="track-header"><p class="eyebrow">Belajar dengan arah yang jelas</p><h1>Trek Belajar</h1><p>Pilih tujuan Anda untuk melihat urutan topik dan perkiraan waktu belajar. Untuk mengulang matematika atau pemrograman, buka <a href="/fondasi/">Fondasi AI dan Data Science</a>.</p></header>
<fieldset class="audience-picker"><legend>Apa yang ingin Anda pelajari?</legend><div class="audience-options">{role_html}</div></fieldset>
<div id="course-picker" hidden><label for="track-course">Pilih bidang pembelajaran</label><select id="track-course">{''.join(f'<option value="{k}">{v}</option>' for k,v in COURSES.items())}</select></div>
<section id="track-plan" hidden aria-labelledby="track-title"><h2 id="track-title"></h2><p id="track-description"></p><p id="track-summary" role="status"></p><p class="progress-summary" id="track-progress" hidden></p><ol id="track-topics" class="topic-list"></ol></section>
<noscript><p>Pilih bidang pembelajaran berikut untuk membaca urutan topik tanpa JavaScript.</p><ul>{''.join(f'<li><a href="/{k}/">{v}</a></li>' for k,v in COURSES.items())}</ul></noscript>
<section class="topic-search-section"><h2>Cari topik lain</h2><label for="topic-search">Cari judul atau prasyarat</label><input id="topic-search" type="search" placeholder="Contoh: attention, gradien, evaluasi"><p id="search-status" role="status"></p><ul id="topic-results" class="topic-list"></ul></section>
</div></main>'''
track=ROOT/'trek-belajar';track.mkdir(exist_ok=True)
(track/'index.html').write_text(shell('Trek Belajar','Trek belajar Naturalis Lingua untuk mahasiswa, pemula, dan praktisi, dengan urutan topik dan estimasi durasi.',content,body_extra='<script src="/assets/js/tracks.js"></script>',rel='trek-belajar'))
for p in list(ROOT.glob('**/index.html'))+[ROOT/'404.html']:
    if 'node_modules' in p.parts:continue
    s=p.read_text()
    if '/trek-belajar/' not in s.split('</nav>')[0]:s=s.replace('<ul class="navbar-links">','<ul class="navbar-links">\n    <li><a href="/trek-belajar/">Trek Belajar</a></li>')
    if p.parent.name=='trek-belajar' and 'href="/trek-belajar/" class="active"' not in s:s=s.replace('<a href="/trek-belajar/">','<a href="/trek-belajar/" class="active">',1)
    if '/glosarium/' not in s.split('</nav>')[0]:
        current = ' aria-current="page"' if p.parent == glossary else ''
        s = s.replace('Trek Belajar</a></li>', f'Trek Belajar</a></li>\n    <li><a href="/glosarium/"{current}>Glosarium</a></li>', 1)
    if 'href="/progres/"' not in s.split('</nav>')[0]:
        s = s.replace('Trek Belajar</a></li>', 'Trek Belajar</a></li>\n    <li><a href="/progres/">Progres</a></li>', 1)
    if p.parent == progress:
        s = s.replace('<a href="/progres/">', '<a href="/progres/" aria-current="page">', 1)
    # Generated pages reuse the home navbar. Only the root should mark Beranda as current.
    s = re.sub(r'\s*<li><a href="/"(?: aria-current="page")?>Beranda</a></li>', '', s, count=1)
    active = ' aria-current="page"' if p == ROOT/'index.html' else ''
    s = s.replace('<ul class="navbar-links">', f'<ul class="navbar-links">\n    <li><a href="/"{active}>Beranda</a></li>', 1)
    if p.name=='index.html':s=ensure_footer(s,p.parent.relative_to(ROOT).as_posix())
    if 'catalog.css' not in s:s=s.replace('</head>','<link rel="stylesheet" href="/assets/css/catalog.css">\n</head>')
    p.write_text(s)
print('Catalogue:',len(items),'topics;',len(items),'companion labs; audience tracks built')
