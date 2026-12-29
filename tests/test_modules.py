"""Check both published copies of each interactive module against the source."""
from copy import deepcopy
from pathlib import Path
import sys
from unittest import TestCase

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from modules import MODULES, experiment, model_script, validate_module


class PublicationTests(TestCase):
    def test_published_controls_and_model(self):
        for slug, item in MODULES.items():
            control = experiment(slug, item)['controls']
            for filename in ('index.html', 'laboratorium/index.html'):
                with self.subTest(slug=slug, filename=filename):
                    html = (ROOT / slug / filename).read_text()
                    self.assertEqual(html.count(control), 1)
                    self.assertEqual(html.count(model_script(slug)), 1)
                    self.assertLess(html.index(model_script(slug)), html.index('/assets/js/laboratory.js'))

    def test_contract_rejects_invalid_lessons(self):
        slug = 'kecerdasan-komputasional/bfs'
        for field, value in [('bounds', [1, 2, 3]), ('bounds', [1, 1, 1]),
                             ('checks', []), ('example', ['?', '']), ('source', '')]:
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                validate_module(slug, dict(MODULES[slug], **{field: value}))
        item = deepcopy(MODULES[slug])
        item['practice']['calculations'][0][1] = float('nan')
        with self.assertRaises(ValueError):
            validate_module(slug, item)
