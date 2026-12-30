"""Insert consistent learning aids. Idempotent, does not alter lesson algorithms."""
from pathlib import Path
from html import escape
import re
from academic import reading_list
from modules import SCRIPTS
from foundations import PRACTICE, foundation
from lessons import LESSONS, STEPS
ROOT=Path(__file__).resolve().parents[1]
SOURCE='https://github.com/naturalis-lingua/naturalis-lingua.github.io/tree/main/'
def rich(text):
    """Escape text, then typeset $formulas$ (x_t, h_(t−1), e^(−z)) and `code`."""
    def formula(m):
        body=re.sub(r'([_^])(\([^()]*\)|[^\s()=+×,.$]+)',lambda g:('<sub>' if g[1]=='_' else '<sup>')+g[2].strip('()')+('</sub>' if g[1]=='_' else '</sup>'),m[1])
        return '<span class="math">'+body+'</span>'
    text=re.sub(r'\$([^$]+)\$',formula,escape(text))
    return re.sub(r'`([^`]+)`',r'<code>\1</code>',text)

def learning_aid(topic):
    prereq,minutes,origin,note,predict,transfer,reference = LESSONS[topic]
    explore,compute=STEPS[topic]
    code = SOURCE + topic
    if topic in SCRIPTS:
        code = SOURCE.replace('/tree/', '/blob/') + 'assets/js/' + SCRIPTS[topic] + '.js'
    section=f'''<!-- learning-aid:start -->
<section id="panduan" class="learning-aid" aria-label="Panduan belajar mandiri">
<h2>Panduan Belajar Mandiri</h2>
<p><strong>Prasyarat:</strong> {escape(prereq)}. <strong>Estimasi seluruh topik:</strong> sekitar {minutes} menit.</p>
<details><summary>Asal data dan batas contoh</summary><p>{escape(origin)}</p><p>{escape(note)}</p></details>
{foundation(topic)}
<p><strong>Coba di laboratorium ini</strong> — {escape(PRACTICE[topic.split('/')[-1]]['experiment'])}</p>
<h3>Pendalaman bersama <a href="/{topic}/">Materi Belajar</a></h3>
<ol><li><strong>Prediksi sebelum mencoba:</strong> {escape(predict)}</li>
<li><strong>Eksplorasi:</strong> {rich(explore)}</li>
<li><strong>Perhitungan:</strong> {rich(compute)}</li>
<li><strong>Refleksi dan transfer:</strong> {escape(transfer)}</li></ol>
<label for="reflection">Catatan belajar Anda</label><textarea id="reflection" rows="3" placeholder="Prediksi, hasil pengamatan, dan penjelasan Anda" aria-describedby="reflection-status"></textarea>
<p class="reflection-status" id="reflection-status">Catatan tersimpan otomatis di peramban ini saja.</p>
{reading_list(topic)}
<p><a href="{code}" target="_blank" rel="noopener">Kode dan data pendamping</a></p>
<p class="source-note"></p>
</section><!-- learning-aid:end -->'''
    backups='<details class="note-backup"><summary>Cadangkan catatan dan progres</summary><p>Sudah punya cadangan dari situs lama? Pilih Impor cadangan JSON. Catatan lokal yang berbeda tetap disimpan.</p><div class="learning-actions"><button id="export-notes" type="button">Ekspor catatan dan progres</button><label for="import-notes">Impor cadangan JSON</label><input id="import-notes" type="file" accept="application/json"></div><p id="backup-status" role="status"></p></details>'
    return section.replace('</section><!-- learning-aid:end -->',backups+'</section><!-- learning-aid:end -->')

if __name__ == '__main__':
    for topic in LESSONS:
        lab=ROOT/topic/'laboratorium/index.html'
        page=lab if lab.exists() else ROOT/topic/'index.html'
        s=page.read_text()
        pattern=r'<!-- learning-aid:start -->[\s\S]*?<!-- learning-aid:end -->'
        if re.search(pattern,s):s=re.sub(pattern,lambda _:learning_aid(topic),s)
        else:s=s.replace('</main>',learning_aid(topic)+'\n</main>')
        page.write_text(s)
    print(f'Updated learning aids for {len(LESSONS)} topics')
