"""Render a static bilingual glossary with optional client-side filtering."""
from html import escape
from pathlib import Path
import json

TERMS = json.loads(Path(__file__).with_suffix('.json').read_text())


def render(titles):
    rows = []
    for entry in TERMS:
        slug = entry['topic']
        rows.append(
            f'<article><h2>{escape(entry["term"])}</h2>'
            f'<p lang="en">{escape(entry["english"])}</p>'
            f'<p>{escape(entry["definition"])}</p>'
            f'<a href="/{slug}/">{escape(titles[slug])} →</a></article>')
    return f"""<main id="main-content" tabindex="-1" class="track-layout glossary">
<header class="track-header"><h1>Glosarium AI dan Data Science</h1>
<p>Temukan padanan istilah Indonesia dan Inggris. Buka materi terkait untuk mencoba contoh dan menelusuri referensinya.</p></header>
<div id="glossary-search" hidden><label for="term-search">Cari istilah atau definisi</label>
<input type="search" id="term-search" placeholder="Contoh: presisi, recall, gradien">
<p role="status" id="term-count"></p></div>
<div id="terms">{''.join(rows)}</div></main>"""
