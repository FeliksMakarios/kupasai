"""Single source for the two expanded ML learning paths."""
import json
from html import escape
from pathlib import Path

MODULES = json.loads(Path(__file__).with_suffix('.json').read_text())


def experiment(slug, module):
    lo, hi, start = module['bounds']
    return dict(module, kind=slug.split('/')[-1], intro=module['task'],
                controls=f'<label for="lab-variable">{escape(module["label"])}</label>'
                         f'<output for="lab-variable" id="lab-current">{start}</output>'
                         f'<input type="range" id="lab-variable" min="{lo}" max="{hi}" value="{start}" step="1">')

