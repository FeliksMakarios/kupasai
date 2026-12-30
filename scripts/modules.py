"""Contract for interactive series. Validate source records before publishing."""
from pathlib import Path
from html import escape
import json
import re

ROOT = Path(__file__).parent
SERIES = {'ml_modules': 'ml-series', 'kk_modules': 'kk-series', 'nlp_modules': 'nlp-series',
          'expansion_ml': 'extra-ml', 'expansion_nlp': 'extra-nlp'}


def validate_module(slug, item):
    def require(ok, message):
        if not ok:
            raise ValueError(f'{slug}: {message}')

    require(re.fullmatch(r'[a-z0-9-]+/[a-z0-9-]+', slug), 'slug tidak valid')
    for field in ('title','source','prereq','label','concept','task','note'):
        require(isinstance(item.get(field), str) and item[field].strip(), field)
    lo, hi, start = item['bounds']
    require(all(type(x) is int for x in item['bounds']) and lo <= start <= hi and 0 < hi-lo <= 100, 'rentang')
    require(len(item['example']) == 2 and all(item['example']), 'contoh')
    for field in ('checks','choices','cases','calculations'):
        rows = (item if field in ('checks','choices') else item['practice'])[field]
        require(len(rows)==2, field)
        for question, answer, explanation in rows:
            require(question.strip() and explanation.strip(), 'soal atau pembahasan kosong')
            if field=='checks':
                require(type(answer) is bool, field)
            elif field=='calculations':
                require(type(answer) in (int,float) and abs(answer)<float('inf'), field)
            else:
                require(len(answer)==len(set(answer)) and len(answer)>=(3 if field=='choices' else 2), field)


def load_series():
    records, scripts = {}, {}
    for name, script in SERIES.items():
        for slug, item in json.loads((ROOT/(name+'.json')).read_text()).items():
            validate_module(slug, item)
            if slug in records:
                raise ValueError(f'Duplicate module {slug}')
            records[slug] = item
            scripts[slug] = script
    return records, scripts


MODULES, SCRIPTS = load_series()


def model_script(slug):
    return f'<script src="/assets/js/{SCRIPTS[slug]}.js"></script>' if slug in SCRIPTS else ''


def experiment(slug, module):
    lo, hi, start = module['bounds']
    return dict(module, kind=slug.split('/')[-1], intro=module['task'],
                controls=f'<label for="lab-variable">{escape(module["label"])}</label>'
                         f'<output for="lab-variable" id="lab-current">{start}</output>'
                         f'<input type="range" id="lab-variable" min="{lo}" max="{hi}" value="{start}" step="1">')
