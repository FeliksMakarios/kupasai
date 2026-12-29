"""Shared academic contract for lessons, companion guides and structured data."""
from html import escape
import json
from pathlib import Path

from introductions import CONTENT
from lessons import LESSONS

HERE = Path(__file__).parent
BOOKS = json.loads((HERE / 'bibliography.json').read_text())
PLAN = json.loads((HERE / 'curriculum.json').read_text())


GUIDES = json.loads((HERE / 'reading_guides.json').read_text())


def reading_hint(slug, url):
    guide = GUIDES[url]
    return guide if isinstance(guide, str) else guide[slug.split('/')[-1]]


def references(slug):
    """Keep the first use of each source, with links back to relevant panels."""
    sections = {LESSONS[slug][6]: []}
    for heading, _, *urls in CONTENT[slug].values():
        for url in urls:
            sections.setdefault(url, []).append(heading)
    for url in PLAN[slug]['further']:
        sections.setdefault(url, [])
    return sections


def validate(order):
    if set(order) != PLAN.keys() or set(order) != CONTENT.keys():
        raise ValueError('Katalog, pengantar, dan kurikulum harus mencakup topik yang sama')
    visited = set()
    for slug in order:
        item = PLAN[slug]
        if not item['outcome'].strip() or not set(item['requires']) <= visited:
            raise ValueError(f'{slug}: periksa capaian dan urutan prasyarat')
        urls = references(slug)
        if len(urls) < 2 or any(not url.startswith('https://') or
                               not BOOKS.get(url, '').strip() or not reading_hint(slug, url).strip() for url in urls):
            raise ValueError(f'{slug}: lengkapi minimal dua sumber HTTPS berjudul')
        visited.add(slug)


def objectives(slug, titles):
    plan = PLAN[slug]
    links = [f'<a href="/{key}/">{escape(titles[key])}</a>' for key in plan['requires']]
    prior = ' · '.join(links) or escape(LESSONS[slug][0])
    return (f'<div class="learning-objectives"><strong>Tujuan belajar</strong> · '
            f'{escape(plan["outcome"])}<br><strong>Bekal awal</strong> · {prior}'
            ' · <a href="/fondasi/">Fondasi</a> · <a href="#referensi">Lihat referensi</a> · <a href="/glosarium/">Glosarium</a></div>')


def citations(slug):
    return {url: (i, BOOKS[url]) for i, url in enumerate(references(slug), 1)}


def reading_list(slug):
    rows = []
    for i, (url, headings) in enumerate(references(slug).items(), 1):
        scope = ' · '.join(headings) or ('Dasar materi' if not rows else 'Bacaan pendalaman')
        rows.append(f'<li id="ref-{i}"><a href="{escape(url)}" target="_blank" rel="noopener">'
                    f'{escape(BOOKS[url])}</a><small>{escape(reading_hint(slug, url))}</small><small>{escape(scope)}</small></li>')
    return ('<section id="referensi" class="reading-list" aria-labelledby="judul-referensi">'
            '<h2 id="judul-referensi">Referensi dan bacaan lanjutan</h2>'
            '<p>Pemeriksaan tautan bacaan dan latihan pada <time datetime="2026-12-29">29 Desember 2026</time> '
            '· <a href="/tentang/#peninjauan">Cakupan pemeriksaan</a></p>'
            '<ol>' + ''.join(rows) + '</ol></section>')
