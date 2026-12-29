"""Insert one accessible, static lesson introduction per panel."""
from html import escape
from pathlib import Path
import json
from foundations import foundation
import re

CONTENT = json.loads(Path(__file__).with_name('introductions.json').read_text())


EXAMPLES = json.loads(Path(__file__).with_name('examples.json').read_text())
from modules import MODULES
for slug, m in MODULES.items():
    CONTENT[slug] = {'single': ['Cara kerja ' + m['title'], m['concept'], m['source'], *m.get('citations', [])]}
    EXAMPLES[slug] = {'single': m['example']}
assert EXAMPLES.keys() == CONTENT.keys()


def introduce(html, slug, citations):
    html = re.sub(r'<!-- concept:start -->.*?<!-- concept:end -->', '', html, flags=re.S)
    sections = CONTENT[slug]
    assert EXAMPLES[slug].keys() == sections.keys(), slug
    tabs = re.findall(r'data-tab="([^"]+)"', html)
    assert set(sections) == set(tabs or ['single']), slug
    for key, (heading, text, *sources) in sections.items():
        if not sources:
            raise ValueError(f'{slug}/{key}: pengantar tanpa rujukan')
        marks = []
        for url in dict.fromkeys(sources):
            number, title = citations[url]
            marks.append(f'<a class="citation" href="#ref-{number}" '
                         f'aria-label="Referensi {number}, {escape(title)}">[{number}]</a>')
        question, answer = EXAMPLES[slug][key]
        note = foundation(slug) if key == (tabs or ['single'])[0] else ''
        block = (f'<!-- concept:start --><section class="concept-intro">'
                 f'<h2>{escape(heading)}</h2><p>{escape(text)} {" ".join(marks)}</p>'
                 f'<div class="worked-example"><p><strong>Coba prediksi</strong> — {escape(question)}</p>'
                 f'<details><summary>Lihat pembahasan</summary><p>{escape(answer)}</p></details></div>'
                 f'{note}'
                 '</section><!-- concept:end -->')
        if tabs:
            found = re.search(r'<div [^>]*id="tab-' + re.escape(key) + r'"[^>]*>', html)
            assert found, (slug, key)
            pos = found.end()
        else:
            pos = html.index('<div class="viz-layout">')
        html = html[:pos] + block + html[pos:]
    return html
